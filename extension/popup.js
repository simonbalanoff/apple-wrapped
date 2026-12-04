import { inspectReplay } from './inspect.js';
import { collectReplayData } from './fast-data.js';

const button = document.getElementById('capture');
const status = document.getElementById('status');
let tabId;
let active = false;
let busy = false;
let initialized = false;
async function withTimeout(promise, milliseconds = 8000) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`Replay did not respond within ${milliseconds / 1000} seconds. Wait for Replay to finish loading, then retry.`)), milliseconds);
    })]);
  } finally { clearTimeout(timer); }
}
async function invoke(mode) {
  let sessionToken = null;
  let sessionLookup = 'not-needed';
  if (mode === 'fast') {
    try {
      const cookie = await chrome.cookies.get({ url: 'https://music.apple.com/', name: 'media-user-token' });
      sessionToken = cookie?.value || null;
      sessionLookup = sessionToken ? 'available' : 'named-cookie-not-found';
    } catch { sessionLookup = 'cookie-permission-or-access-unavailable'; }
  }
  const [injection] = await withTimeout(chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func: mode === 'fast' ? collectReplayData : inspectReplay, args: mode === 'fast' ? [sessionToken] : [mode] }), mode === 'fast' ? 12000 : 8000);
  if (injection?.error) throw new Error(injection.error.message || 'Replay blocked capture. Reload the page and try again.');
  if (!injection?.result) throw new Error('No response from Replay. Reload the extension and Replay page, then try again.');
  if (mode === 'fast') injection.result.sessionLookup = sessionLookup;
  return injection.result;
}
function render(state) {
  active = state.active;
  button.textContent = active ? (state.automation?.done ? 'Download completed scan' : 'Stop capture & download') : 'Test fast data access';
  button.setAttribute('aria-pressed', String(active));
  status.textContent = state.error ? `Capture error: ${state.error}` : active
    ? `● Capture is active\n${state.snapshots} page snapshots · ${state.responses} data responses\n${state.automation?.current || ''}\nKeep Replay open; the extension changes months and years automatically. Do not navigate or reload until it finishes. You can close this popup.`
    : 'Ready. Check cached Replay data and test six backend requests in parallel. No clicking through months or years. The report will show what worked and how long it took.';
}
async function initialize() {
  button.disabled = true;
  button.textContent = 'Connecting to Replay…';
  status.textContent = 'Checking active Replay tab…';
  try {
    const [tab] = await withTimeout(chrome.tabs.query({ active: true, currentWindow: true }));
    if (!tab?.id) throw new Error('Chrome did not return an active tab. Click your Replay browser tab, then reopen this extension.');
    if (!tab.url) throw new Error('Chrome did not grant access to the active tab URL. Close the popup, click the extension icon directly on your Replay tab, and retry.');
    const pageUrl = new URL(tab.url);
    const isReplay = pageUrl.origin === 'https://replay.music.apple.com' ||
      (pageUrl.origin === 'https://music.apple.com' && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?replay(?:\/|$)/i.test(pageUrl.pathname));
    if (!isReplay) throw new Error(`Expected an Apple Music Replay page\nDetected active website: ${pageUrl.origin}${pageUrl.pathname}\nOpen https://music.apple.com/us/replay in this browser, finish signing in, then click the extension icon on that same tab.`);
    tabId = tab.id;
    status.textContent = 'Replay tab found. Checking capture connection…';
    render(await invoke('state'));
    initialized = true;
  } catch (error) {
    initialized = false;
    button.textContent = 'Retry connecting';
    status.textContent = error.message;
  } finally { button.disabled = false; }
}
button.onclick = async () => {
  if (busy) return;
  if (!initialized) { busy = true; try { await initialize(); } finally { busy = false; } return; }
  busy = true;
  button.disabled = true;
  button.textContent = active ? 'Finishing capture…' : 'Exporting Replay…';
  try {
    if (!active) {
      const started = performance.now();
      const capture = await invoke('capture');
      if (!capture.visibleText?.trim()) throw new Error(capture.component?.message || 'Replay has no readable stats yet. Wait for the page to load and retry.');
      if (!/Your Top (Artists|Songs|Albums)|You listened for/i.test(capture.visibleText)) throw new Error('No Replay statistics are visible yet. Open your annual overview, wait for it to load, and retry.');
      // Export only the current page, never a possibly stale request buffer from
      // a previous session. No navigation, polling, or artificial settling delay.
      delete capture.network;
      status.textContent = 'Reading cached component data and testing Apple’s backend directly…';
      const fastData = await invoke('fast');
      const report = {
        format: 'apple-wrapped-replay-inspector', version: 3, inspectorVersion: '0.4.1',
        mode: 'fast-data-experiment', exportedAt: new Date().toISOString(), fastData,
        elapsedMs: Math.round(performance.now() - started), captures: [capture],
        network: { responses: [], skipped: 0 },
        coverage: 'Diagnostic: visible Replay snapshot, bounded in-memory stats search, and one page per private API request. Full 2026 monthly coverage and metric semantics are not yet verified.',
      };
      download(report);
      button.textContent = 'Run fast data test again';
      const requests = fastData.api?.requests || [];
      status.textContent = `Test finished in ${report.elapsedMs} ms. ${requests.filter(request => request.status === 200).length}/${requests.length} backend requests succeeded; ${fastData.coverage?.monthlySummariesReturned?.length || 0} monthly summaries returned. JSON download requested. Move it into the repo so we can verify coverage. No views were navigated.`;
    } else {
      const report = await invoke('stop');
      await chrome.storage.local.set({ replayCaptures: report });
      download(report);
      render({ active: false });
      button.textContent = 'Start a new capture';
      status.textContent = `Finished: ${report.captures.length} page snapshots and ${report.network.responses.length} data responses. Download requested. Move the JSON into the repo for inspection.`;
    }
  } catch (error) {
    status.textContent = error.message;
    try { active = (await invoke('state')).active; } catch { /* Keep the actionable error. */ }
    button.textContent = active ? 'Stop capture & download' : 'Retry export';
  } finally { busy = false; button.disabled = false; }
};
function download(report) {
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `apple-replay-capture-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
setInterval(async () => {
  if (!tabId || busy || !active) return;
  try { render(await invoke('state')); } catch (error) { status.textContent = error.message; }
}, 2000);
await initialize();
