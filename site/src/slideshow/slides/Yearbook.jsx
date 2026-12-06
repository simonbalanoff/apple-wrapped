import { useMemo } from "react";
import Cover from "../../components/Cover.jsx";
import { buildStoryFacts } from "../../stories/facts.js";
import { saveYearbook } from "../../yearbook-share.js";
import { MONTHS } from "../format.js";
import "./Yearbook.css";
export default function Yearbook({ data, notify }) {
  const { yearbook } = useMemo(() => buildStoryFacts(data), [data]);
  return (
    <div className="yearbook-layout">
      <p className="eyebrow">Your monthly favorites</p>
      <h1 id="slide-heading" tabIndex={-1}>
        Your year in songs.
      </h1>
      <div className="yearbook-grid">
        {yearbook.map(({ month, song }) => (
          <article key={month}>
            <Cover item={song} />
            <div>
              <span>{MONTHS[month - 1]}</span>
              <strong>{song.name}</strong>
              <p>{song.artist}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="small-note">
        {yearbook.length} monthly favorites returned. Missing months are left out.
      </p>
      <button
        className="button dark-button"
        onClick={async () => {
          try {
            await saveYearbook(data, yearbook);
            notify("Your yearbook is ready to save.");
          } catch {
            notify("Could not save the image. Please try again.");
          }
        }}
      >
        Save my yearbook
      </button>
    </div>
  );
}
