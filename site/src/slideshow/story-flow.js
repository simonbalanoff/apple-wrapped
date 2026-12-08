import { groupBackgroundChapters } from "../visuals/background-scenes.js";
const FAVORITES = new Set(["song", "artists", "albums", "genres", "playlists"]);
const CONNECTIONS = {
  artists: "The artists you kept coming back to.",
  albums: "Some records stayed with you.",
  genres: "The sounds that ran through your year.",
  playlists: "And the playlists that went with you.",
  "annual-winner": "The rankings had a surprise.",
  thread: "Follow the favorites through your year.",
  showdown: "A closer look at your top songs.",
  "artist-share": "Beyond a place in the rankings.",
  "deep-dive": "You went beyond the biggest song.",
  comeback: "A favorite found their way back.",
  reign: "Some favorites stayed at the top.",
  identity: "A pattern in your favorites.",
  yearbook: "The year, one song at a time.",
};

// Sequence copy belongs here, rather than in individual page components. Missing
// categories simply disappear; transitions never refer to an unavailable page.
export function connectStory(slides, year) {
  const ordered = groupBackgroundChapters(slides);
  return ordered.map((slide, index) => ({
    ...slide,
    chapter: ["opening", "minutes", "thread"].includes(slide.id)
      ? "Your year"
      : FAVORITES.has(slide.id)
        ? "Your favorites"
        : ["yearbook", "lineup"].includes(slide.id)
          ? "The whole year"
          : "Behind the rankings",
    leadIn:
      slide.id === "song" && ordered[index - 1]?.id === "minutes"
        ? "Here’s what filled those minutes."
        : slide.id === "lineup"
          ? `And that was your ${year}.`
          : CONNECTIONS[slide.id],
    nextLabel: ordered[index + 1]?.label,
  }));
}
