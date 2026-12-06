import { useState } from "react";
import { renderCopy } from "../../stories/plan.js";
import EraTimeline from "../visuals/EraTimeline.jsx";
import TrackCards from "../visuals/TrackCards.jsx";
import DecadeChart from "../visuals/DecadeChart.jsx";
import Cover from "../../components/Cover.jsx";
import "./Highlight.css";
import { saveStoryCard } from "../../card-share.js";
import ReleaseTimeline from "../visuals/ReleaseTimeline.jsx";
const VISUALS = {
  eras: EraTimeline,
  showdown: TrackCards,
  connection: TrackCards,
  "deep-dive": TrackCards,
  outlier: TrackCards,
  journey: TrackCards,
  decade: DecadeChart,
  "song-artist": TrackCards,
  "release-age": ReleaseTimeline,
};
export default function Highlight({
  fact,
  copy,
  generationSource,
  data,
  notify = () => {},
}) {
  const [showEvidence, setShowEvidence] = useState(false);
  const Visual = VISUALS[fact.id];
  return (
    <div className={`slide-layout highlight-layout highlight-${fact.id}`}>
      <div className="slide-copy">
        <p className="eyebrow">
          {generationSource === "ai"
            ? "Your listening · AI-assisted"
            : "Your listening"}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          {renderCopy(copy.title, fact.tokens)}
        </h1>
        <p className="slide-description">
          {renderCopy(copy.body, fact.tokens)}
        </p>
        {!!fact.metrics.length && (
          <div className="highlight-metrics">
            {fact.metrics.map((metric) => (
              <div key={metric.label}>
                <strong>{metric.value}</strong>
                <span>{metric.label}</span>
              </div>
            ))}
          </div>
        )}
        <div className="highlight-actions">
          <button
            className="evidence-toggle"
            aria-expanded={showEvidence}
            onClick={() => setShowEvidence((value) => !value)}
          >
            How this was calculated
          </button>
          <button
            className="button story-action"
            onClick={async () => {
              try {
                await saveStoryCard({
                  year: data.year,
                  title: renderCopy(copy.title, fact.tokens),
                  body: renderCopy(copy.body, fact.tokens),
                  metrics: fact.metrics,
                  demo: data.demo,
                  filename: fact.id,
                });
                notify("Your story card is ready to share.");
              } catch {
                notify("Could not save this story. Please try again.");
              }
            }}
          >
            Save this story
          </button>
        </div>
        {showEvidence && (
          <div className="story-evidence">
            {fact.evidence.map((note) => (
              <p key={note}>{note}</p>
            ))}
            {generationSource === "ai" && (
              <p>
                The wording is AI-assisted. The figures and calculation notes
                come from your Replay data.
              </p>
            )}
          </div>
        )}
      </div>
      <div className="highlight-visual">
        {Visual ? (
          <Visual fact={fact} />
        ) : fact.visual.artist ? (
          <div className="highlight-artist">
            <Cover item={fact.visual.artist} />
            <span>{fact.visual.artist.name}</span>
          </div>
        ) : (
          <div className="metric-orbit" aria-hidden="true">
            <span>{fact.metrics[0]?.value}</span>
          </div>
        )}
      </div>
    </div>
  );
}
