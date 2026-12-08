import { useCallback, useEffect, useRef, useState } from "react";
import { validateReplay } from "../../extension/replay-model.js";
import { DEMO } from "./demo.js";
import { mergeYear, portableReplay } from "./library.js";
export const CHANNEL = "apple-wrapped-replay-v1";
const STORAGE = "apple-wrapped.recap.v1",
  PENDING = "apple-wrapped.import.v1";
const ARCHIVE = "apple-wrapped.years.v1",
  FRIEND = "apple-wrapped.friend.v1";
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
  useEffect(() => {
    try {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith("apple-wrapped.ai.")) localStorage.removeItem(key);
      }
    } catch {}
  }, []);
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
  const [history, setHistory] = useState(() => {
    if (typeof window === "undefined")
      return initialData && !initialData.demo ? [initialData] : [];
    try {
      const saved = readSaved(ARCHIVE, localStorage);
      let years = Array.isArray(saved)
        ? saved
            .slice(0, 12)
            .map(portableReplay)
            .filter((d) => !d.demo)
        : [];
      const current = initialData || readSaved(STORAGE, localStorage);
      if (current && !current.demo) years = mergeYear(years, current);
      return years;
    } catch {
      return [];
    }
  });
  const [friend, setFriend] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = readSaved(FRIEND, localStorage);
      return saved ? portableReplay(saved) : null;
    } catch {
      return null;
    }
  });
  const remember = useCallback(
    (imported) => setHistory((previous) => mergeYear(previous, imported)),
    [],
  );
  useEffect(() => {
    try {
      localStorage.setItem(ARCHIVE, JSON.stringify(history));
    } catch {}
  }, [history]);
  const compareWith = useCallback(
    (value) => {
      const clean = value ? portableReplay(value) : null;
      setFriend(clean);
      if (data?.demo) return;
      try {
        if (clean) localStorage.setItem(FRIEND, JSON.stringify(clean));
        else localStorage.removeItem(FRIEND);
      } catch {}
    },
    [data?.demo],
  );
  const restore = useCallback(
    (value) => {
      const clean = portableReplay(value);
      if (clean.demo)
        throw Error("Sample files cannot replace your personal Replay.");
      remember(clean);
      setData(clean);
      try {
        localStorage.setItem(STORAGE, JSON.stringify(clean));
      } catch {}
      return clean;
    },
    [remember],
  );
  const [connected, setConnected] = useState(false),
    connectedRef = useRef(false);
  const [phase, setPhase] = useState("idle"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const pending = useRef(null);
  const [checking, setChecking] = useState(true);
  const probeRef = useRef(null);
  const check = useCallback(() => probeRef.current?.(true), []);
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
    let deadline;
    const probe = (showChecking = false) => {
      clearTimeout(deadline);
      if (showChecking) setChecking(true);
      post("HELLO");
      deadline = setTimeout(() => {
        if (document.hidden) return;
        connectedRef.current = false;
        setConnected(false);
        setChecking(false);
      }, 2200);
    };
    probeRef.current = probe;
    const onMessage = (event) => {
      const message = event.data;
      if (
        event.source !== window ||
        event.origin !== location.origin ||
        message?.channel !== CHANNEL ||
        message.source !== "extension"
      )
        return;
      if (message.type === "UNAVAILABLE") {
        clearTimeout(deadline);
        connectedRef.current = false;
        setConnected(false);
        setChecking(false);
        return;
      }
      if (message.type === "READY") {
        clearTimeout(deadline);
        setChecking(false);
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
          remember(imported);
          setPhase("idle");
          setError("");
          post("ACK_IMPORT", { requestId: pending.current.requestId });
          clearPending();
          setNotice(
            saved
              ? "Your Replay has been imported."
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
    probe(true);
    // Keep detecting the extension while this page is open, including after
    // returning from Apple or re-enabling the extension.
    const timer = setInterval(() => {
      if (!document.hidden) probe();
    }, 5000);
    const onVisible = () => {
      if (!document.hidden) probe();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      probeRef.current = null;
      window.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
      clearTimeout(deadline);
    };
  }, [clearPending, remember]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  const connect = useCallback((year = new Date().getFullYear()) => {
    if (
      !Number.isInteger(year) ||
      year < 2015 ||
      year > new Date().getFullYear()
    )
      return false;
    if (!connectedRef.current) return false;
    if (pending.current)
      post("CANCEL_IMPORT", { requestId: pending.current.requestId });
    const requestId = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((value) => value.toString(16).padStart(2, "0"))
      .join("");
    pending.current = { requestId, year };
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
      localStorage.removeItem(ARCHIVE);
      localStorage.removeItem(FRIEND);
    } catch {}
    setData(null);
    setHistory([]);
    setFriend(null);
    setNotice("Your saved stats have been removed from this browser.");
  }, [cancel]);
  const sample = useCallback(() => {
    cancel();
    setData(structuredClone(DEMO));
    setFriend(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [cancel]);
  const dismissSample = useCallback(() => {
    try {
      const saved = readSaved(STORAGE, localStorage);
      setData(saved ? validateReplay(saved) : null);
      const comparison = readSaved(FRIEND, localStorage);
      setFriend(comparison ? portableReplay(comparison) : null);
    } catch {
      setData(null);
    }
  }, []);
  return {
    history,
    friend,
    compareWith,
    restore,
    dismissSample,
    data,
    connected,
    checking,
    phase,
    error,
    notice,
    connect,
    cancel,
    forget,
    sample,
    notify: setNotice,
    check,
  };
}
