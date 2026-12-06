import { useId, useRef, useState } from "react";
import { readReplayFile } from "../library.js";

export function Evidence({ children }) {
  const [open, setOpen] = useState(false),
    id = useId();
  return (
    <div className="insight-evidence">
      <button
        className="evidence-toggle"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
      >
        About these numbers
      </button>
      {open && (
        <p id={id} className="story-evidence">
          {children}
        </p>
      )}
    </div>
  );
}
export function Metrics({ items }) {
  return (
    <div className="highlight-metrics">
      {items.filter(Boolean).map((item) => (
        <div key={item.label}>
          <strong>{item.value}</strong>
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
}
export function Picker({ label, value, onChange, children }) {
  return (
    <label className="insight-picker">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}
export function FilePicker({
  onRead,
  label = "Choose a recap file",
  disabled = false,
}) {
  const ref = useRef(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div className="recap-file">
      <input
        ref={ref}
        type="file"
        accept=".json,application/json"
        hidden
        aria-label={label}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          setError("");
          setBusy(true);
          try {
            await onRead(await readReplayFile(file));
          } catch (e) {
            setError(e.message || "This file could not be read.");
          } finally {
            event.target.value = "";
            setBusy(false);
          }
        }}
      />
      <button
        className="button secondary"
        disabled={disabled || busy}
        onClick={() => ref.current.click()}
      >
        {busy ? "Reading recap…" : label}
      </button>
      {error && (
        <p className="file-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function Pager({ page, pages, onChange, label = "Results" }) {
  if (pages <= 1) return null;
  return (
    <div className="insight-pager">
      <button
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        aria-label={`Previous ${label.toLowerCase()}`}
      >
        Previous
      </button>
      <span aria-live="polite">
        {page + 1} / {pages}
      </span>
      <button
        disabled={page >= pages - 1}
        onClick={() => onChange(page + 1)}
        aria-label={`Next ${label.toLowerCase()}`}
      >
        More
      </button>
    </div>
  );
}
