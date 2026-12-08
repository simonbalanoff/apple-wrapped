import { sceneAppearance } from "../visuals/background-scenes.js";

// Each background chapter shares a color family, including optional pages.
const CHAPTER_PALETTES = { 0: "violet", 2: "blue", 1: "teal", 3: "violet" };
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
    palette: CHAPTER_PALETTES[sceneAppearance(id).form],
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
