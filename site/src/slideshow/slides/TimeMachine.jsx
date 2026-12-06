import { useState } from "react";
import { compareYears } from "../../insights/music.js";
import { Evidence, Metrics, Picker } from "../../insights/components.jsx";
import { format } from "../format.js";
import Cover from "../../components/Cover.jsx";
import "./Insights.css";
import { DEMO_HISTORY } from "../../demo.js";
export default function TimeMachine({
  data,
  history = data.demo ? DEMO_HISTORY : [],
}) {
  const years = history
    .filter((d) => d.year < data.year && d.demo === data.demo)
    .sort((a, b) => b.year - a.year);
  const [year, setYear] = useState(String(years[0].year)),
    older = years.find((y) => String(y.year) === year) || years[0];
  const result = compareYears(data, older);
  const difference = result.minutesDifference;
  return (
    <div className="slide-layout insight-layout time-machine-layout">
      <div className="time-machine-years" aria-hidden="true">
        <span>{older.year}</span>
        <i />
        <span>{data.year}</span>
      </div>
      <div className="slide-copy">
        <p className="eyebrow">
          Time machine · {older.year} to {data.year}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          Some favorites stayed.
          <br />
          Some changed.
        </h1>
        <Picker
          label="Compare with"
          value={String(older.year)}
          onChange={setYear}
        >
          {years.map((y) => (
            <option key={y.year} value={y.year}>
              {y.year}
            </option>
          ))}
        </Picker>
        <Metrics
          items={[
            {
              value: format(result.artists.shared.length),
              label: `artists in both returned top-${Math.max(result.artists.firstCount, result.artists.secondCount)} lists`,
            },
            {
              value: `${difference > 0 ? "+" : ""}${format(Math.abs(difference))}${difference < 0 ? " fewer" : ""}`,
              label: "reported listening minutes vs. " + older.year,
            },
            result.releaseAgeChange !== null && {
              value: `${result.releaseAgeChange > 0 ? "+" : ""}${result.releaseAgeChange}`,
              label: "years · change in average release age",
            },
          ]}
        />
        <Evidence>
          Compares the top 20 returned items from each imported year. “New to
          this list” does not mean newly discovered. These imports contain{" "}
          {result.currentMonths} and {result.previousMonths} monthly summaries;
          availability and the current year’s cutoff can differ. Total minutes
          are compared as reported, without assuming full calendar-year
          coverage.
        </Evidence>
      </div>
      <div className="comparison-panel">
        <h2>Still with you</h2>
        {result.artists.shared.length ? (
          <div className="comparison-names">
            {result.artists.shared.slice(0, 4).map((a, i) => (
              <div key={i}>
                <Cover item={a} />
                <strong>{a.name}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p>No exact artist matches in these returned lists.</p>
        )}
        <h2>New to your returned list</h2>
        <p>
          {result.artists.onlyFirst
            .slice(0, 4)
            .map((a) => a.name)
            .join(" · ") ||
            "Every returned artist also appears in the earlier list."}
        </p>
        <h2>Songs that carried over</h2>
        <p>
          {result.songs.shared
            .slice(0, 3)
            .map((s) => s.name)
            .join(" · ") || "No exact song matches in these returned lists."}
        </p>
      </div>
    </div>
  );
}
