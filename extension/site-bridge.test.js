import { readFile } from "node:fs/promises";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
const source = await readFile(
  new URL("./site-bridge.js", import.meta.url),
  "utf8",
);
test("extension detection responds to probes and reports an invalidated extension", () => {
  const listeners = new Map(),
    messages = [];
  let enabled = true;
  const window = {
    addEventListener: (name, fn) => listeners.set(name, fn),
    removeEventListener: () => {},
    postMessage: (message) => messages.push(message),
  };
  window.top = window;
  const chrome = {
    runtime: {
      getManifest: () => {
        if (!enabled) throw Error("Extension context invalidated");
        return {
          version: "1.2.0",
          content_scripts: [
            { js: ["site-bridge.js"], matches: ["http://localhost:3000/*"] },
          ],
        };
      },
      onMessage: { addListener: () => {}, removeListener: () => {} },
    },
  };
  vm.runInNewContext(source, {
    window,
    URL,
    location: { origin: "http://localhost:3000", pathname: "/" },
    chrome,
  });
  assert.equal(messages.at(-1).type, "READY");
  const probe = () =>
    listeners.get("message")({
      source: window,
      origin: "http://localhost:3000",
      data: {
        channel: "apple-wrapped-replay-v1",
        source: "website",
        type: "HELLO",
      },
    });
  probe();
  assert.equal(messages.at(-1).type, "READY");
  enabled = false;
  probe();
  assert.equal(messages.at(-1).type, "UNAVAILABLE");
  enabled = true;
  probe();
  assert.equal(messages.at(-1).type, "READY");
});
