import Cover from "../../components/Cover.jsx";
import CountUp from "../CountUp.jsx";
import { format, MONTHS, date } from "../format.js";

export function SongPodium({ fact }) {
  const songs = fact.visual.songs || [];
  const max = Math.max(1, ...songs.map((s) => s.plays || 0));
  return (
    <div className="song-race" aria-label="Annual play count comparison">
      {songs.slice(0, 2).map((song, i) => (
        <article className={`race-lane race-lane-${i + 1}`} key={song.id || i}>
          <Cover item={song} />
          <div className="race-credit">
            <strong title={song.name}>{song.name}</strong>
            <span title={song.artist}>{song.artist}</span>
          </div>
          <div className="race-count">
            <strong>
              <CountUp value={song.plays} duration={2200} />
            </strong>
            <span>plays</span>
          </div>
          <div className="race-track" aria-hidden="true">
            <span style={{ width: `${((song.plays || 0) / max) * 100}%` }} />
          </div>
        </article>
      ))}
      <p className="race-source">Annual plays · your two most-played songs</p>
      {songs.length > 2 && (
        <p className="podium-footnote">
          Also in the comparison:{" "}
          {songs
            .slice(2)
            .map((s) => `${s.name} · ${format(s.plays)} plays`)
            .join(" / ")}
        </p>
      )}
    </div>
  );
}
export function AnnualWinner({ fact }) {
  return (
    <div className="annual-winner-record">
      <Cover item={fact.visual.song} />
      <strong title={fact.visual.song.name}>{fact.visual.song.name}</strong>
      <span>{fact.visual.song.artist}</span>
      <div
        className="annual-winner-months"
        aria-label="Returned months with other songs at number one"
      >
        {fact.visual.months.map((month) => (
          <span key={month}>{MONTHS[month - 1].slice(0, 3)}</span>
        ))}
      </div>
      <p>Different monthly winners. One annual favorite.</p>
    </div>
  );
}
export function CreditConnection({ fact }) {
  return (
    <div className="credit-constellation">
      <div className="credit-center">
        <span>Shared writing credit</span>
        <strong>{fact.tokens.composer}</strong>
      </div>
      <div className="credit-branches">
        {fact.visual.songs.slice(0, 4).map((song, i) => (
          <article key={i}>
            <Cover item={song} />
            <strong title={song.name}>{song.name}</strong>
            <span title={song.artist}>{song.artist}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
export function DeepCuts({ fact }) {
  const songs = fact.visual.songs || [];
  return (
    <div className="deep-cuts">
      <div className="deep-cuts-fan">
        {songs.slice(0, 4).map((song, i) => (
          <div
            key={i}
            style={{ "--sleeve": i, "--sleeves": Math.min(songs.length, 4) }}
          >
            <Cover item={song} />
          </div>
        ))}
      </div>
      <ol>
        {songs.slice(0, 4).map((song, i) => (
          <li key={i}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <strong>{song.name}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
export function SongPortrait({ fact }) {
  return (
    <div className="song-portrait">
      <Cover item={fact.visual.song} />
      <div>
        <strong title={fact.visual.song.name}>{fact.visual.song.name}</strong>
        <span>{fact.visual.song.artist}</span>
      </div>
      <span className="portrait-sticker">A different sound</span>
    </div>
  );
}
export function FavoriteDuo({ fact }) {
  return (
    <div className="favorite-duo">
      {[
        [fact.visual.song, "Your top song"],
        [fact.visual.artist, "Your top artist"],
      ].map(([item, label], i) => (
        <article key={i}>
          <span>{label}</span>
          <Cover item={item} />
          <strong>{item.name}</strong>
        </article>
      ))}
    </div>
  );
}
export function SongTimeline({ fact }) {
  const song = fact.visual.song;
  return (
    <div className="song-timeline">
      <div className="timeline-song">
        <Cover item={song} />
        <strong>{song.name}</strong>
      </div>
      <dl>
        {[
          [date(song.firstPlayed), "First recorded in this year"],
          [MONTHS[song.peakMonth - 1], "Reported peak"],
          [date(song.lastPlayed), "Last recorded in this year"],
        ].map(([value, label], i) => (
          <div key={i}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
