import "./TopSong.css";
import Cover from "../../components/Cover.jsx";
import { date, format, MONTHS } from "../format.js";
export default function TopSong({ stories }) {
  const song = stories.topSong;
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">THE ONE YOU COULDN’T LEAVE ALONE</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Again.
          <br />
          And <em>again.</em>
        </h1>
        <h2 className="feature-name">{song.name}</h2>
        <p className="artist-credit">{song.artist}</p>
        <p className="slide-description">
          <strong>{format(song.plays)} plays.</strong> Some songs just get you.
        </p>
        <dl className="song-receipt">
          <div>
            <dt>First recorded this year</dt>
            <dd>{date(song.firstPlayed)}</dd>
          </div>
          {song.peakMonth && (
            <div>
              <dt>Biggest month</dt>
              <dd>{MONTHS[song.peakMonth - 1]}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className="record-art">
        <div className="vinyl" aria-hidden="true" />
        <div className="record-sleeve">
          <Cover item={song} />
          <span>YOUR MOST PLAYED SONG</span>
        </div>
        <span className="art-sticker">
          REPEAT
          <br />
          OFFENDER
        </span>
      </div>
    </div>
  );
}
