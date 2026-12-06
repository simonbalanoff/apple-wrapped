import { validateReplay } from "../../extension/replay-model.js";

const text = (value) => (typeof value === "string" ? value.slice(0, 600) : "");
const number = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const item = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("This file contains an invalid music item.");
  return {
    ...Object.fromEntries(
      [
        "id",
        "name",
        "artist",
        "artwork",
        "firstPlayed",
        "lastPlayed",
        "releaseDate",
        "composer",
      ].map((key) => [key, text(value[key])]),
    ),
    ...Object.fromEntries(
      [
        "rank",
        "plays",
        "minutes",
        "peakMonth",
        "durationMs",
        "uniqueTracks",
        "listeningDays",
      ].map((key) => [key, number(value[key])]),
    ),
    genres: Array.isArray(value.genres)
      ? value.genres
          .filter((v) => typeof v === "string")
          .slice(0, 15)
          .map(text)
      : [],
  };
};
const items = (values) =>
  Array.isArray(values) ? values.slice(0, 120).map(item) : [];
// Portable files contain only display data. Arbitrary imported fields and Apple
// credentials cannot hitch a ride in a backup or a friend's comparison file.
export function portableReplay(input) {
  validateReplay(input);
  const months = input.months.map((month) => {
    if (
      !month ||
      !Number.isInteger(month.month) ||
      month.month < 1 ||
      month.month > 12
    )
      throw Error("This file contains an invalid month.");
    return {
      month: month.month,
      minutes: number(month.minutes),
      songs: number(month.songs),
      artists: number(month.artists),
      topArtist: item(month.topArtist || {}),
      topSong: item(month.topSong || {}),
      topAlbum: item(month.topAlbum || {}),
      rankings: Object.fromEntries(
        ["songs", "artists", "albums"].map((key) => [
          key,
          items(month.rankings?.[key]),
        ]),
      ),
      rankingCoverage: Object.fromEntries(
        ["songs", "artists", "albums"].map((key) => [
          key,
          {
            abridged: month.rankingCoverage?.[key]?.abridged !== false,
            hasMore: month.rankingCoverage?.[key]?.hasMore === true,
          },
        ]),
      ),
    };
  });
  if (new Set(months.map((m) => m.month)).size !== months.length)
    throw Error("This file contains duplicate months.");
  return {
    schemaVersion: 1,
    year: input.year,
    demo: input.demo === true,
    importedAt: text(input.importedAt),
    totals: Object.fromEntries(
      ["minutes", "songs", "artists", "albums", "genres"].map((key) => [
        key,
        number(input.totals[key]),
      ]),
    ),
    dailyAverage: number(input.dailyAverage),
    streak:
      input.streak && number(input.streak.days) !== null
        ? {
            days: number(input.streak.days),
            start: text(input.streak.start),
            end: text(input.streak.end),
          }
        : null,
    months,
    topSongs: items(input.topSongs),
    topArtists: items(input.topArtists),
    topAlbums: items(input.topAlbums),
    topGenres: items(input.topGenres),
    playlists: items(input.playlists),
    milestones: Array.isArray(input.milestones)
      ? input.milestones
          .slice(0, 100)
          .map((m) => ({
            id: text(m?.id),
            title: text(m?.title),
            description: text(m?.description),
            achievedAt: text(m?.achievedAt),
          }))
      : [],
    coverage: {
      monthlyNext: input.coverage?.monthlyNext === true,
      monthsReturned: months.length,
      note: "Apple Replay summaries. Missing items and months are not zero listening.",
    },
  };
}
export async function readReplayFile(file) {
  if (!file || file.size > 1500000)
    throw Error("Choose an Apple Wrapped JSON file smaller than 1.5 MB.");
  let value;
  try {
    value = JSON.parse(await file.text());
  } catch {
    throw Error("Choose a valid Apple Wrapped JSON file.");
  }
  return portableReplay(value);
}
export function downloadFile(content, type, filename) {
  const blob = new Blob([content], { type }),
    url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export function exportReplay(data) {
  downloadFile(
    JSON.stringify(portableReplay(data), null, 2),
    "application/json",
    `apple-wrapped-${data.year}${data.demo ? "-sample" : ""}.json`,
  );
}
export function mergeYear(history, data) {
  if (data.demo) return history;
  return [
    ...history.filter((year) => year.year !== data.year),
    portableReplay(data),
  ]
    .sort((a, b) => b.year - a.year)
    .slice(0, 12);
}
