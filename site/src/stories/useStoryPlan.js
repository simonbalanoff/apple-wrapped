import { useCallback, useEffect, useRef, useState } from "react";
import { aiSummary, buildStoryFacts } from "./facts.js";
import { fallbackPlan, validatePlan } from "./plan.js";
const PREFERENCE = "apple-wrapped.ai.enabled.v1",
  CACHE = "apple-wrapped.ai.plan.v1";
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
const digest = async (value) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  )
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
export function useStoryPlan(data) {
  const [enabled, setEnabledState] = useState(
    () => typeof window !== "undefined" && read(PREFERENCE) === true,
  );
  const [available, setAvailable] = useState(false),
    [preparing, setPreparing] = useState(false),
    [record, setRecord] = useState(null);
  const setPlan = useCallback(
    (value) => setRecord(value ? { data, value } : null),
    [data],
  );
  const active = useRef(null),
    generation = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/recap/config", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((value) => setAvailable(value?.available === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const cancel = useCallback(() => {
    generation.current++;
    active.current?.abort();
    active.current = null;
    setPreparing(false);
  }, []);
  useEffect(() => {
    setRecord(null);
    cancel();
  }, [data, cancel]);
  useEffect(
    () => () => {
      generation.current++;
      active.current?.abort();
    },
    [],
  );
  const setEnabled = useCallback(
    (value) => {
      cancel();
      setEnabledState(value);
      write(PREFERENCE, value);
      setRecord(null);
      if (!value) {
        try {
          localStorage.removeItem(CACHE);
        } catch {}
      }
    },
    [cancel],
  );
  const forget = useCallback(() => {
    cancel();
    setRecord(null);
    fetch("/api/recap/forget", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }).catch(() => {});
    try {
      localStorage.removeItem(CACHE);
    } catch {}
  }, [cancel]);
  const prepare = useCallback(async () => {
    const facts = buildStoryFacts(data),
      local = fallbackPlan(facts);
    if (!enabled || !available || data.demo) {
      setPlan(local);
      return local;
    }
    cancel();
    const run = ++generation.current;
    const controller = new AbortController();
    active.current = controller;
    setPreparing(true);
    try {
      const hash = await digest(JSON.stringify(aiSummary(facts)));
      const stored = read(CACHE);
      const cached =
        stored?.hash === hash ? validatePlan(stored.plan, facts) : null;
      if (cached) {
        if (run !== generation.current)
          throw new DOMException("Cancelled", "AbortError");
        setPlan(cached);
        return cached;
      }
      const response = await fetch("/api/recap", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data }),
        signal: controller.signal,
      });
      if (!response.ok) throw Error("Unavailable");
      const result = await response.json();
      const selected = validatePlan(result, facts) || local;
      if (run !== generation.current)
        throw new DOMException("Cancelled", "AbortError");
      // Also cache fallbacks to prevent repeated paid retries for the same data.
      write(CACHE, { hash, plan: selected });
      setPlan(selected);
      return selected;
    } catch (error) {
      if (controller.signal.aborted || run !== generation.current)
        throw new DOMException("Cancelled", "AbortError");
      setPlan(local);
      return local;
    } finally {
      if (run === generation.current) {
        active.current = null;
        setPreparing(false);
      }
    }
  }, [data, enabled, available, cancel, setPlan]);
  return {
    enabled,
    setEnabled,
    available,
    preparing,
    plan: record?.data === data ? record.value : null,
    prepare,
    cancel,
    forget,
  };
}
