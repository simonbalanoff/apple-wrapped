import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('./popup.js', import.meta.url), 'utf8')).replace(/^import .*;$/gm, '');
async function popup({ url = 'https://replay.music.apple.com/', inject } = {}) {
  const elements = { capture: { disabled: false, setAttribute() {} }, status: {} };
  elements.downloads = 0;
  const context = vm.createContext({
    document: { getElementById: id => elements[id], createElement: () => ({ click() { elements.downloads++; } }) },
    chrome: {
      tabs: { query: async () => [{ id: 1, url }] },
      scripting: { executeScript: inject || (async () => [{ result: { active: false } }]) },
    },
    inspectReplay() {}, collectReplayData() {}, URL, Blob, performance,
    setTimeout: callback => setTimeout(callback, 15), clearTimeout,
    setInterval() {},
  });
  await vm.runInContext(`(async () => { ${source} })()`, context);
  return elements;
}

test('startup enables start button on Replay', async () => {
  const ui = await popup();
  assert.equal(ui.capture.disabled, false);
  assert.equal(ui.capture.textContent, 'Test fast data access');
});

test('startup accepts the current music.apple.com Replay address', async () => {
  const ui = await popup({ url: 'https://music.apple.com/us/replay' });
  assert.equal(ui.capture.disabled, false);
  assert.equal(ui.capture.textContent, 'Test fast data access');
});

test('fast data test downloads diagnostics without starting a navigation scan', async () => {
  const modes = [];
  const ui = await popup({ inject: async request => {
    const mode = request.func.name === 'collectReplayData' ? 'fast' : request.args[0];
    modes.push(mode);
    return [{ result: mode === 'state' ? { active: false } : mode === 'fast' ? { memory: { resources: [] }, api: { requests: [] } } : {
      visibleText: 'Your Top Artists of 2026\nRubinstein\n800 minutes',
      component: { textCharacters: 60 }, network: { responses: [{ stale: true }] },
    } }];
  } });
  await ui.capture.onclick();
  assert.deepEqual(modes, ['state', 'capture', 'fast']);
  assert.equal(ui.downloads, 1);
  assert.equal(ui.capture.disabled, false);
  assert.match(ui.status.textContent, /Test finished/);
});

test('wrong tab leaves an enabled retry button and an explanation', async () => {
  const ui = await popup({ url: 'https://example.com/' });
  assert.equal(ui.capture.disabled, false);
  assert.equal(ui.capture.textContent, 'Retry connecting');
  assert.match(ui.status.textContent, /Detected active website: https:\/\/example.com/);
});

test('injection errors are visible and recoverable', async () => {
  const ui = await popup({ inject: async () => [{ error: { message: 'Cannot access this page' } }] });
  assert.equal(ui.capture.disabled, false);
  assert.equal(ui.capture.textContent, 'Retry connecting');
  assert.match(ui.status.textContent, /Cannot access/);
});

test('an unresponsive page times out instead of leaving Connecting disabled', async () => {
  const ui = await popup({ inject: () => new Promise(() => {}) });
  assert.equal(ui.capture.disabled, false);
  assert.equal(ui.capture.textContent, 'Retry connecting');
  assert.match(ui.status.textContent, /did not respond/);
});
