// Calendar positions, not inferred listening history. Every artist keeps one
// color; height measures monthly listening minutes. Missing totals or winners
// break the thread instead of becoming zeroes.
export const THREAD_COLORS = [
  "#c6b3ee",
  "#edaab7",
  "#aebfe9",
  "#e4c49f",
  "#b3cfc2",
  "#d5aacd",
  "#c2c9ef",
  "#d7b8a8",
  "#b8c2c2",
  "#d6bfea",
  "#a9c8de",
  "#e7c2c5",
];
const nameOf = (value) => (typeof value === "string" ? value.trim() : "");
export const threadCurve = (a, b) =>
  `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;
export function buildListeningThread(data) {
  const calendar = new Map();
  for (const month of data.months || []) {
    if (
      !Number.isInteger(month?.month) ||
      month.month < 1 ||
      month.month > 12 ||
      calendar.has(month.month)
    )
      continue;
    if (nameOf(month.topArtist?.name)) calendar.set(month.month, month);
  }
  const artists = [],
    keys = new Map();
  const points = [...calendar.values()]
    .sort((a, b) => a.month - b.month)
    .map((month) => {
      const name = nameOf(month.topArtist.name),
        key = name.normalize("NFKC").toLowerCase();
      if (!keys.has(key)) {
        keys.set(key, artists.length);
        artists.push({
          name,
          key,
          artwork: month.topArtist.artwork || "",
          color: THREAD_COLORS[artists.length],
          wins: 0,
        });
      }
      const lane = keys.get(key),
        artist = artists[lane];
      artist.wins++;
      return {
        month: month.month,
        artist,
        lane,
        x: 44 + (month.month - 1) * 83,
        minutes:
          Number.isFinite(month.minutes) && month.minutes >= 0
            ? month.minutes
            : null,
        song: nameOf(month.topSong?.name),
        songArtist: nameOf(month.topSong?.artist),
      };
    });
  const measured = points.filter((point) => point.minutes !== null);
  const maximum = Math.max(0, ...measured.map((point) => point.minutes));
  points.forEach((point) => {
    point.y =
      point.minutes === null
        ? null
        : 292 - (point.minutes / Math.max(1, maximum)) * 244;
  });
  const peak = measured.find((point) => point.minutes === maximum) || null;
  const segments = [];
  let changes = 0,
    returns = 0;
  const seen = new Set();
  points.forEach((point, i) => {
    const previous = points[i - 1];
    if (previous?.month === point.month - 1) {
      if (previous.y !== null && point.y !== null)
        segments.push({
          a: previous,
          b: point,
          path: threadCurve(previous, point),
        });
      if (previous.lane !== point.lane) {
        changes++;
        if (seen.has(point.lane)) returns++;
      }
    }
    seen.add(point.lane);
  });
  return {
    points,
    segments,
    artists,
    changes,
    returns,
    maximum,
    peak,
    measuredMonths: measured.length,
    eligible: measured.length >= 4,
  };
}
