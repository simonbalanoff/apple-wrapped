import { useState } from "react";
import { useReplay } from "./useReplay.js";
import Setup from "./components/Setup.jsx";
import StoryPlayer from "./slideshow/StoryPlayer.jsx";
import { canViewReplay } from "./slideshow/registry.js";

export default function App({ initialData = null, initialView = "setup" }) {
  const replay = useReplay(initialData);
  const [view, setView] = useState(initialView);
  const [showInfo, setShowInfo] = useState(false);
  const ready = canViewReplay(replay.data);
  const showingStory = view === "story" && ready && replay.phase === "idle";
  const start = () => {
    if (ready && !["waiting-for-apple", "collecting"].includes(replay.phase)) {
      if (replay.phase === "error") replay.cancel();
      replay.notify("");
      setView("story");
      window.scrollTo({ top: 0 });
    }
  };
  const sample = () => {
    replay.notify("");
    replay.sample();
    setView("story");
  };
  return (
    <>
      {showingStory ? (
        <StoryPlayer
          key={`${replay.data.importedAt}-${replay.data.demo}`}
          data={replay.data}
          onExit={() => {
            if (replay.data.demo) replay.dismissSample();
            setView("setup");
          }}
          notify={replay.notify}
        />
      ) : (
        <>
          <header className="nav">
            <a className="wordmark" href="#">
              Apple Wrapped<span>.</span>
            </a>
            <div className="nav-right">
              <span
                className={`companion-status ${replay.connected ? "connected" : ""}`}
              >
                {replay.connected
                  ? "Companion connected"
                  : "Local Chrome companion"}
              </span>
              <button
                className="text-button"
                aria-expanded={showInfo}
                aria-controls="data-info"
                onClick={() => setShowInfo((value) => !value)}
              >
                How it works
              </button>
            </div>
          </header>
          <Setup replay={replay} onStart={start} onSample={sample} />
          <footer className="footer">
            <span>YOUR YEAR. YOUR MUSIC. YOUR STORY.</span>
            <p>Independent project. Not affiliated with Apple.</p>
          </footer>
          {showInfo && (
            <section className="data-info" id="data-info">
              <h2>Your stats. Your computer.</h2>
              <p>
                The companion opens Apple Music so you can sign in directly with
                Apple. Cookies and tokens stay in the companion and Apple page.
                Only normalized listening stats reach this app and are saved in
                this browser until you choose “Forget my data.”
              </p>
              <p>
                Stories use released Replay summaries, not a complete playback
                log. Missing months aren’t counted as zero. Annual and monthly
                totals are kept independently; artist and genre credits may
                overlap. Apple’s private endpoints can change.
              </p>
              {ready && !replay.data.demo && (
                <p>
                  Imported{" "}
                  {new Date(replay.data.importedAt).toLocaleDateString()}.{" "}
                  {replay.data.coverage?.monthsReturned ??
                    replay.data.months.length}{" "}
                  released monthly summaries, {replay.data.topSongs.length}{" "}
                  returned top songs.{" "}
                  {replay.data.coverage?.monthlyNext
                    ? "Additional monthly pages remain; this import is partial."
                    : ""}
                </p>
              )}
            </section>
          )}
        </>
      )}
      <div
        className={`toast ${replay.notice ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {replay.notice}
      </div>
    </>
  );
}
