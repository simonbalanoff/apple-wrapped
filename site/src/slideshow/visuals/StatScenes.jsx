import { streakGrid } from "../../insights/streak.js";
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
  const { count, columns, drawable } = streakGrid(data.streak?.days);
  return (
    <div className="streak-calendar">
      <span className="calendar-label">
        One dot for every day of your streak.
      </span>
      {drawable ? (
        <div
          className="streak-dots"
          role="img"
          aria-label={`${format(count)} dots, one for each reported streak day`}
          style={{
            "--streak-columns": columns,
            "--streak-gap": count > 120 ? "4px" : "9px",
          }}
        >
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              style={{
                "--dot-delay": `${Math.round((i / Math.max(1, count - 1)) * 700)}ms`,
              }}
              aria-hidden="true"
            />
          ))}
        </div>
      ) : (
        <p className="calendar-caption">
          {format(count)} days reported. Dot view is unavailable for this total.
        </p>
      )}
      {drawable && (
        <span className="calendar-caption">
          {format(count)} {count === 1 ? "day" : "days"}. Every one accounted
          for.
        </span>
      )}
    </div>
  );
}
export function IdentitySculpture({ data, fact }) {
  if (fact.visual.songs?.length)
    return (
      <div className="identity-records">
        <p>
          {fact.visual.identity === "time-traveler"
            ? "Older releases in your favorites"
            : "More from your top artist"}
        </p>
        {fact.visual.songs.map((song, i) => (
          <article key={song.id || i}>
            <Cover item={song} />
            <div>
              <strong>{song.name}</strong>
              <span>{song.artist}</span>
            </div>
            {fact.visual.identity === "time-traveler" && (
              <span className="identity-release-year">
                {song.releaseDate.slice(0, 4)}
              </span>
            )}
          </article>
        ))}
        {fact.visual.identity === "time-traveler" && (
          <span className="headliners-more">
            Catalog release years · reissues can have newer dates.
          </span>
        )}
      </div>
    );
  const headliners = new Map(),
    months = new Set();
  for (const month of data.months) {
    if (
      !Number.isInteger(month.month) ||
      month.month < 1 ||
      month.month > 12 ||
      months.has(month.month)
    )
      continue;
    months.add(month.month);
    const artist = month.topArtist;
    if (!artist?.name) continue;
    const key = artist.name.normalize("NFKC").trim().toLowerCase();
    const current = headliners.get(key) || { artist, wins: 0 };
    current.wins++;
    headliners.set(key, current);
  }
  const artists = [...headliners.values()].sort((a, b) => b.wins - a.wins);
  return (
    <div className="identity-headliners">
      <p>Your monthly headliners</p>
      <div>
        {artists.slice(0, 6).map(({ artist, wins }, i) => (
          <article key={artist.name} style={{ "--headliner": i }}>
            <Cover item={artist} />
            <strong>{artist.name}</strong>
            <span>
              {wins} {wins === 1 ? "month" : "months"} at number one
            </span>
          </article>
        ))}
      </div>
      {artists.length > 6 && (
        <span className="headliners-more">
          Plus {artists.length - 6} more monthly headliners.
        </span>
      )}
    </div>
  );
}
