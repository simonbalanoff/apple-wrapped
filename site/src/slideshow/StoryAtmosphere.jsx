import { useId } from "react";
import "./atmosphere.css";

// A shared, code-drawn light sculpture. Scene variants change its composition;
// the artwork never enters layout or intercepts a gesture.
export default function StoryAtmosphere({ scene, variant }) {
  const id = useId().replaceAll(":", "");
  const motif = [
    "opening",
    "minutes",
    "lineup",
    "identity",
    "release-age",
  ].includes(scene)
    ? "halo"
    : ["artist-cards", "album-crate", "deep-dive", "artist-share"].includes(
          scene,
        )
      ? "orbit"
      : "flow";
  return (
    <div
      className={`story-atmosphere atmosphere-${variant || motif}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 1000"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <linearGradient
            id={`${id}-light`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop stopColor="var(--glow-a)" />
            <stop offset=".48" stopColor="var(--glow-b)" />
            <stop offset="1" stopColor="var(--glow-c)" />
          </linearGradient>
          <linearGradient id={`${id}-edge`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop stopColor="var(--glow-c)" stopOpacity="0" />
            <stop offset=".45" stopColor="var(--accent)" />
            <stop offset="1" stopColor="white" stopOpacity=".2" />
          </linearGradient>
        </defs>
        <g className="light-ribbon" fill="none" stroke={`url(#${id}-light)`}>
          <path
            className="ribbon-body"
            d="M -260 440 C 170 1140 370 1040 850 720 S 1480 60 1690 530"
          />
          <path
            className="ribbon-edge"
            d="M -250 480 C 170 1180 390 1070 870 750 S 1490 100 1700 570"
          />
        </g>
        <g className="light-contours" fill="none" stroke={`url(#${id}-edge)`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse
              key={i}
              cx="1030"
              cy="490"
              rx={280 + i * 42}
              ry={210 + i * 34}
              transform="rotate(-32 1030 490)"
            />
          ))}
        </g>
        <g className="light-halo" fill="none" stroke={`url(#${id}-edge)`}>
          <circle cx="720" cy="500" r="335" />
          <circle cx="720" cy="500" r="365" />
          <circle cx="720" cy="500" r="430" />
        </g>
      </svg>
      <span className="atmosphere-bloom" />
    </div>
  );
}
