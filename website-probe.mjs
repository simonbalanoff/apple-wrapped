const variants = [
  ['public / Music-User-Token', 'api.music.apple.com', 'Music-User-Token'],
  ['public / media-user-token', 'api.music.apple.com', 'media-user-token'],
  ['web backend / Music-User-Token', 'amp-api.music.apple.com', 'Music-User-Token'],
  ['web backend / media-user-token', 'amp-api.music.apple.com', 'media-user-token'],
];

export async function runLoginProbe({ userToken, developerToken, year, origin, fetchImpl = fetch }) {
  if (typeof userToken !== 'string' || !userToken.trim() || userToken.length > 20000) throw new Error('A MusicKit user token is required. Connect Apple Music first.');
  if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new Error('Choose a year between 2000 and 2100.');
  const clean = (value, depth = 0) => {
    if (depth > 30) return '[depth limit]';
    if (typeof value === 'string') return value.split(userToken).join('[redacted user token]').split(developerToken).join('[redacted developer token]')
      .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted JWT]')
      .replace(/([?&][^=&\s]*(?:token|signature|credential)[^=&\s]*=)[^&\s"<>]+/gi, '$1[redacted]');
    if (Array.isArray(value)) return value.map(item => clean(item, depth + 1));
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /token|authorization|cookie|password|secret|credential|dsid|email/i.test(key) ? '[redacted]' : clean(item, depth + 1)]));
  };
  const annualParameters = {
    views: 'top-artists,top-albums,top-songs',
    extend: 'listeningStreaks,dailyAverageListenTimeInMinutes',
    'include[song-period-summaries]': 'song',
  };
  const probes = [
    ['annual', `/v1/me/music-summaries/year-${year}`, annualParameters],
    ['months', '/v1/me/music-summaries/search', { period: 'month', year: String(year), include: 'top-songs-abridged,top-albums-abridged,top-artists-abridged' }],
    ['songs', `/v1/me/music-summaries/year-${year}/view/top-songs`, { limit: '100', 'include[song-period-summaries]': 'song' }],
  ];
  const started = performance.now();
  async function request(label, host, header, kind, path, parameters) {
    const url = new URL(path, `https://${host}`);
    url.search = new URLSearchParams(parameters).toString();
    const tick = performance.now();
    try {
      const response = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${developerToken}`, [header]: userToken, Origin: origin, Referer: `${origin}/` },
        redirect: 'error', signal: AbortSignal.timeout(8000),
      });
      const raw = await response.text();
      if (raw.length > 2500000) return { variant: label, host, userTokenHeader: header, kind, status: response.status, error: 'Response exceeded diagnostic size limit' };
      let body;
      try { body = JSON.parse(raw); } catch { return { variant: label, host, userTokenHeader: header, kind, status: response.status, error: 'Non-JSON response' }; }
      const items = body.data || [];
      const annual = kind === 'annual' ? items.find(item => item.type === 'music-summaries' && Number(item.attributes?.year) === year) : null;
      const months = kind === 'months' ? items.filter(item => item.type === 'music-summaries' && Number(item.attributes?.year) === year && item.attributes?.period === 'month') : [];
      const metrics = {
        annualMinutes: annual?.attributes?.listenTimeInMinutes ?? null,
        monthsWithMinutes: months.filter(item => Number.isFinite(item.attributes?.listenTimeInMinutes)).map(item => item.attributes.month),
        songsWithPlayCounts: kind === 'songs' ? items.filter(item => Number.isFinite(item.attributes?.playCount)).length : 0,
      };
      return { variant: label, host, userTokenHeader: header, kind, path, parameters, status: response.status,
        elapsedMs: Math.round(performance.now() - tick), metrics, response: clean(body) };
    } catch (error) {
      return { variant: label, host, userTokenHeader: header, kind, path,
        error: error.name === 'TimeoutError' ? 'Apple request timed out after 8 seconds' : 'Apple request failed (network or redirect)', elapsedMs: Math.round(performance.now() - tick) };
    }
  }
  // A public-API control distinguishes a valid MusicKit login from a backend
  // rejection. All requests use this app's developer token and the same user.
  const control = request('MusicKit login control', 'api.music.apple.com', 'Music-User-Token', 'control', '/v1/me/music-summaries', { 'filter[year]': 'latest' });
  const results = await Promise.all(variants.flatMap(([label, host, header]) => probes.map(([kind, path, parameters]) => request(label, host, header, kind, path, parameters))));
  results.unshift(await control);
  const supported = variants.map(([variant]) => {
    const group = results.filter(result => result.variant === variant);
    return { variant, annual: group.some(result => result.status === 200 && Number.isFinite(result.metrics?.annualMinutes)),
      monthly: group.some(result => result.status === 200 && result.metrics?.monthsWithMinutes.length > 0),
      songCounts: group.some(result => result.status === 200 && result.metrics?.songsWithPlayCounts > 0) };
  });
  return { format: 'apple-wrapped-website-login-test', capturedAt: new Date().toISOString(), year,
    elapsedMs: Math.round(performance.now() - started), controlSucceeded: results[0].status === 200,
    credentials: 'Only this app’s developer token and the user token returned by its MusicKit login. No Apple website cookies or web-player token.',
    transport: 'Local server to Apple; browser CORS does not determine these results.', supported, results,
    notes: ['HTTP 200 alone does not establish access to detailed statistics; inspect metrics.', 'Each request fetches one page. Missing data may reflect account eligibility or release timing.', 'The server does not store or log user tokens or results. Private backend behavior may change.'] };
}
