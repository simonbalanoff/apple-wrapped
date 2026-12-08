// A production package always has one explicit, publicly hosted HTTPS site.
export function releaseConfiguration(value, manifest) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error("Provide a public HTTPS site URL with --site-url.");
  }
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.port ||
    url.hostname === "localhost" ||
    url.hostname.endsWith(".localhost") ||
    url.hostname.endsWith(".local") ||
    !url.hostname.includes(".") ||
    /^[\d.]+$/.test(url.hostname) ||
    url.hostname.includes(":") ||
    /[\s*]/.test(value) ||
    /%(?:2f|5c)/i.test(url.pathname)
  ) {
    throw Error(
      "The store build requires a public HTTPS hostname and site path, without credentials, port, query, or fragment.",
    );
  }
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  const match = `${url.href}*`;
  const output = structuredClone(manifest);
  output.host_permissions = ["https://music.apple.com/*", match];
  output.content_scripts.find((script) =>
    script.js.includes("site-bridge.js"),
  ).matches = [match];
  output.homepage_url = url.href;
  const config = `export const SITE_URL = ${JSON.stringify(url.href)};\nexport const SITE_ORIGINS = [new URL(SITE_URL).origin];\nexport const CHANNEL = 'apple-wrapped-replay-v1';\nexport function isSiteUrl(value) { try { const url = new URL(value), site = new URL(SITE_URL); return url.origin === site.origin && url.pathname.startsWith(site.pathname); } catch { return false; } }\nexport function isReplayUrl(value) { try { const url = new URL(value); return url.origin === 'https://music.apple.com' && /^\\/(?:[a-z]{2}(?:-[a-z]{2})?\\/)?replay(?:\\/|$)/i.test(url.pathname); } catch { return false; } }\n`;
  return { manifest: output, config, siteUrl: url.href };
}
