import ThreadGraphic from "../visuals/ThreadGraphic.jsx";
import { buildListeningThread } from "../../insights/listening-thread.js";
import Cover from "../../components/Cover.jsx";
import "./Opening.css";
export default function Opening({ data }) {
  const thread = buildListeningThread(data);
  const favorites = data.topSongs.filter((song) => song.name).slice(0, 5);
  return (
    <div className="opening-layout">
      <div className="opening-copy">
        <p className="eyebrow">Your Apple Wrapped</p>
        <h1 id="slide-heading" tabIndex={-1}>
          A year that
          <br />
          sounds like you.
        </h1>
        <p className="slide-description">
          The songs you returned to.
          <br />
          The favorites that stayed.
        </p>
      </div>
      <div className="opening-art" aria-hidden="true">
        <div className="replay-year">{data.year}</div>
        {thread.eligible ? (
          <div className="opening-thread">
            <ThreadGraphic thread={thread} miniature />
            <div className="opening-thread-artwork">
              {favorites.slice(0, 3).map((song, i) => (
                <Cover item={song} key={song.id || i} />
              ))}
            </div>
          </div>
        ) : (
          !!favorites.length && (
            <div className="opening-sleeves">
              {favorites.map((song, i) => (
                <div
                  key={song.id || i}
                  style={{
                    "--sleeve-index": i,
                    "--sleeve-distance": Math.abs(
                      i - (favorites.length - 1) / 2,
                    ),
                  }}
                >
                  <Cover item={song} />
                </div>
              ))}
            </div>
          )
        )}
        {!!favorites.length && (
          <span className="opening-art-caption">
            {thread.eligible
              ? "A year of favorites. A thread of your own."
              : "The soundtrack was yours."}
          </span>
        )}
      </div>
    </div>
  );
}
