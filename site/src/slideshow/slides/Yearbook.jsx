import { usePageActions } from "../PageOptions.jsx";
import { useMemo, useState } from "react";
import Cover from "../../components/Cover.jsx";
import { buildStoryFacts } from "../../stories/facts.js";
import { saveYearbook } from "../../yearbook-share.js";
import { MONTHS } from "../format.js";
import "./Yearbook.css";
import { useCompactViewport } from "../useCompactViewport.js";

export default function Yearbook({ data, onPause }) {
  const { yearbook } = useMemo(() => buildStoryFacts(data), [data]);
  const compact = useCompactViewport();
  const [selected, setSelected] = useState(yearbook[0]?.month || 1);
  const [page, setPage] = useState(0);
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    song: yearbook.find((item) => item.month === i + 1)?.song,
  }));
  const visible = compact ? months.slice(page * 6, page * 6 + 6) : months;
  const chosen = months.find((item) => item.month === selected);
  usePageActions({
    save: {
      label: "Save my yearbook",
      detail: "All 12 months · PNG",
      run: () => saveYearbook(data, yearbook),
    },
  });
  const changePage = (next) => {
    setPage(next);
    const first = months
      .slice(next * 6, next * 6 + 6)
      .find((item) => item.song);
    setSelected(first?.month || next * 6 + 1);
  };
  return (
    <div className="yearbook-layout">
      <p className="eyebrow">Your monthly favorites</p>
      <h1 id="slide-heading" tabIndex={-1}>
        Your year in songs.
      </h1>
      {compact && (
        <div className="yearbook-period" aria-label="Months to show">
          {["January – June", "July – December"].map((label, i) => (
            <button
              key={label}
              aria-pressed={page === i}
              onClick={() => changePage(i)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="yearbook-months" data-story-interaction="yearbook">
        {visible.map(({ month, song }) => (
          <button
            key={month}
            className={`yearbook-month${selected === month ? " is-selected" : ""}${!song ? " is-missing" : ""}`}
            aria-pressed={selected === month}
            aria-label={`${MONTHS[month - 1]}: ${song ? `${song.name}, ${song.artist || "artist unavailable"}` : "not in this import"}`}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") {
                onPause?.();
                setSelected(month);
              }
            }}
            onPointerDown={(event) => {
              if (event.isPrimary !== false && event.pointerType !== "mouse") {
                onPause?.();
                setSelected(month);
              }
            }}
            onFocus={() => setSelected(month)}
            onClick={() => setSelected(month)}
          >
            <span className="yearbook-month-name">{MONTHS[month - 1]}</span>
            {song ? (
              <Cover item={song} />
            ) : (
              <span className="yearbook-missing-cover" aria-hidden="true">
                <span>
                  Not in
                  <br />
                  this import
                </span>
              </span>
            )}
            <span className="yearbook-selection-mark" aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="yearbook-selected" aria-live="polite" aria-atomic="true">
        <span className="yearbook-selected-month">{MONTHS[selected - 1]}</span>
        <div>
          <strong title={chosen.song?.name}>
            {chosen.song?.name || "Not in this import"}
          </strong>
          <span>
            {chosen.song?.artist ||
              (chosen.song
                ? "Artist unavailable"
                : "No monthly favorite was included in your imported Replay.")}
          </span>
        </div>
      </div>
      <p className="yearbook-hint">Choose a month to see its song.</p>
    </div>
  );
}
