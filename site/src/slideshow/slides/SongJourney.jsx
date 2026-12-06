import { useState } from "react";
import Cover from "../../components/Cover.jsx";
import { receipt, summaryDate } from "../../insights/music.js";
import { Evidence, Metrics, Picker } from "../../insights/components.jsx";
import { MONTHS, format, date } from "../format.js";
import "./Insights.css";
const sameSong = (a, b) =>
  a.id && b.id ? a.id === b.id : a.name === b.name && a.artist === b.artist;
export default function SongJourney({ data }) {
  const songs = data.topSongs.filter((s) => s.name).slice(0, 3),
    [selected, setSelected] = useState("0"),
    song = songs[Number(selected)];
  const first = summaryDate(song.firstPlayed, data.year),
    last = summaryDate(song.lastPlayed, data.year);
  const ranks = Array.from({ length: 12 }, (_, i) => {
    const summary = data.months.find((m) => m.month === i + 1);
    const item = receipt(data, "songs", i + 1).items.find((s) =>
      sameSong(s, song),
    );
    return { month: i + 1, rank: item?.rank || null, missing: !summary };
  });
  return (
    <div className="slide-layout insight-layout">
      <div className="slide-copy">
        <p className="eyebrow">A closer listen</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {song.name}
        </h1>
        <p className="slide-description">{song.artist}</p>
        <Picker label="Song journey" value={selected} onChange={setSelected}>
          {songs.map((s, i) => (
            <option key={i} value={i}>
              {s.name}
            </option>
          ))}
        </Picker>
        <Metrics
          items={[
            Number.isFinite(song.plays) && {
              value: format(song.plays),
              label: "annual plays",
            },
            Number.isInteger(song.peakMonth) &&
              song.peakMonth >= 1 &&
              song.peakMonth <= 12 && {
                value: MONTHS[song.peakMonth - 1],
                label: "reported peak month",
              },
          ]}
        />
        {(first || last) && (
          <p className="small-note">
            First recorded in this summary: {date(first)}
            <br />
            Last recorded: {date(last)}
          </p>
        )}
        <Evidence>
          Dates belong to this annual summary and do not establish first-ever
          discovery. The chart shows only monthly ranks actually returned. A
          dash means the song was absent from the returned list or the month was
          missing; it does not mean zero plays.
        </Evidence>
      </div>
      <div className="journey-panel">
        <Cover item={song} />
        <h2>Monthly ranks returned</h2>
        <div className="journey-months">
          {ranks.map((m) => (
            <div
              key={m.month}
              style={{ "--bar-index": m.month - 1 }}
              title={`${MONTHS[m.month - 1]}: ${m.rank ? `rank ${m.rank}` : m.missing ? "month not returned" : "song not in returned list"}`}
            >
              <span className="journey-track">
                <span
                  style={{
                    height: m.rank
                      ? `${Math.max(12, 100 - (m.rank - 1) * 4.5)}%`
                      : "0%",
                  }}
                />
              </span>
              <strong>{m.rank ? `#${m.rank}` : "—"}</strong>
              <span>{MONTHS[m.month - 1].slice(0, 1)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
