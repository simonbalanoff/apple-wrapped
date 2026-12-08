import { usePageActions } from "../PageOptions.jsx";
import { useCompactViewport } from "../useCompactViewport.js";
import { renderCopy } from "../../stories/plan.js";
import EraTimeline from "../visuals/EraTimeline.jsx";
import DecadeChart from "../visuals/DecadeChart.jsx";
import Cover from "../../components/Cover.jsx";
import "./Highlight.css";
import { saveStoryCard } from "../../card-share.js";
import ReleaseTimeline from "../visuals/ReleaseTimeline.jsx";
import {
  SongPodium,
  AnnualWinner,
  CreditConnection,
  DeepCuts,
  SongPortrait,
  FavoriteDuo,
  SongTimeline,
} from "../visuals/SongScenes.jsx";
import {
  ArtistPortrait,
  ArtistSpotlight,
  MonthlyBars,
  StreakCalendar,
  IdentitySculpture,
} from "../visuals/StatScenes.jsx";
import "./HighlightScenes.css";
const VISUALS = {
  eras: EraTimeline,
  showdown: SongPodium,
  "annual-winner": AnnualWinner,
  connection: CreditConnection,
  "deep-dive": DeepCuts,
  outlier: SongPortrait,
  journey: SongTimeline,
  decade: DecadeChart,
  "song-artist": FavoriteDuo,
  "release-age": ReleaseTimeline,
  "artist-share": ArtistPortrait,
  comeback: ArtistSpotlight,
  reign: ArtistSpotlight,
  "volume-jump": MonthlyBars,
  "wide-month": MonthlyBars,
  "streak-story": StreakCalendar,
  identity: IdentitySculpture,
};
export default function Highlight({
  fact,
  copy,
  data,
  leadIn,
  notify = () => {},
}) {
  const Visual = VISUALS[fact.id];
  const compact = useCompactViewport();
  const fullTitle = renderCopy(copy.title, fact.tokens);
  const fullBody = renderCopy(copy.body, fact.tokens);
  const displayOptions = { maxNameLength: compact ? 44 : 80 };
  const title = renderCopy(copy.title, fact.tokens, displayOptions);
  const body = renderCopy(copy.body, fact.tokens, displayOptions);
  usePageActions({
    save: {
      label: "Save this story",
      run: () =>
        saveStoryCard({
          data,
          year: data.year,
          title: renderCopy(copy.title, fact.tokens),
          body: renderCopy(copy.body, fact.tokens),
          metrics: fact.metrics,
          demo: data.demo,
          filename: fact.id,
          visual: fact.visual,
        }),
    },
    evidence: (
      <>
        {fact.evidence.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </>
    ),
  });
  return (
    <div className={`slide-layout highlight-layout highlight-${fact.id}`}>
      <div className="slide-copy">
        <p className="eyebrow">{leadIn || "Your listening"}</p>
        {fact.id === "showdown" ? (
          <div className="race-title">
            <p className="race-teaser" aria-hidden="true">
              Two favorites. One finish line.
            </p>
            <h1
              id="slide-heading"
              tabIndex={-1}
              title={fullTitle}
              aria-label={fullTitle}
            >
              {title}
            </h1>
          </div>
        ) : (
          <h1
            id="slide-heading"
            tabIndex={-1}
            title={fullTitle}
            aria-label={fullTitle}
          >
            {title}
          </h1>
        )}
        <p
          className="slide-description"
          title={body !== fullBody ? fullBody : undefined}
        >
          <span aria-hidden={body !== fullBody ? true : undefined}>{body}</span>
          {body !== fullBody && (
            <span className="visually-hidden">{fullBody}</span>
          )}
        </p>
        {!!fact.metrics.length &&
          !["streak-story", "decade"].includes(fact.id) && (
            <div className="highlight-metrics">
              {fact.metrics.map((metric) => (
                <div key={metric.label}>
                  <strong>{metric.value}</strong>
                  <span>{metric.label}</span>
                </div>
              ))}
            </div>
          )}
      </div>
      <div className="highlight-visual">
        {Visual ? (
          <Visual fact={fact} data={data} />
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
