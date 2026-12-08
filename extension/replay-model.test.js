import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeReplay,
  validateReplay,
  deriveStories,
} from "./replay-model.js";
export function fixture() {
  const song = {
    id: "summary-1",
    type: "song-period-summaries",
    attributes: {
      playCount: 123,
      peakMonth: 3,
      firstPlayed: "2026-02-10T00:00:00Z",
      accessToken: "never-export",
    },
    relationships: {
      song: {
        data: [
          {
            id: "song-1",
            attributes: {
              name: "A real song",
              artistName: "An artist",
              artwork: {
                url: "https://is1-ssl.mzstatic.com/image/thumb/test/{w}x{h}.jpg",
              },
            },
          },
        ],
      },
    },
  };
  return {
    year: 2026,
    api: {
      requests: [
        {
          name: "year-summary",
          status: 200,
          body: {
            data: [
              {
                type: "music-summaries",
                attributes: {
                  year: 2026,
                  listenTimeInMinutes: 64214,
                  uniqueSongCount: 4500,
                  uniqueArtistCount: 1681,
                  listeningStreaks: [
                    {
                      lengthInDays: 97,
                      startDate: "2026-02-19",
                      endDate: "2026-05-26",
                    },
                  ],
                },
                views: {
                  "top-songs": { data: [song] },
                  "top-artists": { data: [] },
                },
              },
            ],
          },
        },
        {
          name: "top-songs",
          status: 200,
          body: {
            data: [
              {
                ...song,
                relationships: { song: { data: [{ id: "song-1" }] } },
              },
            ],
          },
        },
        {
          name: "monthly-summaries",
          status: 200,
          body: {
            data: [
              {
                type: "music-summaries",
                attributes: {
                  year: 2026,
                  period: "month",
                  month: 1,
                  listenTimeInMinutes: 5578,
                },
              },
              {
                type: "music-summaries",
                attributes: {
                  year: 2026,
                  period: "month",
                  month: 7,
                  listenTimeInMinutes: 2580,
                },
              },
              {
                type: "music-summaries",
                attributes: {
                  year: 2026,
                  period: "month",
                  month: 11,
                  listenTimeInMinutes: 12630,
                },
              },
            ],
          },
        },
      ],
    },
  };
}
test("normalizes live-shaped data while preserving richer metadata and excluding arbitrary fields", () => {
  const model = normalizeReplay(fixture());
  assert.equal(model.totals.minutes, 64214);
  assert.equal(model.topSongs[0].name, "A real song");
  assert.equal(model.topSongs[0].plays, 123);
  assert.equal(model.streak.days, 97);
  assert.match(model.topSongs[0].artwork, /500x500/);
  assert.doesNotMatch(JSON.stringify(model), /never-export|accessToken/);
  assert.equal(validateReplay(model), model);
});
test("rejects annual responses with no actual listening metric", () => {
  const f = fixture();
  delete f.api.requests[0].body.data[0].attributes.listenTimeInMinutes;
  assert.throws(() => normalizeReplay(f), /did not return annual/);
});
test("derives comparison stories without summing genres or inventing zero months", () => {
  const data = normalizeReplay(fixture());
  const stories = deriveStories(data);
  assert.equal(stories.most.month, 11);
  assert.equal(stories.least.month, 7);
  assert.equal(stories.ratio, 4.9);
  assert.equal(data.months.length, 3);
});
test("excludes other years and duplicate months", () => {
  const f = fixture();
  const months = f.api.requests.find((r) => r.name === "monthly-summaries").body
    .data;
  months.push(months[0], {
    type: "music-summaries",
    attributes: {
      year: 2025,
      period: "month",
      month: 3,
      listenTimeInMinutes: 100,
    },
  });
  assert.equal(normalizeReplay(f).months.length, 3);
});
test("preserves full monthly rankings, resolves included catalog references, and allowlists milestone text", () => {
  const f = fixture(),
    request = f.api.requests.find((r) => r.name === "monthly-summaries");
  request.body.data[0].relationships = {
    "top-songs-abridged": {
      data: [
        {
          id: "abridged",
          attributes: { playCount: 5 },
          relationships: {
            song: {
              data: [
                { id: "abridged-song", attributes: { name: "Winner only" } },
              ],
            },
          },
        },
      ],
    },
  };
  f.api.requests.push({
    name: "month-1",
    status: 200,
    body: {
      data: [
        {
          id: "month-1",
          type: "music-summaries",
          attributes: { period: "month", year: 2026, month: 1 },
          views: {
            "top-songs": {
              data: [
                {
                  id: "monthly-summary",
                  type: "song-period-summaries",
                  attributes: { playCount: 9 },
                  relationships: {
                    song: { data: [{ id: "catalog-song", type: "songs" }] },
                  },
                },
              ],
            },
          },
        },
      ],
      included: [
        {
          id: "catalog-song",
          type: "songs",
          attributes: { name: "Resolved song", artistName: "Artist" },
        },
      ],
    },
  });
  f.api.requests.push({
    name: "milestones",
    status: 200,
    body: {
      data: [
        {
          id: "m1",
          attributes: {
            title: "Top listeners",
            description: "As reported by Apple",
            fanPercentile: 99,
            sessionToken: "never-export",
          },
        },
      ],
    },
  });
  const data = normalizeReplay(f);
  assert.equal(data.months[0].topSong.name, "Resolved song");
  assert.equal(data.months[0].rankings.songs[0].plays, 9);
  assert.equal(data.months[0].rankingCoverage.songs.abridged, false);
  assert.equal(data.milestones[0].title, "Top listeners");
  assert.doesNotMatch(
    JSON.stringify(data),
    /fanPercentile|sessionToken|never-export/,
  );
});

test("keeps monthly winners separate when Apple reuses a summary id across responses", () => {
  const f = fixture();
  for (const [month, name] of [
    [1, "January favorite"],
    [7, "July favorite"],
    [11, "November favorite"],
  ]) {
    f.api.requests.push({
      name: `month-${month}`,
      status: 200,
      body: {
        data: [
          {
            type: "music-summaries",
            id: `month-${month}`,
            attributes: { period: "month", year: 2026, month },
            views: {
              "top-songs": {
                data: [{ id: "reused-winner", type: "song-period-summaries" }],
              },
            },
          },
        ],
        included: [
          {
            id: "reused-winner",
            type: "song-period-summaries",
            attributes: { playCount: month * 10 },
            relationships: {
              song: { data: [{ id: `song-${month}`, type: "songs" }] },
            },
          },
          {
            id: `song-${month}`,
            type: "songs",
            attributes: { name, artistName: `Artist ${month}` },
          },
        ],
      },
    });
  }
  const data = normalizeReplay(f);
  assert.deepEqual(
    data.months.map((month) => month.topSong.name),
    ["January favorite", "July favorite", "November favorite"],
  );
  assert.deepEqual(
    data.months.map((month) => month.topSong.plays),
    [10, 70, 110],
  );
  assert.equal(data.topSongs[0].name, "A real song");
});

test("full monthly views take precedence over abridged resources with the same id", () => {
  const f = fixture();
  const monthly = f.api.requests.find(
    (request) => request.name === "monthly-summaries",
  );
  monthly.body.data[0].relationships = {
    "top-songs-abridged": {
      data: [
        {
          id: "winner",
          type: "song-period-summaries",
          attributes: { playCount: 3 },
          relationships: {
            song: {
              data: [
                {
                  id: "old",
                  type: "songs",
                  attributes: { name: "Abridged winner" },
                },
              ],
            },
          },
        },
      ],
    },
  };
  f.api.requests.push({
    name: "month-1",
    status: 200,
    body: {
      data: [
        {
          type: "music-summaries",
          attributes: { period: "month", year: 2026, month: 1 },
          views: {
            "top-songs": {
              data: [{ id: "winner", type: "song-period-summaries" }],
            },
          },
        },
      ],
      included: [
        {
          id: "winner",
          type: "song-period-summaries",
          attributes: { playCount: 15 },
          relationships: {
            song: {
              data: [
                {
                  id: "new",
                  type: "songs",
                  attributes: { name: "Full-view winner" },
                },
              ],
            },
          },
        },
      ],
    },
  });
  const month = normalizeReplay(f).months[0];
  assert.equal(month.topSong.name, "Full-view winner");
  assert.equal(month.topSong.plays, 15);
});

test("allows a genuine repeated song but keeps each month's own counts", () => {
  const f = fixture();
  for (const month of [1, 7, 11])
    f.api.requests.push({
      name: `month-${month}`,
      status: 200,
      body: {
        data: [
          {
            type: "music-summaries",
            attributes: { period: "month", year: 2026, month },
            views: {
              "top-songs": {
                data: [{ id: "winner", type: "song-period-summaries" }],
              },
            },
          },
        ],
        included: [
          {
            id: "winner",
            type: "song-period-summaries",
            attributes: { playCount: month },
            relationships: {
              song: {
                data: [
                  {
                    id: "same-song",
                    type: "songs",
                    attributes: { name: "A genuine repeat" },
                  },
                ],
              },
            },
          },
        ],
      },
    });
  const months = normalizeReplay(f).months;
  assert.deepEqual(
    months.map((month) => month.topSong.name),
    ["A genuine repeat", "A genuine repeat", "A genuine repeat"],
  );
  assert.deepEqual(
    months.map((month) => month.topSong.plays),
    [1, 7, 11],
  );
});

test("an unresolved monthly summary cannot borrow another month's winner", () => {
  const f = fixture();
  for (const month of [1, 11])
    f.api.requests.push({
      name: `month-${month}`,
      status: 200,
      body: {
        data: [
          {
            type: "music-summaries",
            attributes: { period: "month", year: 2026, month },
            views: {
              "top-songs": {
                data: [{ id: "winner", type: "song-period-summaries" }],
              },
            },
          },
        ],
        included:
          month === 1
            ? []
            : [
                {
                  id: "winner",
                  type: "song-period-summaries",
                  attributes: { playCount: 11 },
                  relationships: {
                    song: {
                      data: [
                        {
                          id: "november-song",
                          type: "songs",
                          attributes: { name: "November only" },
                        },
                      ],
                    },
                  },
                },
              ],
      },
    });
  const data = normalizeReplay(f);
  assert.equal(data.months[0].topSong.name, "");
  assert.equal(data.months[2].topSong.name, "November only");
});
