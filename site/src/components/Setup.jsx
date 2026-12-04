import { canViewReplay } from "../slideshow/registry.js";
import { format } from "../slideshow/format.js";

export default function Setup({ replay, onStart, onSample }) {
  const busy = ["waiting-for-apple", "collecting"].includes(replay.phase);
  const ready = canViewReplay(replay.data) && !replay.data.demo;
  const connect = () => {
    if (!replay.connect())
      replay.notify(
        "Install or reload the companion, then check the connection.",
      );
  };
  return (
    <main className="setup">
      <section className="setup-hero">
        <p className="eyebrow">YOUR MUSIC. YOUR MAIN CHARACTER MOMENT.</p>
        <h1>
          A year worth
          <br />
          <em>replaying.</em>
        </h1>
        <p className="intro">
          The obsessions. The plot twists. That one song, again.
          <br />
          Turn your Apple Music Replay into a story only you could tell.
        </p>
        <div className="hero-preview" aria-hidden="true">
          <div className="preview-orbit" />
          <div className="preview-card preview-purple">
            <span>YOUR OWN LITTLE UNIVERSE</span>
            <strong>
              GOOD
              <br />
              <i>TASTE.</i>
            </strong>
            <div className="preview-disc" />
          </div>
          <div className="preview-card preview-lime">
            <span>EVERY REPEAT HAS A REASON</span>
            <strong>
              ONE
              <br />
              MORE
              <br />
              <i>TIME.</i>
            </strong>
            <span>YOUR YEAR, REMIXED.</span>
          </div>
          <span className="preview-sticker">
            SOUND
            <br />
            LIKE YOU?
          </span>
        </div>
        <p className="privacy-line">
          Local app. Personal stats. Sign in directly with Apple.
        </p>
      </section>
      <section className="setup-panel" aria-labelledby="setup-heading">
        <div className="panel-heading">
          <span className="eyebrow">THE PRE-SHOW</span>
          <h2 id="setup-heading">
            Let’s get you
            <br />
            wrapped.
          </h2>
          <p>One small companion. Your whole year in music.</p>
        </div>
        <ol className="setup-steps">
          <li>
            <div className="step-number" aria-hidden="true">
              01
            </div>
            <div>
              <h3>Meet your companion</h3>
              <p>
                Download and unzip the Chrome extension. It brings your Replay
                back here.
              </p>
              <a
                className="button secondary"
                href="/apple-wrapped-companion.zip"
                download
              >
                Download companion
              </a>
              <details>
                <summary>How do I install it?</summary>
                <p>
                  In desktop Chrome or Edge, open{" "}
                  <code>chrome://extensions</code> or{" "}
                  <code>edge://extensions</code>. Enable{" "}
                  <strong>Developer mode</strong>, choose{" "}
                  <strong>Load unpacked</strong>, and select the unzipped folder
                  containing <code>manifest.json</code>.
                </p>
                <p>
                  Already installed from this repo? Reload the extension, then
                  refresh this page.
                </p>
              </details>
            </div>
          </li>
          <li>
            <div
              className={`step-number ${replay.connected ? "step-done" : ""}`}
              aria-hidden="true"
            >
              {replay.connected ? "✓" : "02"}
            </div>
            <div>
              <h3>Check the connection</h3>
              <p role="status">
                {replay.connected
                  ? "Your companion is connected. You’re good to go."
                  : "Once installed, check that the companion is ready."}
              </p>
              <button
                className="text-button"
                onClick={() => {
                  replay.check();
                  if (!replay.connected)
                    replay.notify(
                      "Checking for your companion. If it stays disconnected, refresh this page after installing.",
                    );
                }}
              >
                Check connection
              </button>
            </div>
          </li>
          <li>
            <div
              className={`step-number ${ready ? "step-done" : ""}`}
              aria-hidden="true"
            >
              {ready ? "✓" : "03"}
            </div>
            <div>
              <h3>Bring in your Replay</h3>
              <p>
                {busy
                  ? replay.phase === "collecting"
                    ? "Collecting your released summaries. We’ll bring you back when they’re ready."
                    : "Finish signing in on the Apple Music tab. Keep this page open."
                  : ready
                    ? `Your ${replay.data.year} Replay is ready. ${format(replay.data.totals.minutes)} minutes of you.`
                    : "Connect Apple Music and sign in on Apple’s Replay page. Your stats import automatically."}
              </p>
              {busy ? (
                <div className="import-status">
                  <span className="spinner" aria-hidden="true" />
                  <span role="status">
                    {replay.phase === "collecting"
                      ? "Collecting your Replay…"
                      : "Waiting for Apple…"}
                  </span>
                  <button className="text-button" onClick={replay.cancel}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  className="button secondary"
                  disabled={!replay.connected}
                  onClick={connect}
                >
                  {ready
                    ? "Refresh my Replay"
                    : replay.phase === "error"
                      ? "Try connecting again"
                      : "Connect Apple Music"}
                </button>
              )}
              {replay.error && (
                <p className="error" role="alert">
                  {replay.error}
                </p>
              )}
            </div>
          </li>
        </ol>
        <div className="showtime">
          <button
            className="button primary"
            disabled={!ready || busy}
            aria-describedby="ready-help"
            onClick={() => ready && !busy && onStart()}
          >
            See my Apple Wrapped
          </button>
          <p id="ready-help">
            {busy
              ? "Your story unlocks when collection finishes."
              : ready
                ? "Your soundtrack is ready. Take the stage."
                : "Collect your Replay to unlock your story."}
          </p>
          <button
            className="text-button sample-link"
            disabled={busy}
            onClick={onSample}
          >
            Take a peek with sample data
          </button>
        </div>
        {ready && (
          <button
            className="text-button forget-button"
            disabled={busy}
            onClick={replay.forget}
          >
            Forget my data
          </button>
        )}
      </section>
    </main>
  );
}
