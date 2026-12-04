import { useEffect, useState } from "react";

export default function Cover({ item }) {
  const [failed, setFailed] = useState(false);
  const artwork = item?.artwork;
  useEffect(() => setFailed(false), [artwork]);
  let safe = false;
  try {
    const url = new URL(artwork);
    safe =
      url.protocol === "https:" && /(^|\.)mzstatic\.com$/.test(url.hostname);
  } catch {
    /* Use a local monogram when artwork is unavailable. */
  }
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
