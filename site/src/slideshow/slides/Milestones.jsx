import { useState } from "react";
import { Pager } from "../../insights/components.jsx";
import "./Insights.css";
export default function Milestones({ data }) {
  const milestones = (data.milestones || []).filter(
      (m) => m.title || m.description,
    ),
    [page, setPage] = useState(0);
  const milestone = milestones[page];
  return (
    <div className="slide-layout insight-layout">
      <div className="slide-copy">
        <p className="eyebrow">Reported by Apple</p>
        <h1 id="slide-heading" tabIndex={-1}>
          A milestone worth keeping.
        </h1>
        <p className="slide-description">
          Your imported Replay included this milestone.
        </p>
        <p className="small-note">
          Shown as Apple returned it. We don’t turn milestone numbers into
          global fan percentiles.
        </p>
        <Pager
          page={page}
          pages={milestones.length}
          onChange={setPage}
          label="milestones"
        />
      </div>
      <article className="comparison-panel">
        <p className="eyebrow">{data.year} · Apple Replay milestone</p>
        {milestone.title && <h2>{milestone.title}</h2>}
        {milestone.description && <p>{milestone.description}</p>}
      </article>
    </div>
  );
}
