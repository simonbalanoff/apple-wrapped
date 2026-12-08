// One visual system, with neighboring hues and a few deliberate compositions.
const INDIGO = new Set([
  "artist-cards",
  "artist-share",
  "deep-dive",
  "reign",
  "comeback",
  "time-machine",
  "friend-compare",
]);
const BERRY = new Set([
  "showdown",
  "song",
  "song-artist",
  "outlier",
  "journey",
  "song-journeys",
  "connection",
]);
const QUIET = new Set([
  "thread",
  "song",
  "artists",
  "albums",
  "genres",
  "playlists",
  "receipts",
  "album-crate",
  "yearbook",
  "time-machine",
  "release-age",
  "decade",
]);
export function presentationFor(id) {
  return {
    surface: "color",
    palette: ["song", "artists", "albums", "genres", "playlists"].includes(id)
      ? "violet"
      : INDIGO.has(id)
        ? "indigo"
        : BERRY.has(id)
          ? "berry"
          : "violet",
    atmosphere: QUIET.has(id)
      ? "quiet"
      : id === "minutes"
        ? "pulse"
        : id === "identity"
          ? "sculpture"
          : id === "showdown"
            ? "split"
            : id === "streak-story"
              ? "grid"
              : null,
  };
}
