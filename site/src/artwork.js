// Only Apple catalog images and the bundled fictional recap's artwork are used.
export function safeArtwork(artwork) {
  if (typeof artwork !== "string") return "";
  if (/^\/demo-artwork\/[a-z0-9-]+\.jpg$/.test(artwork)) return artwork;
  try {
    const url = new URL(artwork);
    return url.protocol === "https:" &&
      /(^|\.)mzstatic\.com$/.test(url.hostname)
      ? artwork
      : "";
  } catch {
    return "";
  }
}
