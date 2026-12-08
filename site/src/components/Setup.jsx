import { useEffect } from "react";
import ExtensionInstall from "./ExtensionInstall.jsx";
import { getSetupState } from "./setup-state.js";
import RecapPreview from "./RecapPreview.jsx";
import "./Home.css";

export default function Setup({ replay, onStart, onSample }) {
  const state = getSetupState(replay);
  const busy = state === "importing";
  useEffect(() => {
    if (!["connect", "ready"].includes(state)) return;
    try {
      sessionStorage.removeItem("apple-wrapped.install-step.v1");
    } catch {}
  }, [state]);
  const connect = () => {
    if (!replay.connect()) replay.check();
  };
  return (
    <main className="home-content" data-home-state={state}>
      <section className="home-intro" aria-labelledby="home-heading">
        <p className="home-eyebrow">
          {state === "ready"
            ? "Your Replay is here"
            : "A closer look at your Apple Music"}
        </p>
        <h1 id="home-heading">
          Your year, <br />
          in music.
        </h1>
        <p className="home-description">
          See your favorites and the listening habits behind them.
        </p>
      </section>
      <div className="home-showcase">
        <RecapPreview data={state === "ready" ? replay.data : null} />
      </div>
      <section
        className="setup-panel"
        aria-labelledby="setup-heading"
        data-setup-state={state}
        key={state}
      >
        {state === "checking" && (
          <>
            <div className="status-icon">
              <span className="spinner" aria-hidden="true" />
            </div>
            <h2 id="setup-heading">Checking the extension…</h2>
            <p role="status">Looking for the extension in this browser.</p>
          </>
        )}
        {state === "install" && <ExtensionInstall replay={replay} />}
        {(state === "connect" || state === "error") && (
          <>
            <span className="setup-status">Extension connected</span>
            <h2 id="setup-heading">Import your Replay</h2>
            <p>
              Sign in on Apple Music. The extension uses your Apple sign-in
              cookie locally to read Replay, then sends only listening stats to
              this page.
            </p>
            {replay.error && (
              <p className="error" role="alert">
                {replay.error}
              </p>
            )}
            <button className="button primary" onClick={connect}>
              {state === "error" ? "Try again" : "Connect Apple Music"}
            </button>
            <a
              className="import-privacy"
              href={`${import.meta.env.BASE_URL}privacy.html`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Privacy & permissions ↗
            </a>
          </>
        )}
        {state === "importing" && (
          <>
            <div className="status-icon">
              <span className="spinner" aria-hidden="true" />
            </div>
            <h2 id="setup-heading">
              {replay.phase === "collecting"
                ? "Importing your Replay…"
                : "Sign in to Apple Music"}
            </h2>
            <p role="status">
              {replay.phase === "collecting"
                ? "Keep this page open. Your stats are on their way."
                : "Sign in on the Apple Music tab. We’ll take it from there."}
            </p>
            <div
              className="import-progress"
              aria-label={
                replay.phase === "collecting"
                  ? "Signed in. Import in progress."
                  : "Waiting for Apple Music sign-in."
              }
            >
              <span data-current={replay.phase !== "collecting"}>Sign in</span>
              <i aria-hidden="true" />
              <span data-current={replay.phase === "collecting"}>
                Import Replay
              </span>
            </div>
            <button className="text-button" onClick={replay.cancel}>
              Cancel import
            </button>
          </>
        )}
        {state === "ready" && (
          <>
            <h2 id="setup-heading" className="home-sr-only">
              Your Wrapped is ready
            </h2>
            <p className="ready-summary">
              <span />
              Your Replay is imported.
            </p>
            {replay.error && (
              <p className="error" role="alert">
                {replay.error} Your previous import is still available.
              </p>
            )}
            <button className="button primary" onClick={onStart}>
              Start my Wrapped
            </button>
          </>
        )}
        {!busy && state !== "ready" && (
          <button className="home-preview-action" onClick={onSample}>
            Preview with sample data <span aria-hidden="true">→</span>
          </button>
        )}
      </section>
    </main>
  );
}
