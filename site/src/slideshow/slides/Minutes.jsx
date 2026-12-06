import "./Minutes.css";
import { format } from "../format.js";
import CountUp from "../CountUp.jsx";
export default function Minutes({ data }) {
  return (
    <div className="slide-layout minutes-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your listening time</p>
        <h1 id="slide-heading" tabIndex={-1}>
          You made time for music.
        </h1>
        <div className="giant-stat">
          <CountUp value={data.totals.minutes} />
        </div>
        <p className="stat-unit">minutes of listening.</p>
        <p className="slide-description">
          That’s {format(Math.round(data.totals.minutes / 60))} hours with your music.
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
