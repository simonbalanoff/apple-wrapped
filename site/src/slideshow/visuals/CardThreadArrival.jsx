import { useId } from "react";
import "./CardThreadArrival.css";

// These coordinates match drawListeningThread(ctx, thread, 60, 882, 880, 308)
// on the 1000 × 1400 card. The moving curve lands on the printed curve exactly.
export default function CardThreadArrival({ thread, onFinish }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg
      className="card-thread-arrival"
      viewBox="0 0 1000 1400"
      fill="none"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onFinish();
      }}
    >
      <defs>
        {thread.segments.map(({ a, b }, i) => (
          <linearGradient
            key={i}
            id={`${id}-${i}`}
            gradientUnits="userSpaceOnUse"
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
          >
            <stop stopColor={a.artist.color} />
            <stop offset="1" stopColor={b.artist.color} />
          </linearGradient>
        ))}
      </defs>
      <g transform="translate(60 882) scale(.88)">
        {thread.segments.map((segment, i) => (
          <path
            key={segment.b.month}
            d={segment.path}
            stroke={`url(#${id}-${i})`}
            strokeWidth="10"
            strokeLinecap="round"
            pathLength="1"
            className="card-thread-stitch"
            style={{ "--segment": i }}
          />
        ))}
        {thread.points
          .filter((point) => point.y !== null)
          .map((point) => (
            <circle
              key={point.month}
              cx={point.x}
              cy={point.y}
              r="8"
              fill={point.artist.color}
            />
          ))}
      </g>
    </svg>
  );
}
