import { useEffect, useMemo, useRef, useState } from "react";
import { buildListeningThread } from "../../insights/listening-thread.js";
import CardThreadArrival from "../visuals/CardThreadArrival.jsx";
import TradingCardArtwork from "../visuals/TradingCardArtwork.jsx";
import { format, MONTHS } from "../format.js";
import "./RecapPoster.css";

export default function RecapPoster({
  data,
  onDownload,
  onPause,
  downloading = false,
  downloadStatus = "idle",
}) {
  const thread = useMemo(() => buildListeningThread(data), [data]);
  const [arriving, setArriving] = useState(
    () =>
      thread.eligible &&
      typeof window !== "undefined" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (!arriving) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => setArriving(false);
    const changed = () => {
      if (motion.matches) finish();
    };
    const timer = setTimeout(finish, 1250);
    motion.addEventListener("change", changed);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", changed);
    };
  }, [arriving]);
  const shell = useRef(null);
  const frame = useRef(0);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const move = (event) => {
    if (arriving) return;
    if (event.isPrimary === false) return;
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
  const artists = data.topArtists.filter((a) => a.name).slice(0, 5);
  const songs = data.topSongs.filter((s) => s.name).slice(0, 5);
  return (
    <div className="trading-card-wrap">
      <div
        className="trading-card-shell"
        data-story-interaction="card"
        ref={shell}
        onPointerMove={move}
        onPointerLeave={reset}
        onPointerCancel={reset}
        onPointerDown={(event) => {
          if (event.isPrimary === false) return;
          setArriving(false);
          onPause?.();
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
            {["front", "back"].map((side) => (
              <div
                key={side}
                className={`recap-poster trading-card-face${side === "back" ? " trading-card-back" : ""}`}
                aria-label={
                  side === "front"
                    ? "Your year in one card"
                    : songs.length
                      ? "Your top songs"
                      : "Your monthly listening"
                }
                aria-hidden={side === "back" ? !flipped : flipped}
                inert={side === "back" ? !flipped : flipped}
              >
                <TradingCardArtwork
                  data={data}
                  side={side}
                  revealThread={arriving}
                />
                <div className="card-foil" aria-hidden="true" />
                <div className="card-glare" aria-hidden="true" />
                <div className="visually-hidden">
                  <h2>
                    Apple Wrapped · {data.year}
                    {data.demo ? " · Sample" : ""}
                  </h2>
                  {side === "front" ? (
                    <>
                      {artists.length > 0 && <h3>Your top artists</h3>}
                      <ol aria-hidden={artists.length === 0}>
                        {artists.map((artist, i) => (
                          <li key={artist.id || i}>{artist.name}</li>
                        ))}
                      </ol>
                      {songs[0] && (
                        <p>
                          Your top song: {songs[0].name}, {songs[0].artist}.
                        </p>
                      )}
                      <p>{format(data.totals.minutes)} minutes of music.</p>
                    </>
                  ) : (
                    <>
                      <h3>
                        {songs.length
                          ? "Your top songs"
                          : "Your listening year"}
                      </h3>
                      {!songs.length && (
                        <>
                          <p>
                            {format(data.totals.minutes)} minutes of listening.
                          </p>
                          <ul>
                            {data.months
                              .filter((month) => Number.isFinite(month.minutes))
                              .map((month) => (
                                <li key={month.month}>
                                  {MONTHS[month.month - 1]}:{" "}
                                  {format(month.minutes)} minutes
                                </li>
                              ))}
                          </ul>
                        </>
                      )}
                      <ol aria-hidden={songs.length === 0}>
                        {songs.map((song, i) => (
                          <li key={song.id || i}>
                            {song.name}, {song.artist}
                            {Number.isFinite(song.plays)
                              ? `, ${format(song.plays)} plays`
                              : ""}
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          {arriving && (
            <CardThreadArrival
              thread={thread}
              onFinish={() => setArriving(false)}
            />
          )}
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
          onClick={() => {
            setArriving(false);
            setFlipped((value) => !value);
          }}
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
