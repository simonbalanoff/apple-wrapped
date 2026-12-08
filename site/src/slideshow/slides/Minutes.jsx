import "./Minutes.css";
import { format } from "../format.js";
import CountUp from "../CountUp.jsx";
export default function Minutes({ data }) {
  return (
    <div className="slide-layout minutes-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your listening time</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {data.totals.minutes >= 60
            ? `About ${format(Math.round(data.totals.minutes / 60))} hours.`
            : "A little listening."}
          <br />
          All yours.
        </h1>
        <p className="slide-description">
          {Number.isFinite(data.totals.songs)
            ? `${format(data.totals.songs)} different songs along the way.`
            : "From your first play to your last."}
        </p>
      </div>
      <div className="minutes-total">
        <div className="giant-stat">
          <CountUp value={data.totals.minutes} duration={1900} />
        </div>
        <p className="stat-unit">minutes of listening.</p>
        <div className="mini-stats">
          {["artists", "albums"]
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
