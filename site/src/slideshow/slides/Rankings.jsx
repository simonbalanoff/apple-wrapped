import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
import "./Rankings.css";

const CATEGORIES = {
  songs: {
    field: "topSongs",
    title: "Your top songs.",
    total: "songs",
    unit: "songs",
    metric: "plays",
  },
  artists: {
    field: "topArtists",
    title: "Your top artists.",
    total: "artists",
    unit: "artists",
    metric: "minutes",
  },
  albums: {
    field: "topAlbums",
    title: "Your top albums.",
    total: "albums",
    unit: "albums",
    metric: "minutes",
  },
  genres: {
    field: "topGenres",
    title: "Your top genres.",
    total: "genres",
    unit: "genres",
    metric: "minutes",
  },
  playlists: {
    field: "playlists",
    title: "Your top playlists.",
    metric: "minutes",
  },
};
export default function Rankings({ data, category = "songs", leadIn }) {
  const config = CATEGORIES[category],
    items = data[config.field].filter((item) => item?.name).slice(0, 5);
  const total = config.total ? data.totals[config.total] : null;
  return (
    <div className={`ranking-layout ranking-${category}`}>
      <div className="ranking-heading">
        <p className="eyebrow">
          {(leadIn || "Your favorites").replace(/\.+$/, "")} ·{" "}
          {items.length === 5 ? "Top five" : `${items.length} available`}
        </p>
        <h1 id="slide-heading" tabIndex={-1}>
          {config.title}
        </h1>
        {Number.isFinite(total) && (
          <p className="slide-description">
            {format(total)} {config.unit} in your year.
          </p>
        )}
      </div>
      <ol className="ranking-collection">
        {items.map((item, index) => {
          const metric = Number.isFinite(item[config.metric])
            ? config.metric
            : Number.isFinite(item.plays)
              ? "plays"
              : Number.isFinite(item.minutes)
                ? "minutes"
                : null;
          return (
            <li
              key={item.id || `${item.name}-${index}`}
              style={{ "--rank-index": index }}
            >
              <span className="collection-rank">
                {String(index + 1).padStart(2, "0")}
              </span>
              {category !== "genres" && <Cover item={item} />}
              <div className="collection-credit">
                {index === 0 && (
                  <span className="collection-winner">Your number one</span>
                )}
                <strong title={item.name}>{item.name}</strong>
                {item.artist && <span title={item.artist}>{item.artist}</span>}
              </div>
              {metric && (
                <div className="collection-metric">
                  <strong>{format(item[metric])}</strong>
                  <span>{metric}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="ranking-note">
        {category === "genres"
          ? "Apple’s genre ranking. Genre categories can overlap."
          : "From your annual Apple Music Replay."}
      </p>
    </div>
  );
}
