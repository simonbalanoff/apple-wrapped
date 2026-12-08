import { usePageActions } from "../PageOptions.jsx";
import "./Lineup.css";
import RecapPoster from "./RecapPoster.jsx";
import { saveLineup } from "../../share.js";
export default function Lineup({ data, notify = () => {}, onExplore, leadIn }) {
  usePageActions({
    save: {
      label: "Save my lineup",
      run: async () => {
        try {
          await saveLineup(data);
          notify("Your recap is ready to share.");
        } catch {
          notify("Could not save your recap. Please try again.");
        }
      },
    },
  });
  return (
    <div className="lineup-layout">
      <div className="lineup-copy">
        <p className="eyebrow">
          {leadIn || `Your Apple Wrapped · ${data.year}`}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          Same time
          <br />
          next year?
        </h1>
        <p className="slide-description">
          Your favorites, all in one place.
          <br />A little of this year to keep.
        </p>
        {onExplore && (
          <button className="text-button lineup-explore" onClick={onExplore}>
            Explore albums, receipts & more
          </button>
        )}
      </div>
      <RecapPoster data={data} />
    </div>
  );
}
