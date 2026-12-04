import { validateReplay } from "../../../extension/replay-model.js";
import Opening from "./slides/Opening.jsx";
import Minutes from "./slides/Minutes.jsx";
import TopSong from "./slides/TopSong.jsx";
import Artists from "./slides/Artists.jsx";
import Chapters from "./slides/Chapters.jsx";
import Streak from "./slides/Streak.jsx";
import Mystery from "./slides/Mystery.jsx";
import Lineup from "./slides/Lineup.jsx";

// Add a component here to add a page. Data-dependent pages declare their own gate.
// Every component receives {data, stories, notify}; navigation stays in StoryPlayer.
export const SLIDES = [
  { id: "opening", label: "Your year", theme: "dawn", component: Opening },
  {
    id: "minutes",
    label: "Listening time",
    theme: "lavender",
    component: Minutes,
  },
  {
    id: "song",
    label: "Your top song",
    theme: "rose",
    component: TopSong,
    when: ({ stories }) => !!stories.topSong,
  },
  {
    id: "artists",
    label: "Your artists",
    theme: "dusk",
    component: Artists,
    when: ({ data }) => data.topArtists.some((item) => item.name),
  },
  {
    id: "chapters",
    label: "Your months",
    theme: "ocean",
    component: Chapters,
    when: ({ stories }) => !!stories.most,
  },
  {
    id: "streak",
    label: "Your streak",
    theme: "blush",
    component: Streak,
    when: ({ data }) =>
      Number.isFinite(data.streak?.days) && data.streak.days > 0,
  },
  {
    id: "mystery",
    label: "Music mystery",
    theme: "rose",
    component: Mystery,
    interactive: true,
    when: ({ data }) =>
      new Set(
        data.topSongs
          .filter(
            (song) => song.name && song.artist && Number.isFinite(song.plays),
          )
          .map((song) => `${song.name}|${song.artist}`),
      ).size >= 4,
  },
  { id: "lineup", label: "Your lineup", theme: "dawn", component: Lineup },
];
export const getSlides = (context) =>
  SLIDES.filter((slide) => !slide.when || slide.when(context));
export function canViewReplay(data) {
  try {
    validateReplay(data);
    return true;
  } catch {
    return false;
  }
}
