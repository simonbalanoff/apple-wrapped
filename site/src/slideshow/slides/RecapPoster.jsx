import ThreadGraphic from "../visuals/ThreadGraphic.jsx";
import { buildListeningThread } from "../../insights/listening-thread.js";
import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
import "./RecapPoster.css";

export default function RecapPoster({ data }) {
  const thread = buildListeningThread(data);
  const artists = data.topArtists.filter((a) => a.name).slice(0, 5);
  const songs = data.topSongs.filter((s) => s.name).slice(0, 3);
  return (
    <div className="recap-poster" aria-label="Your year in one card">
      <div className="poster-masthead">
        <span>Apple Wrapped{data.demo ? " · Sample" : ""}</span>
        <strong>{data.year}</strong>
      </div>
      {songs.length > 0 && (
        <div className="poster-sleeves" aria-hidden="true">
          {songs.map((song, i) => (
            <Cover item={song} key={song.id || i} />
          ))}
        </div>
      )}
      <div className="poster-favorites">
        {artists.length > 0 && (
          <div className="poster-artists">
            <span className="poster-label">Your top artists</span>
            <ol>
              {artists.map((artist, i) => (
                <li key={artist.id || i}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  <strong>{artist.name}</strong>
                </li>
              ))}
            </ol>
          </div>
        )}
        {songs[0] && (
          <div className="poster-song">
            <span className="poster-label">Your top song</span>
            <strong>{songs[0].name}</strong>
            <span>{songs[0].artist}</span>
          </div>
        )}
      </div>
      {thread.eligible && (
        <div className="poster-thread" aria-hidden="true">
          <ThreadGraphic thread={thread} miniature />
        </div>
      )}
      <div className="poster-minutes">
        <strong>{format(data.totals.minutes)}</strong>
        <span>minutes of music</span>
      </div>
    </div>
  );
}
