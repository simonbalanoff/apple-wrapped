const $ = id => document.getElementById(id);
let music;
let developerToken;
let userToken;
let results = [];
let loginReport = null;
const probes = [
  ['Replay summary', 'v1/me/music-summaries', { 'filter[year]': 'latest' }],
  ['Replay with top views', 'v1/me/music-summaries', { 'filter[year]': 'latest', views: 'top-artists,top-albums,top-songs' }],
  ['Replay top songs', 'v1/me/music-summaries', { 'filter[year]': 'latest', views: 'top-songs' }],
  ['Replay top artists', 'v1/me/music-summaries', { 'filter[year]': 'latest', views: 'top-artists' }],
  ['Replay top albums', 'v1/me/music-summaries', { 'filter[year]': 'latest', views: 'top-albums' }],
  ['Recently played tracks', 'v1/me/recent/played/tracks', {}],
  ['Recently played resources', 'v1/me/recent/played', {}],
  ['Heavy rotation', 'v1/me/history/heavy-rotation', {}],
  ['Library songs', 'v1/me/library/songs', {}],
];

function fields(value, path = '$', found = new Set()) {
  if (!value || typeof value !== 'object') return found;
  for (const [key, item] of Object.entries(value)) {
    const next = Array.isArray(value) ? `${path}[]` : `${path}.${key}`;
    found.add(next);
    fields(item, next, found);
  }
  return found;
}

function describeError(error) {
  // Only copy known diagnostic fields; never serialize tokens or request headers.
  return {
    name: error.name,
    message: error.message,
    status: error.status ?? error.statusCode ?? error.response?.status ?? (/^[1-5][0-9]{2}$/.test(error.message) ? Number(error.message) : null),
    code: error.code ?? null,
    errors: Array.isArray(error.errors) ? error.errors.map(item => ({ code: item.code, title: item.title, detail: item.detail })) : undefined,
  };
}

document.addEventListener('musickitloaded', async () => {
  try {
    const response = await fetch('/api/config');
    const config = await response.json();
    if (!response.ok) throw new Error(config.error);
    developerToken = config.developerToken;
    await MusicKit.configure({ developerToken: config.developerToken, app: { name: 'Apple Wrapped API Lab', build: '0.1.0' } });
    music = MusicKit.getInstance();
    $('connect').disabled = false;
    $('status').textContent = 'Ready. Connect Apple Music to authorize read requests.';
  } catch (error) { $('status').textContent = error.message; }
});

$('connect').onclick = async () => {
  try {
    userToken = await music.authorize();
    $('run').disabled = false;
    $('login-test').disabled = false;
    $('disconnect').disabled = false;
    $('status').textContent = 'Connected. Click “Test website login → detailed Replay” to test the extension-free route.';
  } catch (error) { $('status').textContent = `Authorization failed: ${JSON.stringify(describeError(error))}`; }
};

$('login-test').onclick = async () => {
  const year = Number($('year').value);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) { $('status').textContent = 'Select a valid Replay year.'; return; }
  for (const id of ['login-test', 'run', 'connect', 'disconnect', 'download']) $(id).disabled = true;
  loginReport = null;
  $('login-results').replaceChildren();
  $('status').textContent = 'Testing the same MusicKit login against both Apple API hosts and both user-token header formats…';
  try {
    const response = await fetch('/api/login-probe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ year, userToken }), signal: AbortSignal.timeout(20000) });
    const report = await response.json();
    if (!response.ok) throw new Error(report.error || 'Website login test failed');
    loginReport = report;
    const title = document.createElement('h2');
    const complete = report.supported.find(item => item.annual && item.monthly && item.songCounts);
    title.textContent = complete ? 'Detailed Replay works with this website login' : report.controlSucceeded ? 'Login works; detailed access is mixed or unavailable' : 'Public login control failed; backend conclusions are inconclusive';
    $('login-results').append(title);
    for (const group of report.supported) {
      const line = document.createElement('p');
      line.textContent = `${group.variant}: annual minutes ${group.annual ? '✓' : '—'} · monthly minutes ${group.monthly ? '✓' : '—'} · song counts ${group.songCounts ? '✓' : '—'}`;
      $('login-results').append(line);
    }
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'Inspect HTTP responses and returned statistics';
    const pre = document.createElement('pre');
    pre.textContent = JSON.stringify(report, null, 2);
    details.append(summary, pre);
    $('login-results').append(details);
    $('status').textContent = `Website login test finished in ${report.elapsedMs} ms. Download results so we can verify the numbers and coverage.`;
  } catch (error) { $('status').textContent = error.message; }
  finally {
    for (const id of ['login-test', 'run', 'connect', 'disconnect']) $(id).disabled = false;
    $('download').disabled = !loginReport && results.length === 0;
  }
};

$('run').onclick = async () => {
  $('login-test').disabled = true;
  $('run').disabled = $('connect').disabled = $('disconnect').disabled = $('download').disabled = true;
  results = [];
  loginReport = null;
  $('results').replaceChildren();
  try {
    for (const [name, path, parameters] of probes) {
      $('status').textContent = `Checking ${name}…`;
      const started = performance.now();
      let result;
      try {
        const response = await music.api.music(path, parameters);
        result = { name, path, parameters, ok: true, response: response.data };
      } catch (error) {
        result = { name, path, parameters, ok: false, error: describeError(error) };
        // Compare the SDK failure with Apple's actual HTTP response. Tokens stay
        // in memory and are never included in results or error diagnostics.
        if (result.error.status === 401 && userToken && developerToken) {
          try {
            const url = new URL(path, 'https://api.music.apple.com/');
            for (const [key, value] of Object.entries(parameters)) url.searchParams.set(key, value);
            const raw = await fetch(url, {
              headers: { Authorization: `Bearer ${developerToken}`, 'Music-User-Token': userToken },
              signal: AbortSignal.timeout(20000),
            });
            const body = await raw.json().catch(() => null);
            result.sdkError = result.error;
            result.directRequest = { status: raw.status };
            if (raw.ok && body) {
              result.ok = true;
              result.response = body;
              delete result.error;
            } else {
              result.directRequest.errors = body?.errors?.map(item => ({ code: item.code, title: item.title, detail: item.detail }));
            }
          } catch (directError) {
            result.directRequest = { error: describeError(directError) };
          }
        }
      }
      result.elapsedMs = Math.round(performance.now() - started);
      results.push(result);
      const article = document.createElement('article');
      const title = document.createElement('h2');
      title.textContent = `${result.ok ? '✓' : '✗'} ${name}`;
      const summary = document.createElement('p');
      const items = result.response?.data;
      summary.textContent = result.ok ? `${Array.isArray(items) ? items.length + ' resources · ' : ''}${result.elapsedMs} ms · ${result.response?.next ? 'More pages available' : 'No top-level next link'}` : result.error.message;
      const details = document.createElement('details');
      const label = document.createElement('summary');
      label.textContent = 'Inspect field paths and raw response';
      const pre = document.createElement('pre');
      pre.textContent = JSON.stringify({ fields: [...fields(result.response)].sort(), ...result }, null, 2);
      details.append(label, pre);
      article.append(title, summary, details);
      $('results').append(article);
    }
    $('status').textContent = `Finished: ${results.filter(r => r.ok).length}/${probes.length} probes succeeded. Inspect Replay fields before deciding which facts we can calculate.`;
  } finally {
    $('login-test').disabled = false;
    $('run').disabled = $('connect').disabled = $('disconnect').disabled = false;
    $('download').disabled = results.length === 0;
  }
};

$('download').onclick = () => {
  const blob = new Blob([JSON.stringify(loginReport || { capturedAt: new Date().toISOString(), results }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${loginReport ? 'apple-website-login-test' : 'apple-music-probes'}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

$('disconnect').onclick = async () => {
  try {
    await music.unauthorize();
    userToken = undefined;
    results = [];
    loginReport = null;
    $('login-results').replaceChildren();
    $('results').replaceChildren();
    $('run').disabled = $('download').disabled = $('disconnect').disabled = true;
    $('login-test').disabled = true;
    $('status').textContent = 'Disconnected. Results cleared.';
  } catch (error) { $('status').textContent = `Could not disconnect: ${error.message}`; }
};
