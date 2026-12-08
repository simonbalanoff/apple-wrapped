import { MONTHS, format } from "../slideshow/format.js";

export const identityKey = (value) =>
  typeof value === "string" ? value.normalize("NFKC").trim().toLowerCase() : "";
export const hasCount = (value) => Number.isFinite(value) && value >= 0;
export function summaryDate(value, year) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value) ||
    Number(value.slice(0, 4)) !== year
  )
    return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) &&
    new Date(parsed).toISOString().slice(0, 10) === value.slice(0, 10)
    ? value
    : null;
}
const named = (items) =>
  (items || []).filter(
    (item) => item && typeof item.name === "string" && item.name.trim(),
  );
const sameName = (a, b) =>
  !!identityKey(a) && identityKey(a) === identityKey(b);
const metric = (value, label) => ({ value: format(value), label });
const monthly = (data) =>
  [...data.months]
    .filter((m) => Number.isInteger(m?.month) && m.month >= 1 && m.month <= 12)
    .sort((a, b) => a.month - b.month);

export function artistCards(data) {
  return named(data.topArtists)
    .slice(0, 5)
    .map((artist) => {
      const tracks = named(data.topSongs).filter((song) =>
        sameName(song.artist, artist.name),
      );
      const withPlays = tracks
        .filter((song) => hasCount(song.plays))
        .sort((a, b) => b.plays - a.plays);
      const wins = monthly(data).filter((month) =>
        sameName(month.topArtist?.name, artist.name),
      );
      const share =
        artist.minutes > 0 && data.totals.minutes >= artist.minutes
          ? (artist.minutes / data.totals.minutes) * 100
          : null;
      return {
        artist,
        tracks,
        favorite: withPlays[0] || tracks[0] || null,
        wins,
        share,
        uniqueTracks: hasCount(artist.uniqueTracks)
          ? artist.uniqueTracks
          : null,
      };
    });
}

const categories = {
  songs: "topSongs",
  artists: "topArtists",
  albums: "topAlbums",
  playlists: "playlists",
  genres: "topGenres",
};
export function receipt(data, category, month = null) {
  if (!categories[category]) return { items: [], note: "Choose a category." };
  if (month === null)
    return {
      items: named(data[categories[category]]).slice(0, 20),
      note: "Apple’s annual ranking · up to 20 returned items.",
    };
  const summary = data.months.find((m) => m.month === month);
  if (!summary)
    return {
      items: [],
      note: "Apple did not return a summary for this month.",
    };
  const winners = {
    songs: "topSong",
    artists: "topArtist",
    albums: "topAlbum",
  };
  const rows = summary.rankings?.[category];
  const items = named(
    rows?.length ? rows : winners[category] ? [summary[winners[category]]] : [],
  ).slice(0, 20);
  const partial =
    summary.rankingCoverage?.[category]?.abridged !== false ||
    summary.rankingCoverage?.[category]?.hasMore;
  return {
    items,
    note: items.length
      ? `${partial ? "Partial monthly ranking" : "Returned monthly ranking"} · ${items.length} ${items.length === 1 ? "item" : "items"}. Missing items do not mean zero plays.`
      : "No monthly ranking was returned for this category.",
  };
}

const datedFavorites = (data) =>
  named(data.topSongs)
    .slice(0, 100)
    .filter(
      (s) =>
        /^\d{4}-\d{2}-\d{2}/.test(s.releaseDate || "") &&
        Number(s.releaseDate.slice(0, 4)) >= 1900 &&
        Number(s.releaseDate.slice(0, 4)) <= data.year &&
        s.plays > 0,
    );
export function releaseProfile(data) {
  const songs = named(data.topSongs).slice(0, 100);
  const dated = datedFavorites(data);
  if (dated.length < 5 || dated.length / songs.length < 0.5) return null;
  const plays = dated.reduce((n, s) => n + s.plays, 0);
  const meanYear =
    dated.reduce((n, s) => n + Number(s.releaseDate.slice(0, 4)) * s.plays, 0) /
    plays;
  return {
    age: Math.round(data.year - meanYear),
    dated: dated.length,
    returned: songs.length,
    oldest: [...dated].sort((a, b) =>
      a.releaseDate.localeCompare(b.releaseDate),
    )[0],
    newest: [...dated].sort((a, b) =>
      b.releaseDate.localeCompare(a.releaseDate),
    )[0],
  };
}

export function listeningIdentity(data) {
  const leaders = monthly(data).filter((m) => m.topArtist?.name);
  if (leaders.length < 4 || named(data.topArtists).length < 2) return null;
  const wins = new Map();
  for (const m of leaders) {
    const key = identityKey(m.topArtist.name);
    wins.set(key, (wins.get(key) || 0) + 1);
  }
  const maxWins = Math.max(...wins.values());
  const cards = artistCards(data),
    favorite = cards[0];
  let id, title, body;
  if (maxWins >= leaders.length * 0.65) {
    [id, title, body] = [
      "loyalist",
      "The long-term favorite",
      "One artist held the top spot through most of your returned months.",
    ];
  } else if (favorite?.share >= 20) {
    [id, title, body] = [
      "anchor",
      "The home base",
      "You moved between monthly favorites, with a big share of your year spent on one artist.",
    ];
  } else if (wins.size / leaders.length >= 0.75) {
    [id, title, body] = [
      "rotator",
      "The changing soundtrack",
      "Your monthly number one changed almost every time.",
    ];
  } else if (favorite?.tracks.length >= 5) {
    [id, title, body] = [
      "deep-cut",
      "The album-side listener",
      "Your favorite artist has several tracks in your returned favorites. You went beyond one song.",
    ];
  } else if ((releaseProfile(data)?.age || 0) >= 15) {
    [id, title, body] = [
      "time-traveler",
      "The time traveler",
      "Older releases earned a lot of repeat plays among your dated favorites.",
    ];
  } else {
    [id, title, body] = [
      "returner",
      "The familiar faces",
      "A few artists took turns leading your months.",
    ];
  }
  return {
    id,
    title,
    body,
    leaders: leaders.length,
    distinct: wins.size,
    maxWins,
    evidence:
      "An Apple Wrapped interpretation, not a psychological profile. Rules, in order: one artist wins ≥65% of returned months; top artist has ≥20% of annual minutes; distinct winners / returned months ≥75%; ≥5 top-artist tracks in returned songs; play-weighted release age ≥15 years; otherwise rotating familiar favorites. Requires four monthly winners.",
  };
}

function uniqueItems(items, kind) {
  const map = new Map();
  for (const item of named(items).slice(0, 20)) {
    // Catalog ids are preferred for songs/albums; artist names also survive
    // region-specific ids. Exact credits prevent guessing collaboration splits.
    const key =
      kind === "artists"
        ? identityKey(item.name)
        : item.id
          ? `id:${item.id}`
          : `name:${identityKey(item.name)}|${identityKey(item.artist)}`;
    if (!map.has(key)) map.set(key, item);
  }
  return map;
}
export function compareRankings(first, second, kind = "artists") {
  const field = categories[kind];
  const a = uniqueItems(first[field], kind),
    b = uniqueItems(second[field], kind);
  const shared = [...a].filter(([key]) => b.has(key)).map(([, item]) => item);
  const onlyFirst = [...a]
    .filter(([key]) => !b.has(key))
    .map(([, item]) => item);
  const onlySecond = [...b]
    .filter(([key]) => !a.has(key))
    .map(([, item]) => item);
  const union = a.size + b.size - shared.length;
  return {
    shared,
    onlyFirst,
    onlySecond,
    firstCount: a.size,
    secondCount: b.size,
    overlap: union ? Math.round((shared.length / union) * 100) : null,
  };
}
export function previousYear(data, history = []) {
  return (
    history.find(
      (year) => year.year === data.year - 1 && year.demo === data.demo,
    ) || null
  );
}
export function compareYears(data, older) {
  if (!older || older.year >= data.year || older.demo !== data.demo)
    return null;
  const artists = compareRankings(data, older, "artists");
  const songs = compareRankings(data, older, "songs");
  const currentRelease = releaseProfile(data),
    previousRelease = releaseProfile(older);
  return {
    artists,
    songs,
    olderYear: older.year,
    minutesDifference: data.totals.minutes - older.totals.minutes,
    releaseAgeChange:
      currentRelease && previousRelease
        ? currentRelease.age - previousRelease.age
        : null,
    currentMonths: data.months.length,
    previousMonths: older.months.length,
  };
}

export function extraStoryFacts(data) {
  const facts = [];
  const add = (
    id,
    group,
    score,
    title,
    body,
    tokens,
    metrics,
    evidence,
    visual = {},
  ) =>
    facts.push({
      id,
      group,
      score,
      title,
      body,
      tokens,
      metrics,
      evidence,
      visual,
    });
  const favorite = artistCards(data)[0];
  if (favorite?.share !== null && favorite?.share >= 5)
    add(
      "artist-share",
      "devotion",
      89,
      "{share} of your minutes. One artist.",
      "{share} of your listening time went to {artist}.",
      { artist: favorite.artist.name, share: `${favorite.share.toFixed(1)}%` },
      [
        metric(favorite.artist.minutes, "minutes with this artist"),
        {
          value: `${favorite.share.toFixed(1)}%`,
          label: "of your annual listening minutes",
        },
      ],
      [
        "Artist minutes divided by annual listening minutes. Only shown when the artist total is no greater than the annual total. Artist categories can overlap; these shares are not a pie chart.",
      ],
      { artist: favorite.artist },
    );
  const release = releaseProfile(data);
  if (release)
    add(
      "release-age",
      "era",
      88,
      "Your favorites averaged {age} years.",
      "Your dated favorites averaged {age} years old, weighted by plays.",
      { age: format(release.age) },
      [metric(release.age, "years · average catalog release age")],
      [
        `Uses ${release.dated} dated, positive-play tracks out of ${release.returned} returned favorites. Weighted by annual plays, using release years. Reissues can have newer catalog dates. This is the age of the music, not your age.`,
      ],
      { songs: [release.oldest, release.newest] },
    );
  const leaders = monthly(data).filter((m) => m.topArtist?.name);
  let comeback;
  for (let i = 2; i < leaders.length; i++) {
    const now = leaders[i];
    const before = leaders
      .slice(0, i - 1)
      .findLast((m) => sameName(m.topArtist.name, now.topArtist.name));
    if (!before) continue;
    const interval = leaders.filter(
      (m) => m.month >= before.month && m.month <= now.month,
    );
    if (
      interval.length === now.month - before.month + 1 &&
      !sameName(leaders[i - 1].topArtist.name, now.topArtist.name)
    )
      comeback = { before, now };
  }
  if (comeback)
    add(
      "comeback",
      "monthly",
      95,
      "Back at number one.",
      "{artist} led {first}, then returned to the top in {last}.",
      {
        artist: comeback.now.topArtist.name,
        first: MONTHS[comeback.before.month - 1],
        last: MONTHS[comeback.now.month - 1],
      },
      [],
      [
        "Uses monthly number-one artists only. Every month between the two wins must be present. Returning to number one does not mean you stopped listening in between.",
      ],
      { artist: comeback.now.topArtist },
    );
  const months = monthly(data).filter((m) => hasCount(m.minutes));
  let jump;
  for (let i = 1; i < months.length; i++) {
    const a = months[i - 1],
      b = months[i];
    if (
      b.month === a.month + 1 &&
      a.minutes > 0 &&
      b.minutes >= a.minutes * 1.5 &&
      (!jump || b.minutes / a.minutes > jump.ratio)
    )
      jump = { a, b, ratio: b.minutes / a.minutes };
  }
  if (jump)
    add(
      "volume-jump",
      "momentum",
      82,
      "{ratio} the music in {month}.",
      "You listened {ratio} as much in {month} as in {previous}.",
      {
        ratio: `${jump.ratio.toFixed(1)}×`,
        month: MONTHS[jump.b.month - 1],
        previous: MONTHS[jump.a.month - 1],
      },
      [
        metric(jump.a.minutes, MONTHS[jump.a.month - 1] + " minutes"),
        metric(jump.b.minutes, MONTHS[jump.b.month - 1] + " minutes"),
      ],
      [
        "Largest increase between consecutive returned calendar months, requiring at least 50% growth. This compares reported month totals, not daily rates; the latest month may still be in progress.",
      ],
    );
  const identity = listeningIdentity(data);
  if (identity) {
    const profile = releaseProfile(data);
    const tracks = favorite?.tracks || [];
    const identityMetrics =
      identity.id === "time-traveler" && profile
        ? [
            metric(profile.age, "years · average release age"),
            metric(profile.dated, "dated favorites"),
          ]
        : identity.id === "deep-cut"
          ? [metric(tracks.length, "returned tracks by your top artist")]
          : identity.id === "anchor" && favorite?.share !== null
            ? [
                {
                  value: `${favorite.share.toFixed(1)}%`,
                  label: "of your minutes with your top artist",
                },
              ]
            : [
                metric(identity.distinct, "different monthly headliners"),
                metric(identity.leaders, "returned monthly winners"),
              ];
    const identitySongs =
      identity.id === "time-traveler"
        ? datedFavorites(data)
            .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
            .slice(0, 3)
        : identity.id === "deep-cut"
          ? tracks.slice(0, 3)
          : [];
    add(
      "identity",
      "identity",
      86,
      identity.title,
      "{description}",
      { description: identity.body },
      identityMetrics,
      [identity.evidence],
      { identity: identity.id, songs: identitySongs },
    );
  }
  if (Number.isSafeInteger(data.streak?.days) && data.streak.days >= 1)
    add(
      "streak-story",
      "routine",
      80,
      "{days} {unit} of music in a row.",
      "Your longest reported listening streak lasted {days} {unit}.",
      {
        days: format(data.streak.days),
        unit: data.streak.days === 1 ? "day" : "days",
      },
      [metric(data.streak.days, "days in your longest reported streak")],
      [
        "Uses Apple’s longest returned annual listening streak. No listening hours or daily behavior are inferred.",
      ],
      { streak: { days: data.streak.days } },
    );
  return facts;
}
