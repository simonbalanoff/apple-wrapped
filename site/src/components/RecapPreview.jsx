import Cover from "./Cover.jsx";
import { DEMO } from "../demo.js";

// A teaser, not a miniature recap: no rankings, totals, or listening thread.
export default function RecapPreview({ data }) {
  const songs = (data || DEMO).topSongs.filter((song) => song?.name);
  const positions =
    songs.length >= 9
      ? [5, 8, 3]
      : [songs.length - 1, Math.floor(songs.length / 2), 0];
  const covers = [...new Set(positions)]
    .filter((index) => index >= 0)
    .map((index) => songs[index]);
  const year = data?.year || new Date().getFullYear();
  return (
    <figure
      className="home-teaser"
      aria-label={`${year} Apple Wrapped${data ? "" : " · sample artwork"}`}
    >
      <div className="teaser-year">{year}</div>
      {!!covers.length && (
        <div className="teaser-sleeves" aria-hidden="true">
          {covers.map((song, index) => (
            <div
              className="teaser-sleeve"
              data-position={index}
              key={song.id || index}
            >
              <Cover item={song} />
            </div>
          ))}
        </div>
      )}
      {!data && (
        <figcaption className="teaser-caption">Sample artwork</figcaption>
      )}
    </figure>
  );
}
