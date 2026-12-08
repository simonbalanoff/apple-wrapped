import { validateReplay } from "../../../extension/replay-model.js";
import { buildStoryFacts } from "../stories/facts.js";
import { fallbackPlan, validatePlan } from "../stories/plan.js";
import Highlight from "./slides/Highlight.jsx";
import Yearbook from "./slides/Yearbook.jsx";
import Opening from "./slides/Opening.jsx";
import Minutes from "./slides/Minutes.jsx";
import Chapters from "./slides/Chapters.jsx";
import Streak from "./slides/Streak.jsx";
import Mystery from "./slides/Mystery.jsx";
import Lineup from "./slides/Lineup.jsx";
import ArtistCards from "./slides/ArtistCards.jsx";
import Receipts from "./slides/Receipts.jsx";
import AlbumCrate from "./slides/AlbumCrate.jsx";
import SongJourney from "./slides/SongJourney.jsx";
import TimeMachine from "./slides/TimeMachine.jsx";
import FriendCompare from "./slides/FriendCompare.jsx";
import Milestones from "./slides/Milestones.jsx";
import Rankings from "./slides/Rankings.jsx";
import { DEMO_HISTORY } from "../demo.js";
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
  ...[
    ["eras", "Your musical eras", "lavender"],
    ["reign", "A lasting favorite", "blush"],
    ["showdown", "The top-song race", "rose"],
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
    id: "artist-cards",
    label: "Your artist cards",
    theme: "dusk",
    component: ArtistCards,
    interactive: true,
    when: ({ data }) => data.topArtists.some((a) => a.name),
  },
  {
    id: "album-crate",
    label: "Your album crate",
    theme: "blush",
    component: AlbumCrate,
    interactive: true,
    when: ({ data }) => data.topAlbums.some((a) => a.name),
  },
  {
    id: "song-journeys",
    label: "Your song journeys",
    theme: "rose",
    component: SongJourney,
    interactive: true,
    when: ({ data }) => data.topSongs.some((s) => s.name),
  },
  {
    id: "receipts",
    label: "Your listening receipts",
    theme: "ocean",
    component: Receipts,
    interactive: true,
    when: ({ data }) =>
      ["topSongs", "topArtists", "topAlbums", "topGenres", "playlists"].some(
        (key) => data[key].some((item) => item.name),
      ),
  },
  {
    id: "time-machine",
    label: "Your time machine",
    theme: "lavender",
    component: TimeMachine,
    interactive: true,
    when: ({ data, history = [] }) =>
      history.some((year) => year.year < data.year && year.demo === data.demo),
  },
  {
    id: "friend-compare",
    label: "You and a friend",
    theme: "dusk",
    component: FriendCompare,
    interactive: true,
    when: ({ data }) => data.topArtists.filter((a) => a.name).length >= 2,
  },
  {
    id: "milestones",
    label: "Your Apple milestones",
    theme: "blush",
    component: Milestones,
    interactive: true,
    when: ({ data }) =>
      (data.milestones || []).some((m) => m.title || m.description),
  },
  {
    id: "yearbook",
    label: "Your year in songs",
    theme: "ocean",
    component: Yearbook,
    when: ({ facts }) => facts.yearbook.length >= 3,
  },
  { id: "lineup", label: "Your lineup", theme: "dawn", component: Lineup },
];
export function getAvailableSlides(context) {
  context = {
    ...context,
    history: context.data.demo ? DEMO_HISTORY : context.history || [],
  };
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
  const favorites = ["song", "artists", "albums", "genres", "playlists"]
    .filter((id) => available.has(id))
    .map((id) => available.get(id));
  const songHighlights = take("showdown");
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
      available.get("minutes"),
      ...favorites,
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

// The deeper views are always reachable, without lengthening the main recap.
export function getExploreSlides(context) {
  const facts = buildStoryFacts(context.data);
  const mainIds = new Set(getSlides(context).map((slide) => slide.id));
  const all = getAvailableSlides({ ...context, facts });
  const factById = new Map(facts.candidates.map((fact) => [fact.id, fact]));
  const tools = [
    "artist-cards",
    "receipts",
    "album-crate",
    "song-journeys",
    "time-machine",
    "friend-compare",
    "mystery",
    "milestones",
  ];
  const pages = tools
    .map((id) => all.find((slide) => slide.id === id))
    .filter(Boolean);
  return [
    ...pages,
    ...all
      .filter((slide) => slide.highlight && !mainIds.has(slide.id))
      .map((slide) => ({
        ...slide,
        fact: factById.get(slide.id),
        copy: factById.get(slide.id),
        generationSource: "local",
        interactive: true,
      })),
  ];
}
export function canViewReplay(data) {
  try {
    validateReplay(data);
    return true;
  } catch {
    return false;
  }
}
