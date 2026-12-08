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
      aria-label={item?.name || "Music artwork"}
    >
      {(item?.name || "♪")
        .split(/\s/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")}
    </div>
  );
}
