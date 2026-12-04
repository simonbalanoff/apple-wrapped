import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { DEMO } from "./src/demo.js";
let server, App, StoryPlayer, getSlides, canViewReplay, deriveStories;
before(async () => {
  server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  StoryPlayer = (await server.ssrLoadModule("/src/slideshow/StoryPlayer.jsx"))
    .default;
  ({ getSlides, canViewReplay } = await server.ssrLoadModule(
    "/src/slideshow/registry.js",
  ));
  ({ deriveStories } = await server.ssrLoadModule(
    "/../extension/replay-model.js",
  ));
});
after(async () => {
  await server?.close();
});
const render = (Component, props = {}) =>
  renderToStaticMarkup(React.createElement(Component, props));
const showButton = (html) =>
  html.match(/<button[^>]*>See my Apple Wrapped<\/button>/)?.[0];
test("setup provides installation and collection steps and locks the show without data", () => {
  const html = render(App);
  assert.match(html, /apple-wrapped-companion.zip/);
  assert.match(html, /Load unpacked/);
  assert.match(html, /Check connection/);
  assert.match(html, /Connect Apple Music/);
  assert.match(showButton(html), /disabled/);
  assert.doesNotMatch(html, /class="story-player/);
});
test("a valid real recap unlocks the button but waits for an explicit start", () => {
  const html = render(App, { initialData: { ...DEMO, demo: false } });
  assert.ok(showButton(html));
  assert.doesNotMatch(showButton(html), /disabled/);
  assert.match(html, /46,000 minutes/);
  assert.match(html, /Forget my data/);
  assert.doesNotMatch(html, /class="story-player/);
});
test("sample data never unlocks the personal recap button", () => {
  assert.match(showButton(render(App, { initialData: DEMO })), /disabled/);
  const html = render(App, { initialData: DEMO, initialView: "story" });
  assert.match(html, /SAMPLE DATA/);
  assert.match(html, /Close slideshow/);
});
test("every registered sample slide renders independently", () => {
  const slides = getSlides({ data: DEMO, stories: deriveStories(DEMO) });
  assert.equal(slides.length, 8);
  assert.equal(new Set(slides.map((slide) => slide.id)).size, slides.length);
  const pages = slides.map((slide, index) =>
    render(StoryPlayer, {
      data: DEMO,
      initialSlide: index,
      onExit: () => {},
      notify: () => {},
    }),
  );
  pages.forEach((html) => {
    assert.match(html, /aria-roledescription="slide"/);
    assert.match(html, /id="slide-heading"/);
    assert.match(html, /Previous/);
    assert.doesNotMatch(html, /NaN|undefined/);
  });
  assert.match(pages[1], /46,000/);
  assert.match(pages[2], /Everything In Its Right Place/);
  assert.equal((pages[4].match(/class="month-bar/g) || []).length, 11);
  assert.match(pages[5], /61/);
  assert.equal((pages[6].match(/class="game-answer /g) || []).length, 4);
  assert.match(pages[7], /Save my lineup/);
  assert.match(pages[7], /Watch again/);
});
test("missing optional stats skip slides without inventing facts", () => {
  const data = {
    ...DEMO,
    demo: false,
    totals: { minutes: 0 },
    months: [],
    topSongs: [],
    topArtists: [],
    topAlbums: [],
    topGenres: [],
    playlists: [],
    streak: null,
    coverage: { monthsReturned: 0 },
  };
  assert.equal(canViewReplay(data), true);
  const slides = getSlides({ data, stories: deriveStories(data) });
  assert.deepEqual(
    slides.map((slide) => slide.id),
    ["opening", "minutes", "lineup"],
  );
  for (let index = 0; index < slides.length; index++)
    assert.doesNotMatch(
      render(StoryPlayer, { data, initialSlide: index }),
      /NaN|undefined|SAMPLE DATA/,
    );
  for (const value of [
    null,
    {},
    { ...data, totals: { minutes: NaN } },
    { ...data, topSongs: null },
  ])
    assert.equal(canViewReplay(value), false);
});
test("busy collection disables entry even with a previous recap", async () => {
  const Setup = (await server.ssrLoadModule("/src/components/Setup.jsx"))
    .default;
  for (const phase of ["waiting-for-apple", "collecting"]) {
    const html = render(Setup, {
      replay: { data: { ...DEMO, demo: false }, phase, connected: true },
      onStart: () => {},
      onSample: () => {},
    });
    assert.match(showButton(html), /disabled/);
    assert.match(html, /Cancel/);
  }
});
