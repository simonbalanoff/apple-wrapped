import "./Artists.css";
import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
export default function Artists({ data }) {
  const artists = data.topArtists.filter((item) => item.name).slice(0, 5);
  return (
    <div className="slide-layout">
      <div className="slide-copy">
        <p className="eyebrow">YOU HAD YOUR PEOPLE</p>
        <h1 id="slide-heading" tabIndex={-1}>
          Your kind
          <br />
          of <em>company.</em>
        </h1>
        <p className="slide-description">
          {artists[0].name} led the cast.
          <br />
          These were your most-listened-to artists.
        </p>
        <div className="artist-medallion">
          <Cover item={artists[0]} />
          <span>
            YOUR
            <br />
            NUMBER ONE
          </span>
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
            <span className="rank-star" aria-hidden="true">
              ✳
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
