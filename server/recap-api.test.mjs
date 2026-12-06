import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { DEMO } from "../site/src/demo.js";
import { buildStoryFacts } from "../site/src/stories/facts.js";
import { fallbackPlan } from "../site/src/stories/plan.js";
import {
  createRecapService,
  recapMiddleware,
  MAX_OUTPUT_TOKENS,
} from "./recap-api.mjs";
const data = () => ({ ...structuredClone(DEMO), demo: false });
const provider = (profile) =>
  new Response(
    JSON.stringify({
      stop_reason: "end_turn",
      content: [
        {
          type: "text",
          text: JSON.stringify(fallbackPlan(buildStoryFacts(profile))),
        },
      ],
    }),
  );

test("missing key and demo mode never contact a provider", async () => {
  let calls = 0;
  const fetchImpl = () => {
    calls++;
    throw Error("Unexpected request");
  };
  assert.equal(
    (await createRecapService({ fetchImpl }).generate(data())).source,
    "local",
  );
  assert.equal(
    (await createRecapService({ apiKey: "test-key", fetchImpl }).generate(DEMO))
      .source,
    "local",
  );
  assert.equal(calls, 0);
});
test("same recap is coalesced, cached and bounded by the session request limit", async () => {
  let calls = 0,
    request;
  const profile = data();
  const service = createRecapService({
    apiKey: "test-key",
    maxGenerations: 1,
    fetchImpl: async (url, options) => {
      calls++;
      request = { url, ...options };
      await new Promise((r) => setTimeout(r, 5));
      return provider(profile);
    },
  });
  const [one, two] = await Promise.all([
    service.generate(profile),
    service.generate(profile),
  ]);
  assert.equal(one.source, "ai");
  assert.deepEqual(one, two);
  assert.equal(calls, 1);
  const cached = await service.generate(profile);
  assert.equal(cached.cached, true);
  assert.equal(calls, 1);
  const changed = data();
  changed.topSongs[0].plays += 1;
  assert.equal((await service.generate(changed)).status, "limit");
  assert.equal(calls, 1);
  const body = JSON.parse(request.body);
  assert.equal(body.max_tokens, MAX_OUTPUT_TOKENS);
  assert.equal(body.output_config.format.type, "json_schema");
  assert.equal(request.url, "https://api.anthropic.com/v1/messages");
  assert.ok(!JSON.stringify(service.config()).includes("test-key"));
});
test("provider errors, invalid output and truncation fall back without leaking provider text", async () => {
  for (const fetchImpl of [
    async () => {
      throw Error("SECRET");
    },
    async () => new Response("SECRET", { status: 429 }),
    async () =>
      new Response(JSON.stringify({ stop_reason: "max_tokens", content: [] })),
    async () =>
      new Response(
        JSON.stringify({
          stop_reason: "end_turn",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                stories: [{ id: "fake", title: "SECRET", body: "SECRET" }],
              }),
            },
          ],
        }),
      ),
  ]) {
    const service = createRecapService({ apiKey: "test-key", fetchImpl });
    const answer = await service.generate(data());
    assert.equal(answer.source, "local");
    assert.equal(answer.status, "unavailable");
    assert.ok(!JSON.stringify(answer).includes("SECRET"));
  }
});
test("forgetting cached data does not reset the spend limit", async () => {
  const profile = data();
  const service = createRecapService({
    apiKey: "test",
    maxGenerations: 1,
    fetchImpl: async () => provider(profile),
  });
  await service.generate(profile);
  service.forget();
  assert.equal((await service.generate(profile)).status, "limit");
});
test("forgetting during a provider request prevents caching its result", async () => {
  const profile = data();
  let resolve,
    calls = 0;
  const service = createRecapService({
    apiKey: "test",
    maxGenerations: 2,
    fetchImpl: () => {
      calls++;
      return new Promise((r) => (resolve = r));
    },
  });
  const first = service.generate(profile);
  service.forget();
  resolve(provider(profile));
  await first;
  const second = service.generate(profile);
  assert.equal(calls, 2);
  resolve(provider(profile));
  await second;
});
async function request(
  service,
  {
    path = "/api/recap",
    method = "POST",
    origin = "http://localhost:3000",
    host = "localhost:3000",
    body = JSON.stringify({ data: data() }),
  } = {},
) {
  const req = Readable.from([body]);
  Object.assign(req, {
    url: path,
    method,
    headers: { host, origin, "content-type": "application/json" },
  });
  const res = {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(value) {
      this.body = JSON.parse(value);
    },
  };
  await recapMiddleware(service)(req, res, () => {
    res.next = true;
  });
  return res;
}
test("local API denies cross-origin requests and oversized or invalid input", async () => {
  let calls = 0;
  const service = createRecapService({
    apiKey: "test",
    fetchImpl: async () => {
      calls++;
      return provider(data());
    },
  });
  assert.equal(
    (await request(service, { origin: "https://elsewhere.example" }))
      .statusCode,
    403,
  );
  assert.equal(
    (await request(service, { host: "evil.example" })).statusCode,
    403,
  );
  assert.equal(
    (await request(service, { body: "x".repeat(160001) })).statusCode,
    413,
  );
  assert.equal((await request(service, { body: "bad-json" })).statusCode, 400);
  assert.equal(
    (await request(service, { body: '{"data":{}}' })).statusCode,
    400,
  );
  assert.equal(calls, 0);
  const config = await request(service, {
    path: "/api/recap/config",
    method: "GET",
  });
  assert.equal(config.statusCode, 200);
  assert.equal(config.body.available, true);
  assert.ok(!JSON.stringify(config.body).includes("test"));
});
