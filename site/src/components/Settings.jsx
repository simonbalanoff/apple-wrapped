import { useAnimatedDialog } from "./useAnimatedDialog.js";
import { useState } from "react";
import FitViewport from "./FitViewport.jsx";
import { FilePicker } from "../insights/components.jsx";
import { exportReplay } from "../library.js";

export default function Settings({ replay, onClose, ai, onForget }) {
  const { dialogProps, dismiss } = useAnimatedDialog(onClose);
  const [tab, setTab] = useState("settings");
  const [feedback, setFeedback] = useState("");
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(
    String(Math.max(2015, (replay.data?.year || currentYear) - 1)),
  );
  const hasData = replay.data && !replay.data.demo;
  const busy =
    ["waiting-for-apple", "collecting"].includes(replay.phase) || ai?.preparing;
  return (
    <dialog
      className="app-modal settings-dialog"
      {...dialogProps}
      aria-labelledby="settings-heading"
    >
      <FitViewport>
        <div className="settings-content">
          <div className="settings-heading">
            <h2 id="settings-heading">Settings</h2>
            <button className="text-button modal-close" onClick={dismiss}>
              Close
            </button>
          </div>
          <div className="settings-tabs" aria-label="Settings sections">
            <button
              aria-pressed={tab === "settings"}
              onClick={() => setTab("settings")}
            >
              Settings
            </button>
            <button
              aria-pressed={tab === "years"}
              onClick={() => setTab("years")}
            >
              Your years & backups
            </button>
          </div>
          {tab === "years" ? (
            <>
              <h3>Bring another year along.</h3>
              <p>
                Import an older Replay to view that year’s recap. Each year is
                saved separately in this browser.
              </p>
              <label className="settings-select">
                Year to import
                <select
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
              </label>
              <div className="settings-actions">
                <button
                  className="button primary"
                  disabled={!replay.connected || busy}
                  onClick={() => {
                    if (replay.connect(Number(year))) dismiss();
                  }}
                >
                  Import {year} from Apple
                </button>
              </div>
              {!replay.connected && (
                <p>
                  Enable the extension and reload to import a different year
                  from Apple.
                </p>
              )}
              {!!replay.history?.length && (
                <label className="settings-select">
                  Open a saved year
                  <select
                    value={replay.data?.demo ? "" : replay.data?.year || ""}
                    disabled={busy}
                    onChange={(event) => {
                      const saved = replay.history.find(
                        (d) => d.year === Number(event.target.value),
                      );
                      if (saved) replay.restore(saved);
                    }}
                  >
                    <option value="" disabled>
                      Choose a year
                    </option>
                    {replay.history.map((d) => (
                      <option key={d.year} value={d.year}>
                        {d.year}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="settings-actions">
                {hasData && (
                  <button
                    className="button secondary"
                    disabled={busy}
                    onClick={() => {
                      exportReplay(replay.data);
                      setFeedback("Backup download started.");
                    }}
                  >
                    Save recap file
                  </button>
                )}
                <FilePicker
                  disabled={busy}
                  label="Restore a recap file"
                  onRead={(value) => {
                    replay.restore(value);
                    setFeedback(
                      `${value.year} is ready. Your other years are still saved.`,
                    );
                  }}
                />
              </div>
              <p className="settings-feedback" role="status">
                {feedback}
              </p>
              <p>
                Recap files include your favorites and listening stats. Keep a
                backup to restore your recap later. Apple login details are
                never included.
              </p>
            </>
          ) : (
            <>
              <h3>About your data</h3>
              <p>
                Your listening stats are saved in this browser. Your Apple login
                stays with Apple and the extension.
              </p>
              <p>
                Wrapped uses Apple’s Replay summaries. Some months or statistics
                may not be available yet. This is an independent project, not
                affiliated with Apple.
              </p>
              {ai && (
                <section className="ai-setting">
                  <label>
                    <input
                      type="checkbox"
                      checked={ai.enabled}
                      disabled={!ai.available && !ai.enabled}
                      onChange={(event) => ai.setEnabled(event.target.checked)}
                    />
                    <span>AI-written stories</span>
                  </label>
                  <p>
                    {ai.available
                      ? "When enabled, a short summary of your listening is sent to Anthropic to choose and write your highlights. Your Apple login is never included. Results are cached when you watch again."
                      : "AI stories aren’t available on this setup. You’ll still get personalized highlights calculated from your stats."}
                  </p>
                  {ai.enabled && (
                    <p>
                      If AI is unavailable, the calculated recap still works.
                    </p>
                  )}
                </section>
              )}
              {hasData && (
                <>
                  <div className="settings-actions">
                    <button
                      className="button secondary"
                      disabled={!replay.connected || busy}
                      onClick={() => {
                        if (replay.connect(replay.data.year)) dismiss();
                      }}
                    >
                      Refresh my Replay
                    </button>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => {
                        dismiss(() => {
                          (onForget || replay.forget)();
                        });
                      }}
                    >
                      Forget my data
                    </button>
                  </div>
                  {!replay.connected && (
                    <p>
                      To refresh your stats, enable the extension and reload
                      this page.
                    </p>
                  )}
                  {replay.data.coverage?.monthlyNext && (
                    <p>
                      This import is partial. Apple has additional monthly
                      summaries.
                    </p>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </FitViewport>
    </dialog>
  );
}
