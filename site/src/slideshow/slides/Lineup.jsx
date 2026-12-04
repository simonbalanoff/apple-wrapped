import "./Lineup.css";
import { saveLineup } from "../../share.js";
import { format } from "../format.js";
export default function Lineup({ data, notify }) {
  const artists = data.topArtists.filter((item) => item.name).slice(0, 9);
  return (
    <div className="lineup-layout">
      <p className="eyebrow">Your Apple Wrapped · {data.year}</p>
      <h1 id="slide-heading" tabIndex={-1}>
        Your year.
        <br />
        On repeat.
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
        {format(data.totals.minutes)} minutes
        {Number.isFinite(data.totals.artists)
          ? ` · ${format(data.totals.artists)} artists`
          : ""}{" "}
        · Your year in music.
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
      <p className="small-note">Keep a little of this year.</p>
    </div>
  );
}
