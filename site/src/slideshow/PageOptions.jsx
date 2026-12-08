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
import { storyDownload } from "../story-download.js";
import "./PageOptions.css";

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
function OptionIcon({ name }) {
  const paths = {
    close: "m6 6 12 12M18 6 6 18",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    check: "m5 12 4 4L19 6",
    info: "M12 11v6M12 7h.01",
    chevron: "m8 10 4 4 4-4",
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
    >
      {name === "info" && <circle cx="12" cy="12" r="9" />}
      <path d={paths[name]} />
    </svg>
  );
}
function OptionsDialog({ entries, data, slide, title, onClose }) {
  const { dialogProps, dismiss } = useAnimatedDialog(onClose);
  const [showEvidence, setShowEvidence] = useState(false),
    [busy, setBusy] = useState(null),
    [feedback, setFeedback] = useState(null);
  const actions = [...entries.current.values()];
  const pageSaves = actions.flatMap((item) =>
    Array.isArray(item.save) ? item.save : item.save ? [item.save] : [],
  );
  const fallback = pageSaves.length ? null : storyDownload(data, slide);
  const saves = pageSaves.length ? pageSaves : fallback ? [fallback] : [];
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
        message: "Couldn’t download this file. Please try again.",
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
          <header className="page-options-heading">
            <div>
              <p className="page-options-kicker">Slide options</p>
              <h2 id="page-options-heading">{title}</h2>
            </div>
            <button
              className="page-options-close"
              onClick={dismiss}
              aria-label="Close page options"
            >
              <OptionIcon name="close" />
            </button>
          </header>
          {saves.length > 0 && (
            <div className="page-options-downloads" aria-label="Downloads">
              {saves.map((action, index) => {
                const saved = feedback?.key === index && !feedback.error;
                return (
                  <button
                    key={index}
                    className={
                      index === 0
                        ? "page-download-primary"
                        : "page-download-secondary"
                    }
                    disabled={busy !== null}
                    aria-busy={busy === index}
                    onClick={() => save(action.run, index)}
                  >
                    <span className="page-download-icon">
                      <OptionIcon name={saved ? "check" : "download"} />
                    </span>
                    <span className="page-download-copy">
                      <strong>
                        {busy === index
                          ? "Saving…"
                          : saves.length === 1
                            ? "Download story"
                            : action.label}
                      </strong>
                      {(action.detail || saved) && (
                        <span>
                          {saved ? "Download started" : action.detail}
                        </span>
                      )}
                    </span>
                    {saved && (
                      <span className="page-download-saved">Saved</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          <p
            className={`page-options-feedback${feedback?.error ? " is-error" : ""}`}
            role={feedback?.error ? "alert" : "status"}
          >
            {feedback?.message || ""}
          </p>
          <section className="page-options-details">
            <button
              className="page-calculation-toggle"
              aria-expanded={showEvidence}
              aria-controls="page-calculation"
              onClick={() => setShowEvidence((value) => !value)}
            >
              <OptionIcon name="info" />
              <span>
                {evidence.length
                  ? "How this is calculated"
                  : "About these stats"}
              </span>
              <OptionIcon name="chevron" />
            </button>
            <div
              id="page-calculation"
              className="page-calculation"
              data-open={showEvidence}
              aria-hidden={!showEvidence}
              inert={!showEvidence}
            >
              <div>
                <div className="page-calculation-copy">
                  {evidence.length ? (
                    evidence.map((item, index) => <div key={index}>{item}</div>)
                  ) : (
                    <p>
                      Based on Apple Replay summaries, not a full playback
                      history. Missing months and stats are left out.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>
          <footer className="page-options-source">
            <span>Apple Replay · {data.year}</span>
            {data.demo && <span>Sample data</span>}
          </footer>
        </div>
      </FitViewport>
    </dialog>
  );
}
export default function PageOptions({ data, slide, title, onOpen }) {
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
          slide={slide}
          title={title}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
