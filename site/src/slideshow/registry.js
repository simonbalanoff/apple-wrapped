import { validateReplay } from "../../../extension/replay-model.js";
import { buildStoryFacts } from "../stories/facts.js";
import { fallbackPlan, validatePlan } from "../stories/plan.js";
import Highlight from "./slides/Highlight.jsx";
import Yearbook from "./slides/Yearbook.jsx";
import Opening from "./slides/Opening.jsx";
import ListeningThread from "./slides/ListeningThread.jsx";
import { buildListeningThread } from "../insights/listening-thread.js";
import Minutes from "./slides/Minutes.jsx";
import Chapters from "./slides/Chapters.jsx";
import Lineup from "./slides/Lineup.jsx";
import Rankings from "./slides/Rankings.jsx";
import { connectStory } from "./story-flow.js";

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
  ...[
    ["song", "songs", "Your top songs", "topSongs"],
    ["artists", "artists", "Your top artists", "topArtists"],
    ["albums", "albums", "Your top albums", "topAlbums"],
    ["genres", "genres", "Your top genres", "topGenres"],
    ["playlists", "playlists", "Your top playlists", "playlists"],
  ].map(([id, category, label, field]) => ({
    id,
    category,
    label,
    theme: "lavender",
    component: Rankings,
    when: ({ data }) => data[field].some((item) => item?.name),
  })),
  {
    id: "chapters",
    label: "Your months",
    theme: "ocean",
    component: Chapters,
    when: ({ stories }) => !!stories.most,
  },
  ...[
    ["eras", "Your musical eras", "lavender"],
    ["reign", "A lasting favorite", "blush"],
    ["showdown", "The top-song race", "rose"],
    ["annual-winner", "The annual winner", "rose"],
    ["song-artist", "Two different favorites", "dusk"],
    ["deep-dive", "More than one song", "dusk"],
    ["wide-month", "Your widest month", "ocean"],
    ["decade", "Your release decade", "lavender"],
    ["outlier", "A different sound", "rose"],
    ["connection", "An unexpected connection", "blush"],
    ["journey", "One song through the year", "rose"],
    ["artist-share", "Your artist’s share", "dusk"],
    ["release-age", "The age of your favorites", "lavender"],
    ["comeback", "A returning favorite", "blush"],
    ["volume-jump", "A change of pace", "ocean"],
    ["identity", "Your listening style", "lavender"],
    ["streak-story", "Your listening streak", "blush"],
  ].map(([id, label, theme]) => ({
    id,
    label,
    theme,
    component: Highlight,
    highlight: true,
  })),
  {
    id: "yearbook",
    label: "Your year in songs",
    theme: "ocean",
    component: Yearbook,
    when: ({ facts }) => facts.yearbook.length >= 3,
  },
  {
    id: "thread",
    label: "Your listening thread",
    theme: "dusk",
    component: ListeningThread,
    when: ({ data }) => buildListeningThread(data).eligible,
  },
  { id: "lineup", label: "Your lineup", theme: "dawn", component: Lineup },
];
export function getAvailableSlides(context) {
  const facts = context.facts || buildStoryFacts(context.data);
  return SLIDES.filter((slide) =>
    slide.highlight
      ? facts.candidates.some((fact) => fact.id === slide.id)
      : !slide.when || slide.when({ ...context, facts }),
  );
}
export function getSlides(context) {
  const facts = buildStoryFacts(context.data);
  const plan = validatePlan(context.plan, facts) || fallbackPlan(facts);
  const available = new Map(
    getAvailableSlides({ ...context, facts }).map((slide) => [slide.id, slide]),
  );
  const factById = new Map(facts.candidates.map((fact) => [fact.id, fact]));
  const highlights = plan.stories.map((copy) => ({
    ...available.get(copy.id),
    fact: factById.get(copy.id),
    copy,
    generationSource: plan.source,
  }));
  const take = (id) => {
    const index = highlights.findIndex((slide) => slide.id === id);
    return index < 0 ? [] : highlights.splice(index, 1);
  };
  const requested = ["decade", "streak-story"].flatMap((id) => {
    const selected = take(id);
    if (selected.length) return selected;
    const fact = factById.get(id);
    return fact && available.has(id)
      ? [{ ...available.get(id), fact, copy: fact, generationSource: "local" }]
      : [];
  });
  const requestedGroups = new Set(requested.map((slide) => slide.fact.group));
  for (let i = highlights.length - 1; i >= 0; i--) {
    if (requestedGroups.has(highlights[i].fact.group)) highlights.splice(i, 1);
  }
  const favorites = ["song", "artists", "albums", "genres", "playlists"]
    .filter((id) => available.has(id))
    .map((id) => available.get(id));
  const songHighlights = [...take("showdown"), ...take("annual-winner")];
  const artistHighlights = ["artist-share", "deep-dive", "song-artist"].flatMap(
    take,
  );
  const monthly = [
    "eras",
    "reign",
    "comeback",
    "volume-jump",
    "wide-month",
    "streak-story",
  ].flatMap(take);
  const identity = take("identity");
  return connectStory(
    [
      available.get("opening"),
      ...(available.has("thread") ? [available.get("thread")] : []),
      available.get("minutes"),
      ...favorites,
      ...requested,
      ...songHighlights,
      ...artistHighlights,
      ...monthly,
      ...highlights,
      ...identity,
      ...(!plan.stories.length && available.has("chapters")
        ? [available.get("chapters")]
        : []),
      ...["yearbook", "lineup"]
        .filter((id) => available.has(id))
        .map((id) => available.get(id)),
    ],
    context.data.year,
  );
}

export function canViewReplay(data) {
  try {
    validateReplay(data);
    return true;
  } catch {
    return false;
  }
}
