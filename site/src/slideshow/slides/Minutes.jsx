import "./Minutes.css";
import { format } from "../format.js";
export default function Minutes({ data }) {
  return (
    <div className="slide-layout minutes-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your listening time</p>
        <h1 id="slide-heading" tabIndex={-1}>
          You made time for music.
        </h1>
        <div className="giant-stat">{format(data.totals.minutes)}</div>
        <p className="stat-unit">minutes with your music.</p>
        <p className="slide-description">
          That’s {format(Math.round(data.totals.minutes / 60))} hours in your
          own little world.
        </p>
        <div className="mini-stats">
          {["songs", "artists", "albums"]
            .filter((key) => Number.isFinite(data.totals[key]))
            .map((key) => (
              <div key={key}>
                <strong>{format(data.totals[key])}</strong>
                <span>unique {key}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
