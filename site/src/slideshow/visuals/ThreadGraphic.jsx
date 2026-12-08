import { useId } from "react";
import { MONTHS } from "../format.js";
import { safeArtwork } from "../../artwork.js";
import "./ThreadGraphic.css";

export default function ThreadGraphic({
  thread,
  selected,
  miniature = false,
  highlighted = [],
}) {
  const id = useId().replaceAll(":", "");
  return (
    <svg
      className={`thread-graphic${miniature ? " thread-miniature" : ""}`}
      viewBox="0 0 1000 380"
      role="img"
      aria-label="Height shows total monthly listening minutes. Color shows the monthly top artist. Missing totals or winners leave gaps."
    >
      <defs>
        {thread.segments.map((segment, i) => (
          <linearGradient
            key={i}
            id={`${id}-segment-${i}`}
            gradientUnits="userSpaceOnUse"
            x1={segment.a.x}
            x2={segment.b.x}
            y1={segment.a.y}
            y2={segment.b.y}
          >
            <stop stopColor={segment.a.artist.color} />
            <stop offset="1" stopColor={segment.b.artist.color} />
          </linearGradient>
        ))}
        {thread.points
          .filter((point) => point.y !== null)
          .map((point) => (
            <clipPath key={point.month} id={`${id}-cover-${point.month}`}>
              <circle cx={point.x} cy={point.y} r="17" />
            </clipPath>
          ))}
      </defs>
      {!miniature && (
        <g className="thread-scale" fill="currentColor" fontSize="17">
          <line
            x1="35"
            x2="965"
            y1="292"
            y2="292"
            stroke="currentColor"
            strokeOpacity=".15"
          />
          <text x="44" y="336">
            0 min
          </text>
          {thread.maximum > 0 && (
            <>
              <line
                x1="35"
                x2="965"
                y1="48"
                y2="48"
                stroke="currentColor"
                strokeOpacity=".15"
                strokeDasharray="3 6"
              />
              <text x="44" y="18">
                {new Intl.NumberFormat("en-US").format(thread.maximum)} min
              </text>
            </>
          )}
        </g>
      )}
      {!miniature &&
        Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1={44 + i * 83}
            x2={44 + i * 83}
            y1="25"
            y2="315"
            className="thread-guide"
          />
        ))}
      {thread.segments.map((segment, i) => (
        <path
          key={segment.b.month}
          d={segment.path}
          fill="none"
          stroke={`url(#${id}-segment-${i})`}
          strokeWidth={miniature ? 10 : 9}
          strokeLinecap="round"
          pathLength="1"
          className="thread-stitch"
          style={{ "--stitch": i }}
        />
      ))}
      {!miniature && selected && (
        <line
          className="thread-cursor"
          x1={44 + (selected - 1) * 83}
          x2={44 + (selected - 1) * 83}
          y1="25"
          y2="315"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
      )}
      {thread.points
        .filter((point) => point.y !== null)
        .map((point) => {
          const artwork = safeArtwork(point.artist.artwork);
          return (
            <g
              key={point.month}
              className={
                selected === point.month || highlighted.includes(point.month)
                  ? "thread-point thread-selected"
                  : "thread-point"
              }
            >
              <circle
                cx={point.x}
                cy={point.y}
                r={miniature ? 9 : 22}
                fill="var(--paper, #211a36)"
                stroke={point.artist.color}
                strokeWidth="2"
              />
              {!miniature && (
                <>
                  <text
                    x={point.x}
                    y={point.y + 5}
                    textAnchor="middle"
                    fill={point.artist.color}
                    fontSize="14"
                  >
                    {point.artist.name[0]}
                  </text>
                  {artwork && (
                    <image
                      href={artwork}
                      x={point.x - 17}
                      y={point.y - 17}
                      width="34"
                      height="34"
                      preserveAspectRatio="xMidYMid slice"
                      clipPath={`url(#${id}-cover-${point.month})`}
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                  )}
                </>
              )}
              {(selected === point.month ||
                highlighted.includes(point.month)) && (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={miniature ? 17 : 29}
                  fill="none"
                  stroke={point.artist.color}
                  strokeWidth="1"
                />
              )}
            </g>
          );
        })}
      {!miniature &&
        MONTHS.map((month, i) => (
          <text
            key={month}
            x={44 + i * 83}
            y="368"
            textAnchor="middle"
            className="thread-axis-month"
            fill="currentColor"
          >
            {month.slice(0, 3)}
          </text>
        ))}
    </svg>
  );
}
