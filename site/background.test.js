import test from "node:test";
import assert from "node:assert/strict";
import {
  backgroundSeed,
  drawingSize,
} from "./src/visuals/procedural-background.js";
import {
  sceneAppearance,
  groupBackgroundChapters,
} from "./src/visuals/background-scenes.js";
import { DEMO } from "./src/demo.js";

test("procedural seeds are repeatable and ignore unrelated or credential fields", () => {
  assert.equal(backgroundSeed(DEMO), backgroundSeed(structuredClone(DEMO)));
  assert.equal(
    backgroundSeed(DEMO),
    backgroundSeed({
      ...DEMO,
      cookies: "secret",
      rawResponse: { token: "secret" },
    }),
  );
  assert.notEqual(
    backgroundSeed(DEMO),
    backgroundSeed({ ...DEMO, totals: { ...DEMO.totals, minutes: 46001 } }),
  );
});
test("drawing buffers remain bounded on retina and very large displays", () => {
  for (const [width, height, dpr] of [
    [1440, 900, 2],
    [390, 844, 3],
    [7680, 4320, 2],
    [0, 0, 1],
  ]) {
    const size = drawingSize(width, height, dpr);
    assert.ok(size.width > 0 && size.height > 0);
    assert.ok(size.width * size.height < 1103000);
  }
});
test("adaptive background resolution reduces pixel work without changing layout dimensions", () => {
  const full = drawingSize(1440, 900, 2);
  const reduced = drawingSize(1440, 900, 2, 0.65);
  assert.ok(reduced.width * reduced.height < full.width * full.height * 0.45);
  assert.ok(Math.abs(reduced.width / reduced.height - 1440 / 900) < 0.01);
  assert.deepEqual(drawingSize(1440, 900, 2, 4), full);
});
test("favorite pages have distinct compositions and restrained neighboring tints", () => {
  const looks = ["song", "artists", "albums", "genres", "playlists"].map(
    sceneAppearance,
  );
  assert.equal(
    new Set(looks.map((look) => JSON.stringify(look.shape))).size,
    5,
  );
  assert.equal(new Set(looks.map((look) => JSON.stringify(look.tint))).size, 5);
  assert.deepEqual([...new Set(looks.map((look) => look.form))], [2]);
  assert.deepEqual(
    ["opening", "showdown", "song", "decade"].map(
      (scene) => sceneAppearance(scene).form,
    ),
    [0, 1, 2, 3],
  );
  assert.ok(
    looks.every((look) => look.tint.every((value) => Math.abs(value) <= 0.08)),
  );
  assert.deepEqual(sceneAppearance("new-page"), sceneAppearance("new-page"));
});

test("background chapters stay contiguous while preserving order within each material", () => {
  const input = [
    "opening",
    "thread",
    "minutes",
    "song",
    "artists",
    "albums",
    "genres",
    "playlists",
    "decade",
    "streak-story",
    "showdown",
    "artist-share",
    "comeback",
    "yearbook",
    "lineup",
  ].map((id) => ({ id }));
  const ordered = groupBackgroundChapters(input);
  assert.deepEqual(
    ordered.slice(0, 8).map((slide) => slide.id),
    input.slice(0, 8).map((slide) => slide.id),
  );
  const runs = ordered
    .map((slide) => sceneAppearance(slide.id).form)
    .filter((form, index, all) => index === 0 || form !== all[index - 1]);
  assert.deepEqual(runs, [0, 2, 1, 3]);
  assert.equal(ordered.at(-1).id, "lineup");
  assert.equal(new Set(ordered.map((slide) => slide.id)).size, input.length);
});
