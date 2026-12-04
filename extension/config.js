export const SITE_URL = 'http://localhost:3000';
export const SITE_ORIGINS = [SITE_URL];
export const CHANNEL = 'apple-wrapped-replay-v1';
export function isSiteUrl(value) {
  try { return SITE_ORIGINS.includes(new URL(value).origin); } catch { return false; }
}
export function isReplayUrl(value) {
  try { const url = new URL(value); return url.origin === 'https://replay.music.apple.com' || (url.origin === 'https://music.apple.com' && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?replay(?:\/|$)/i.test(url.pathname)); } catch { return false; }
}
