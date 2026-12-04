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
  { id: "opening", label: "Your year", theme: "lime", component: Opening },
  {
    id: "minutes",
    label: "Listening time",
    theme: "purple",
    component: Minutes,
  },
  {
    id: "song",
    label: "Your top song",
    theme: "coral",
    component: TopSong,
    when: ({ stories }) => !!stories.topSong,
  },
  {
    id: "artists",
    label: "Your artists",
    theme: "ink",
    component: Artists,
    when: ({ data }) => data.topArtists.some((item) => item.name),
  },
  {
    id: "chapters",
    label: "Your months",
    theme: "blue",
    component: Chapters,
    when: ({ stories }) => !!stories.most,
  },
  {
    id: "streak",
    label: "Your streak",
    theme: "pink",
    component: Streak,
    when: ({ data }) =>
      Number.isFinite(data.streak?.days) && data.streak.days > 0,
  },
  {
    id: "mystery",
    label: "Music mystery",
    theme: "coral",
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
  { id: "lineup", label: "Your lineup", theme: "lime", component: Lineup },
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
