import { useMemo, useState, useRef } from "react";
import { buildListeningThread } from "../../insights/listening-thread.js";
import ThreadGraphic from "../visuals/ThreadGraphic.jsx";
import Cover from "../../components/Cover.jsx";
import { MONTHS, format } from "../format.js";
import { usePageActions } from "../PageOptions.jsx";
import { saveListeningThread } from "../../thread-share.js";
import "./ListeningThread.css";

export default function ListeningThread({
  data,
  notify = () => {},
  threadMonth,
  onThreadMonth,
  onPause,
  onReturnToStory,
  returnLabel,
}) {
  const thread = useMemo(() => buildListeningThread(data), [data]);
  const [localMonth, setLocalMonth] = useState(
    thread.peak?.month || thread.points[0]?.month || 1,
  );
  const selected = threadMonth || localMonth;
  const plot = useRef(null);
  const point = thread.points.find((p) => p.month === selected);
  const rawMonth = data.months.find((m) => m.month === selected);
  const minutes =
    Number.isFinite(rawMonth?.minutes) && rawMonth.minutes >= 0
      ? rawMonth.minutes
      : null;
  const select = (month) => {
    setLocalMonth(month);
    onThreadMonth?.(month);
  };
  const valueText = `${MONTHS[selected - 1]}, ${point?.artist.name || "top artist not returned"}, ${minutes === null ? "minutes not returned" : `${format(minutes)} total listening minutes`}`;
  usePageActions({
    save: {
      label: "Save my listening thread",
      run: async () => {
        try {
          await saveListeningThread(data);
          notify("Your listening thread is ready to share.");
        } catch {
          notify("Could not save your listening thread. Please try again.");
        }
      },
    },
    evidence: (
      <>
        <p>
          Height is the total listening minutes Apple returned for that calendar
          month, scaled from zero. Color identifies the leading artist; it does
          not measure the artist’s own minutes.
        </p>
        <p>
          Missing monthly totals or winners leave a gap. Changes count only
          adjacent calendar months. Miniature threads elsewhere in the recap use
          this same data; outlined points mark the months relevant to that page.
        </p>
      </>
    ),
  });
  const pointer = (event) => {
    if (event.pointerType !== "mouse" && event.buttons === 0) return;
    const rect = plot.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const x = ((event.clientX - rect.left) / rect.width) * 1000;
    select(Math.max(1, Math.min(12, Math.round((x - 44) / 83) + 1)));
  };
  const keyboard = (event) => {
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    onPause?.();
    select(
      event.key === "Home"
        ? 1
        : event.key === "End"
          ? 12
          : Math.max(
              1,
              Math.min(
                12,
                selected +
                  (["ArrowRight", "ArrowUp"].includes(event.key) ? 1 : -1),
              ),
            ),
    );
  };
  return (
    <div className="listening-thread-layout">
      <div className="thread-heading">
        <div>
          <p className="eyebrow">The thread through your year</p>
          <h1 id="slide-heading" tabIndex={-1}>
            Your listening thread.
          </h1>
        </div>
        <p>
          {thread.artists.length}{" "}
          {thread.artists.length === 1 ? "artist" : "artists"} led{" "}
          {thread.points.length} returned months.
          <br />
          Height is listening time. Color is the top artist.
        </p>
      </div>
      <div className="thread-axis-label">
        <span>Monthly listening minutes</span>
        <span>0 — {format(thread.maximum)}</span>
      </div>
      <div
        className="thread-scrubber"
        ref={plot}
        tabIndex={0}
        role="slider"
        aria-label="Monthly listening minutes"
        aria-valuemin={1}
        aria-valuemax={12}
        aria-valuenow={selected}
        aria-valuetext={valueText}
        aria-orientation="horizontal"
        aria-describedby="thread-instructions"
        onFocus={onPause}
        onPointerEnter={onPause}
        onPointerMove={pointer}
        onPointerDown={(event) => {
          onPause?.();
          event.currentTarget.setPointerCapture(event.pointerId);
          pointer(event);
        }}
        onKeyDown={keyboard}
      >
        <div aria-hidden="true">
          <ThreadGraphic thread={thread} selected={selected} />
        </div>
      </div>
      <div className="thread-detail" aria-live="polite" aria-atomic="true">
        {point ? (
          <Cover item={point.artist} />
        ) : (
          <div className="thread-empty-cover" aria-hidden="true">
            —
          </div>
        )}
        <div>
          <span>
            {MONTHS[selected - 1]} ·{" "}
            {point ? "your top artist" : "no artist returned"}
          </span>
          <strong title={point?.artist.name}>
            {point?.artist.name || "Not returned"}
          </strong>
          <p>
            {minutes === null
              ? "Monthly minutes weren’t returned."
              : `${format(minutes)} total listening minutes this month.`}
          </p>
        </div>
        <div className="thread-summary">
          <strong>{thread.changes}</strong>
          <span>
            {thread.changes === 1 ? "change" : "changes"} of monthly headliner
          </span>
        </div>
      </div>
      <p className="thread-footnote" id="thread-instructions">
        Hover or drag across the line. Use arrow keys when focused. Gaps mark
        missing data.
      </p>
      {onReturnToStory && (
        <button className="text-button thread-return" onClick={onReturnToStory}>
          Back to {returnLabel || "your recap"}
        </button>
      )}
    </div>
  );
}
