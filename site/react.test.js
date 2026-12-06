import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { DEMO } from "./src/demo.js";
let testCache,
  server,
  App,
  Setup,
  getSetupState,
  StoryPlayer,
  getSlides,
  getExploreSlides,
  getAvailableSlides,
  buildStoryFacts,
  canViewReplay,
  deriveStories;
before(async () => {
  testCache = await mkdtemp(join(tmpdir(), "apple-wrapped-vite-test-"));
  server = await createServer({
    cacheDir: testCache,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  App = (await server.ssrLoadModule("/src/App.jsx")).default;
  Setup = (await server.ssrLoadModule("/src/components/Setup.jsx")).default;
  ({ getSetupState } = await server.ssrLoadModule(
    "/src/components/setup-state.js",
  ));
  StoryPlayer = (await server.ssrLoadModule("/src/slideshow/StoryPlayer.jsx"))
    .default;
  ({ getSlides, getExploreSlides, getAvailableSlides, canViewReplay } =
    await server.ssrLoadModule("/src/slideshow/registry.js"));
  ({ buildStoryFacts } = await server.ssrLoadModule("/src/stories/facts.js"));
  ({ deriveStories } = await server.ssrLoadModule(
    "/../extension/replay-model.js",
  ));
});
after(async () => {
  await server?.close();
  if (testCache) await rm(testCache, { recursive: true, force: true });
});
const render = (Component, props = {}) =>
  renderToStaticMarkup(React.createElement(Component, props));
const showButton = (html) =>
  html.match(/<button[^>]*>See my Apple Wrapped<\/button>/)?.[0];
test("homepage waits for extension detection before showing installation", () => {
  const html = render(App);
  assert.match(html, /Checking the extension/);
  assert.match(html,/href="https:\/\/github.com\/simonbalanoff\/apple-wrapped"/);
  assert.doesNotMatch(
    html,
    /Download extension|Connect Apple Music|See my Apple Wrapped/,
  );
});
test("only the missing step is rendered", () => {
  const base = { data: null, phase: "idle", checking: false, connected: false };
  const install = render(Setup, { replay: base });
  assert.match(install, /Download extension/);
  assert.match(install, /Load unpacked/);
  assert.doesNotMatch(install, /Connect Apple Music|See my Apple Wrapped/);
  const connect = render(Setup, { replay: { ...base, connected: true } });
  assert.match(connect, /Connect Apple Music/);
  assert.doesNotMatch(
    connect,
    /Download extension|Load unpacked|See my Apple Wrapped/,
  );
  const error = render(Setup, {
    replay: {
      ...base,
      connected: true,
      phase: "error",
      error: "Import failed.",
    },
  });
  assert.match(error, /Try again/);
  assert.match(error, /role="alert"/);
});
test("saved data shows only the start option, including without an extension", () => {
  const html = render(App, { initialData: { ...DEMO, demo: false } });
  assert.ok(showButton(html));
  assert.doesNotMatch(showButton(html), /disabled/);
  assert.match(html, /46,000 minutes/);
  assert.doesNotMatch(
    html,
    /Download extension|Connect Apple Music|Checking the extension|Preview with sample data/,
  );
  assert.doesNotMatch(html, /class="story-player/);
});
test("sample data never unlocks the personal recap", () => {
  assert.equal(showButton(render(App, { initialData: DEMO })), undefined);
  const html = render(App, { initialData: DEMO, initialView: "story" });
  assert.match(html, /SAMPLE DATA/);
  assert.match(html, /Close slideshow/);
});
test("in-progress import takes priority over saved data", () => {
  for (const phase of ["waiting-for-apple", "collecting"]) {
    const replay = {
      data: { ...DEMO, demo: false },
      phase,
      connected: true,
      checking: false,
    };
    assert.equal(getSetupState(replay), "importing");
    const html = render(Setup, { replay });
    assert.match(html, /Cancel import/);
    assert.doesNotMatch(
      html,
      /See my Apple Wrapped|Download extension|Preview with sample data/,
    );
  }
});
test("every registered sample slide renders independently", () => {
  const slides = getSlides({ data: DEMO, stories: deriveStories(DEMO) });
  assert.ok(slides.length >= 7 && slides.length <= 16);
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
    assert.match(html,/aria-label="Page options"/);
    assert.doesNotMatch(html,/class="highlight-actions"|class="evidence-toggle"/);
    assert.doesNotMatch(html, /NaN|undefined/);
  });
  const page = (id) => pages[slides.findIndex((slide) => slide.id === id)];
  assert.match(page("minutes"), /46,000/);
  for (const id of ["song", "artists", "albums", "genres", "playlists"]) {
    assert.equal(
      (page(id).match(/class="collection-rank"/g) || []).length,
      5,
      id,
    );
  }
  assert.match(page("showdown"), /Everything In Its Right Place/);
  assert.match(page("comeback"), /returned to the top/);
  assert.doesNotMatch(page("yearbook"), /Save my yearbook/);
  assert.doesNotMatch(page("lineup"), /Save my lineup/);
  assert.match(page("lineup"), /Watch again/);
  assert.match(page("lineup"), /Explore albums, receipts/);
});
test("recap has a clear sequence and deeper pages remain available in Explore", () => {
  const context = { data: DEMO, stories: deriveStories(DEMO) };
  const main = getSlides(context),
    extra = getExploreSlides(context);
  const ids = main.map((s) => s.id);
  assert.deepEqual(ids.slice(2, 7), [
    "song",
    "artists",
    "albums",
    "genres",
    "playlists",
  ]);
  assert.ok(ids.indexOf("showdown") > ids.indexOf("playlists"));
  assert.ok(ids.indexOf("artists") < ids.indexOf("comeback"));
  assert.equal(ids.at(-1), "lineup");
  for (const id of [
    "artist-cards",
    "receipts",
    "album-crate",
    "song-journeys",
    "time-machine",
    "friend-compare",
    "mystery",
  ]) {
    assert.ok(!ids.includes(id));
    assert.ok(extra.some((s) => s.id === id));
  }
  for (let i = 0; i < extra.length; i++) {
    const html = render(StoryPlayer, {
      data: DEMO,
      initialExplore: true,
      initialSlide: i,
    });
    assert.match(html, /data-mode="explore"/);
    assert.match(html, /Back to recap/);
    assert.doesNotMatch(html, /NaN|undefined|Play automatically/);
    if (extra[i].id === "mystery")
      assert.equal((html.match(/class="game-answer /g) || []).length, 4);
  }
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

test("all supported page types render with metadata-rich fictional data", () => {
  const data = structuredClone(DEMO);
  data.milestones = [
    {
      title: "A fictional Apple milestone",
      description: "Explicit display text from a fixture.",
    },
  ];
  data.topSongs = data.topSongs.map((song, index) => ({
    ...song,
    name: `Fictional Track ${index}`,
    artist: `Fictional Artist ${index % 4}`,
    genres: index === 9 ? ["Jazz"] : ["Electronic"],
    releaseDate: "2014-01-01",
    composer: index < 3 ? "Fictional Writer" : "",
  }));
  data.topArtists[0].name = "Fictional Artist 0";
  const facts = buildStoryFacts(data),
    stories = deriveStories(data);
  const available = getAvailableSlides({ data, stories, facts });
  for (const slide of available) {
    const fact = facts.candidates.find((fact) => fact.id === slide.id);
    const html = render(slide.component, {
      data,
      category: slide.category,
      stories,
      notify: () => {},
      fact,
      copy: fact,
      generationSource: "local",
    });
    assert.match(html, /id="slide-heading"/);
    assert.doesNotMatch(html, /NaN|undefined/);
  }
  for (const id of [
    "decade",
    "connection",
    "outlier",
    "yearbook",
    "artist-cards",
    "album-crate",
    "song-journeys",
    "receipts",
    "time-machine",
    "friend-compare",
    "milestones",
  ])
    assert.ok(available.some((slide) => slide.id === id));
});
test("AI-selected copy is visibly attributed and cannot change computed metrics", () => {
  const facts = buildStoryFacts(DEMO);
  const selected = {
    source: "ai",
    stories: [...getSlides({ data: DEMO, stories: deriveStories(DEMO) })]
      .filter((slide) => slide.fact)
      .map((slide) => ({
        id: slide.id,
        title: slide.copy.title,
        body: slide.copy.body,
      })),
  };
  const slides = getSlides({
    data: DEMO,
    stories: deriveStories(DEMO),
    plan: selected,
  });
  const index = slides.findIndex((slide) => slide.id === "showdown");
  const html = render(StoryPlayer, {
    data: DEMO,
    plan: selected,
    initialSlide: index,
  });
  assert.match(html, /AI-assisted/);
  assert.match(html, /96/);
  assert.match(html, /84/);
});
