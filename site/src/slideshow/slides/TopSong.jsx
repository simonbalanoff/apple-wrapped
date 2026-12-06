import "./TopSong.css";
import Cover from "../../components/Cover.jsx";
import { date, format, MONTHS } from "../format.js";
import { summaryDate } from "../../insights/music.js";
export default function TopSong({ stories, data }) {
  const song = stories.topSong;
  const first = summaryDate(song.firstPlayed, data.year);
  const peak =
    Number.isInteger(song.peakMonth) &&
    song.peakMonth >= 1 &&
    song.peakMonth <= 12
      ? song.peakMonth
      : null;
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your top song</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {song.name}
        </h1>
        <p className="artist-credit">{song.artist}</p>
        <p className="slide-description">
          <strong>{format(song.plays)} plays</strong> in your annual Replay.
        </p>
        {(first || peak) && (
          <dl className="song-receipt">
            {first && (
              <div>
                <dt>First recorded in this summary</dt>
                <dd>{date(first)}</dd>
              </div>
            )}
            {peak && (
              <div>
                <dt>Biggest month</dt>
                <dd>{MONTHS[peak - 1]}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
      <div className="record-art">
        <div className="record-sleeve">
          <Cover item={song} />
          <span>Your most-played song</span>
        </div>
      </div>
    </div>
  );
}
