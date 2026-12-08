// Neighboring tints and small geometric changes keep each page individual while
// retaining one visual language. Shape = direction, scale, fold density, bend.
const LOOKS = {
  home: [[-0.48, 1.0, 3.2, 0.52], [0.025, 0.0, 0.035], 0.9, 0.85],
  opening: [[-0.6, 0.94, 3.0, 0.45], [0.035, 0.005, 0.04], 0.9, 0.8],
  thread: [[-0.32, 1.1, 2.5, 0.38], [-0.01, 0.015, 0.07], 0.42, 0.65],
  minutes: [[-0.02, 0.9, 2.7, 0.62], [0.02, 0.005, 0.06], 0.68, 0.65],
  song: [[-0.35, 1.18, 3.4, 0.42], [0.07, -0.01, 0.025], 0.4, 0.75],
  artists: [[-0.12, 1.07, 3.1, 0.55], [-0.005, 0.015, 0.07], 0.4, 0.75],
  albums: [[0.12, 1.16, 3.6, 0.35], [0.055, -0.015, 0.055], 0.4, 0.7],
  genres: [[0.34, 1.25, 3.9, 0.52], [0.015, 0.03, 0.06], 0.4, 0.85],
  playlists: [[0.55, 1.02, 3.2, 0.68], [0.065, 0.02, 0.015], 0.4, 0.75],
  decade: [[0.05, 0.94, 2.8, 0.62], [0.055, 0.005, 0.03], 0.58, 0.6],
  "streak-story": [[0.35, 1.12, 3.2, 0.35], [0.0, 0.02, 0.07], 0.58, 0.65],
  showdown: [[-0.15, 1.08, 3.8, 0.6], [0.065, -0.01, 0.02], 0.7, 0.95],
  "annual-winner": [[-0.22, 0.98, 2.8, 0.5], [0.04, 0.015, 0.045], 0.68, 0.7],
  "artist-share": [[0.18, 0.96, 3.0, 0.58], [0.005, 0.005, 0.06], 0.62, 0.7],
  comeback: [[0.36, 1.05, 3.3, 0.76], [0.025, 0.01, 0.065], 0.64, 0.9],
  yearbook: [[0.08, 1.12, 2.5, 0.4], [0.05, 0.01, 0.035], 0.38, 0.6],
  lineup: [[-0.4, 0.94, 3.1, 0.55], [0.045, 0.005, 0.045], 0.88, 0.75],
};
const GLASS_SCENES = new Set([
  "thread",
  "minutes",
  "artists",
  "genres",
  "decade",
  "artist-share",
  "yearbook",
  "release-age",
  "identity",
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
  return {
    shape,
    tint,
    strength,
    speed,
    form: GLASS_SCENES.has(scene) ? 1 : 0,
    offset: fraction * 0.12,
  };
}
