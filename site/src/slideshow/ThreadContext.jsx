import ThreadGraphic from "./visuals/ThreadGraphic.jsx";
import { MONTHS } from "./format.js";
import "./ThreadContext.css";
const same = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.trim().normalize("NFKC").toLowerCase() ===
    b.trim().normalize("NFKC").toLowerCase();
export function threadContext(slide, data, thread, selected) {
  const tokens = slide.fact?.tokens || {};
  const month =
    MONTHS.findIndex((name) =>
      [tokens.month, tokens.last, tokens.end].includes(name),
    ) + 1;
  if (month)
    return { months: [month], label: MONTHS[month - 1], related: true };
  const artist =
    slide.fact?.visual.artist ||
    (slide.id === "artists" ? data.topArtists.find((a) => a.name) : null);
  if (artist?.name) {
    const months = thread.points
      .filter((p) => same(p.artist.name, artist.name))
      .map((p) => p.month);
    if (months.length)
      return { months, label: `Months led by ${artist.name}`, related: true };
  }
  if (slide.id === "song") {
    const song = data.topSongs.find((s) => s.name);
    const months = thread.points
      .filter(
        (p) => same(p.song, song?.name) && same(p.songArtist, song?.artist),
      )
      .map((p) => p.month);
    if (months.length)
      return { months, label: "Your top song’s monthly wins", related: true };
  }
  return {
    months: [selected],
    label: `${MONTHS[selected - 1]} · your listening thread`,
  };
}
export default function ThreadContext({ thread, context, onOpen }) {
  return (
    <button
      className="thread-context"
      onClick={onOpen}
      aria-label={`Open your listening thread · ${context.label}`}
      title={context.label}
    >
      <span className="thread-context-plot" aria-hidden="true">
        <ThreadGraphic
          thread={thread}
          miniature
          selected={context.months[0]}
          highlighted={context.months}
        />
      </span>
      <span className="thread-context-label">
        {context.related
          ? context.months.length === 1
            ? MONTHS[context.months[0] - 1]
            : context.months.length === 2
              ? context.months
                  .map((month) => MONTHS[month - 1].slice(0, 3))
                  .join(" · ")
              : `${context.months.length} months`
          : "Your thread"}
      </span>
      <span className="thread-context-arrow" aria-hidden="true">
        ↗
      </span>
    </button>
  );
}
