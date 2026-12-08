import { useEffect, useRef, useState } from "react";
import { renderTradingCard } from "../../trading-card-renderer.js";
export default function TradingCardArtwork({
  data,
  side,
  revealThread = false,
}) {
  const ref = useRef(null);
  const backdrop = useRef(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    setFailed(false);
    renderTradingCard(data, side, {
      onThreadBackdrop: backdrop.current
        ? (source) => {
            if (!active || !backdrop.current) return;
            const ctx = backdrop.current.getContext("2d");
            ctx?.clearRect(0, 0, 880, 308);
            ctx?.drawImage(source, 60, 882, 880, 308, 0, 0, 880, 308);
          }
        : undefined,
      onFrame: (source) => {
        if (!active || !ref.current) return;
        const ctx = ref.current.getContext("2d");
        if (!ctx) {
          setFailed(true);
          return;
        }
        ctx.clearRect(0, 0, 1000, 1400);
        ctx.drawImage(source, 0, 0);
      },
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [data, side]);
  return failed ? (
    <p className="card-artwork-error">Card preview unavailable.</p>
  ) : (
    <>
      <canvas
        ref={ref}
        className="trading-card-artwork"
        width="1000"
        height="1400"
        aria-hidden="true"
      />
      {revealThread && side === "front" && (
        <canvas
          ref={backdrop}
          className="card-thread-backdrop"
          width="880"
          height="308"
          aria-hidden="true"
        />
      )}
    </>
  );
}
