import { useAnimatedDialog } from "../components/useAnimatedDialog.js";
import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import FitViewport from "../components/FitViewport.jsx";
import { exportReplay } from "../library.js";
import "./PageOptions.css";
import { GITHUB_URL } from "../project.js";

const ActionsContext = createContext(null);
export function PageOptionsProvider({ children }) {
  const entries = useRef(new Map());
  // Registration uses refs: pages can update their current selection without
  // causing a provider/page render loop. The menu reads the latest callbacks.
  const registry = useMemo(
    () => ({
      entries,
      register: (id, value) => entries.current.set(id, value),
      remove: (id) => entries.current.delete(id),
    }),
    [],
  );
  return (
    <ActionsContext.Provider value={registry}>
      {children}
    </ActionsContext.Provider>
  );
}
export function usePageActions(actions) {
  const registry = useContext(ActionsContext),
    id = useId();
  useLayoutEffect(() => {
    if (!registry) return;
    registry.register(id, actions);
    return () => registry.remove(id);
  }, [registry, id, actions]);
}
function OptionsDialog({ entries, data, title, onClose }) {
  const { dialogProps, dismiss } = useAnimatedDialog(onClose);
  const [showEvidence, setShowEvidence] = useState(false),
    [busy, setBusy] = useState(null),
    [feedback, setFeedback] = useState(null);
  const actions = [...entries.current.values()];
  const saves = actions.flatMap((item) =>
    Array.isArray(item.save) ? item.save : item.save ? [item.save] : [],
  );
  const evidence = actions.flatMap((item) =>
    item.evidence ? [item.evidence] : [],
  );
  const save = async (run, key) => {
    if (busy !== null) return;
    setBusy(key);
    setFeedback(null);
    try {
      await run();
      setFeedback({ key, message: "Download started.", error: false });
    } catch {
      setFeedback({
        key,
        message: "Couldn’t save this image. Please try again.",
        error: true,
      });
    } finally {
      setBusy(null);
    }
  };
  return (
    <dialog
      className="app-modal page-options-dialog"
      {...dialogProps}
      aria-labelledby="page-options-heading"
    >
      <FitViewport>
        <div className="page-options-content">
          <div className="page-options-heading">
            <div>
              <p className="eyebrow">{title}</p>
              <h2 id="page-options-heading">Page options</h2>
            </div>
            <button className="text-button modal-close" onClick={dismiss}>
              Close
            </button>
          </div>
          <div className="page-options-actions">
            {saves.map((action, index) => (
              <button
                key={index}
                disabled={busy !== null}
                onClick={() => save(action.run, index)}
              >
                {busy === index
                  ? "Saving…"
                  : feedback?.key === index && !feedback.error
                    ? "Saved ✓"
                    : action.label}
              </button>
            ))}
            {!saves.some((action) => action.label === "Save my recap file") && (
              <button
                disabled={busy !== null}
                onClick={() => save(() => exportReplay(data), "file")}
              >
                Save recap file
              </button>
            )}
            <button
              aria-expanded={showEvidence}
              aria-controls="page-calculation"
              onClick={() => setShowEvidence((value) => !value)}
            >
              {evidence.length
                ? "How this was calculated"
                : "About these stats"}
            </button>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              View on GitHub
            </a>
          </div>
          <p
            className={`page-options-feedback${feedback?.error ? " is-error" : ""}`}
            role={feedback?.error ? "alert" : "status"}
          >
            {feedback?.message || ""}
          </p>
          {showEvidence && (
            <div id="page-calculation" className="page-calculation">
              {evidence.length ? (
                evidence.map((item, index) => <div key={index}>{item}</div>)
              ) : (
                <p>
                  These figures come from your Apple Replay summaries. Missing
                  months and metrics stay missing. Rankings and summaries are
                  not a complete playback log.
                </p>
              )}
            </div>
          )}
        </div>
      </FitViewport>
    </dialog>
  );
}
export default function PageOptions({ data, title, onOpen, notify }) {
  const registry = useContext(ActionsContext),
    [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="page-options-trigger"
        aria-label="Page options"
        title="Page options"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          onOpen?.();
          setOpen(true);
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      </button>
      {open && (
        <OptionsDialog
          entries={registry.entries}
          data={data}
          title={title}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
