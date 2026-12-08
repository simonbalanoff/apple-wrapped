export function installEnvironment({
  userAgent = "",
  platform = "",
  maxTouchPoints = 0,
} = {}) {
  const mobile =
    /Android|iPhone|iPad|iPod/i.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1);
  const edge = /Edg\//.test(userAgent);
  const knownBrowser =
    !userAgent ||
    /^Node\.js/.test(userAgent) ||
    /Chrome\/|Chromium\/|Edg\//.test(userAgent);
  return {
    mobile,
    supported: !mobile && knownBrowser,
    browser: edge ? "Edge" : "Chrome",
    page: edge ? "edge://extensions" : "chrome://extensions",
  };
}
