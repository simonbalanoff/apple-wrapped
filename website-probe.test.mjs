import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runLoginProbe } from './website-probe.mjs';

const input = { userToken: 'test-user-secret', developerToken: 'test-developer-secret', year: 2026, origin: 'http://localhost:3000' };
test('compares both hosts and token headers using only the app credentials', async () => {
  const calls = [];
  let inFlight = 0;
  let peak = 0;
  const report = await runLoginProbe({ ...input, fetchImpl: async (url, options) => {
    calls.push({ url, options });
    inFlight++;
    peak = Math.max(peak, inFlight);
    await new Promise(resolve => setImmediate(resolve));
    inFlight--;
    const data = url.pathname.endsWith('/search') ? [{ type: 'music-summaries', attributes: { year: 2026, period: 'month', month: 1, listenTimeInMinutes: 5578 } }]
      : url.pathname.endsWith('/top-songs') ? [{ attributes: { playCount: 123 } }]
        : [{ type: 'music-summaries', attributes: { year: 2026, listenTimeInMinutes: 64214 } }];
    return new Response(JSON.stringify({ data, debug: `${input.userToken} ${input.developerToken}`, accessToken: 'another-secret' }));
  } });
  assert.equal(calls.length, 13);
  assert.ok(peak > 1);
  for (const call of calls) {
    assert.equal(call.options.headers.Authorization, `Bearer ${input.developerToken}`);
    assert.equal(call.options.headers.Origin, input.origin);
    assert.equal(call.options.headers.Cookie, undefined);
    assert.equal(call.options.redirect, 'error');
    assert.ok(['api.music.apple.com', 'amp-api.music.apple.com'].includes(call.url.hostname));
  }
  assert.equal(report.supported.length, 4);
  assert.ok(report.supported.every(group => group.annual && group.monthly && group.songCounts));
  assert.equal(report.results[0].kind, 'control');
  assert.equal(report.controlSucceeded, true);
  assert.doesNotMatch(JSON.stringify(report), /test-user-secret|test-developer-secret|another-secret/);
});

test('a successful public control does not mask private backend rejection', async () => {
  const report = await runLoginProbe({ ...input, fetchImpl: async url => url.pathname === '/v1/me/music-summaries'
    ? new Response(JSON.stringify({ data: [{ id: 'year-2026' }] }))
    : new Response(JSON.stringify({ errors: [{ title: 'Unauthorized' }] }), { status: 401 }) });
  assert.equal(report.controlSucceeded, true);
  assert.ok(report.supported.every(group => !group.annual && !group.monthly && !group.songCounts));
});

test('HTTP 200 without statistics is not classified as detailed Replay access', async () => {
  const report = await runLoginProbe({ ...input, fetchImpl: async () => new Response(JSON.stringify({ data: [{ type: 'music-summaries', attributes: { year: 2026, name: '2026' } }] })) });
  assert.ok(report.supported.every(group => !group.annual && !group.monthly && !group.songCounts));
});

test('rejects invalid tokens and years before making requests', async () => {
  const fetchImpl = () => { throw new Error('Must not fetch'); };
  await assert.rejects(runLoginProbe({ ...input, userToken: '', fetchImpl }), /user token/);
  await assert.rejects(runLoginProbe({ ...input, year: 100, fetchImpl }), /year/);
});

test('request failures are isolated and error text does not expose credentials', async () => {
  const report = await runLoginProbe({ ...input, fetchImpl: async () => { throw new Error(input.userToken); } });
  assert.equal(report.controlSucceeded, false);
  assert.equal(report.results.length, 13);
  assert.ok(report.results.every(result => result.error));
  assert.doesNotMatch(JSON.stringify(report), /test-user-secret/);
});
