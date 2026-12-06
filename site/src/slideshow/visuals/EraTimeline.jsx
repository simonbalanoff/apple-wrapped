import Cover from "../../components/Cover.jsx";
import { MONTHS } from "../format.js";
export default function EraTimeline({ fact }) {
  return (
    <div>
      <ol className="era-timeline">
        {fact.visual.eras.map((era) => (
          <li key={era.start}>
            <Cover item={era.artist} />
            <div>
              <span>
                {MONTHS[era.start - 1]}
                {era.end !== era.start ? `–${MONTHS[era.end - 1]}` : ""}
              </span>
              <strong>{era.artist.name}</strong>
            </div>
          </li>
        ))}
      </ol>
      {fact.visual.totalEras > 6 && (
        <p className="small-note">
          Six of {fact.visual.totalEras} monthly chapters are shown.
        </p>
      )}
    </div>
  );
}
