import Cover from "../../components/Cover.jsx";
import { MONTHS, format } from "../format.js";

export function ArtistPortrait({ fact }) {
  return (
    <div className="artist-share-portrait">
      <Cover item={fact.visual.artist} />
      <div className="artist-share-label">
        <strong>{fact.tokens.share}</strong>
        <span>of your annual listening minutes</span>
      </div>
    </div>
  );
}
export function ArtistSpotlight({ fact }) {
  return (
    <div className="artist-spotlight">
      <span className="spotlight-number" aria-hidden="true">
        #1
      </span>
      <Cover item={fact.visual.artist} />
      <strong>{fact.visual.artist.name}</strong>
      <span>
        {[
          fact.tokens.first || fact.tokens.start,
          fact.tokens.last || fact.tokens.end,
        ]
          .filter(Boolean)
          .join(" / ")}
      </span>
    </div>
  );
}
export function MonthlyBars({ fact, data }) {
  const field = fact.id === "wide-month" ? "artists" : "minutes";
  const months = [...data.months]
    .filter((m) => Number.isFinite(m[field]))
    .sort((a, b) => a.month - b.month);
  const max = Math.max(1, ...months.map((m) => m[field]));
  return (
    <div className="monthly-landscape">
      <p>
        {field === "artists" ? "Distinct artists" : "Listening minutes"} ·
        returned months
      </p>
      <div className="monthly-columns">
        {months.map((m, i) => (
          <div key={m.month} style={{ "--column": i }}>
            <span>{format(m[field])}</span>
            <div>
              <span
                className={m[field] === max ? "column-peak" : ""}
                style={{ height: `${(m[field] / max) * 100}%` }}
              />
            </div>
            <span>{MONTHS[m.month - 1].slice(0, 3)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
export function StreakCalendar({ data }) {
  const count = Math.min(84, data.streak.days);
  return (
    <div className="streak-calendar">
      <span className="calendar-label">One dot. One day of your streak.</span>
      <div
        className="streak-dots"
        aria-label={`${count} reported streak days represented`}
      >
        {Array.from({ length: count }, (_, i) => (
          <span key={i} style={{ "--day": i }} aria-hidden="true" />
        ))}
      </div>
      <span className="calendar-caption">
        {data.streak.days > 84
          ? `Showing ${count} of ${format(data.streak.days)} streak days`
          : "Every day counted."}
      </span>
    </div>
  );
}
export function IdentitySculpture() {
  return (
    <div className="identity-sculpture" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} style={{ "--petal": i }} />
      ))}
    </div>
  );
}
