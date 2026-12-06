import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { collectReplayData } from "./fast-data.js";

function fixture({ credentials = true, failing = false, bodyFor = null } = {}) {
  const requests = [];
  let concurrent = 0;
  let peak = 0;
  const context = vm.createContext({
    URL,
    URLSearchParams,
    performance,
    AbortSignal,
    location: {
      origin: "https://music.apple.com",
      href: "https://music.apple.com/us/replay",
    },
    fetch: async (url, options) => {
      requests.push({ url: String(url), options });
      concurrent++;
      peak = Math.max(peak, concurrent);
      await new Promise((resolve) => setImmediate(resolve));
      concurrent--;
      if (!String(url).includes("amp-api"))
        return new Response(
          'export {a} from "./replay-abc.js"; const path="music-summaries";',
          { status: 200 },
        );
      if (failing) throw new TypeError("fetch failed with secret-session");
      if (bodyFor)
        return new Response(JSON.stringify(bodyFor(String(url))), {
          status: 200,
        });
      return new Response(
        JSON.stringify({
          data: [
            {
              type: "song-period-summaries",
              attributes: {
                playCount: 123,
                firstPlayed: "2026-01-01",
                token: "secret-session",
              },
            },
          ],
          next: "/more",
          message: "secret-session eyJabc.def.ghi",
        }),
        { status: 200 },
      );
    },
  });
  vm.runInContext(
    `
    window = globalThis;
    const host = {
      cache: new Map([['2026', { type: 'music-summaries', attributes: { year: 2026, totalMinutes: 50000 }, token: 'secret-session' }]]),
      monthlySummaries: [{ year: 2026, month: 1, minutesListened: 5578 }],
      shadowRoot: { children: [{ tagName: 'DIV', innerText: 'Your Top Artists of 2026' }], querySelectorAll() { return []; } }
    };
    Object.defineProperty(host, 'dangerousGetter', { get() { throw new Error('Getter must not be invoked'); } });
    host.cycle = host;
    document = {
      querySelector(selector) { return selector === 'apple-music-replay' ? host : null; },
      querySelectorAll(selector) { return selector === 'iframe' && ${credentials} ? [{ getAttribute() { return '/includes/commerce/fetch-proxy.html?devToken=eyJabc.def.ghi'; } }] : []; }
    };
  `,
    context,
  );
  return {
    run: () =>
      vm.runInContext(
        `(${collectReplayData.toString()})(${credentials ? "'secret-session'" : "null"})`,
        context,
      ),
    requests,
    peak: () => peak,
  };
}

test("finds cached annual/monthly data without invoking getters or navigating", async () => {
  const f = fixture({ credentials: false });
  const result = await f.run();
  assert.equal(result.year, 2026);
  assert.ok(
    result.memory.resources.some(
      (resource) => resource.data.attributes?.totalMinutes === 50000,
    ),
  );
  assert.ok(
    result.memory.resources.some((resource) =>
      resource.metricKeys.includes("minutesListened"),
    ),
  );
  assert.ok(
    result.memory.properties.some(
      (property) =>
        property.name === "dangerousGetter" &&
        property.kind === "accessor-not-read",
    ),
  );
  assert.equal(result.api.requests.length, 0);
  assert.equal(f.requests.length, 0);
});

test("runs six read-only backend probes concurrently and excludes credentials from report", async () => {
  const f = fixture();
  const result = await f.run();
  assert.equal(result.api.requests.length, 6);
  assert.equal(f.peak(), 6);
  assert.ok(result.api.requests.every((request) => request.status === 200));
  assert.equal(result.api.requests[2].body.data[0].attributes.playCount, 123);
  assert.equal(result.api.requests[2].body.next, "/more");
  assert.ok(
    f.requests
      .slice(0, 6)
      .every((request) =>
        request.url.startsWith(
          "https://amp-api.music.apple.com/v1/me/music-summaries/",
        ),
      ),
  );
  assert.doesNotMatch(
    JSON.stringify(result),
    /secret-session|eyJabc\.def\.ghi/,
  );
  const monthly = new URL(f.requests[0].url);
  assert.equal(monthly.searchParams.get("period"), "month");
  assert.equal(monthly.searchParams.get("year"), "2026");
  assert.equal(monthly.searchParams.has("filter[year]"), false);
  for (const request of f.requests.filter((request) =>
    /top-artists|top-albums/.test(new URL(request.url).pathname),
  )) {
    assert.equal(new URL(request.url).searchParams.get("limit"), "30");
  }
});

test("backend failures retain cached data without leaking error credentials", async () => {
  const result = await fixture({ failing: true }).run();
  assert.ok(result.memory.resources.length > 0);
  assert.ok(result.api.requests.every((request) => request.error));
  assert.doesNotMatch(JSON.stringify(result), /secret-session/);
});

test("coverage retains monthly totals, excludes other years, and reports pagination", async () => {
  const result = await fixture({
    bodyFor: (url) =>
      url.includes("/search?")
        ? {
            data: [
              {
                id: "month-2026-1",
                type: "music-summaries",
                attributes: {
                  period: "month",
                  year: 2026,
                  month: 1,
                  listenTimeInMinutes: 5578,
                },
              },
              {
                id: "month-2025-1",
                type: "music-summaries",
                attributes: {
                  period: "month",
                  year: 2025,
                  month: 1,
                  listenTimeInMinutes: 9999,
                },
              },
            ],
            next: "/v1/me/music-summaries/search?offset=1",
          }
        : {
            data: [
              {
                type: "music-summaries",
                attributes: {
                  period: "year",
                  year: 2026,
                  listenTimeInMinutes: 64214,
                },
              },
            ],
          },
  }).run();
  assert.equal(result.coverage.annualAttributes.listenTimeInMinutes, 64214);
  assert.equal(result.coverage.monthlySummariesReturned.length, 1);
  assert.equal(
    result.coverage.monthlySummariesReturned[0].attributes.listenTimeInMinutes,
    5578,
  );
  assert.match(result.coverage.monthlyNextPage, /offset=1/);
});

test("follows bounded same-origin monthly pagination and uses only Apple-supplied detail URLs", async () => {
  const f = fixture({
    bodyFor: (url) => {
      const parsed = new URL(url);
      if (parsed.pathname.endsWith("/search")) {
        if (parsed.searchParams.has("offset"))
          return {
            data: [
              {
                id: "month-2026-2",
                type: "music-summaries",
                href: "https://untrusted.example/month",
                attributes: { period: "month", year: 2026, month: 2 },
              },
            ],
          };
        return {
          data: [
            {
              id: "month-2026-1",
              type: "music-summaries",
              href: "/v1/me/music-summaries/month-2026-1",
              attributes: { period: "month", year: 2026, month: 1 },
            },
          ],
          next: "/v1/me/music-summaries/search?offset=1",
        };
      }
      return { data: [] };
    },
  });
  const result = await f.run();
  assert.equal(result.coverage.monthlySummariesReturned.length, 2);
  assert.equal(result.coverage.monthlyNextPage, null);
  assert.ok(result.api.requests.some((r) => r.name === "month-1"));
  assert.ok(!result.api.requests.some((r) => r.name === "month-2"));
  assert.ok(
    f.requests.every(
      (r) => new URL(r.url).origin === "https://amp-api.music.apple.com",
    ),
  );
  assert.doesNotMatch(
    JSON.stringify(result),
    /secret-session|eyJabc\.def\.ghi/,
  );
});
test("never follows a pagination link to another host or another Apple API path", async () => {
  for (const next of [
    "https://example.com/v1/me/music-summaries/search",
    "/v1/me/library/songs",
  ]) {
    const f = fixture({ bodyFor: () => ({ data: [], next }) });
    await f.run();
    assert.equal(f.requests.length, 6);
  }
});
