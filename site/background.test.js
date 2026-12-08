import test from "node:test";
import assert from "node:assert/strict";
import {
  backgroundSeed,
  drawingSize,
} from "./src/visuals/procedural-background.js";
import { sceneAppearance } from "./src/visuals/background-scenes.js";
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
test("favorite pages have distinct compositions and restrained neighboring tints", () => {
  const looks = ["song", "artists", "albums", "genres", "playlists"].map(
    sceneAppearance,
  );
  assert.equal(
    new Set(looks.map((look) => JSON.stringify(look.shape))).size,
    5,
  );
  assert.equal(new Set(looks.map((look) => JSON.stringify(look.tint))).size, 5);
  assert.deepEqual([...new Set(looks.map((look) => look.form))].sort(), [0, 1]);
  assert.ok(
    looks.every((look) => look.tint.every((value) => Math.abs(value) <= 0.08)),
  );
  assert.deepEqual(sceneAppearance("new-page"), sceneAppearance("new-page"));
});
