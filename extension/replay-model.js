const number = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const text = (value) => (typeof value === "string" ? value.slice(0, 600) : "");
const image = (value) => {
  try {
    const url = new URL(
      String(value)
        .replace("{w}", "500")
        .replace("{h}", "500")
        .replace("{f}", "jpg"),
    );
    return url.protocol === "https:" &&
      /(^|\.)mzstatic\.com$/.test(url.hostname) &&
      !url.search
      ? url.href
      : "";
  } catch {
    return "";
  }
};
const resource = (item, kind) => {
  const relation = item?.relationships?.[kind]?.data;
  return (Array.isArray(relation) ? relation[0] : relation) || item || {};
};
function ranked(item, kind, index, included = new Map(), catalogs = new Map()) {
  const resolve = (value, catalog = false) => {
    const type =
      value?.type || (catalog ? `${kind}s` : `${kind}-period-summaries`);
    const base =
      included.get(`${type}:${value?.id}`) ||
      (catalog ? catalogs.get(`${type}:${value?.id}`) : undefined) ||
      (!value?.type
        ? included.get(`undefined:${value?.id}`) || included.get(value?.id)
        : undefined);
    return base
      ? {
          ...base,
          ...value,
          attributes: { ...base.attributes, ...value.attributes },
          relationships: { ...base.relationships, ...value.relationships },
        }
      : value;
  };
  item = resolve(item);
  const catalog = resolve(resource(item, kind), true);
  const a = catalog.attributes || {};
  const metrics = item.attributes || {};
  return {
    id: text(catalog.id || item.id),
    rank: index + 1,
    name: text(a.name),
    artist: text(a.artistName || a.albumArtistName),
    artwork: image(a.artwork?.url),
    plays: number(metrics.playCount),
    minutes: number(metrics.listenTimeInMinutes),
    uniqueTracks: number(metrics.uniqueSongCount),
    listeningDays: number(metrics.listeningDays),
    peakMonth: number(metrics.peakMonth),
    firstPlayed: text(metrics.firstPlayed),
    lastPlayed: text(metrics.lastPlayed),
    genres: (a.genreNames || [])
      .filter((value) => typeof value === "string")
      .slice(0, 15)
      .map(text),
    composer: text(a.composerName || a.attribution),
    durationMs: number(a.durationInMillis),
    releaseDate: text(a.releaseDate),
  };
}
// Period summaries are response-local. Catalog songs/artists/albums can be shared,
// but resolving a monthly winner must never borrow another month's summary.
function indexResources(bodies) {
  const included = new Map();
  let visited = 0;
  const register = (items, depth = 0) => {
    if (!Array.isArray(items) || depth > 6) return;
    for (const value of items) {
      if (++visited > 10000) return;
      if (!value || typeof value !== "object") continue;
      if (value.id && value.attributes) {
        const key = `${value.type}:${value.id}`,
          old = included.get(key);
        const merged = {
          ...old,
          ...value,
          attributes: { ...old?.attributes, ...value.attributes },
          relationships: { ...old?.relationships, ...value.relationships },
        };
        included.set(key, merged);
        included.set(value.id, merged);
      }
      for (const relation of Object.values(value.relationships || {}))
        register(relation.data, depth + 1);
      for (const view of Object.values(value.views || {}))
        register(view.data, depth + 1);
    }
  };
  for (const body of bodies.filter(Boolean)) {
    register(body.included);
    register(body.data);
  }
  return included;
}
export function normalizeReplay(fast) {
  const requests = fast?.api?.requests || [];
  const all = indexResources(
    requests
      .filter((request) => request.status === 200)
      .map((request) => request.body),
  );
  const catalogs = new Map(
    [...all].filter(
      ([key, value]) =>
        [
          "songs",
          "artists",
          "albums",
          "playlists",
          "stations",
          "genres",
        ].includes(value.type) && key === `${value.type}:${value.id}`,
    ),
  );
  const successful = (name) =>
    requests.find((request) => request.name === name && request.status === 200)
      ?.body;
  const annualBody = successful("year-summary");
  const annualIndex = indexResources([annualBody]);
  const rank = (item, kind, index) =>
    ranked(item, kind, index, annualIndex, catalogs);
  const annual = annualBody?.data?.find(
    (item) =>
      item.type === "music-summaries" &&
      Number(item.attributes?.year) === Number(fast.year),
  );
  if (!annual || number(annual.attributes?.listenTimeInMinutes) === null)
    throw new Error(
      "Apple did not return annual listening stats. Sign in to Apple Music and try connecting again.",
    );
  const a = annual.attributes;
  const list = (name, kind, request) => {
    const preferredBody = successful(request);
    const preferred = preferredBody?.data;
    const lookup = indexResources([annualBody, preferredBody]);
    const embedded = annual.views?.[name]?.data || [];
    const items = preferred?.length ? preferred : embedded;
    const byId = new Map(embedded.map((item) => [item.id, item]));
    return items.slice(0, 120).map((item, index) => {
      const base = byId.get(item.id);
      const merged = {
        ...base,
        ...item,
        attributes: { ...base?.attributes, ...item.attributes },
        relationships: { ...base?.relationships, ...item.relationships },
      };
      // Prefer the richest catalog relationship, not an id-only reference.
      if (!resource(item, kind).attributes && base?.relationships?.[kind])
        merged.relationships[kind] = base.relationships[kind];
      return ranked(merged, kind, index, lookup, catalogs);
    });
  };
  const seenMonths = new Set();
  const monthlyBody = successful("monthly-summaries");
  const months = (monthlyBody?.data || [])
    .filter((item) => {
      const attrs = item.attributes || {};
      if (
        item.type !== "music-summaries" ||
        attrs.period !== "month" ||
        Number(attrs.year) !== Number(fast.year) ||
        !Number.isInteger(attrs.month) ||
        attrs.month < 1 ||
        attrs.month > 12 ||
        seenMonths.has(attrs.month)
      )
        return false;
      seenMonths.add(attrs.month);
      return true;
    })
    .map((item) => {
      const attrs = item.attributes;
      const detailBody = successful(`month-${attrs.month}`);
      const detailed = detailBody?.data?.find(
        (entry) =>
          entry.type === "music-summaries" &&
          entry.attributes?.period === "month" &&
          Number(entry.attributes?.year) === Number(fast.year) &&
          entry.attributes?.month === attrs.month,
      );
      if (detailed)
        item = { ...item, views: { ...item.views, ...detailed.views } };
      const monthIndex = indexResources([
        monthlyBody,
        { data: [item] },
        ...(detailed ? [detailBody] : []),
      ]);
      const monthRank = (entry, kind, index) =>
        ranked(entry, kind, index, monthIndex, catalogs);
      const lists = {};
      const coverage = {};
      for (const [key, kind] of [
        ["songs", "song"],
        ["artists", "artist"],
        ["albums", "album"],
      ]) {
        const view = item.views?.[`top-${key}`];
        const relation = item.relationships?.[`top-${key}-abridged`];
        const items = view?.data?.length ? view.data : relation?.data || [];
        lists[key] = items
          .slice(0, 20)
          .map((entry, index) => monthRank(entry, kind, index));
        coverage[key] = {
          abridged: !view?.data?.length,
          hasMore: !!(view?.next || relation?.next),
        };
      }
      return {
        month: attrs.month,
        minutes: number(attrs.listenTimeInMinutes),
        songs: number(attrs.uniqueSongCount),
        artists: number(attrs.uniqueArtistCount),
        topArtist: lists.artists[0] || monthRank({}, "artist", 0),
        topSong: lists.songs[0] || monthRank({}, "song", 0),
        topAlbum: lists.albums[0] || monthRank({}, "album", 0),
        rankings: lists,
        rankingCoverage: coverage,
      };
    })
    .sort((x, y) => x.month - y.month);
  const streaks = (a.listeningStreaks || [])
    .filter(
      (streak) =>
        Number.isInteger(streak.lengthInDays) && streak.lengthInDays > 0,
    )
    .map((streak) => ({
      days: streak.lengthInDays,
      start: text(streak.startDate),
      end: text(streak.endDate),
    }))
    .sort((x, y) => y.days - x.days);
  return {
    schemaVersion: 1,
    year: Number(a.year),
    importedAt: new Date().toISOString(),
    demo: false,
    totals: {
      minutes: number(a.listenTimeInMinutes),
      songs: number(a.uniqueSongCount),
      artists: number(a.uniqueArtistCount),
      albums: number(a.uniqueAlbumCount),
      genres: number(a.uniqueGenreCount),
    },
    dailyAverage: number(a.dailyAverageListenTimeInMinutes),
    streak: streaks[0] || null,
    months,
    topSongs: list("top-songs", "song", "top-songs"),
    topArtists: list("top-artists", "artist", "top-artists"),
    topAlbums: list("top-albums", "album", "top-albums"),
    topGenres: (annual.views?.["top-genres"]?.data || [])
      .slice(0, 15)
      .map((item, index) => ({
        name: text(
          item.attributes?.genreName ||
            resource(item, "genre").attributes?.name,
        ),
        minutes: number(item.attributes?.listenTimeInMinutes),
        rank: index + 1,
      })),
    playlists: (annual.views?.["top-playlists"]?.data || [])
      .slice(0, 30)
      .map((item, index) => rank(item, "playlist", index)),
    // Preserve only explicit display fields. Do not infer fan ranks from ids,
    // milestone counts, undocumented numeric values, or completion progress.
    milestones: (successful("milestones")?.data || [])
      .slice(0, 100)
      .map((item) => ({
        id: text(item.id),
        type: text(item.type),
        title: text(item.attributes?.title || item.attributes?.name),
        description: text(item.attributes?.description),
        achievedAt: text(item.attributes?.achievedDate),
      })),
    coverage: {
      monthlyNext: !!successful("monthly-summaries")?.next,
      monthsReturned: months.length,
      note: "Apple Replay summaries, not a complete playback log. Artist and genre categories can overlap. Monthly and annual totals are preserved independently.",
    },
  };
}
export function validateReplay(value) {
  if (
    !value ||
    value.schemaVersion !== 1 ||
    !Number.isInteger(value.year) ||
    value.year < 2000 ||
    value.year > 2100 ||
    !Number.isFinite(value.totals?.minutes) ||
    value.totals.minutes < 0
  )
    throw new Error("This import is not a valid Apple Wrapped recap.");
  for (const key of [
    "months",
    "topSongs",
    "topArtists",
    "topAlbums",
    "topGenres",
    "playlists",
  ])
    if (!Array.isArray(value[key]) || value[key].length > 500)
      throw new Error("This import contains an invalid list.");
  return value;
}
export function deriveStories(data) {
  const months = data.months.filter((month) => Number.isFinite(month.minutes));
  const most = [...months].sort((a, b) => b.minutes - a.minutes)[0] || null;
  const least = [...months].sort((a, b) => a.minutes - b.minutes)[0] || null;
  const lastThree = months.slice(-3);
  const lastThreeMinutes = lastThree.reduce(
    (sum, month) => sum + month.minutes,
    0,
  );
  const shares =
    data.totals.minutes > 0
      ? Math.round((lastThreeMinutes / data.totals.minutes) * 100)
      : null;
  return {
    most,
    least,
    ratio:
      least?.minutes > 0
        ? Math.round((most.minutes / least.minutes) * 10) / 10
        : null,
    lastThree,
    lastThreeShare: shares,
    topSong:
      data.topSongs.find((song) => song.name && Number.isFinite(song.plays)) ||
      null,
    champions: new Set(
      months
        .map((month) => month.topArtist?.id || month.topArtist?.name)
        .filter(Boolean),
    ).size,
  };
}
