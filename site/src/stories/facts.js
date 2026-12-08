import { validateReplay } from "../../../extension/replay-model.js";
import { MONTHS, format } from "../slideshow/format.js";
import { extraStoryFacts } from "../insights/music.js";

export const STORY_VERSION = 7;
const text = (value) => {
  if (typeof value !== "string") return "";
  const clean = value.replace(/[\u0000-\u001f]/g, " ").trim();
  return clean.length <= 140 ? clean : "";
};
const count = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const key = (value) => text(value).normalize("NFKC").toLowerCase();
const same = (a, b) => !!key(a) && key(a) === key(b);
const names = (item) => ({
  id: text(item?.id),
  name: text(item?.name),
  artist: text(item?.artist),
  artwork:
    typeof item?.artwork === "string" && item.artwork.length <= 1200
      ? item.artwork
      : "",
});
const validDate = (value, year) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}/.test(value) &&
  Number(value.slice(0, 4)) === year &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value.slice(0, 10)
    ? value.slice(0, 10)
    : null;
const shortDate = (value) =>
  new Date(value + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const itemFact = (
  id,
  group,
  score,
  title,
  body,
  tokens,
  metrics,
  evidence,
  visual = {},
) => ({ id, group, score, title, body, tokens, metrics, evidence, visual });

// No raw responses, cookies, arbitrary properties, or full listening logs leave
// this boundary. Missing values stay missing; truncated lists are labeled.
export function buildStoryFacts(data) {
  validateReplay(data);
  const songs = data.topSongs
    .slice(0, 100)
    .filter((song) => song && text(song.name))
    .map((song) => ({
      ...names(song),
      plays: count(song.plays),
      peakMonth:
        Number.isInteger(song.peakMonth) &&
        song.peakMonth >= 1 &&
        song.peakMonth <= 12
          ? song.peakMonth
          : null,
      genres: Array.isArray(song.genres)
        ? song.genres.map(text).filter(Boolean).slice(0, 8)
        : [],
      composer: text(song.composer),
      releaseYear: /^\d{4}-\d{2}-\d{2}/.test(song.releaseDate || "")
        ? Number(song.releaseDate.slice(0, 4))
        : null,
      firstPlayed: validDate(song.firstPlayed, data.year),
      lastPlayed: validDate(song.lastPlayed, data.year),
    }));
  const seen = new Set();
  const months = data.months
    .filter(
      (month) =>
        month &&
        Number.isInteger(month.month) &&
        month.month >= 1 &&
        month.month <= 12 &&
        !seen.has(month.month) &&
        seen.add(month.month),
    )
    .map((month) => ({
      month: month.month,
      minutes: count(month.minutes),
      artists: count(month.artists),
      topArtist: names(month.topArtist),
      topSong: names(month.topSong),
    }))
    .sort((a, b) => a.month - b.month);
  const artists = data.topArtists
    .filter((artist) => artist && text(artist.name))
    .slice(0, 30)
    .map((artist) => ({ ...names(artist), minutes: count(artist.minutes) }));
  const candidates = [];
  const add = (...args) => candidates.push(itemFact(...args));
  const leaders = months.filter((month) => month.topArtist.name);
  if (leaders.length >= 3) {
    const eras = [];
    for (const month of leaders) {
      const previous = eras.at(-1);
      if (
        previous &&
        previous.end === month.month - 1 &&
        same(previous.artist.name, month.topArtist.name)
      )
        previous.end = month.month;
      else
        eras.push({
          start: month.month,
          end: month.month,
          artist: month.topArtist,
        });
    }
    const distinct = new Set(leaders.map((month) => key(month.topArtist.name)))
      .size;
    if (distinct >= 2)
      add(
        "eras",
        "monthly",
        92,
        "Your year had chapters.",
        "{headliners} artists led your monthly listening across {months} returned months.",
        { headliners: format(distinct), months: format(leaders.length) },
        [{ value: format(distinct), label: "different monthly favorites" }],
        [
          `${leaders.length} returned monthly artist winners; consecutive calendar months are grouped. Missing months break a chapter.`,
        ],
        {
          eras: [...eras]
            .sort((a, b) => b.end - b.start - (a.end - a.start))
            .slice(0, 6)
            .sort((a, b) => a.start - b.start),
          totalEras: eras.length,
        },
      );
    const reign = [...eras].sort(
      (a, b) => b.end - b.start - (a.end - a.start),
    )[0];
    if (reign.end - reign.start >= 2)
      add(
        "reign",
        "monthly",
        94,
        "{months} months at the top.",
        "{artist} led your listening for {months} consecutive months, from {start} to {end}.",
        {
          artist: reign.artist.name,
          months: format(reign.end - reign.start + 1),
          start: MONTHS[reign.start - 1],
          end: MONTHS[reign.end - 1],
        },
        [
          {
            value: format(reign.end - reign.start + 1),
            label: "consecutive monthly wins",
          },
        ],
        [
          `The same named artist is first in each returned calendar month from ${MONTHS[reign.start - 1]} through ${MONTHS[reign.end - 1]}.`,
        ],
        { artist: reign.artist },
      );
  }
  const monthlySongs = months.filter((month) => month.topSong.name);
  const annualWinner = songs[0];
  if (
    data.topSongs[0]?.rank === 1 &&
    annualWinner?.plays > 0 &&
    monthlySongs.length >= 6 &&
    !monthlySongs.some(
      (month) =>
        (annualWinner.id && month.topSong.id === annualWinner.id) ||
        (same(month.topSong.name, annualWinner.name) &&
          (!month.topSong.artist ||
            !annualWinner.artist ||
            same(month.topSong.artist, annualWinner.artist))),
    )
  )
    add(
      "annual-winner",
      "songs",
      96,
      "An annual winner. No monthly crowns.",
      "{song} topped your year, but wasn’t the top song in any of the {months} months Apple returned.",
      { song: annualWinner.name, months: format(monthlySongs.length) },
      [
        { value: format(annualWinner.plays), label: "annual plays" },
        {
          value: format(monthlySongs.length),
          label: "returned monthly song winners",
        },
      ],
      [
        "Compares the annual number-one song with each returned monthly number-one song, matching catalog IDs or exact normalized title and artist. A same-title match with missing artist metadata suppresses this story. Unreturned months are unknown. This does not infer monthly play counts or a discovery date.",
      ],
      { song: annualWinner, months: monthlySongs.map((month) => month.month) },
    );
  const ranked = songs
    .filter((song) => song.plays !== null)
    .sort((a, b) => b.plays - a.plays);
  if (ranked.length >= 2 && ranked[0].plays > 0) {
    const [first, second] = ranked,
      gap = first.plays - second.plays;
    const rest = ranked.slice(1, 5).reduce((sum, song) => sum + song.plays, 0);
    const landslide = ranked.length >= 5 && first.plays > rest;
    const title = landslide
      ? "One song outplayed the rest."
      : gap === 0
        ? "A tie at the top."
        : gap / first.plays <= 0.15
          ? "Just {gap} plays apart."
          : "A lead of {gap} plays.";
    const body = landslide
      ? "{song} had more plays than your next four favorites combined."
      : gap === 0
        ? "{song} and {runnerup} shared first place."
        : "{song} took first place. {runnerup} was your runner-up.";
    add(
      "showdown",
      "songs",
      landslide ? 99 : gap / first.plays <= 0.15 ? 93 : 72,
      title,
      body,
      { song: first.name, runnerup: second.name, gap: format(gap) },
      [
        { value: format(first.plays), label: "plays of your number one" },
        { value: format(second.plays), label: "plays of your runner-up" },
      ],
      [
        `${first.name}: ${first.plays} plays. ${second.name}: ${second.plays} plays. Counts are from the returned annual top-song list.`,
      ],
      { songs: ranked.slice(0, landslide ? 5 : 2) },
    );
  }
  if (
    ranked[0]?.artist &&
    artists[0] &&
    !same(ranked[0].artist, artists[0].name)
  )
    add(
      "song-artist",
      "contrast",
      76,
      "Two kinds of favorite.",
      "{song} was your most-played song in these rankings, but {artist} led your artist list.",
      { song: ranked[0].name, artist: artists[0].name },
      [],
      [
        "Compares the first annual artist with the highest play count in the returned song list. Collaborating artist credits are not split.",
      ],
      { song: ranked[0], artist: artists[0] },
    );
  if (artists[0]) {
    const tracks = songs.filter((song) => same(song.artist, artists[0].name));
    if (tracks.length >= 3)
      add(
        "deep-dive",
        "artist",
        78,
        "You went beyond one song.",
        "{artist} appears on {tracks} of the {returned} tracks in your returned favorites.",
        {
          artist: artists[0].name,
          tracks: format(tracks.length),
          returned: format(songs.length),
        },
        [
          {
            value: format(tracks.length),
            label: "tracks with the same artist credit",
          },
        ],
        [
          "Matches exact artist-credit names in the returned top-song list. This is not a count of every song you played.",
        ],
        { artist: artists[0], songs: tracks.slice(0, 4) },
      );
  }
  const variety = months
    .filter((month) => month.artists !== null)
    .sort((a, b) => b.artists - a.artists);
  if (
    variety.length >= 3 &&
    variety[0].artists > 0 &&
    variety[0].artists > variety.at(-1).artists * 1.2
  ) {
    const month = variety[0];
    add(
      "wide-month",
      "variety",
      68,
      "Your widest month.",
      "You listened to {artists} different artists in {month}.",
      { artists: format(month.artists), month: MONTHS[month.month - 1] },
      [
        {
          value: format(month.artists),
          label: "distinct artists in " + MONTHS[month.month - 1],
        },
      ],
      [
        "Highest unique-artist count among returned monthly summaries. These are not necessarily newly discovered artists.",
      ],
    );
  }
  const dated = songs.filter(
    (song) =>
      song.releaseYear >= 1900 &&
      song.releaseYear <= data.year &&
      song.plays > 0,
  );
  if (dated.length >= 5 && dated.length / songs.length >= 0.5) {
    const decades = new Map();
    for (const song of dated) {
      const decade = Math.floor(song.releaseYear / 10) * 10;
      decades.set(decade, (decades.get(decade) || 0) + song.plays);
    }
    const [decade, plays] = [...decades].sort((a, b) => b[1] - a[1])[0];
    add(
      "decade",
      "era",
      85,
      "{decade}s, on repeat.",
      "The {decade}s had the highest play count among your dated favorites.",
      { decade: String(decade) },
      [
        {
          value: String(decade) + "s",
          label: "largest play-weighted release decade",
        },
      ],
      [
        `Weighted by plays across ${dated.length} returned songs with dates (${songs.length} returned songs total). Catalog release dates may describe reissues, not original recordings.`,
      ],
      {
        decades: [...decades]
          .sort((a, b) => a[0] - b[0])
          .map(([name, value]) => ({ name: String(name) + "s", value })),
        plays,
      },
    );
  }
  const genreSongs = songs.filter((song) => song.genres.length > 0);
  if (genreSongs.length >= 6 && genreSongs.length / songs.length >= 0.6) {
    const tally = new Map();
    for (const song of genreSongs)
      for (const genre of new Set(song.genres.map(key)))
        if (genre !== "music") tally.set(genre, (tally.get(genre) || 0) + 1);
    const dominant = [...tally].sort((a, b) => b[1] - a[1])[0];
    if (dominant && dominant[1] >= genreSongs.length * 0.6) {
      const outlier = genreSongs.find(
        (song) =>
          !song.genres.some((genre) => key(genre) === dominant[0]) &&
          song.genres.some((genre) => key(genre) !== "music"),
      );
      if (outlier) {
        const genre = genreSongs
          .flatMap((song) => song.genres)
          .find((genre) => key(genre) === dominant[0]);
        add(
          "outlier",
          "connection",
          91,
          "A different sound in your favorites.",
          "{song} has a different catalog genre from the {genre} tag shared by most of your tagged favorites.",
          { song: outlier.name, genre },
          [],
          [
            `${dominant[1]} of ${genreSongs.length} tagged returned tracks include ${genre}. ${outlier.name} is tagged ${outlier.genres.filter((genre) => key(genre) !== "music").join(", ")}. Genre tags overlap and do not describe musical mood.`,
          ],
          { song: outlier, genre },
        );
      }
    }
  }
  const credits = new Map();
  for (const song of songs) {
    if (song.composer) {
      const identity = key(song.composer);
      if (!credits.has(identity)) credits.set(identity, []);
      credits.get(identity).push(song);
    }
  }
  const connected = [...credits.values()]
    .filter(
      (items) =>
        items.length >= 2 &&
        new Set(items.map((song) => key(song.artist))).size >= 2,
    )
    .sort((a, b) => b.length - a.length)[0];
  if (connected)
    add(
      "connection",
      "connection",
      96,
      "Different artists. Same credit.",
      "{songs} of your returned favorites share the composer credit {composer}.",
      { songs: format(connected.length), composer: connected[0].composer },
      [],
      [
        "Exact full composer-credit match across different named artist credits. Credits are not guessed or split into individual people.",
      ],
      { songs: connected.slice(0, 4) },
    );
  const top = ranked[0];
  if (
    top?.firstPlayed &&
    top.lastPlayed &&
    Date.parse(top.lastPlayed) - Date.parse(top.firstPlayed) >= 60 * 86400000 &&
    top.peakMonth &&
    top.peakMonth >= Number(top.firstPlayed.slice(5, 7)) &&
    top.peakMonth <= Number(top.lastPlayed.slice(5, 7))
  )
    add(
      "journey",
      "song-detail",
      83,
      "A favorite that stayed.",
      "{song} first appears in this year’s returned stats on {first}, was last recorded on {last}, and peaked in {peak}.",
      {
        song: top.name,
        first: shortDate(top.firstPlayed),
        last: shortDate(top.lastPlayed),
        peak: MONTHS[top.peakMonth - 1],
      },
      [],
      [
        "Uses firstPlayed, lastPlayed and peakMonth returned for this annual song summary. These dates do not prove your first-ever listen or continuous listening between dates.",
      ],
      { song: top },
    );
  return {
    version: STORY_VERSION,
    year: data.year,
    candidates: [...candidates, ...extraStoryFacts(data)],
    yearbook: months
      .filter((month) => month.topSong.name)
      .map((month) => ({ month: month.month, song: month.topSong })),
    scope: {
      months: months.length,
      songs: songs.length,
      partial: !!data.coverage?.monthlyNext,
    },
  };
}

// Only this small, allowlisted summary is sent to the AI service.
export function aiSummary(facts) {
  return {
    version: facts.version,
    year: facts.year,
    scope: facts.scope,
    stories: facts.candidates.map(
      ({ id, group, score, title, body, tokens, metrics, evidence }) => ({
        id,
        group,
        score,
        title,
        body,
        tokens,
        metrics,
        evidence,
      }),
    ),
  };
}
