import { useLayoutEffect, useState } from "react";
import { format } from "./format.js";

export default function CountUp({ value, duration = 1450 }) {
  const [display, setDisplay] = useState(value);
  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame,
      last,
      elapsed = 0;
    const stop = () => {
      cancelAnimationFrame(frame);
      setDisplay(value);
    };
    if (media.matches || !Number.isFinite(value)) {
      setDisplay(value);
      return;
    }
    setDisplay(0);
    const tick = (now) => {
      if (last !== undefined && !document.hidden) elapsed += now - last;
      last = now;
      const progress = Math.min(1, elapsed / duration);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 4))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const changed = () => {
      if (media.matches) stop();
    };
    const visibility = () => {
      last = undefined;
    };
    document.addEventListener("visibilitychange", visibility);
    media.addEventListener("change", changed);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [value, duration]);
  return (
    <span>
      <span className="visually-hidden">{format(value)}</span>
      <span aria-hidden="true">{format(display)}</span>
    </span>
  );
}
