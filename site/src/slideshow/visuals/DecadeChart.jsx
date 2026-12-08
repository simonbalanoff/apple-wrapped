import { format } from "../format.js";
export default function DecadeChart({ fact }) {
  const max = Math.max(...fact.visual.decades.map((item) => item.value));
  return (
    <div className="decade-chart" data-dense={fact.visual.decades.length > 6}>
      {fact.visual.decades.map((item) => (
        <div key={item.name}>
          <div>
            <span>{item.name}</span>
            <span>{format(item.value)} plays</span>
          </div>
          <span className="decade-track">
            <span style={{ width: `${(item.value / max) * 100}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}
