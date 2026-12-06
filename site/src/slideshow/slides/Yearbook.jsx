import { usePageActions } from "../PageOptions.jsx";
import { useMemo, useState } from "react";
import Cover from "../../components/Cover.jsx";
import { buildStoryFacts } from "../../stories/facts.js";
import { saveYearbook } from "../../yearbook-share.js";
import { MONTHS } from "../format.js";
import "./Yearbook.css";
import { useCompactViewport } from "../useCompactViewport.js";
import { Pager } from "../../insights/components.jsx";
export default function Yearbook({ data, notify }) {
  const { yearbook } = useMemo(() => buildStoryFacts(data), [data]);
  const compact = useCompactViewport();
  const [page, setPage] = useState(0);
  const size = compact ? 6 : 12,
    pages = Math.ceil(yearbook.length / size),
    current = Math.min(page, Math.max(0, pages - 1));
  const visible = yearbook.slice(current * size, (current + 1) * size);
  usePageActions({
    save: {
      label: "Save my yearbook",
      run: async () => {
        try {
          await saveYearbook(data, yearbook);
          notify("Your yearbook is ready to save.");
        } catch {
          notify("Could not save the image. Please try again.");
        }
      },
    },
  });
  return (
    <div className="yearbook-layout">
      <p className="eyebrow">Your monthly favorites</p>
      <h1 id="slide-heading" tabIndex={-1}>
        Your year in songs.
      </h1>
      <div className="yearbook-grid">
        {visible.map(({ month, song }) => (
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
      <Pager
        page={current}
        pages={pages}
        onChange={setPage}
        label="yearbook months"
      />
      <p className="small-note">
        {yearbook.length} monthly favorites returned. Missing months are left
        out.
      </p>
    </div>
  );
}
