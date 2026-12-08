import { useAnimatedDialog } from "./useAnimatedDialog.js";
import { useState } from "react";
import FitViewport from "./FitViewport.jsx";
import { FilePicker } from "../insights/components.jsx";
import { exportReplay } from "../library.js";
import "./Settings.css";

function Icon({ name, ...props }) {
  const paths = {
    close: "m6 6 12 12M18 6 6 18",
    refresh:
      "M20 7v5h-5M4 17v-5h5M6.1 7a7 7 0 0 1 11.6-1L20 9M4 15l2.3 3A7 7 0 0 0 17.9 17",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    upload: "M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5",
    arrow: "M5 12h14m-5-5 5 5-5 5",
    lock: "M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}

export default function Settings({ replay, onClose }) {
  const { dialogProps, dismiss } = useAnimatedDialog(onClose);
  const [feedback, setFeedback] = useState("");
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(
    String(Math.max(2015, (replay.data?.year || currentYear) - 1)),
  );
  const hasData = replay.data && !replay.data.demo;
  const history = replay.history || [];
  const busy = ["waiting-for-apple", "collecting"].includes(replay.phase);
  const hasSavedData = hasData || history.length > 0;
  const importYear = (value) => {
    if (replay.connect(value)) dismiss();
  };

  return (
    <dialog
      className="app-modal settings-dialog"
      {...dialogProps}
      aria-labelledby="settings-heading"
    >
      <FitViewport>
        <div className="settings-content">
          <header className="settings-heading">
            <h2 id="settings-heading">Settings</h2>
            <button
              className="settings-close"
              onClick={dismiss}
              aria-label="Close settings"
            >
              <Icon name="close" />
            </button>
          </header>

          <section className="settings-library" aria-label="Current recap">
            <div className="settings-library-copy">
              <span className="settings-kicker">Your recap</span>
              <strong>
                {hasData
                  ? replay.data.year
                  : replay.data?.demo
                    ? "Sample recap"
                    : "Your year awaits"}
              </strong>
              <span className="settings-storage">
                <i />
                {hasData
                  ? replay.data.coverage?.monthlyNext
                    ? "More months available"
                    : "Saved in this browser"
                  : replay.data?.demo
                    ? "Try it with your music"
                    : "Import your music to begin"}
              </span>
            </div>
            {hasData && (
              <button
                className="settings-refresh"
                disabled={!replay.connected || busy}
                onClick={() => importYear(replay.data.year)}
                aria-label="Refresh my Replay"
                title={
                  !replay.connected
                    ? "Connect the extension to refresh"
                    : "Refresh my Replay"
                }
              >
                <Icon name="refresh" />
                <span>Refresh</span>
              </button>
            )}
          </section>

          <section
            className="settings-section"
            aria-labelledby="settings-years-heading"
          >
            <h3 id="settings-years-heading">Your years</h3>
            {history.length > 0 && (
              <label className="settings-row">
                <span>Saved recap</span>
                <span className="settings-year-field settings-saved-year">
                  <select
                    aria-label="Open a saved year"
                    value={hasData ? replay.data.year : ""}
                    disabled={busy}
                    onChange={(event) => {
                      const saved = history.find(
                        (d) => d.year === Number(event.target.value),
                      );
                      if (saved) {
                        replay.restore(saved);
                        setFeedback(`${saved.year} recap opened.`);
                      }
                    }}
                  >
                    <option value="" disabled>
                      Choose year
                    </option>
                    {history.map((d) => (
                      <option key={d.year} value={d.year}>
                        {d.year}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
            )}
            <div className="settings-row">
              <label htmlFor="settings-import-year">Import from Apple</label>
              <div className="settings-import-controls">
                <span className="settings-year-field">
                  <select
                    id="settings-import-year"
                    value={year}
                    onChange={(event) => setYear(event.target.value)}
                  >
                    {Array.from(
                      { length: currentYear - 2015 + 1 },
                      (_, i) => currentYear - i,
                    ).map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </span>
                <button
                  className="settings-import"
                  disabled={!replay.connected || busy}
                  onClick={() => importYear(Number(year))}
                  aria-label={`Import ${year} from Apple`}
                >
                  <Icon name="arrow" />
                </button>
              </div>
            </div>
            <p className="settings-connection">
              <i data-connected={replay.connected} />
              {busy
                ? "Import in progress…"
                : replay.connected
                  ? "Extension connected"
                  : "Connect the extension to import or refresh"}
            </p>
          </section>

          <section
            className="settings-section settings-backups"
            aria-labelledby="settings-backup-heading"
          >
            <h3 id="settings-backup-heading">Recap files</h3>
            <div className="settings-backup-actions">
              <button
                className="settings-save"
                disabled={!hasData || busy}
                onClick={() => {
                  try {
                    exportReplay(replay.data);
                    setFeedback("Backup download started.");
                  } catch {
                    setFeedback("Couldn’t save your backup. Try again.");
                  }
                }}
              >
                <Icon name="download" />
                <span>Save backup</span>
              </button>
              <div className="settings-restore">
                <Icon name="upload" />
                <FilePicker
                  disabled={busy}
                  label="Restore file"
                  onRead={(value) => {
                    replay.restore(value);
                    setFeedback(`${value.year} recap restored.`);
                  }}
                />
              </div>
            </div>
          </section>

          <p className="settings-feedback" role="status">
            {feedback}
          </p>
          <footer className="settings-footer">
            <p>
              <Icon name="lock" />
              Your music stays in this browser.
            </p>
            {hasSavedData && (
              <div className="settings-removal">
                {confirmRemoval ? (
                  <>
                    <span>Remove all saved years?</span>
                    <button
                      className="settings-cancel"
                      onClick={() => setConfirmRemoval(false)}
                    >
                      Keep them
                    </button>
                    <button
                      className="settings-delete"
                      disabled={busy}
                      onClick={() => dismiss(() => replay.forget())}
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <button
                    className="settings-forget"
                    disabled={busy}
                    onClick={() => setConfirmRemoval(true)}
                  >
                    Remove saved data
                  </button>
                )}
              </div>
            )}
          </footer>
        </div>
      </FitViewport>
    </dialog>
  );
}
