import "./Minutes.css";
import { format } from "../format.js";
import CountUp from "../CountUp.jsx";
export default function Minutes({ data }) {
  return (
    <div className="slide-layout minutes-layout">
      <div className="slide-copy">
        <p className="eyebrow">First, the time you gave it.</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Music was
          <br />
          part of your year.
        </h1>
        <p className="slide-description">
          That’s {format(Math.round(data.totals.minutes / 60))} hours with your
          music.
        </p>
      </div>
      <div className="minutes-total">
        <div className="giant-stat">
          <CountUp value={data.totals.minutes} duration={1900} />
        </div>
        <p className="stat-unit">minutes of listening.</p>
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
