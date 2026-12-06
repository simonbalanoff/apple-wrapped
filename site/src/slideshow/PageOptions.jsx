import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useEffect,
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
function OptionsDialog({ entries, data, title, onClose, onBrowse, onError }) {
  const ref = useRef(null),
    [showEvidence, setShowEvidence] = useState(false),
    [busy, setBusy] = useState(false);
  const actions = [...entries.current.values()];
  const saves = actions.flatMap((item) => (item.save ? [item.save] : []));
  const evidence = actions.flatMap((item) =>
    item.evidence ? [item.evidence] : [],
  );
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const save = async (run) => {
    if (busy) return;
    setBusy(true);
    try {
      await run();
      onClose();
    } catch {
      onError?.("Could not save this page. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <dialog
      className="page-options-dialog"
      ref={ref}
      aria-labelledby="page-options-heading"
      onCancel={onClose}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <FitViewport>
        <div className="page-options-content">
          <div className="page-options-heading">
            <div>
              <p className="eyebrow">{title}</p>
              <h2 id="page-options-heading">Page options</h2>
            </div>
            <button className="text-button" onClick={onClose}>
              Close
            </button>
          </div>
          <div className="page-options-actions">
            {saves.map((action, index) => (
              <button
                key={index}
                disabled={busy}
                onClick={() => save(action.run)}
              >
                {busy ? "Saving…" : action.label}
              </button>
            ))}
            {!saves.some((action) => action.label === "Save my recap file") && (
              <button
                disabled={busy}
                onClick={() => save(() => exportReplay(data))}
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
            {onBrowse && (
              <button
                onClick={() => {
                  onClose();
                  onBrowse();
                }}
              >
                Browse all stats
              </button>
            )}
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              View on GitHub
            </a>
          </div>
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
export default function PageOptions({ data, title, onOpen, onBrowse, notify }) {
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
        <span aria-hidden="true">···</span>
      </button>
      {open && (
        <OptionsDialog
          entries={registry.entries}
          data={data}
          title={title}
          onClose={() => setOpen(false)}
          onBrowse={onBrowse}
          onError={notify}
        />
      )}
    </>
  );
}
