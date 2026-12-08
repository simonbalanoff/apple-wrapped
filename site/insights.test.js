import test from "node:test";
import assert from "node:assert/strict";
import { DEMO, DEMO_HISTORY, DEMO_FRIEND } from "./src/demo.js";
import {
  artistCards,
  receipt,
  releaseProfile,
  listeningIdentity,
  compareRankings,
  compareYears,
  extraStoryFacts,
  summaryDate,
} from "./src/insights/music.js";
import { portableReplay, readReplayFile, mergeYear } from "./src/library.js";

test("artist cards use annual totals, exact credits, and returned monthly wins", () => {
  const data = structuredClone(DEMO);
  data.topArtists[0].minutes = data.totals.minutes / 4;
  const card = artistCards(data)[0];
  assert.equal(card.share, 25);
  assert.equal(card.wins.length, 2);
  assert.equal(card.tracks.length, 2);
  assert.equal(card.favorite.name, data.topSongs[0].name);
  data.topArtists[0].minutes = data.totals.minutes + 1;
  assert.equal(artistCards(data)[0].share, null);
  data.topSongs.push({
    ...data.topSongs[0],
    artist: data.topArtists[0].name + " & Someone",
  });
  assert.equal(artistCards(data)[0].tracks.length, 2);
});
test("receipts distinguish annual, abridged, full, missing, and legacy winner-only data", () => {
  const data = structuredClone(DEMO);
  assert.equal(receipt(data, "songs").items.length, 10);
  assert.equal(receipt(data, "songs", 1).items.length, 5);
  assert.match(receipt(data, "songs", 1).note, /Partial/);
  data.months[0].rankingCoverage.songs.abridged = false;
  assert.match(receipt(data, "songs", 1).note, /Returned monthly/);
  assert.equal(receipt(data, "songs", 12).items.length, 0);
  assert.equal(receipt(data, "playlists", 1).items.length, 0);
  delete data.months[0].rankings;
  assert.equal(receipt(data, "songs", 1).items.length, 1);
  assert.equal(
    receipt(data, "songs", 1).items[0].name,
    data.months[0].topSong.name,
  );
});
test("release age is weighted by plays and suppressed when date coverage is insufficient", () => {
  const data = structuredClone(DEMO);
  data.year = 2026;
  data.topSongs = data.topSongs.slice(0, 5).map((s, i) => ({
    ...s,
    releaseDate: i === 0 ? "2000-01-01" : "2020-01-01",
    plays: i === 0 ? 4 : 1,
  }));
  assert.equal(releaseProfile(data).age, 16);
  data.topSongs[0].releaseDate = "2099-01-01";
  assert.equal(releaseProfile(data), null);
});
test("identities require evidence and distinguish loyal and changing monthly favorites", () => {
  const data = structuredClone(DEMO);
  assert.equal(listeningIdentity({ ...data, months: [] }), null);
  data.months.forEach((m) => (m.topArtist = { name: "One Artist" }));
  assert.equal(listeningIdentity(data).id, "loyalist");
  data.months.forEach((m, i) => (m.topArtist = { name: `Artist ${i}` }));
  assert.equal(listeningIdentity(data).id, "rotator");
});
test("comebacks and volume jumps require consecutive calendar coverage", () => {
  const data = structuredClone(DEMO);
  data.months = [
    { month: 1, minutes: 100, topArtist: { name: "A" } },
    { month: 2, minutes: 200, topArtist: { name: "B" } },
    { month: 3, minutes: 400, topArtist: { name: "A" } },
  ];
  assert.ok(extraStoryFacts(data).some((f) => f.id === "comeback"));
  assert.ok(extraStoryFacts(data).some((f) => f.id === "volume-jump"));
  data.months = data.months.filter((m) => m.month !== 2);
  assert.ok(!extraStoryFacts(data).some((f) => f.id === "comeback"));
  assert.ok(!extraStoryFacts(data).some((f) => f.id === "volume-jump"));
});
test("friend and year comparisons use limited lists, deduplicate, and respect years and sample status", () => {
  const friends = compareRankings(DEMO, DEMO_FRIEND, "artists");
  assert.deepEqual(
    friends.shared.map((a) => a.name),
    ["Frank Ocean", "Sade"],
  );
  assert.equal(friends.onlySecond[0].name, "Beach House");
  const duplicate = {
    ...DEMO,
    topArtists: [DEMO.topArtists[0], DEMO.topArtists[0]],
  };
  assert.equal(compareRankings(duplicate, duplicate).shared.length, 1);
  const change = compareYears(DEMO, DEMO_HISTORY[0]);
  assert.equal(change.minutesDifference, 6500);
  assert.equal(change.artists.shared.length, 4);
  assert.equal(compareYears(DEMO, { ...DEMO_HISTORY[0], demo: false }), null);
  assert.equal(compareYears(DEMO, DEMO), null);
});
test("portable files round-trip allowlisted data and exclude arbitrary fields at every level", async () => {
  const data = structuredClone(DEMO);
  data.secret = "NEVER";
  data.topSongs[0].cookie = "NEVER";
  data.months[0].rankings.songs[0].token = "NEVER";
  data.milestones = [
    { title: "A milestone", description: "Reported text", session: "NEVER" },
  ];
  const clean = portableReplay(data),
    json = JSON.stringify(clean);
  assert.doesNotMatch(json, /NEVER|cookie|token|session/);
  assert.equal(clean.months[0].rankings.songs.length, 5);
  assert.equal(clean.milestones[0].title, "A milestone");
  assert.deepEqual(await readReplayFile(new File([json], "recap.json")), clean);
  await assert.rejects(
    () => readReplayFile(new File(["{}"], "bad.json")),
    /valid Apple Wrapped/,
  );
  await assert.rejects(() => readReplayFile({ size: 2000000 }), /1.5 MB/);
  assert.throws(
    () => portableReplay({ ...data, months: [data.months[0], data.months[0]] }),
    /duplicate/,
  );
  assert.throws(
    () => portableReplay({ ...data, topSongs: [null] }),
    /invalid music item/,
  );
});
test("year library replaces only the matching year and never persists sample data", () => {
  const personal = { ...DEMO, demo: false },
    older = { ...DEMO_HISTORY[0], demo: false };
  const years = mergeYear([older], personal);
  assert.deepEqual(
    years.map((d) => d.year),
    [2026, 2025],
  );
  assert.equal(
    mergeYear(years, { ...personal, totals: { minutes: 123 } })[0].totals
      .minutes,
    123,
  );
  assert.equal(mergeYear(years, DEMO), years);
});
test("song journey dates reject impossible, out-of-year and malformed dates", () => {
  for (const value of [
    "2026-02-30",
    "2025-01-01",
    "2026-01-01oops",
    "not a date",
  ])
    assert.equal(summaryDate(value, 2026), null);
  assert.equal(
    summaryDate("2026-01-01T12:00:00Z", 2026),
    "2026-01-01T12:00:00Z",
  );
});

test("listening identity visuals and metrics support the actual classification", () => {
  const data = structuredClone(DEMO);
  const story = () => extraStoryFacts(data).find((f) => f.id === "identity");
  assert.equal(story().visual.identity, "time-traveler");
  assert.equal(story().metrics[0].value, String(releaseProfile(data).age));
  assert.ok(story().visual.songs.every((s) => s.releaseDate && s.plays > 0));
  data.months.forEach((m) => {
    m.topArtist = data.topArtists[0];
  });
  assert.equal(story().visual.identity, "loyalist");
  assert.equal(story().visual.songs.length, 0);
  assert.equal(story().metrics[0].value, "1");
});
