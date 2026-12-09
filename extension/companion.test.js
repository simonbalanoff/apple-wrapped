import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { SITE_URL, SITE_ORIGINS } from "./config.js";
const source = (
  await readFile(new URL("./companion.js", import.meta.url), "utf8")
).replace(/^import[^;]+;/, "");
function fixture(query = async () => [], getStatus) {
  const button = { disabled: false, textContent: "Open Apple Wrapped" },
    status = { hidden: true, textContent: "" };
  const label = { textContent: "Open Apple Wrapped" };
  const elements = { open: button, status, "open-label": label };
  for (const id of [
    "state-label",
    "connection-heading",
    "connection-description",
    "year",
  ])
    elements[id] = { textContent: "" };
  button.setAttribute = (key, value) => (button[key] = value);
  button.removeAttribute = (key) => delete button[key];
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
    document: { body: { dataset: {} }, getElementById: (id) => elements[id] },
    window: {
      close: () => calls.closed++,
      setInterval: (callback) => {
        calls.poll = callback;
      },
    },
    chrome: {
      runtime: getStatus ? { sendMessage: getStatus } : undefined,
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
  return { button, label, status, calls, elements };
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
  assert.equal(f.label.textContent, "Opening…");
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

test("popup follows import status without replacing the opening action", async () => {
  let state = { ok: true, status: "ready", year: 2026 };
  let finish;
  const opening = new Promise((resolve) => (finish = resolve));
  const f = fixture(
    () => opening,
    async () => state,
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(f.label.textContent, "See my Wrapped");
  assert.equal(f.elements.year.textContent, 2026);
  const task = f.button.onclick();
  state = { ok: true, status: "collecting", year: 2026 };
  await f.calls.poll();
  assert.equal(f.label.textContent, "Opening…");
  assert.equal(f.button["aria-busy"], "true");
  finish([]);
  await task;
  assert.equal(f.calls.closed, 1);
});
test("a failed status check preserves the current action and offers a usable opening retry", async () => {
  let unavailable = false;
  const f = fixture(
    async () => {
      throw Error("Cannot open");
    },
    async () => {
      if (unavailable) throw Error("Worker asleep");
      return { ok: true, status: "error", year: 2025 };
    },
  );
  await new Promise((resolve) => setImmediate(resolve));
  unavailable = true;
  await f.calls.poll();
  assert.equal(f.label.textContent, "Reconnect on Apple Wrapped");
  await f.button.onclick();
  assert.equal(f.label.textContent, "Reconnect on Apple Wrapped");
  assert.equal(f.button.disabled, false);
  assert.equal(f.button["aria-busy"], undefined);
  assert.equal(f.status.hidden, false);
});
