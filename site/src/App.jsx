import { useState } from "react";
import { useReplay } from "./useReplay.js";
import Setup from "./components/Setup.jsx";
import Settings from "./components/Settings.jsx";
import FitViewport from "./components/FitViewport.jsx";
import StoryPlayer from "./slideshow/StoryPlayer.jsx";
import { canViewReplay } from "./slideshow/registry.js";

export default function App({ initialData = null, initialView = "setup" }) {
  const replay = useReplay(initialData);
  const [view, setView] = useState(initialView);
  const [settings, setSettings] = useState(false);
  const ready = canViewReplay(replay.data);
  const showingStory = view === "story" && ready && replay.phase === "idle";
  const start = () => {
    if (ready && !["waiting-for-apple", "collecting"].includes(replay.phase)) {
      if (replay.phase === "error") replay.cancel();
      replay.notify("");
      setView("story");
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
          notify={replay.notify}
          onExit={() => {
            if (replay.data.demo) replay.dismissSample();
            setView("setup");
          }}
        />
      ) : (
        <div className="home-shell">
          <header className="nav">
            <a className="wordmark" href="#">
              Apple Wrapped
            </a>
            <button className="text-button" onClick={() => setSettings(true)}>
              Settings
            </button>
          </header>
          <div className="home-stage">
            <FitViewport>
              <Setup replay={replay} onStart={start} onSample={sample} />
            </FitViewport>
          </div>
          <footer className="footer">
            <span>Your listening stats stay in this browser.</span>
            <span>Not affiliated with Apple.</span>
          </footer>
        </div>
      )}
      {settings && (
        <Settings replay={replay} onClose={() => setSettings(false)} />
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
