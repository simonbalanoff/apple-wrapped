import { usePageActions } from "../PageOptions.jsx";
import { useState } from "react";
import { receipt, hasCount } from "../../insights/music.js";
import { Pager, Picker } from "../../insights/components.jsx";
import { downloadFile } from "../../library.js";
import Cover from "../../components/Cover.jsx";
import { MONTHS, format } from "../format.js";
import "./Insights.css";
const CATEGORIES = [
  ["songs", "Songs"],
  ["artists", "Artists"],
  ["albums", "Albums"],
  ["playlists", "Playlists"],
  ["genres", "Genres"],
];
const csv = (value) =>
  `"${String(value ?? "")
    .replace(/^[=+@\-\t\r]/, "'$&")
    .replaceAll('"', '""')}"`;
export default function Receipts({ data }) {
  const [category, setCategory] = useState("songs"),
    [month, setMonth] = useState("year"),
    [page, setPage] = useState(0);
  const result = receipt(
    data,
    category,
    month === "year" ? null : Number(month),
  );
  const pages = Math.ceil(result.items.length / 5),
    rows = result.items.slice(page * 5, page * 5 + 5);
  usePageActions({
    save: result.items.length
      ? {
          label: "Save this list",
          run: () => {
            const lines = [
              ["Rank", "Name", "Artist", "Plays", "Minutes"],
              ...result.items.map((item, i) => [
                item.rank || i + 1,
                item.name,
                item.artist,
                hasCount(item.plays) ? item.plays : "",
                hasCount(item.minutes) ? item.minutes : "",
              ]),
            ];
            downloadFile(
              lines.map((row) => row.map(csv).join(",")).join("\r\n"),
              "text/csv;charset=utf-8",
              `apple-wrapped-${data.year}-${category}-${month}.csv`,
            );
          },
        }
      : null,
    evidence: <p>{result.note} A dash means Apple didn’t supply the figure.</p>,
  });
  return (
    <div className="receipt-layout insight-layout">
      <div className="receipt-heading">
        <div>
          <p className="eyebrow">The numbers behind your year</p>
          <h1 id="slide-heading" tabIndex={-1}>
            Keep the receipts.
          </h1>
        </div>
        <Picker
          label="Period"
          value={month}
          onChange={(v) => {
            setMonth(v);
            setPage(0);
          }}
        >
          <option value="year">All of {data.year}</option>
          {data.months.map((m) => (
            <option key={m.month} value={m.month}>
              {MONTHS[m.month - 1]}
            </option>
          ))}
        </Picker>
        <label className="receipt-category-picker">
          <span>Category</span>
          <select
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(0);
            }}
          >
            {CATEGORIES.map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="insight-tabs" aria-label="Receipt category">
        {CATEGORIES.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={category === key}
            onClick={() => {
              setCategory(key);
              setPage(0);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="receipt-paper">
        <div className="receipt-columns">
          <span>Apple ranking</span>
          <span>Plays</span>
          <span>Minutes</span>
        </div>
        {rows.length ? (
          <ol className="receipt-rows" start={page * 5 + 1}>
            {rows.map((item, index) => (
              <li key={index}>
                <span className="receipt-rank">
                  {item.rank || page * 5 + index + 1}
                </span>
                <Cover item={item} />
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.artist}</span>
                </div>
                <span>{format(item.plays)}</span>
                <span>{format(item.minutes)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="receipt-empty">
            No ranking was included for this period.
          </p>
        )}
        <p className="receipt-note">
          {result.note} A dash means Apple didn’t supply the figure.
        </p>
      </div>
      <div className="receipt-footer">
        <Pager
          page={page}
          pages={pages}
          onChange={setPage}
          label="receipt results"
        />
      </div>
    </div>
  );
}
