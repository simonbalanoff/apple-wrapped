import "./Lineup.css";
import { saveLineup } from "../../share.js";
import { format } from "../format.js";
export default function Lineup({ data, notify }) {
  const artists = data.topArtists.filter((item) => item.name).slice(0, 9);
  return (
    <div className="lineup-layout">
      <p className="eyebrow">APPLE WRAPPED PRESENTS · {data.year}</p>
      <h1 id="slide-heading" tabIndex={-1}>
        Your year.
        <br />
        Your <em>festival.</em>
      </h1>
      {artists.length > 0 && (
        <div className="lineup-names">
          <strong>{artists[0].name}</strong>
          <p>
            {artists
              .slice(1, 4)
              .map((item) => item.name)
              .join(" · ")}
          </p>
          <p>
            {artists
              .slice(4)
              .map((item) => item.name)
              .join(" · ")}
          </p>
        </div>
      )}
      <p className="lineup-totals">
        {format(data.totals.minutes)} MINUTES
        {Number.isFinite(data.totals.artists)
          ? ` · ${format(data.totals.artists)} ARTISTS`
          : ""}{" "}
        · ALL YOU.
      </p>
      <button
        className="button dark-button"
        onClick={async () => {
          try {
            await saveLineup(data);
            notify("Your lineup is ready to save and share.");
          } catch {
            notify("Could not save your lineup. Please try again.");
          }
        }}
      >
        Save my lineup
      </button>
      <p className="small-note">A little souvenir of your soundtrack.</p>
    </div>
  );
}
