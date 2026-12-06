import { useState } from "react";
import Cover from "../../components/Cover.jsx";
import { Metrics, Evidence, Pager } from "../../insights/components.jsx";
import { format } from "../format.js";
import "./Insights.css";
export default function AlbumCrate({ data }) {
  const albums = data.topAlbums.filter((a) => a.name).slice(0, 20),
    [index, setIndex] = useState(0);
  const album = albums[index],
    page = Math.floor(index / 5);
  return (
    <div className="slide-layout insight-layout album-crate-layout">
      <div className="slide-copy">
        <p className="eyebrow">Your album crate · No. {index + 1}</p>
        <h1 id="slide-heading" tabIndex={-1}>
          {album.name}
        </h1>
        <p className="slide-description">{album.artist}</p>
        <Metrics
          items={[
            Number.isFinite(album.minutes) && {
              value: format(album.minutes),
              label: "listening minutes",
            },
            Number.isFinite(album.plays) && {
              value: format(album.plays),
              label: "reported plays",
            },
          ]}
        />
        <Evidence>
          Albums follow Apple’s returned annual ranking. We don’t infer
          full-album listens or track coverage from a play count.
        </Evidence>
        <Pager
          page={index}
          pages={albums.length}
          onChange={setIndex}
          label="albums"
        />
      </div>
      <div className="album-crate">
        <div className="album-gallery">
          {albums.length > 1 && (
            <div className="album-neighbor neighbor-before" aria-hidden="true">
              <Cover
                item={albums[(index + albums.length - 1) % albums.length]}
              />
            </div>
          )}
          <div className="crate-record" key={album.id || album.name}>
            <Cover item={album} />
            <div className="vinyl-disc" aria-hidden="true">
              <span />
            </div>
          </div>
          {albums.length > 1 && (
            <div className="album-neighbor neighbor-after" aria-hidden="true">
              <Cover item={albums[(index + 1) % albums.length]} />
            </div>
          )}
        </div>
        <div className="crate-sleeves" aria-label="Choose an album">
          {albums.slice(page * 5, page * 5 + 5).map((a, i) => (
            <button
              key={i}
              aria-label={a.name}
              aria-pressed={index === page * 5 + i}
              onClick={() => setIndex(page * 5 + i)}
            >
              <Cover item={a} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
