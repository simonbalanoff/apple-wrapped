import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { inspectReplay } from './inspect.js';

function fixture(origin = 'https://replay.music.apple.com', path = '/2026') {
  const context = vm.createContext({
    location: { origin, href: `${origin}${path}?private=value` },
    URL, Date, JSON, Reflect,
    Event,
    setTimeout: callback => { queueMicrotask(callback); return 1; },
    setInterval: callback => { context.tick = callback; return 1; },
    clearInterval: () => { context.tick = null; },
    XMLHttpRequest: class { open() {} },
    document: {
      title: 'Replay 2026',
      createElement: () => ({ style: {}, setAttribute() {}, remove() {} }),
      documentElement: { append() {} },
      body: { innerText: '2026\n12,345 minutes\nlistener@example.com' },
      querySelectorAll: selector => selector.startsWith('script') ? [
        { id: 'data', type: 'application/json', textContent: JSON.stringify({ minutes: 12345, musicUserToken: 'secret', nested: { email: 'listener@example.com' }, value: 'eyJabc.def.ghi' }) },
      ] : [],
    },
    fetch: async () => new Response(JSON.stringify({ plays: 54, authorization: 'secret' }), { headers: { 'content-type': 'application/json' } }),
  });
  vm.runInContext('window = globalThis', context);
  const run = mode => vm.runInContext(`(${inspectReplay.toString()})(${JSON.stringify(mode)})`, context);
  run.evaluate = code => vm.runInContext(code, context);
  return run;
}

test('captures statistics, strips query strings, and redacts credentials and emails', () => {
  const capture = fixture()('capture');
  assert.equal(capture.url, 'https://replay.music.apple.com/2026');
  assert.match(capture.visibleText, /12,345 minutes/);
  assert.doesNotMatch(JSON.stringify(capture), /listener@example.com|"secret"|eyJabc|private=value/);
  assert.equal(capture.embedded[0].data.minutes, 12345);
});

test('reads Replay text and controls inside nested open shadow roots', () => {
  const run = fixture('https://music.apple.com', '/us/replay');
  run.evaluate(`
    const nested = { shadowRoot: {
      children: [{ tagName: 'DIV', innerText: 'Top artist: Rubinstein — 800 minutes' }],
      querySelectorAll: () => []
    }};
    const replay = { innerText: '', shadowRoot: {
      children: [{ tagName: 'STYLE', innerText: 'CSS must be excluded' }, { tagName: 'DIV', innerText: '2026 — 12000 minutes' }],
      querySelectorAll: selector => selector === '*' ? [nested] : selector.startsWith('button') ? [{ innerText: 'January', getAttribute: () => 'true' }] : []
    }};
    document.querySelector = () => replay;
    document.querySelectorAll = selector => selector === 'iframe' ? [{ getAttribute: key => key === 'src' ? '/includes/commerce/fetch-proxy.html?devToken=secret' : '' }] : [];
  `);
  const capture = run('capture');
  assert.match(capture.visibleText, /12000 minutes/);
  assert.match(capture.visibleText, /800 minutes/);
  assert.doesNotMatch(capture.visibleText, /CSS|listener/);
  assert.equal(capture.component.shadowRootsRead, 2);
  assert.equal(capture.controls[0].text, 'January');
  assert.equal(capture.frames[0].url, 'https://music.apple.com/includes/commerce/fetch-proxy.html');
});

test('reports an unreadable Replay component instead of substituting sidebar text', () => {
  const run = fixture();
  run.evaluate("document.querySelector = () => ({ innerText: '', shadowRoot: null })");
  const capture = run('capture');
  assert.equal(capture.visibleText, '');
  assert.match(capture.component.message, /no readable text/);
});

test('refuses to run on other sites', () => {
  assert.throws(() => fixture('https://example.com')('capture'), /Open your Apple/);
});

test('automatic scan visits years and enabled months and labels verified snapshots', async () => {
  const run = fixture('https://music.apple.com', '/us/replay');
  run.evaluate(`
    let year = '2026';
    let month = null;
    const select = {
      options: [{ textContent: '2026', value: '2026' }, { textContent: '2025', value: '2025' }],
      value: '2026',
      dispatchEvent() { year = this.value; month = null; }
    };
    const text = () => month ? 'You listened for 100 minutes in ' + month + '. Your Top Artists' : 'Your Top Artists of ' + year + '\\nYour Top Songs of ' + year;
    const root = {
      get children() { return [{ tagName: 'DIV', innerText: text() }]; },
      querySelectorAll(selector) {
        if (selector === 'select') return [select];
        if (selector === '[role="tab"],button') return [year, 'Jan', 'Feb'].map(name => ({
          innerText: name, getAttribute() { return null; },
          click() { month = name === year ? null : name === 'Jan' ? 'January' : 'February'; }
        }));
        return [];
      }
    };
    document.querySelector = () => ({ innerText: '', shadowRoot: root });
    document.querySelectorAll = () => [];
  `);
  assert.equal(run('auto').active, true);
  await new Promise(resolve => setImmediate(resolve));
  const state = run('state');
  assert.equal(state.automation.done, true);
  assert.equal(state.automation.views.filter(view => view.status === 'captured').length, 6);
  assert.equal(state.automation.views.filter(view => view.status === 'unavailable').length, 20);
  const report = run('stop');
  assert.ok(report.captures.some(capture => capture.requestedView?.year === 2025 && capture.requestedView?.month === 'Feb'));
  assert.equal(report.automation.cancelled, false);
});

test('accepts current and legacy Replay URLs but rejects unrelated Music pages', () => {
  for (const path of ['/us/replay', '/gb/replay/2026', '/replay', '/en-us/replay/2026']) {
    assert.equal(fixture('https://music.apple.com', path)('state').active, false);
    assert.match(fixture('https://music.apple.com', path)('capture').url, /replay/);
  }
  for (const path of ['/us/browse', '/us/replay-other']) {
    assert.throws(() => fixture('https://music.apple.com', path)('capture'), /Open your Apple/);
  }
});

test('one start captures immediately, continues without popup, and stops with a report', async () => {
  const run = fixture();
  assert.equal(run('state').active, false);
  assert.equal(run('start').snapshots, 1);
  assert.equal(run('start').snapshots, 1);
  run.evaluate("document.body.innerText = 'January 2026 — 900 minutes'; tick()");
  assert.equal(run('state').snapshots, 2);
  run.evaluate('tick()');
  assert.equal(run('state').snapshots, 2);
  const report = run('stop');
  assert.equal(report.captures.length, 2);
  assert.equal(run('state').active, false);
  assert.equal(run.evaluate('tick'), null);
  await run.evaluate("fetch('https://api.music.apple.com/v1/me/music-summaries')");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(run('state').responses, 0);
  assert.equal(run('start').snapshots, 1);
  assert.equal(run('state').active, true);
  run('stop');
});

test('watches future JSON responses without changing the response returned to Replay', async () => {
  const run = fixture();
  assert.equal(run('watch').watching, true);
  assert.equal(run('watch').alreadyWatching, true);
  assert.equal(run('capture').network.responses.length, 0);
  const original = await run.evaluate("fetch('https://amp-api.music.apple.com/v1/me/music-summaries?token=private')");
  assert.equal((await original.json()).plays, 54);
  await new Promise(resolve => setImmediate(resolve));
  const capture = run('capture');
  assert.equal(capture.network.responses.length, 1);
  assert.equal(capture.network.responses[0].body.plays, 54);
  assert.equal(capture.network.responses[0].body.authorization, '[redacted]');
  assert.doesNotMatch(capture.network.responses[0].url, /token/);
  await run.evaluate("fetch('https://amp-api.music.apple.com/auth/token')");
  await run.evaluate("fetch('https://example.com/stats')");
  await run.evaluate("fetch('https://music.apple.com/api/replay-assets/2026/TopArtist.json')");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(run('capture').network.responses.length, 1);
});
