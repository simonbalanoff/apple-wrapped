import "./Chapters.css";
import { useState } from "react";
import { format, MONTHS } from "../format.js";
export default function Chapters({ data, stories }) {
  const months = data.months.filter((item) => Number.isFinite(item.minutes));
  const [selected, setSelected] = useState(stories.most.month);
  const month = months.find((item) => item.month === selected) || stories.most;
  return (
    <div className="slide-layout chapter-layout">
      <div className="slide-copy">
        <p className="eyebrow">SAME YOU. DIFFERENT VOLUME.</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {MONTHS[stories.most.month - 1]}
          <br />
          turned it <em>up.</em>
        </h1>
        <p className="slide-description">
          <strong>{format(stories.most.minutes)} minutes.</strong> Your biggest
          returned month.
          {stories.ratio > 1
            ? ` That’s ${stories.ratio}× your listening in ${MONTHS[stories.least.month - 1]}.`
            : ""}
        </p>
        <p className="small-note">
          Only returned months are shown. Missing months aren’t counted as zero.
        </p>
      </div>
      <div className="chapters-visual">
        <div className="monthly-chart" aria-label="Monthly listening minutes">
          {months.map((item) => (
            <button
              key={item.month}
              className={`month-bar ${item.month === month.month ? "selected" : ""}`}
              aria-pressed={item.month === month.month}
              aria-label={`${MONTHS[item.month - 1]}: ${format(item.minutes)} minutes`}
              onClick={() => setSelected(item.month)}
            >
              <span className="bar-track">
                <span
                  style={{
                    height: `${Math.max(2, (item.minutes / Math.max(1, stories.most.minutes)) * 100)}%`,
                  }}
                />
              </span>
              <span>{MONTHS[item.month - 1].slice(0, 3)}</span>
            </button>
          ))}
        </div>
        <div className="month-detail" aria-live="polite">
          <span className="eyebrow">
            {MONTHS[month.month - 1]} · {format(month.minutes)} MINUTES
          </span>
          <h2>{month.topArtist?.name || "Your own soundtrack."}</h2>
          {month.topSong?.name && <p>On repeat: {month.topSong.name}</p>}
        </div>
        <p className="small-note">Tap a month to change the record.</p>
      </div>
    </div>
  );
}
