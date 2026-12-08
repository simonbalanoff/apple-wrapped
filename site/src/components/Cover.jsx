import { useEffect, useState } from "react";
import { safeArtwork } from "../artwork.js";

export default function Cover({ item }) {
  const [failed, setFailed] = useState(false);
  const artwork = item?.artwork;
  useEffect(() => setFailed(false), [artwork]);
  const safe = safeArtwork(artwork);
  return safe && !failed ? (
    <img
      className="cover"
      src={artwork}
      alt={item?.name || "Album artwork"}
      onError={() => setFailed(true)}
    />
  ) : (
    <div
      className="cover cover-placeholder"
      role="img"
      aria-label={item?.name || "Music artwork"}
    >
      {(item?.name || "♪")
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join("") || "♪"}
    </div>
  );
}
