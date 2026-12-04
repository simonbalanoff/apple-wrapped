import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { sign } from 'node:crypto';
import { runLoginProbe } from './website-probe.mjs';

const port = Number(process.env.PORT || 3001);
const origin = `http://localhost:${port}`;
const files = new Map([
  ['/', ['public/index.html', 'text/html']],
  ['/lab', ['public/index.html', 'text/html']],
  ['/lab.js', ['public/app.js', 'text/javascript']],
]);

async function developerToken() {
  if (process.env.APPLE_DEVELOPER_TOKEN) return process.env.APPLE_DEVELOPER_TOKEN;
  const { APPLE_TEAM_ID: team, APPLE_KEY_ID: kid, APPLE_PRIVATE_KEY_PATH: path } = process.env;
  if (!team || !kid || !path) throw new Error('Missing MusicKit credentials. Copy .env.example to .env and configure a developer token or your Team ID, Key ID, and private key path.');
  if (!/^[A-Z0-9]{10}$/.test(team)) throw new Error('Invalid MusicKit configuration: APPLE_TEAM_ID must be the 10-character Team ID from Apple Developer.');
  if (!/^[A-Z0-9]{10}$/.test(kid)) throw new Error('Invalid MusicKit configuration: APPLE_KEY_ID must be the 10-character Key ID, not a token or private key.');
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = `${encode({ alg: 'ES256', kid })}.${encode({ iss: team, iat: now, exp: now + 3600, origin: [origin] })}`;
  const key = await readFile(path, 'utf8');
  return `${payload}.${sign('sha256', Buffer.from(payload), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}

createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'strict-origin');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.headers.host !== `localhost:${port}`) { res.writeHead(403).end(); return; }
  if (req.url === '/api/login-probe' && req.method === 'POST') {
    res.setHeader('Content-Type', 'application/json');
    if (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json')) {
      res.writeHead(403).end(JSON.stringify({ error: 'Open the lab at its localhost URL to run this test.' })); return;
    }
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (Buffer.byteLength(body) > 32768) { res.writeHead(413).end(JSON.stringify({ error: 'Request too large' })); return; }
      }
      let input;
      try { input = JSON.parse(body); } catch { res.writeHead(400).end(JSON.stringify({ error: 'Invalid JSON' })); return; }
      if (!Number.isInteger(input?.year) || input.year < 2000 || input.year > 2100 || typeof input?.userToken !== 'string' || !input.userToken.trim() || input.userToken.length > 20000) {
        res.writeHead(400).end(JSON.stringify({ error: 'Connect Apple Music and select a valid year.' })); return;
      }
      const report = await runLoginProbe({ userToken: input.userToken, developerToken: await developerToken(), year: input.year, origin });
      res.end(JSON.stringify(report));
    } catch { res.writeHead(502).end(JSON.stringify({ error: 'Could not run the login test. Check local MusicKit configuration and network access.' })); }
    return;
  }
  if (req.method !== 'GET') { res.writeHead(405).end(); return; }
  if (req.url === '/api/config') {
    res.setHeader('Content-Type', 'application/json');
    try { res.end(JSON.stringify({ developerToken: await developerToken() })); }
    catch (error) {
      res.statusCode = 503;
      const message = /^(Missing MusicKit|Invalid MusicKit configuration:)/.test(error.message) ? error.message : 'Could not create developer token. Check your key file and MusicKit configuration.';
      res.end(JSON.stringify({ error: message }));
    }
    return;
  }
  const file = files.get(new URL(req.url, origin).pathname);
  if (!file) { res.writeHead(404).end(); return; }
  try { res.setHeader('Content-Type', `${file[1]}; charset=utf-8`); res.end(await readFile(new URL(file[0], import.meta.url))); }
  catch { res.writeHead(500).end('Could not load app'); }
}).listen(port, '127.0.0.1', () => console.log(`Apple Wrapped API diagnostics: ${origin}/lab`));
