import { useMemo, useState, useRef } from "react";
import { buildListeningThread } from "../../insights/listening-thread.js";
import ThreadGraphic from "../visuals/ThreadGraphic.jsx";
import Cover from "../../components/Cover.jsx";
import { MONTHS, format } from "../format.js";
import { usePageActions } from "../PageOptions.jsx";
import { saveListeningThread } from "../../thread-share.js";
import "./ListeningThread.css";
import { useCompactViewport } from "../useCompactViewport.js";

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
  const [engaged, setEngaged] = useState(false);
  const [dragging, setDragging] = useState(false);
  const activePointer = useRef(null);
  const plot = useRef(null);
  const compactAxis = useCompactViewport("(max-width: 700px)");
  const [inputMethod, setInputMethod] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches
      ? "touch"
      : "mouse",
  );
  const instructions =
    inputMethod === "keyboard"
      ? "Use left and right arrow keys."
      : inputMethod === "touch"
        ? "Drag through the months."
        : "Move across the line to explore.";
  const tallPlot = useCompactViewport(
    "(max-width: 700px) and (min-height: 701px)",
  );
  const point = thread.points.find((p) => p.month === selected);
  const rawMonth = data.months.find((m) => m.month === selected);
  const minutes =
    Number.isFinite(rawMonth?.minutes) && rawMonth.minutes >= 0
      ? rawMonth.minutes
      : null;
  const select = (month) => {
    if (month === selected) return;
    setLocalMonth(month);
    onThreadMonth?.(month);
  };
  const valueText = `${MONTHS[selected - 1]}, ${point?.artist.name || "top artist unavailable"}, ${minutes === null ? "minutes unavailable" : `${format(minutes)} total listening minutes`}`;
  usePageActions({
    save: {
      label: "Save my listening thread",
      detail: "Your full year · PNG",
      run: () => saveListeningThread(data),
    },
    evidence: (
      <>
        <p>
          Height shows total listening minutes per month, starting at zero.
          Color shows that month’s top artist, not their listening time.
        </p>
        <p>
          Gaps mean Apple didn’t provide a monthly total or winner. Artist
          changes count only between consecutive months. Smaller threads use the
          same data; outlined points mark months relevant to that slide.
        </p>
      </>
    ),
  });
  const pointer = (event) => {
    if (event.isPrimary === false) return;
    if (
      event.pointerType !== "mouse" &&
      (event.buttons === 0 || activePointer.current !== event.pointerId)
    )
      return;
    const rect = plot.current?.getBoundingClientRect();
    if (!rect?.width) return;
    const x = ((event.clientX - rect.left) / rect.width) * 1000;
    select(Math.max(1, Math.min(12, Math.round((x - 44) / 83) + 1)));
  };
  const endDrag = () => {
    activePointer.current = null;
    setDragging(false);
    setEngaged(plot.current?.matches(":focus-visible") || false);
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
    setInputMethod("keyboard");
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
        <p>Height: minutes · Color: top artist</p>
      </div>
      <div
        className="thread-workspace"
        data-engaged={engaged}
        data-dragging={dragging}
        style={{ "--thread-color": point?.artist.color || "#c6b3ee" }}
      >
        <div className="thread-chart-column">
          <div className="thread-axis-label">
            <span>Monthly listening minutes</span>
            <span>0 — {format(thread.maximum)}</span>
          </div>
          <div
            className="thread-scrubber"
            data-story-interaction="thread"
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
            onFocus={(event) => {
              if (event.currentTarget.matches(":focus-visible"))
                setInputMethod("keyboard");
              setEngaged(true);
              onPause?.();
            }}
            onBlur={() => setEngaged(false)}
            onPointerEnter={(event) => {
              setInputMethod(event.pointerType === "mouse" ? "mouse" : "touch");
              setEngaged(true);
              onPause?.();
            }}
            onPointerLeave={(event) => {
              if (
                activePointer.current === null &&
                !event.currentTarget.matches(":focus-visible")
              )
                setEngaged(false);
            }}
            onPointerMove={pointer}
            onPointerDown={(event) => {
              if (event.isPrimary === false) return;
              setInputMethod(event.pointerType === "mouse" ? "mouse" : "touch");
              activePointer.current = event.pointerId;
              setDragging(event.pointerType !== "mouse");
              setEngaged(true);
              onPause?.();
              event.currentTarget.setPointerCapture(event.pointerId);
              pointer(event);
            }}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
            onKeyDown={keyboard}
          >
            <div className="thread-plot">
              <div aria-hidden="true">
                <ThreadGraphic
                  thread={thread}
                  selected={selected}
                  tall={tallPlot}
                  interactive
                  compactAxis={compactAxis}
                />
              </div>
            </div>
          </div>
        </div>
        <div
          className="thread-month-panel"
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="thread-card-content" key={selected}>
            <div className="thread-card-month">
              <span className="thread-card-dot" aria-hidden="true" />
              {MONTHS[selected - 1]}
              <span>{data.year}</span>
            </div>
            <div className="thread-card-artist">
              {point ? (
                <Cover item={point.artist} />
              ) : (
                <div className="thread-empty-cover" aria-hidden="true">
                  —
                </div>
              )}
              <div>
                <span>Top artist</span>
                <strong title={point?.artist.name}>
                  {point?.artist.name || "Not available"}
                </strong>
              </div>
            </div>
            <div className="thread-card-minutes">
              <strong>{minutes === null ? "—" : format(minutes)}</strong>
              <span>
                {minutes === null
                  ? "Minutes unavailable"
                  : "minutes this month"}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="thread-detail">
        <p
          className="thread-summary-compact"
          aria-label={`${thread.artists.length} artists led ${thread.points.length} months with data. Your top artist changed ${thread.changes} times.`}
        >
          {thread.artists.length}{" "}
          {thread.artists.length === 1 ? "artist" : "artists"} ·{" "}
          {thread.points.length} months · {thread.changes}{" "}
          {thread.changes === 1 ? "change" : "changes"}
        </p>
        <p>
          <strong>{thread.artists.length}</strong>{" "}
          {thread.artists.length === 1 ? "artist" : "artists"} led{" "}
          {thread.points.length} months with data.
        </p>
        <p>
          Your top artist changed <strong>{thread.changes}</strong>{" "}
          {thread.changes === 1 ? "time" : "times"}.
        </p>
      </div>
      <p className="thread-footnote" id="thread-instructions">
        {instructions}
        <span className="visually-hidden">
          {" "}
          Gaps mark months not included in this import.
        </span>
      </p>
      {onReturnToStory && (
        <button className="text-button thread-return" onClick={onReturnToStory}>
          Back to {returnLabel || "your recap"}
        </button>
      )}
    </div>
  );
}
