import "./Minutes.css";
import { format } from "../format.js";
export default function Minutes({ data }) {
  return (
    <div className="slide-layout minutes-layout">
      <div className="slide-copy">
        <p className="eyebrow">YOU MADE TIME FOR THE GOOD STUFF</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Life had a<br />
          <em>soundtrack.</em>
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
      <div className="sound-wave" aria-hidden="true">
        {Array.from({ length: 19 }, (_, i) => (
          <span
            key={i}
            style={{
              "--bar": `${20 + Math.sin(i * 0.8) ** 2 * 80}%`,
              "--delay": `${i * -0.12}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
