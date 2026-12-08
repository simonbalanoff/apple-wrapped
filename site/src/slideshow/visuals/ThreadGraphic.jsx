import { threadCurve } from "../../insights/listening-thread.js";
import { useId, useMemo } from "react";
import { MONTHS } from "../format.js";
import { safeArtwork } from "../../artwork.js";
import "./ThreadGraphic.css";

export default function ThreadGraphic({
  thread: source,
  tall = false,
  interactive = false,
  selected,
  miniature = false,
  highlighted = [],
  compactAxis = false,
}) {
  // Reproject the same zero-based values into a taller phone chart.
  const thread = useMemo(() => {
    if (!tall || miniature) return source;
    const y = (value) =>
      value === null ? null : 48 + (value - 48) * (484 / 244);
    const points = source.points.map((point) => ({ ...point, y: y(point.y) }));
    const byMonth = new Map(points.map((point) => [point.month, point]));
    return {
      ...source,
      points,
      segments: source.segments.map((segment) => {
        const a = byMonth.get(segment.a.month),
          b = byMonth.get(segment.b.month);
        return { a, b, path: threadCurve(a, b) };
      }),
    };
  }, [source, tall, miniature]);
  const extended = tall && !miniature;
  const focus = thread.points.find((point) => point.month === selected);
  const focusX = 44 + ((selected || 1) - 1) * 83;
  const id = useId().replaceAll(":", "");
  return (
    <svg
      className={`thread-graphic${miniature ? " thread-miniature" : ""}`}
      data-interactive={interactive}
      style={{ "--thread-focus-color": focus?.artist.color || "#c6b3ee" }}
      preserveAspectRatio="xMidYMid meet"
      viewBox={`0 0 1000 ${extended ? 620 : 380}`}
      role="img"
      aria-label="Height shows total monthly listening minutes. Color shows the monthly top artist. Missing totals or winners leave gaps."
    >
      <defs>
        <radialGradient id={`${id}-focus-beam`} cx=".5" cy=".5" r=".5">
          <stop stopColor="var(--thread-focus-color)" stopOpacity=".13" />
          <stop
            offset=".45"
            stopColor="var(--thread-focus-color)"
            stopOpacity=".07"
          />
          <stop
            offset="1"
            stopColor="var(--thread-focus-color)"
            stopOpacity="0"
          />
        </radialGradient>
        <linearGradient
          id={`${id}-focus-line`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="25"
          x2="0"
          y2={extended ? 555 : 315}
        >
          <stop stopColor="var(--thread-focus-color)" stopOpacity="0" />
          <stop
            offset=".45"
            stopColor="var(--thread-focus-color)"
            stopOpacity=".7"
          />
          <stop
            offset="1"
            stopColor="var(--thread-focus-color)"
            stopOpacity="0"
          />
        </linearGradient>
        <radialGradient id={`${id}-focus-halo`}>
          <stop stopColor="var(--thread-focus-color)" stopOpacity=".2" />
          <stop
            offset="1"
            stopColor="var(--thread-focus-color)"
            stopOpacity="0"
          />
        </radialGradient>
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
            y1={extended ? 532 : 292}
            y2={extended ? 532 : 292}
            stroke="currentColor"
            strokeOpacity=".15"
          />
          <text x="44" y={extended ? 576 : 336}>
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
            y2={extended ? 555 : 315}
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
        <g
          className="thread-cursor"
          style={{ transform: `translateX(${focusX}px)` }}
        >
          <rect
            x="-35"
            y="25"
            width="70"
            height={extended ? 530 : 290}
            fill={`url(#${id}-focus-beam)`}
          />
          <line
            x1="0"
            x2="0"
            y1="25"
            y2={extended ? 555 : 315}
            stroke={`url(#${id}-focus-line)`}
            strokeWidth="1.5"
          />
        </g>
      )}
      {interactive && focus?.y != null && (
        <g
          className="thread-focus-marker"
          style={{ transform: `translate(${focus.x}px, ${focus.y}px)` }}
        >
          <circle
            className="thread-focus-halo"
            r="55"
            fill={`url(#${id}-focus-halo)`}
          />
          <circle
            className="thread-focus-ring"
            r="31"
            fill="none"
            stroke="var(--thread-focus-color)"
            strokeWidth="1"
            strokeOpacity=".65"
          />
          <circle
            className="thread-focus-ring-outer"
            r="36"
            fill="none"
            stroke="var(--thread-focus-color)"
            strokeWidth=".7"
            strokeOpacity=".25"
          />
        </g>
      )}
      {thread.points
        .filter((point) => point.y !== null)
        .map((point) => {
          const artwork = safeArtwork(point.artist.artwork);
          return (
            <g
              key={point.month}
              style={{ "--point-color": point.artist.color }}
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
              {((selected === point.month && !interactive) ||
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
        MONTHS.map((month, i) =>
          compactAxis && ![0, 3, 6, 9, 11].includes(i) ? null : (
            <text
              key={month}
              x={44 + i * 83}
              y={extended ? 608 : 368}
              textAnchor="middle"
              className={`thread-axis-month${selected === i + 1 ? " thread-axis-selected" : ""}`}
              fill="currentColor"
            >
              {month.slice(0, 3)}
            </text>
          ),
        )}
    </svg>
  );
}
