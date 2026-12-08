import { useMemo } from "react";
import Cover from "./Cover.jsx";
import { DEMO } from "../demo.js";
import { format } from "../slideshow/format.js";
import { buildListeningThread } from "../insights/listening-thread.js";
import ThreadGraphic from "../slideshow/visuals/ThreadGraphic.jsx";

export default function RecapPreview({ data }) {
  const recap = data || DEMO;
  const thread = useMemo(() => buildListeningThread(recap), [recap]);
  const favorites = recap.topSongs.filter((song) => song?.name).slice(0, 3);
  return (
    <figure
      className="home-preview"
      aria-label={data ? "Your recap preview" : "Sample recap preview"}
    >
      <div className="preview-caption">
        <span>
          {data ? "Your listening year" : "A glimpse of your Wrapped"}
        </span>
        <span>{data ? "Your music" : "Sample data"}</span>
      </div>
      <div className="preview-records">
        <span className="preview-year" aria-hidden="true">
          {recap.year}
        </span>
        {!favorites.length && (
          <div className="preview-empty">
            <strong>{format(recap.totals.minutes)}</strong>
            <span>minutes of listening</span>
          </div>
        )}
        <div className="preview-artwork" aria-hidden="true">
          {favorites.map((song, i) => (
            <div
              className="preview-sleeve"
              key={song.id || i}
              data-position={i}
            >
              <Cover item={song} />
            </div>
          ))}
        </div>
      </div>
      {favorites[0] && (
        <div className="preview-favorite">
          <span>Your number one</span>
          <strong title={favorites[0].name}>{favorites[0].name}</strong>
          <span>{favorites[0].artist}</span>
        </div>
      )}
      {thread.eligible && (
        <div className="preview-thread">
          <div className="preview-thread-plot">
            <ThreadGraphic thread={thread} miniature />
          </div>
          <div className="preview-thread-caption">
            <span>Jan</span>
            <span>Your listening thread</span>
            <span>Dec</span>
          </div>
        </div>
      )}
      <figcaption className="preview-footer">
        <span>{recap.year} · Apple Wrapped</span>
        <span>{format(recap.totals.minutes)} minutes</span>
      </figcaption>
    </figure>
  );
}
