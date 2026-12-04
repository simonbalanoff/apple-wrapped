import "./Streak.css";
import { date, format } from "../format.js";
export default function Streak({ data }) {
  return (
    <div className="slide-layout streak-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your longest listening streak</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Music was part
          <br />
          of every day.
        </h1>
        <div className="giant-stat">
          {format(data.streak.days)}
          <span className="streak-days">days in a row</span>
        </div>
        <p className="slide-description">
          Your longest listening streak.
          <br />
          {date(data.streak.start)}–{date(data.streak.end)}.<br />
          One day after another, the music stayed.
        </p>
      </div>
    </div>
  );
}
