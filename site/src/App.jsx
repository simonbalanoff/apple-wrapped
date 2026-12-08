import { useState } from "react";
import { useStoryPlan } from "./stories/useStoryPlan.js";
import { useReplay } from "./useReplay.js";
import ProceduralBackground from "./visuals/ProceduralBackground.jsx";
import { backgroundSeed } from "./visuals/procedural-background.js";
import ThreadMark from "./components/ThreadMark.jsx";
import Setup from "./components/Setup.jsx";
import Settings from "./components/Settings.jsx";
import FitViewport from "./components/FitViewport.jsx";
import StoryPlayer from "./slideshow/StoryPlayer.jsx";
import { canViewReplay } from "./slideshow/registry.js";
import { GITHUB_URL } from "./project.js";

export default function App({ initialData = null, initialView = "setup" }) {
  const replay = useReplay(initialData);
  const ai = useStoryPlan(replay.data);
  const forget = () => {
    ai.forget();
    replay.forget();
  };
  const [view, setView] = useState(initialView);
  const [settings, setSettings] = useState(false);
  const ready = canViewReplay(replay.data);
  const showingStory = view === "story" && ready && replay.phase === "idle";
  const start = async () => {
    if (ready && !["waiting-for-apple", "collecting"].includes(replay.phase)) {
      if (replay.phase === "error") replay.cancel();
      replay.notify("");
      try {
        await ai.prepare();
        setView("story");
      } catch {
        /* Cancelled preparation keeps the homepage open. */
      }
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
          plan={ai.plan}
          notify={replay.notify}
          onExit={() => {
            if (replay.data.demo) replay.dismissSample();
            setView("setup");
          }}
        />
      ) : (
        <div className="home-shell">
          <ProceduralBackground
            scene="home"
            seed={backgroundSeed(replay.data)}
          />
          <header className="nav">
            <a className="wordmark" href="#">
              <ThreadMark />
              Apple Wrapped
            </a>
            <div className="nav-actions">
              <a
                className="text-button github-link"
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub
              </a>
              <button className="text-button" onClick={() => setSettings(true)}>
                Settings
              </button>
            </div>
          </header>
          <div className="home-stage">
            <FitViewport>
              <Setup
                replay={replay}
                onStart={start}
                onSample={sample}
                preparing={ai.preparing}
                onCancelPreparation={ai.cancel}
              />
            </FitViewport>
          </div>
          <footer className="footer">
            <span>Your stats are saved in this browser.</span>
            <span>Not affiliated with Apple.</span>
          </footer>
        </div>
      )}
      {settings && (
        <Settings
          replay={replay}
          ai={ai}
          onForget={forget}
          onClose={() => setSettings(false)}
        />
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
