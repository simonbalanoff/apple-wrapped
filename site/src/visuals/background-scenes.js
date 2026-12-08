// Neighboring tints and small geometric changes keep each page individual while
// retaining one visual language. Shape = direction, scale, fold density, bend.
const LOOKS = {
  home: [[-0.48, 1.0, 3.2, 0.52], [0.025, 0.0, 0.035], 0.9, 0.85],
  opening: [[-0.6, 0.94, 3.0, 0.45], [0.035, 0.005, 0.04], 0.9, 0.8],
  thread: [[-0.32, 1.1, 2.5, 0.38], [-0.01, 0.015, 0.07], 0.42, 0.65],
  minutes: [[-0.02, 0.9, 2.7, 0.62], [0.02, 0.005, 0.06], 0.68, 0.65],
  song: [[-0.35, 1.18, 3.4, 0.42], [0.07, -0.01, 0.025], 0.72, 0.75],
  artists: [[-0.12, 1.07, 3.1, 0.55], [-0.005, 0.015, 0.07], 0.72, 0.75],
  albums: [[0.12, 1.16, 3.6, 0.35], [0.055, -0.015, 0.055], 0.72, 0.7],
  genres: [[0.34, 1.25, 3.9, 0.52], [0.015, 0.03, 0.06], 0.72, 0.85],
  playlists: [[0.55, 1.02, 3.2, 0.68], [0.065, 0.02, 0.015], 0.72, 0.75],
  decade: [[0.05, 0.94, 2.8, 0.62], [0.055, 0.005, 0.03], 0.58, 0.6],
  "streak-story": [[0.35, 1.12, 3.2, 0.35], [0.0, 0.02, 0.07], 0.58, 0.65],
  showdown: [[-0.15, 1.08, 3.8, 0.6], [0.065, -0.01, 0.02], 0.7, 0.95],
  "annual-winner": [[-0.22, 0.98, 2.8, 0.5], [0.04, 0.015, 0.045], 0.68, 0.7],
  "artist-share": [[0.18, 0.96, 3.0, 0.58], [0.005, 0.005, 0.06], 0.62, 0.7],
  comeback: [[0.36, 1.05, 3.3, 0.76], [0.025, 0.01, 0.065], 0.64, 0.9],
  yearbook: [[0.08, 1.12, 2.5, 0.4], [0.05, 0.01, 0.035], 0.38, 0.6],
  lineup: [[-0.4, 0.94, 3.1, 0.55], [0.045, 0.005, 0.045], 0.88, 0.75],
};
const RIBBON_SCENES = new Set(["home", "opening", "thread", "minutes"]);
const SILK_SCENES = new Set([
  "song",
  "artists",
  "albums",
  "genres",
  "playlists",
  "streak-story",
  "wide-month",
  "volume-jump",
  "chapters",
]);
const STAR_SCENES = new Set([
  "decade",
  "yearbook",
  "release-age",
  "identity",
  "journey",
  "connection",
  "lineup",
]);
export function sceneAppearance(scene = "home") {
  let hash = 0;
  for (const char of scene)
    hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
  const fraction = (hash % 1000) / 1000;
  const [shape, tint, strength, speed] = LOOKS[scene] || [
    [
      -0.3 + fraction * 0.6,
      0.98 + fraction * 0.2,
      2.8 + fraction * 0.6,
      0.45 + fraction * 0.2,
    ],
    [0.015 + fraction * 0.035, 0.005, 0.04],
    0.6,
    0.75,
  ];
  const form = RIBBON_SCENES.has(scene)
    ? 0
    : SILK_SCENES.has(scene)
      ? 2
      : STAR_SCENES.has(scene)
        ? 3
        : 1;
  return {
    shape,
    tint: form === 1 || form === 2 ? tint.map((value) => value * 0.35) : tint,
    strength,
    speed,
    form,
    offset: fraction * 0.12,
  };
}

// One continuous run per material. Stable grouping preserves the ranking order
// and the story order inside each chapter, even when optional pages are absent.
export const BACKGROUND_CHAPTER_ORDER = [0, 2, 1, 3];
export function groupBackgroundChapters(slides) {
  return BACKGROUND_CHAPTER_ORDER.flatMap((form) =>
    slides.filter((slide) => sceneAppearance(slide.id).form === form),
  );
}
