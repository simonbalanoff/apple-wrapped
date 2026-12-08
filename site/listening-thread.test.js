import test from "node:test";
import assert from "node:assert/strict";
import { buildListeningThread } from "./src/insights/listening-thread.js";
const month = (month, name, minutes) => ({
  month,
  minutes,
  topArtist: { name },
});

test("thread height measures monthly minutes from zero, independently of the artist", () => {
  const model = buildListeningThread({
    months: [
      month(1, "A", 100),
      month(2, "A", 200),
      month(3, "B", 0),
      month(4, "B", null),
      month(5, "A", 50),
    ],
  });
  assert.equal(model.points[0].y, 170);
  assert.equal(model.points[1].y, 48);
  assert.equal(model.points[2].y, 292);
  assert.equal(model.points[3].y, null);
  assert.equal(model.points[0].artist.color, model.points[1].artist.color);
  assert.equal(model.maximum, 200);
  assert.equal(model.peak.month, 2);
  assert.equal(model.segments.length, 2);
  assert.equal(model.eligible, true);
});
test("thread respects calendar gaps, repeated artists and duplicate or invalid months", () => {
  const model = buildListeningThread({
    months: [
      month(5, " B ", 50),
      month(2, "B", 20),
      month(1, "A", 10),
      month(4, "a", 40),
      month(4, "Wrong", 90),
      month(13, "Wrong", 1),
    ],
  });
  assert.deepEqual(
    model.points.map((p) => p.month),
    [1, 2, 4, 5],
  );
  assert.equal(model.artists.length, 2);
  assert.deepEqual(
    model.segments.map((s) => [s.a.month, s.b.month]),
    [
      [1, 2],
      [4, 5],
    ],
  );
  assert.equal(model.changes, 2);
  assert.equal(model.returns, 1);
  assert.equal(model.points[2].artist.color, model.points[0].artist.color);
});
test("missing volume is never zero or a drawable point, and four measured months are required", () => {
  const model = buildListeningThread({
    months: [
      month(1, "A", null),
      month(2, "B", -1),
      month(3, "C", NaN),
      month(4, "A", 10),
    ],
  });
  assert.equal(model.eligible, false);
  assert.equal(model.measuredMonths, 1);
  assert.deepEqual(
    model.points.slice(0, 3).map((p) => p.y),
    [null, null, null],
  );
  assert.ok(!model.segments.length);
  const zero = buildListeningThread({
    months: [1, 2, 3, 4].map((n) => month(n, "A", 0)),
  });
  assert.ok(zero.points.every((p) => p.y === 292 && Number.isFinite(p.y)));
});

test("long artist names remain distinct rather than being merged by display truncation", () => {
  const prefix = "A".repeat(160);
  const model = buildListeningThread({
    months: [month(1, prefix + " one", 10), month(2, prefix + " two", 20)],
  });
  assert.equal(model.artists.length, 2);
  assert.notEqual(model.points[0].artist.color, model.points[1].artist.color);
});
