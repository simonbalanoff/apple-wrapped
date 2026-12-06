import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
export default function TrackCards({ fact }) {
  const songs = fact.visual.songs || [fact.visual.song].filter(Boolean);
  return (
    <ol className="highlight-tracks">
      {songs.slice(0, 4).map((song, index) => (
        <li key={song.id || `${song.name}-${index}`}>
          <Cover item={song} />
          <div>
            <strong>{song.name}</strong>
            <span>{song.artist}</span>
          </div>
          {Number.isFinite(song.plays) && (
            <span className="track-count">
              {format(song.plays)}
              <small>plays</small>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}
