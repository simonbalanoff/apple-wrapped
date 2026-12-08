import { usePageActions } from "../PageOptions.jsx";
import { useState } from "react";
import { artistCards } from "../../insights/music.js";
import { Evidence, Metrics } from "../../insights/components.jsx";
import { saveStoryCard } from "../../card-share.js";
import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
import "./Insights.css";

export default function ArtistCards({ data, notify = () => {} }) {
  const cards = artistCards(data),
    [selected, setSelected] = useState(0);
  const card = cards[selected],
    { artist, favorite, wins, share } = card;
  const metrics = [
    Number.isFinite(artist.minutes) && {
      value: format(artist.minutes),
      label: "minutes together",
    },
    share !== null && {
      value: `${share.toFixed(1)}%`,
      label: "of your annual listening minutes",
    },
    wins.length > 0 && {
      value: format(wins.length),
      label: "returned months at number one",
    },
  ].filter(Boolean);
  usePageActions({
    save: {
      label: "Save artist card",
      run: async () => {
        try {
          await saveStoryCard({
            year: data.year,
            title: artist.name,
            body: favorite
              ? `Highest-ranked returned song: ${favorite.name}`
              : "One of your artists of the year.",
            metrics,
            demo: data.demo,
            filename: `artist-${selected + 1}`,
            visual: { artist, song: favorite },
          });
          notify("Your artist card is ready to share.");
        } catch {
          notify("Could not save your artist card. Please try again.");
        }
      },
    },
  });
  return (
    <div className="slide-layout insight-layout artist-cards-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your artist collection</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {artist.name}
        </h1>
        <div className="insight-tabs" aria-label="Choose an artist">
          {cards.map((c, i) => (
            <button
              key={i}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              {c.artist.name}
            </button>
          ))}
        </div>
        <Metrics items={metrics} />
        <Evidence>
          Minutes and rankings come from Apple’s annual summary. Monthly wins
          count only returned months.{" "}
          {card.uniqueTracks !== null
            ? `Apple reports ${format(card.uniqueTracks)} unique songs for this artist. `
            : ""}
          {format(card.tracks.length)} tracks in your imported favorites have
          this exact artist credit; collaborations are not split. This is not a
          global fan ranking.
        </Evidence>
      </div>
      <article
        key={artist.id || artist.name}
        className="artist-collectible"
        aria-label={`${artist.name} artist card`}
      >
        <div className="collectible-top">
          <span>Apple Wrapped</span>
          <span>
            {data.year} · No. {selected + 1}
          </span>
        </div>
        <Cover item={artist} />
        <h2>{artist.name}</h2>
        {favorite && (
          <div className="collectible-favorite">
            <span>Highest-ranked returned song</span>
            <strong>{favorite.name}</strong>
            {Number.isFinite(favorite.plays) && (
              <p>{format(favorite.plays)} plays</p>
            )}
          </div>
        )}
        <span className="collectible-footer">A year well spent.</span>
      </article>
    </div>
  );
}
