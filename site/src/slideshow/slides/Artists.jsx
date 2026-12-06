import "./Artists.css";
import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
export default function Artists({ data }) {
  const artists = data.topArtists.filter((item) => item.name).slice(0, 5);
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your top artists</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Your most-played artists.
        </h1>
        <p className="slide-description">
          {Number.isFinite(data.totals.artists)
            ? `${format(data.totals.artists)} artists in your year.`
            : "The names you kept coming back to."}
        </p>
        <div className="artist-medallion">
          <Cover item={artists[0]} />
          <span>Your number one</span>
        </div>
      </div>
      <ol className="ranked-list">
        {artists.map((artist, index) => (
          <li key={artist.id || artist.name} style={{ "--i": index }}>
            <span className="rank-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h2>{artist.name}</h2>
              {Number.isFinite(artist.minutes) && (
                <p>{format(artist.minutes)} minutes</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
