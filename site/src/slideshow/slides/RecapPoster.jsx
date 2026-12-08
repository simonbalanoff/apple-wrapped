import { useEffect, useRef, useState } from "react";
import ThreadGraphic from "../visuals/ThreadGraphic.jsx";
import { buildListeningThread } from "../../insights/listening-thread.js";
import Cover from "../../components/Cover.jsx";
import { format } from "../format.js";
import "./RecapPoster.css";

export default function RecapPoster({
  data,
  onDownload,
  downloading = false,
  downloadStatus = "idle",
}) {
  const shell = useRef(null);
  const frame = useRef(0);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const move = (event) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (event.pointerType === "touch" && !event.buttons) return;
    const rect = shell.current.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(1, (event.clientX - rect.left) / rect.width),
    );
    const y = Math.max(
      0,
      Math.min(1, (event.clientY - rect.top) / rect.height),
    );
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      if (!shell.current) return;
      const style = shell.current.style;
      style.setProperty("--card-rx", `${(0.5 - y) * 4}deg`);
      style.setProperty("--card-ry", `${(x - 0.5) * 5}deg`);
      style.setProperty("--foil-x", `${35 + x * 30}%`);
      style.setProperty("--foil-y", `${30 + y * 35}%`);
      style.setProperty("--foil-shift", `${30 + (x + y) * 15}%`);
    });
  };
  const reset = () => {
    cancelAnimationFrame(frame.current);
    shell.current?.removeAttribute("style");
  };
  const thread = buildListeningThread(data);
  const artists = data.topArtists.filter((a) => a.name).slice(0, 5);
  const songs = data.topSongs.filter((s) => s.name).slice(0, 5);
  return (
    <div className="trading-card-wrap">
      <div
        className="trading-card-shell"
        ref={shell}
        onPointerMove={move}
        onPointerLeave={reset}
        onPointerCancel={reset}
        onPointerDown={(event) => {
          if (event.pointerType === "touch")
            event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        }}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") reset();
        }}
        onTouchStart={(event) => event.stopPropagation()}
        onTouchEnd={(event) => event.stopPropagation()}
      >
        <div className="trading-card-tilt">
          <div className={`trading-card-rotor${flipped ? " is-flipped" : ""}`}>
            <div
              className="recap-poster trading-card-face"
              aria-label="Your year in one card"
              aria-hidden={flipped}
              inert={flipped}
            >
              <div className="card-foil" aria-hidden="true" />
              <div className="card-glare" aria-hidden="true" />
              <div className="poster-masthead">
                <span>Apple Wrapped{data.demo ? " · Sample" : ""}</span>
                <strong>{data.year}</strong>
              </div>
              <div className="poster-edition">
                Listening collection <span>{data.year} edition</span>
              </div>
              {songs.length > 0 && (
                <div className="poster-sleeves" aria-hidden="true">
                  {songs.slice(0, 3).map((song, i) => (
                    <Cover item={song} key={song.id || i} />
                  ))}
                </div>
              )}
              <div className="poster-favorites">
                {artists.length > 0 && (
                  <div className="poster-artists">
                    <span className="poster-label">Your top artists</span>
                    <ol>
                      {artists.map((artist, i) => (
                        <li key={artist.id || i}>
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          <strong>{artist.name}</strong>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                {songs[0] && (
                  <div className="poster-song">
                    <span className="poster-label">Your top song</span>
                    <strong title={songs[0].name}>{songs[0].name}</strong>
                    <span>{songs[0].artist}</span>
                  </div>
                )}
              </div>
              {thread.eligible && (
                <div className="poster-thread" aria-hidden="true">
                  <ThreadGraphic thread={thread} miniature />
                </div>
              )}
              <div className="poster-minutes">
                <strong>{format(data.totals.minutes)}</strong>
                <span>minutes of music</span>
              </div>
            </div>
            <div
              className="recap-poster trading-card-face trading-card-back"
              aria-label="The songs behind your card"
              aria-hidden={!flipped}
              inert={!flipped}
            >
              <div className="card-foil" aria-hidden="true" />
              <div className="card-glare" aria-hidden="true" />
              <div className="poster-masthead">
                <span>Apple Wrapped{data.demo ? " · Sample" : ""}</span>
                <strong>{data.year}</strong>
              </div>
              <div className="card-back-heading">
                <span className="poster-label">Your listening collection</span>
                <h2>On repeat.</h2>
                <p>Your top {songs.length === 5 ? "five songs" : "songs"}.</p>
              </div>
              <ol
                className="card-back-songs"
                style={{ "--card-song-count": Math.max(1, songs.length) }}
              >
                {songs.map((song, i) => (
                  <li key={song.id || i}>
                    <span className="card-track-rank">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Cover item={song} />
                    <div className="card-track-credit">
                      <strong title={song.name}>{song.name}</strong>
                      <span title={song.artist}>{song.artist}</span>
                    </div>
                    {Number.isFinite(song.plays) && (
                      <span className="card-track-plays">
                        {format(song.plays)}
                        <small>plays</small>
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              <div className="card-back-seal">
                <span aria-hidden="true">✧</span>
                <span>
                  A year that sounds like you.
                  <br />
                  {data.year} · Personal collection
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="trading-card-controls">
        <button
          className="card-download"
          type="button"
          onClick={onDownload}
          disabled={downloading}
          aria-busy={downloading}
          title="Download the front and back together as one PNG"
        >
          <span aria-live="polite">
            {downloading
              ? "Preparing…"
              : downloadStatus === "saved"
                ? "Saved ✓"
                : "Download card"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          aria-label={
            flipped
              ? "Show the front of your recap card"
              : "Turn your recap card over"
          }
        >
          Turn card <span aria-hidden="true">↻</span>
        </button>
      </div>
      {downloadStatus === "error" && (
        <p className="card-download-feedback" role="alert">
          Couldn’t save your card. Please try again.
        </p>
      )}
    </div>
  );
}
