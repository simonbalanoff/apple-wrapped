import test from "node:test";
import assert from "node:assert/strict";
import { DEMO } from "./src/demo.js";
import { buildStoryFacts, aiSummary } from "./src/stories/facts.js";
import { fallbackPlan, validatePlan, renderCopy } from "./src/stories/plan.js";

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
    fallbackPlan(rotating).stories.map((s) => s.id),
    fallbackPlan(stable).stories.map((s) => s.id),
  );
  for (const facts of [rotating, stable]) {
    const plan = fallbackPlan(facts);
    assert.ok(validatePlan(plan, facts));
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
test("AI summary is allowlisted and excludes credentials, artwork and arbitrary fields", () => {
  const data = variedData();
  data.privateKey = "do-not-send";
  data.topSongs[0].cookie = "never-send";
  data.topSongs[0].artwork = "https://example.com/secret";
  const summary = JSON.stringify(aiSummary(buildStoryFacts(data)));
  for (const forbidden of [
    "do-not-send",
    "never-send",
    "https://example.com/secret",
    "artwork",
  ])
    assert.ok(!summary.includes(forbidden));
});
test("AI plan rejects invented metrics, unknown stories, unknown tokens and repeated groups", () => {
  const facts = buildStoryFacts(variedData()),
    plan = fallbackPlan(facts);
  for (const mutate of [
    (p) => (p.stories[0].body = "You listened 999999 times."),
    (p) => (p.stories[0].id = "made-up"),
    (p) => (p.stories[0].body = "You loved {unavailable}."),
    (p) => p.stories.push(p.stories[0]),
    (p) => (p.stories[0].title = "<script>bad</script>"),
    (p) => (p.stories[0].body = "Your first-ever listen."),
    (p) => (p.stories[0].body = "You have amazing taste."),
  ]) {
    const bad = structuredClone(plan);
    mutate(bad);
    assert.equal(validatePlan(bad, facts), null);
  }
  const fact = facts.candidates.find((f) => f.id === "connection");
  assert.match(renderCopy(fact.body, fact.tokens), /Morgan Reed/);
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
  assert.deepEqual(fallbackPlan(facts).stories, []);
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
