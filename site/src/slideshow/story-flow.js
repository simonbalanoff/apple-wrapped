import { groupBackgroundChapters } from "../visuals/background-scenes.js";
const FAVORITES = new Set(["song", "artists", "albums", "genres", "playlists"]);
const CONNECTIONS = {
  artists: "The people behind your soundtrack.",
  albums: "The records you kept close.",
  genres: "The sounds that ran through your year.",
  playlists: "The playlists that kept it going.",
  "annual-winner": "The rankings had a surprise.",
  thread: "Follow the favorites through your year.",
  showdown: "A closer look at your top songs.",
  "artist-share": "Beyond a place in the rankings.",
  "deep-dive": "You went beyond the biggest song.",
  comeback: "A favorite found their way back.",
  reign: "Some favorites stayed at the top.",
  identity: "A pattern in your favorites.",
  yearbook: "The favorites that marked each month.",
};

// Sequence copy belongs here, rather than in individual page components. Missing
// categories simply disappear; transitions never refer to an unavailable page.
export function connectStory(slides, year) {
  const ordered = groupBackgroundChapters(slides);
  const hasFavorites = ordered.some((slide) => FAVORITES.has(slide.id));
  return ordered.map((slide, index) => ({
    ...slide,
    chapter: ["opening", "minutes", "thread"].includes(slide.id)
      ? "Your year"
      : FAVORITES.has(slide.id)
        ? "Your favorites"
        : ["yearbook", "lineup"].includes(slide.id)
          ? "Your collection"
          : hasFavorites
            ? "Behind the rankings"
            : "Your listening",
    leadIn:
      slide.id === "song" && ordered[index - 1]?.id === "minutes"
        ? "Here’s what filled those minutes."
        : slide.id === "lineup"
          ? `Your ${year}, connected.`
          : CONNECTIONS[slide.id],
    nextLabel: ordered[index + 1]?.label,
  }));
}
