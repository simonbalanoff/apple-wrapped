import { canViewReplay } from "../slideshow/registry.js";

export function getSetupState({ data, phase, connected, checking }) {
  if (["waiting-for-apple", "collecting"].includes(phase)) return "importing";
  if (canViewReplay(data) && !data.demo) return "ready";
  if (checking) return "checking";
  if (!connected) return "install";
  if (phase === "error") return "error";
  return "connect";
}
