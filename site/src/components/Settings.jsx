import { useEffect, useRef } from "react";
import FitViewport from "./FitViewport.jsx";

export default function Settings({ replay, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const hasData = replay.data && !replay.data.demo;
  const busy = ["waiting-for-apple", "collecting"].includes(replay.phase);
  return (
    <dialog
      className="settings-dialog"
      ref={ref}
      onCancel={onClose}
      aria-labelledby="settings-heading"
    >
      <FitViewport>
        <div className="settings-content">
          <div className="settings-heading">
            <h2 id="settings-heading">Settings</h2>
            <button className="text-button" onClick={onClose}>
              Close
            </button>
          </div>
          <h3>About your data</h3>
          <p>
            Your listening stats are saved in this browser. Your Apple login
            stays with Apple and the extension.
          </p>
          <p>
            Wrapped uses Apple’s Replay summaries. Some months or statistics may
            not be available yet. This is an independent project, not affiliated
            with Apple.
          </p>
          {hasData && (
            <>
              <div className="settings-actions">
                <button
                  className="button secondary"
                  disabled={!replay.connected || busy}
                  onClick={() => {
                    if (replay.connect()) onClose();
                  }}
                >
                  Refresh my Replay
                </button>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => {
                    replay.forget();
                    onClose();
                  }}
                >
                  Forget my data
                </button>
              </div>
              {!replay.connected && (
                <p>
                  To refresh your stats, enable the extension and reload this
                  page.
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
        </div>
      </FitViewport>
    </dialog>
  );
}
