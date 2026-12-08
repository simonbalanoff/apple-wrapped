import test from "node:test";
import assert from "node:assert/strict";
import { DEMO } from "./src/demo.js";
import { buildStoryFacts } from "./src/stories/facts.js";
import { buildStoryPlan, renderCopy } from "./src/stories/plan.js";

export function variedData() {
  const data = structuredClone(DEMO);
  data.demo = false;
  data.topSongs = data.topSongs.map((song, index) => ({
    ...song,
    name: `Track ${index + 1}`,
    artist: `Artist ${index % 4}`,
    genres: index === 9 ? ["Jazz"] : ["Electronic"],
    releaseDate: `${index === 9 ? "1985" : "2014"}-01-01`,
    composer: index < 3 ? "Morgan Reed" : "",
  }));
  data.topArtists[0] = { ...data.topArtists[0], name: "Artist 0" };
  return data;
}
test("different listening profiles produce different, supported story selections", () => {
  const rotating = buildStoryFacts(DEMO);
  const loyal = structuredClone(DEMO);
  loyal.months = loyal.months.map((month) => ({
    ...month,
    topArtist: { name: "One Artist" },
  }));
  const stable = buildStoryFacts(loyal);
  assert.ok(rotating.candidates.some((story) => story.id === "eras"));
  assert.ok(!stable.candidates.some((story) => story.id === "eras"));
  assert.ok(stable.candidates.some((story) => story.id === "reign"));
  assert.notDeepEqual(
    buildStoryPlan(rotating).stories.map((s) => s.id),
    buildStoryPlan(stable).stories.map((s) => s.id),
  );
  for (const facts of [rotating, stable]) {
    const plan = buildStoryPlan(facts);
    assert.ok(plan.stories.length <= 3);
    const groups = plan.stories.map(
      (story) => facts.candidates.find((f) => f.id === story.id).group,
    );
    assert.equal(new Set(groups).size, groups.length);
  }
});
test("missing calendar months break artist reigns and are never filled with zero", () => {
  const data = structuredClone(DEMO);
  data.months = [1, 2, 4, 5].map((month) => ({
    month,
    minutes: 100,
    artists: 20,
    topArtist: { name: "A" },
  }));
  const facts = buildStoryFacts(data);
  assert.ok(!facts.candidates.some((story) => story.id === "reign"));
  assert.equal(facts.scope.months, 4);
  assert.ok(!facts.candidates.some((story) => story.id === "eras"));
});
test("metadata stories require coverage and use explicit catalog fields", () => {
  const facts = buildStoryFacts(variedData());
  for (const id of ["decade", "outlier", "connection"])
    assert.ok(
      facts.candidates.some((story) => story.id === id),
      id,
    );
  const decade = facts.candidates.find((story) => story.id === "decade");
  assert.equal(decade.tokens.decade, "2010");
  const outlier = facts.candidates.find((story) => story.id === "outlier");
  assert.equal(outlier.visual.song.name, "Track 10");
  const connection = facts.candidates.find(
    (story) => story.id === "connection",
  );
  assert.equal(connection.tokens.composer, "Morgan Reed");
  const sparse = variedData();
  sparse.topSongs.forEach((song, i) => {
    if (i > 0) {
      song.genres = [];
      song.releaseDate = "";
      song.composer = "";
    }
  });
  assert.ok(
    !buildStoryFacts(sparse).candidates.some((story) =>
      ["decade", "outlier", "connection"].includes(story.id),
    ),
  );
});
test("song showdown compares returned counts and handles zero counts", () => {
  const data = structuredClone(DEMO);
  data.topSongs[0].plays = 1000;
  const story = buildStoryFacts(data).candidates.find(
    (story) => story.id === "showdown",
  );
  assert.match(story.body, /next four/);
  assert.equal(story.visual.songs.length, 5);
  data.topSongs.forEach((song) => (song.plays = 0));
  assert.ok(
    !buildStoryFacts(data).candidates.some((story) => story.id === "showdown"),
  );
});
test("journey rejects impossible dates and dates outside the summary year", () => {
  const data = structuredClone(DEMO);
  data.topSongs[0].firstPlayed = "2026-02-30";
  assert.ok(
    !buildStoryFacts(data).candidates.some((story) => story.id === "journey"),
  );
  data.topSongs[0].firstPlayed = "2025-01-01";
  assert.ok(
    !buildStoryFacts(data).candidates.some((story) => story.id === "journey"),
  );
});
test("local story templates resolve the calculated fact values", () => {
  const facts = buildStoryFacts(variedData());
  const plan = buildStoryPlan(facts);
  for (const story of plan.stories) {
    const fact = facts.candidates.find((item) => item.id === story.id);
    assert.ok(fact);
    assert.equal(story.title, fact.title);
    assert.equal(story.body, fact.body);
    assert.doesNotMatch(
      renderCopy(story.body, fact.tokens),
      /\{[a-z]+\}|NaN|undefined/,
    );
  }
  const connection = facts.candidates.find((fact) => fact.id === "connection");
  assert.match(renderCopy(connection.body, connection.tokens), /Morgan Reed/);
});
test("sparse valid recap yields no invented highlights", () => {
  const data = {
    ...DEMO,
    months: [],
    topSongs: [],
    topArtists: [],
    streak: null,
  };
  const facts = buildStoryFacts(data);
  assert.deepEqual(buildStoryPlan(facts).stories, []);
  assert.deepEqual(facts.yearbook, []);
});

test("an annual song without a monthly win requires returned evidence and suppresses ambiguous matches", () => {
  const data = structuredClone(DEMO);
  data.months.forEach((month) => {
    month.topSong = { ...data.topSongs[1] };
  });
  const candidate = () =>
    buildStoryFacts(data).candidates.find((f) => f.id === "annual-winner");
  assert.ok(candidate());
  assert.equal(candidate().tokens.months, "11");
  data.months[0].topSong = {
    ...data.topSongs[0],
    id: "different-catalog-id",
    artist: "",
  };
  assert.equal(candidate(), undefined);
  data.months = data.months.slice(0, 5);
  data.months.forEach((month) => {
    month.topSong = { ...data.topSongs[1] };
  });
  assert.equal(candidate(), undefined);
});

test("compact copy abbreviates long names without altering statistics or the full export copy", () => {
  const tokens = {
    artist: "An artist with an exceptionally long collaboration credit",
    minutes: "46,000",
    month: "September",
  };
  const template = "{artist}: {minutes} minutes in {month}.";
  const compact = renderCopy(template, tokens, { maxNameLength: 24 });
  assert.match(compact, /…: 46,000 minutes in September\./);
  assert.equal(
    renderCopy(template, tokens),
    `${tokens.artist}: 46,000 minutes in September.`,
  );
});
