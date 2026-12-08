import Cover from "../../components/Cover.jsx";
import "./Opening.css";
export default function Opening({ data }) {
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
        {!!favorites.length && (
          <>
            <div className="opening-sleeves">
              {favorites.map((song, i) => {
                const slot = [0, -1, 1, -2, 2][i];
                return (
                  <div
                    key={song.id || i}
                    style={{
                      "--sleeve-slot": slot,
                      "--sleeve-distance": Math.abs(slot),
                      "--sleeve-index": i,
                      zIndex: favorites.length - i,
                    }}
                  >
                    <Cover item={song} />
                  </div>
                );
              })}
            </div>
            <span className="opening-art-caption">
              The soundtrack was yours.
            </span>
          </>
        )}
      </div>
    </div>
  );
}
