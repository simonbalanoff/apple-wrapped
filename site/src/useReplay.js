import { useCallback, useEffect, useRef, useState } from "react";
import { validateReplay } from "../../extension/replay-model.js";
import { DEMO } from "./demo.js";
export const CHANNEL = "apple-wrapped-replay-v1";
const STORAGE = "apple-wrapped.recap.v1",
  PENDING = "apple-wrapped.import.v1";
const post = (type, detail = {}) =>
  window.postMessage(
    { channel: CHANNEL, source: "website", type, ...detail },
    location.origin,
  );
function readSaved(key, storage) {
  try {
    return JSON.parse(storage.getItem(key) || "null");
  } catch {
    return null;
  }
}
export function useReplay(initialData = null) {
  const [data, setData] = useState(() => {
    if (initialData) return validateReplay(initialData);
    if (typeof window === "undefined") return null;
    try {
      const saved = readSaved(STORAGE, localStorage);
      return saved ? validateReplay(saved) : null;
    } catch {
      return null;
    }
  });
  const [connected, setConnected] = useState(false),
    connectedRef = useRef(false);
  const [phase, setPhase] = useState("idle"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const pending = useRef(null);
  const clearPending = useCallback(() => {
    pending.current = null;
    try {
      sessionStorage.removeItem(PENDING);
    } catch {}
  }, []);
  useEffect(() => {
    const saved = readSaved(PENDING, sessionStorage);
    if (/^[a-f0-9]{32}$/.test(saved?.requestId || "")) {
      pending.current = saved;
      setPhase("waiting-for-apple");
    }
    const onMessage = (event) => {
      const message = event.data;
      if (
        event.source !== window ||
        event.origin !== location.origin ||
        message?.channel !== CHANNEL ||
        message.source !== "extension"
      )
        return;
      if (message.type === "READY") {
        const first = !connectedRef.current;
        connectedRef.current = true;
        setConnected(true);
        if (first && pending.current)
          post("RESUME_IMPORT", { requestId: pending.current.requestId });
      }
      if (!pending.current || message.requestId !== pending.current.requestId)
        return;
      if (message.type === "ACTION_RESULT" && message.ok === false) {
        setError(message.error || "Connection failed. Please try again.");
        setPhase("error");
        return;
      }
      if (message.type !== "IMPORT_UPDATE") return;
      if (
        message.status === "waiting-for-apple" ||
        message.status === "collecting"
      ) {
        setPhase(message.status);
        return;
      }
      if (message.status === "error") {
        setError(message.error || "Import failed. Please reconnect.");
        setPhase("error");
        return;
      }
      if (message.status === "ready") {
        try {
          const imported = validateReplay({ ...message.data, demo: false });
          let saved = true;
          try {
            localStorage.setItem(STORAGE, JSON.stringify(imported));
          } catch {
            saved = false;
          }
          setData(imported);
          setPhase("idle");
          setError("");
          post("ACK_IMPORT", { requestId: pending.current.requestId });
          clearPending();
          setNotice(
            saved
              ? "Your Apple Wrapped is ready. Welcome back."
              : "Your recap is ready, but browser storage is unavailable. It will not survive a refresh.",
          );
          window.scrollTo({ top: 0 });
        } catch {
          setError("The import could not be read. Please reconnect.");
          setPhase("error");
        }
      }
    };
    window.addEventListener("message", onMessage);
    post("HELLO");
    let attempts = 0;
    const timer = setInterval(() => {
      if (connectedRef.current || attempts++ > 12) {
        clearInterval(timer);
        return;
      }
      post("HELLO");
    }, 800);
    return () => {
      window.removeEventListener("message", onMessage);
      clearInterval(timer);
    };
  }, [clearPending]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  const connect = useCallback(() => {
    if (!connectedRef.current) return false;
    if (pending.current)
      post("CANCEL_IMPORT", { requestId: pending.current.requestId });
    const requestId = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
    pending.current = { requestId, year: new Date().getFullYear() };
    try {
      sessionStorage.setItem(PENDING, JSON.stringify(pending.current));
    } catch {}
    setError("");
    setPhase("waiting-for-apple");
    post("START_IMPORT", pending.current);
    return true;
  }, []);
  const cancel = useCallback(() => {
    if (pending.current)
      post("CANCEL_IMPORT", { requestId: pending.current.requestId });
    clearPending();
    setPhase("idle");
    setError("");
  }, [clearPending]);
  const forget = useCallback(() => {
    cancel();
    try {
      localStorage.removeItem(STORAGE);
    } catch {}
    setData(null);
    setNotice("Your saved stats have been removed from this browser.");
  }, [cancel]);
  const sample = useCallback(() => {
    cancel();
    setData(structuredClone(DEMO));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [cancel]);
  const dismissSample = useCallback(() => {
    try {
      const saved = readSaved(STORAGE, localStorage);
      setData(saved ? validateReplay(saved) : null);
    } catch {
      setData(null);
    }
  }, []);
  return {
    dismissSample,
    data,
    connected,
    phase,
    error,
    notice,
    connect,
    cancel,
    forget,
    sample,
    notify: setNotice,
    check: () => post("HELLO"),
  };
}
