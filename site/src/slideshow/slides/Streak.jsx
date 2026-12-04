import "./Streak.css";
import { date, format } from "../format.js";
export default function Streak({ data }) {
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">A LITTLE EVERY DAY BECAME A LOT</p>
        <h1 id="slide-heading" tabIndex={-1}>
          You kept
          <br />
          <em>showing up.</em>
        </h1>
        <div className="giant-stat">
          {format(data.streak.days)}
          <span>days</span>
        </div>
        <p className="slide-description">
          Your longest listening streak.
          <br />
          {date(data.streak.start)}–{date(data.streak.end)}.<br />
          One day after another, the music stayed.
        </p>
      </div>
      <div className="streak-art" aria-hidden="true">
        <span>ON</span>
        <span className="streak-flower">✳</span>
        <span>REPEAT.</span>
      </div>
    </div>
  );
}
