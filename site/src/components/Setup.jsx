import { getSetupState } from "./setup-state.js";
import { format } from "../slideshow/format.js";

export default function Setup({
  replay,
  onStart,
  onSample,
  preparing = false,
  onCancelPreparation,
}) {
  const state = preparing ? "preparing" : getSetupState(replay);
  const busy = state === "importing" || preparing;
  const extensionsPage =
    typeof navigator !== "undefined" && /Edg\//.test(navigator.userAgent)
      ? "edge://extensions"
      : "chrome://extensions";
  const connect = () => {
    if (!replay.connect()) replay.check();
  };
  return (
    <main className="home-content">
      <section className="home-intro" aria-labelledby="home-heading">
        <h1 id="home-heading">
          Your year <br />
          in music.
        </h1>
        <p>
          Your top songs, favorite artists, and listening stats from Apple
          Music.
        </p>
        <div className="home-year" aria-hidden="true">
          {replay.data?.year || new Date().getFullYear()}
        </div>
      </section>
      <section
        className="setup-panel"
        aria-labelledby="setup-heading"
        data-setup-state={state}
      >
        {state === "preparing" && (
          <>
            <div className="status-icon">
              <span className="spinner" aria-hidden="true" />
            </div>
            <h2 id="setup-heading">Preparing your Wrapped…</h2>
            <p role="status">Choosing pages for your listening stats.</p>
            <button className="text-button" onClick={onCancelPreparation}>
              Cancel
            </button>
          </>
        )}
        {state === "checking" && (
          <>
            <div className="status-icon">
              <span className="spinner" aria-hidden="true" />
            </div>
            <h2 id="setup-heading">Checking the extension…</h2>
            <p role="status">Looking for the extension in this browser.</p>
          </>
        )}
        {state === "install" && (
          <>
            <h2 id="setup-heading">Install the extension</h2>
            <p>
              The extension imports your listening stats from Apple Music
              Replay.
            </p>
            <a
              className="button primary"
              href="/apple-wrapped-companion.zip"
              download
            >
              Download extension
            </a>
            <ol className="install-instructions">
              <li>Unzip the download.</li>
              <li>
                Open <code>{extensionsPage}</code>.
              </li>
              <li>
                Turn on <strong>Developer mode</strong>, click{" "}
                <strong>Load unpacked</strong>, and select the unzipped folder.
              </li>
            </ol>
            <button
              className="text-button"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <p className="setup-hint">
              Already installed? Enable it and reload.
            </p>
          </>
        )}
        {(state === "connect" || state === "error") && (
          <>
            <span className="setup-status">Extension connected</span>
            <h2 id="setup-heading">Import your Replay</h2>
            <p>
              Sign in on the Apple Music tab that opens. Your stats will appear
              here when the import finishes.
            </p>
            {replay.error && (
              <p className="error" role="alert">
                {replay.error}
              </p>
            )}
            <button className="button primary" onClick={connect}>
              {state === "error" ? "Try again" : "Connect Apple Music"}
            </button>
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
                ? "Keep this page open. We’ll let you know when the import finishes."
                : "Use the Apple Music tab to sign in. This page will update automatically."}
            </p>
            <button className="text-button" onClick={replay.cancel}>
              Cancel import
            </button>
          </>
        )}
        {state === "ready" && (
          <>
            <span className="setup-status">Replay imported</span>
            <h2 id="setup-heading">
              Your {replay.data.year} Wrapped is ready.
            </h2>
            <p>{format(replay.data.totals.minutes)} minutes of listening.</p>
            {replay.error && (
              <p className="error" role="alert">
                {replay.error} Your previous import is still available.
              </p>
            )}
            <button className="button primary" onClick={onStart}>
              See my Apple Wrapped
            </button>
          </>
        )}
        {!busy && state !== "ready" && (
          <div className="sample-option">
            <button className="text-button" onClick={onSample}>
              Preview with sample data
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
