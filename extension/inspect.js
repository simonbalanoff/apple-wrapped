// This function is injected into Replay's MAIN world. Keep all helpers inside it.
export function inspectReplay(mode = 'capture') {
  const pageUrl = new URL(location.href);
  const isReplay = pageUrl.origin === 'https://replay.music.apple.com' ||
    (pageUrl.origin === 'https://music.apple.com' && /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?replay(?:\/|$)/i.test(pageUrl.pathname));
  if (!isReplay) throw new Error('Open your Apple Music Replay page first.');
  const key = '__appleWrappedInspector_v1';
  if (mode === 'state') {
    const state = window[key];
    return { active: !!state?.active, snapshots: state?.snapshots?.length || 0, responses: state?.responses?.length || 0, error: state?.captureError || null, component: state?.component || null, automation: state?.automation || null };
  }
  if (mode === 'auto') {
    inspectReplay('start');
    const state = window[key];
    if (state.automation?.running) return inspectReplay('state');
    clearInterval(state.timer);
    const job = { running: true, done: false, current: 'Finding Replay navigation…', views: [] };
    state.automation = job;
    const running = () => state.active && state.automation === job;
    const pause = () => new Promise(resolve => setTimeout(resolve, 400));
    const roots = () => {
      const host = document.querySelector?.('apple-music-replay');
      const found = host?.shadowRoot ? [host.shadowRoot] : [document];
      for (let i = 0; i < found.length && found.length < 100; i++) {
        for (const el of found[i].querySelectorAll('*')) if (el.shadowRoot) found.push(el.shadowRoot);
      }
      return found;
    };
    const elements = selector => roots().flatMap(root => [...root.querySelectorAll(selector)]);
    const label = el => (el.innerText || el.textContent || el.getAttribute('aria-label') || '').trim();
    const yearSelect = () => elements('select').find(select => [...select.options].some(option => /^20\d{2}$/.test(option.textContent.trim())));
    const tabs = () => elements('[role="tab"],button').filter(el => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    const waitForView = async predicate => {
      let previous = null;
      let stable = 0;
      for (let attempt = 0; attempt < 35 && running(); attempt++) {
        await pause();
        const capture = inspectReplay('capture');
        const text = capture.visibleText;
        if (predicate(text)) {
          stable = text === previous ? stable + 1 : 0;
          if (stable >= 2) return capture;
        } else stable = 0;
        previous = text;
      }
      return null;
    };
    const visit = async (year, month = null) => {
      if (!running()) return;
      const name = month ? `${year} ${month}` : `${year} annual`;
      job.current = name;
      const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const shortNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      const target = tabs().find(el => label(el) === (month || year));
      if (!target) { job.views.push({ year, month, status: 'unavailable', reason: 'No enabled navigation control' }); return; }
      target.click();
      const capture = await waitForView(text => month
        ? new RegExp(`You listened for [\\d,]+ minutes in ${monthNames[shortNames.indexOf(month)]}\\.`).test(text) && !/Your Top Artists of 20\d{2}/.test(text)
        : text.includes(`Your Top Artists of ${year}`) && text.includes(`Your Top Songs of ${year}`));
      if (!running()) return;
      if (capture) {
        const snapshot = state.takeSnapshot();
        if (snapshot) {
          snapshot.requestedView = { year: Number(year), month };
          job.views.push({ year, month, status: 'captured' });
        } else job.views.push({ year, month, status: 'storage-limit', reason: 'Snapshot buffer is full' });
      } else job.views.push({ year, month, status: 'timed-out', reason: 'Expected stats did not settle; no verified capture' });
      state.badge.textContent = `● Automatic Replay scan: ${name} · ${job.views.filter(view => view.status === 'captured').length} views captured. Keep this tab open.`;
    };
    void (async () => {
      try {
        const select = yearSelect();
        const years = select ? [...select.options].filter(option => !option.disabled && /^20\d{2}$/.test(option.textContent.trim())).map(option => ({ year: option.textContent.trim(), value: option.value })) : [];
        if (!years.length) {
          const text = inspectReplay('capture').visibleText;
          const year = text.match(/Your Top Artists of (20\d{2})/)?.[1];
          if (!year) throw new Error('Could not find the year selector or an annual summary. Open the annual overview and retry.');
          years.push({ year, value: null });
          job.warning = 'Year selector not found; scanned only the current year.';
        }
        for (const { year, value } of years.slice(0, 15)) {
          if (!running()) break;
          if (value !== null) {
            const current = yearSelect();
            if (!current) throw new Error('Year selector disappeared. Partial results are available.');
            current.value = value;
            current.dispatchEvent(new Event('input', { bubbles: true }));
            current.dispatchEvent(new Event('change', { bubbles: true }));
            // Some year selectors retain the selected month; switch to annual
            // and verify the year before attributing any monthly snapshots.
            const annual = tabs().find(el => label(el) === year);
            annual?.click();
            const ready = await waitForView(text => text.includes(`Your Top Artists of ${year}`));
            if (!ready) { job.views.push({ year, month: null, status: 'timed-out', reason: 'Year change could not be verified; skipped its months' }); continue; }
          }
          await visit(year);
          for (const month of ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']) {
            if (!running()) break;
            await visit(year, month);
          }
        }
        if (running()) {
          job.done = true;
          job.current = 'Scan finished. Open the extension to download.';
          state.badge.textContent = `✓ Replay scan finished · ${job.views.filter(view => view.status === 'captured').length} views captured. Open the extension to download. Some views may be unavailable; check the export report.`;
        }
      } catch (error) { state.captureError = error.message; }
      finally { job.running = false; }
    })();
    return inspectReplay('state');
  }
  if (mode === 'start') {
    inspectReplay('watch');
    const state = window[key];
    if (state.active) return inspectReplay('state');
    Object.assign(state, { snapshots: [], snapshotBytes: 0, responses: [], bytes: 0, skipped: 0, active: true, captureError: null, lastFingerprint: null, automation: null });
    const badge = document.createElement('div');
    badge.id = 'apple-wrapped-recording-status';
    badge.setAttribute('role', 'status');
    badge.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#171820;color:#fff;padding:14px 18px;border:2px solid #fc4668;border-radius:12px;font:14px system-ui;pointer-events:none;max-width:340px';
    document.documentElement.append(badge);
    state.badge = badge;
    state.takeSnapshot = () => {
      try {
        badge.hidden = true;
        const capture = inspectReplay('capture');
        state.component = capture.component;
        const fingerprint = JSON.stringify([capture.url, capture.visibleText, capture.embedded]);
        delete capture.network;
        const size = JSON.stringify(capture).length;
        if (fingerprint !== state.lastFingerprint && state.snapshotBytes + size <= 3000000 && state.snapshots.length < 240) {
          state.snapshots.push(capture);
          state.snapshotBytes += size;
          state.lastFingerprint = fingerprint;
        }
        badge.textContent = `● Capturing Replay · ${capture.component.textCharacters} text characters · ${state.responses.length} data responses. ${capture.component.message || 'Browse months, then use the extension to stop & download.'}`;
        return fingerprint === state.lastFingerprint ? state.snapshots.at(-1) : null;
      } catch (error) {
        state.captureError = error.message;
        badge.textContent = `Capture error: ${error.message}`;
      } finally { badge.hidden = false; }
    };
    state.takeSnapshot();
    state.timer = setInterval(state.takeSnapshot, 2000);
    return inspectReplay('state');
  }
  if (mode === 'stop') {
    const state = window[key];
    if (!state?.active) throw new Error('No active capture. Start capture on Replay first.');
    clearInterval(state.timer);
    state.takeSnapshot();
    state.active = false;
    state.badge?.remove();
    return { format: 'apple-wrapped-replay-inspector', version: 2, inspectorVersion: '0.3.0', exportedAt: new Date().toISOString(), captures: state.snapshots, automation: state.automation ? { ...state.automation, running: false, cancelled: !state.automation.done } : null, network: { responses: state.responses, skipped: state.skipped }, captureError: state.captureError };
  }
  const redact = (value, depth = 0) => {
    if (depth > 25) return '[depth limit]';
    if (typeof value === 'string') {
      return value.replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[redacted JWT]')
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted email]');
    }
    if (Array.isArray(value)) return value.slice(0, 10000).map(item => redact(item, depth + 1));
    if (!value || typeof value !== 'object') return value;
    const output = Object.create(null);
    for (const [name, item] of Object.entries(value)) {
      output[name] = /token|authorization|cookie|password|secret|dsid|account|email/i.test(name) ? '[redacted]' : redact(item, depth + 1);
    }
    return output;
  };
  const safeUrl = value => { try { const u = new URL(value, location.href); return u.origin + u.pathname; } catch { return ''; } };
  const eligible = value => {
    try {
      const u = new URL(value, location.href);
      return u.protocol === 'https:' && (u.hostname === 'replay.music.apple.com' || u.hostname === 'music.apple.com' || u.hostname === 'amp-api.music.apple.com' || u.hostname === 'api.music.apple.com') && !/auth|token|login|account|session|logout|\/replay-assets\//i.test(u.pathname);
    } catch { return false; }
  };
  if (mode === 'watch') {
    if (window[key]) return { watching: true, alreadyWatching: true };
    const state = { responses: [], bytes: 0, skipped: 0 };
    window[key] = state;
    const save = (url, status, body) => {
      if (state.active === false) return;
      // Lottie animation templates contain no user stats and can fill the buffer.
      if (Array.isArray(body?.layers) && Array.isArray(body?.assets) && typeof body?.fr === 'number') return;
      try {
        const clean = redact(body);
        const size = JSON.stringify(clean).length;
        if (size > 1000000 || state.bytes + size > 5000000 || state.responses.length >= 40) { state.skipped++; return; }
        state.responses.push({ url: safeUrl(url), status, capturedAt: new Date().toISOString(), body: clean });
        state.bytes += size;
      } catch { state.skipped++; }
    };
    const originalFetch = window.fetch;
    window.fetch = async function (...args) {
      const response = await Reflect.apply(originalFetch, this, args);
      const request = args[0];
      const url = typeof request === 'string' || request instanceof URL ? String(request) : request?.url;
      if (eligible(url) && /json/i.test(response.headers.get('content-type') || '')) {
        const length = Number(response.headers.get('content-length'));
        if (length > 1000000) state.skipped++;
        else response.clone().text().then(text => {
          if (text.length > 1000000) state.skipped++;
          else save(url, response.status, JSON.parse(text));
        }).catch(() => { state.skipped++; });
      }
      return response;
    };
    const originalOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (...args) {
      const url = String(args[1]);
      if (eligible(url)) this.addEventListener('load', () => {
        try {
          if (!/json/i.test(this.getResponseHeader('content-type') || '')) return;
          if (this.responseType === 'json') save(url, this.status, this.response);
          else if (!this.responseType || this.responseType === 'text') {
            if (this.responseText.length <= 1000000) save(url, this.status, JSON.parse(this.responseText));
            else state.skipped++;
          }
        } catch { state.skipped++; }
      }, { once: true });
      return Reflect.apply(originalOpen, this, args);
    };
    return { watching: true, alreadyWatching: false };
  }
  const replayHost = document.querySelector?.('apple-music-replay');
  const roots = [document];
  const shadowTexts = [];
  let scannedElements = 0;
  // querySelectorAll/innerText on the outer document do not cross shadow roots.
  // Read open roots explicitly, preferring Replay over unrelated navigation.
  const pending = replayHost ? [replayHost] : [...document.querySelectorAll('*')];
  while (pending.length && scannedElements < 30000 && roots.length < 100) {
    const element = pending.shift();
    scannedElements++;
    if (!element.shadowRoot) continue;
    const root = element.shadowRoot;
    roots.push(root);
    shadowTexts.push([...root.children].filter(child => !['STYLE', 'SCRIPT', 'TEMPLATE'].includes(child.tagName) && !child.hidden)
      .map(child => child.innerText || '').filter(Boolean).join('\n'));
    pending.push(...root.querySelectorAll('*'));
  }
  const outerText = replayHost ? (replayHost.innerText || '') : (document.body?.innerText || '');
  const fullText = [outerText, ...shadowTexts].filter(Boolean).join('\n');
  const text = fullText.slice(0, 250000);
  const queryRoots = selector => roots.flatMap(root => [...root.querySelectorAll(selector)]);
  const embedded = [];
  let skippedScripts = 0;
  for (const script of queryRoots('script[type="application/json"],script[type="application/ld+json"],script#__NEXT_DATA__')) {
    if (script.textContent.length > 1000000 || embedded.length >= 10) { skippedScripts++; continue; }
    try { embedded.push({ id: script.id, type: script.type, data: redact(JSON.parse(script.textContent)) }); }
    catch { skippedScripts++; }
  }
  const state = window[key];
  return {
    capturedAt: new Date().toISOString(),
    url: safeUrl(location.href),
    title: redact(document.title),
    visibleText: redact(text),
    candidateStatLines: redact(text.split('\n').map(line => line.trim()).filter(line => /\d/.test(line) || /minutes|hours|plays|songs|artists|albums|month/i.test(line)).slice(0, 1500)),
    embedded,
    controls: queryRoots('button,[role="tab"],select').slice(0, 200).map(el => ({ text: redact((el.innerText || el.getAttribute('aria-label') || '').slice(0, 300)), selected: el.getAttribute('aria-selected') })),
    component: { replayHostFound: !!replayHost, openShadowRootFound: !!replayHost?.shadowRoot, shadowRootsRead: roots.length - 1, textCharacters: text.length,
      message: replayHost && !text.trim() ? 'Replay component has no readable text yet. It may still be loading, use a closed shadow root, or render inside a frame.' : null },
    frames: queryRoots('iframe').slice(0, 20).map(frame => ({ url: safeUrl(frame.getAttribute('src') || ''), title: frame.getAttribute('title') || '', requestWatcherCoversFrame: false })),
    network: state ? { watching: true, responses: state.responses, skipped: state.skipped } : { watching: false, responses: [] },
    limits: { visibleTextTruncated: fullText.length > text.length, skippedScripts, shadowTraversalLimited: pending.length > 0 },
    notes: ['Only currently rendered content and loaded JSON are captured. No automatic scrolling or month navigation.', 'Watching captures future fetch/XHR JSON on selected Apple Music hosts, not past requests. Reload removes the watcher.', 'No request headers, cookies, storage, or login fields are collected. Redaction is best effort; review before sharing.', 'Network snapshots overlap across captures; do not sum them as separate listening events.'],
  };
}
