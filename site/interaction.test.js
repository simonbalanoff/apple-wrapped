import test from "node:test";
import assert from "node:assert/strict";
import {
  beginSwipe,
  trackSwipe,
  finishSwipe,
} from "./src/slideshow/gestures.js";
import { pagePacing } from "./src/slideshow/pacing.js";
import { installEnvironment } from "./src/components/install-environment.js";
const point = (x, y, id = 1) => ({ identifier: id, clientX: x, clientY: y });
const start = (x = 220, y = 400) =>
  beginSwipe({ touches: [point(x, y)] }, 390, 0);
const end = (x, y, extra = {}) => ({
  touches: [],
  changedTouches: [point(x, y)],
  ...extra,
});
test("intentional horizontal swipes navigate once in either direction", () => {
  assert.equal(finishSwipe(start(), end(80, 410), 300), 1);
  assert.equal(finishSwipe(start(100), end(250, 405), 300), -1);
  assert.equal(finishSwipe(start(), end(200, 400), 300), 0);
});
test("vertical intent, screen edges, multiple fingers and stale touches never navigate", () => {
  assert.equal(trackSwipe(start(), { touches: [point(215, 440)] }), null);
  assert.equal(beginSwipe({ touches: [point(10, 400)] }, 390, 0), null);
  assert.equal(
    beginSwipe({ touches: [point(220, 400), point(260, 400, 2)] }, 390, 0),
    null,
  );
  assert.equal(
    finishSwipe(start(), end(80, 410, { touches: [point(260, 400, 2)] }), 300),
    0,
  );
  assert.equal(finishSwipe(start(), end(80, 410), 1600), 0);
  assert.equal(
    finishSwipe(
      start(),
      { touches: [], changedTouches: [point(80, 410, 2)] },
      300,
    ),
    0,
  );
});
test("install guidance distinguishes supported desktop browsers from phones and tablets", () => {
  assert.equal(
    installEnvironment({ userAgent: "Mozilla Chrome/146 Safari/537" })
      .supported,
    true,
  );
  assert.equal(
    installEnvironment({ userAgent: "Mozilla Chrome/146 Edg/146" }).page,
    "edge://extensions",
  );
  assert.equal(
    installEnvironment({ userAgent: "Mozilla iPhone CriOS/146" }).supported,
    false,
  );
  assert.equal(
    installEnvironment({ userAgent: "Mozilla Android Chrome/146" }).mobile,
    true,
  );
  assert.equal(
    installEnvironment({
      userAgent: "Mozilla Macintosh Safari/605",
      platform: "MacIntel",
      maxTouchPoints: 5,
    }).mobile,
    true,
  );
  assert.equal(
    installEnvironment({ userAgent: "Mozilla Macintosh Safari/605" }).supported,
    false,
  );
});
test("favorites get a shared reading pace and interactive pages wait for the visitor", () => {
  assert.ok(pagePacing("song").duration > pagePacing("opening").duration);
  assert.deepEqual(pagePacing("song"), pagePacing("albums"));
  for (const id of ["thread", "yearbook", "lineup"])
    assert.equal(pagePacing(id).waitForInteraction, true);
});
