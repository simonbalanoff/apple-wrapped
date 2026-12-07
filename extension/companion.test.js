import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { SITE_URL, SITE_ORIGINS } from "./config.js";
const source = (
  await readFile(new URL("./companion.js", import.meta.url), "utf8")
).replace(/^import[^;]+;/, "");
function fixture(query = async () => []) {
  const button = { disabled: false, textContent: "Open Apple Wrapped" },
    status = { hidden: true, textContent: "" };
  const calls = {
    queries: [],
    updates: [],
    windows: [],
    created: [],
    closed: 0,
  };
  vm.runInNewContext(source, {
    SITE_URL,
    SITE_ORIGINS,
    document: { getElementById: (id) => (id === "open" ? button : status) },
    window: { close: () => calls.closed++ },
    chrome: {
      tabs: {
        query: async (value) => {
          calls.queries.push(value);
          return query();
        },
        update: async (...args) => calls.updates.push(args),
        create: async (value) => calls.created.push(value),
      },
      windows: { update: async (...args) => calls.windows.push(args) },
    },
  });
  return { button, status, calls };
}
test("companion reuses and focuses an existing Wrapped tab", async () => {
  const f = fixture(async () => [{ id: 7, windowId: 2 }]);
  await f.button.onclick();
  assert.equal(f.calls.created.length, 0);
  assert.equal(f.calls.updates[0][0], 7);
  assert.equal(f.calls.updates[0][1].active, true);
  assert.equal(f.calls.windows[0][0], 2);
  assert.equal(f.calls.closed, 1);
});
test("companion opens the configured site when no tab exists", async () => {
  const f = fixture();
  await f.button.onclick();
  assert.equal(f.calls.created.length, 1);
  assert.equal(f.calls.created[0].url, SITE_URL);
  assert.equal(f.calls.closed, 1);
  assert.deepEqual(
    [...f.calls.queries[0].url],
    SITE_ORIGINS.map((origin) => `${origin}/*`),
  );
});
test("opening state prevents duplicate tab creation", async () => {
  let resolve;
  const query = new Promise((done) => (resolve = done)),
    f = fixture(() => query);
  const first = f.button.onclick();
  await f.button.onclick();
  assert.equal(f.button.disabled, true);
  assert.equal(f.button.textContent, "Opening…");
  assert.equal(f.calls.queries.length, 1);
  resolve([]);
  await first;
  assert.equal(f.calls.created.length, 1);
  assert.equal(f.calls.closed, 1);
});
test("companion displays a recoverable error and allows a retry", async () => {
  let fail = true;
  const f = fixture(async () => {
    if (fail) throw Error("private backend error");
    return [];
  });
  await f.button.onclick();
  assert.equal(f.button.disabled, false);
  assert.equal(f.status.hidden, false);
  assert.match(f.status.textContent, /Please try again/);
  assert.doesNotMatch(f.status.textContent, /private backend/);
  assert.equal(f.calls.closed, 0);
  fail = false;
  await f.button.onclick();
  assert.equal(f.status.hidden, true);
  assert.equal(f.status.textContent, "");
  assert.equal(f.calls.created.length, 1);
  assert.equal(f.calls.closed, 1);
});
