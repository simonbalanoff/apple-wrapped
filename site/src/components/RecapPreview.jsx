import Cover from "./Cover.jsx";
import { DEMO } from "../demo.js";
import { format } from "../slideshow/format.js";

export default function RecapPreview({ data }) {
  const recap = data || DEMO;
  return (
    <div
      className="home-preview"
      aria-label={data ? "Your recap preview" : "Sample recap preview"}
    >
      <div className="preview-caption">
        <span>{data ? "Your listening year" : "Sample recap"}</span>
        <span>{recap.year}</span>
      </div>
      <div className="preview-content">
        <div className="preview-artwork" aria-hidden="true">
          {recap.topSongs.slice(0, 3).map((song, i) => (
            <Cover item={song} key={song.id || i} />
          ))}
        </div>
        <div className="preview-stat">
          <strong>{format(recap.totals.minutes)}</strong>
          <span>minutes of music</span>
        </div>
      </div>
    </div>
  );
}
