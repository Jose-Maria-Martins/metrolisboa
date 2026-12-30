import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';

// a real process without Metro keys, so nothing here calls Metro
const start = () => new Promise((ok, no) => {
  const p = spawn(process.execPath, [fileURLToPath(new URL('../docker/server.mjs', import.meta.url))], { env: { ...process.env, PORT: '0', METRO_CONSUMER_KEY: '', METRO_CONSUMER_SECRET: '', CALENDAS_API_KEY: '' } });
  p.stdout.on('data', d => { const m = /port (\d+)/.exec(d); if (m) ok({ p, port: +m[1] }); });
  p.on('exit', c => no(new Error('exit ' + c)));
});
const get = (port, path, headers = {}, method = 'GET') => new Promise((ok, no) => request({ port, path, headers, method, host: '127.0.0.1' }, r => {
  const b = []; r.on('data', d => b.push(d)).on('end', () => ok({ status: r.statusCode, h: r.headers, body: Buffer.concat(b).toString() }));
}).on('upgrade', (r, s) => { s.destroy(); ok({ status: 101 }); }).on('error', no).end());

test('the server used with Docker', async t => {
  const { p, port } = await start();
  try {
    await t.test('pages, redirects and missing files', async () => {
      const home = await get(port, '/', { Host: 'mapa.example' });
      assert.equal(home.status, 200);
      assert.match(home.h['content-security-policy'], /connect-src 'self' wss:\/\/mapa\.example https/);
      assert.doesNotMatch(home.body, /cloudflareinsights/);
      assert.match(home.body, /og:image" content="https:\/\/mapa\.example\/share\.jpg"/);
      assert.doesNotMatch(home.body, /metropolitano\.pt/);
      assert.match((await get(port, '/', { Host: 'a"b' })).body, /og:image" content="https:\/\/metropolitano\.pt/);
      assert.match((await get(port, '/manifest.webmanifest')).h['content-type'], /manifest\+json/);
      assert.equal((await get(port, '/pt')).status, 200);
      assert.equal((await get(port, '/pt.html')).h.location, '/pt');
      assert.equal((await get(port, '/', { Host: 'mapa.example', 'If-None-Match': home.h.etag })).status, 304);
      for (const path of ['/_headers', '/../src/worker.js', '/%2e%2e/src/worker.js', '/nothing']) assert.equal((await get(port, path)).status, 404, path);
      assert.equal((await get(port, '/', {}, 'POST')).status, 405);
    });
    await t.test('compression and long caching', async () => {
      const r = await get(port, '/vendor/maplibre-gl-4.7.1.js', { 'Accept-Encoding': 'gzip, br' });
      assert.equal(r.h['content-encoding'], 'br');
      assert.match(r.h['cache-control'], /immutable/);
    });
    await t.test('/api/live says so when there is no data', async () => {
      const r = await get(port, '/api/live');
      assert.equal(r.status, 503);
      assert.ok(JSON.parse(r.body).error);
    });
    await t.test('/api/holidays: an empty list without a key', async () => {
      const r = await get(port, '/api/holidays');
      assert.equal(r.status, 200);
      assert.deepEqual(JSON.parse(r.body), { holidays: [] });
      assert.equal((await get(port, '/api/holidays', { 'Content-Length': 0 }, 'POST')).status, 405);
    });
    await t.test('/api/push: gives its key, and takes requests from our own pages only', async () => {
      const r = await get(port, '/api/push');
      assert.equal(Buffer.from(JSON.parse(r.body).key, 'base64url').length, 65);
      const h = { Host: 'mapa.example', 'Content-Length': 0 };
      assert.equal((await get(port, '/api/push', h, 'POST')).status, 403);
      assert.equal((await get(port, '/api/push', { ...h, Origin: 'https://other.example' }, 'POST')).status, 403);
      assert.equal((await get(port, '/api/push', { ...h, Origin: 'https://mapa.example' }, 'POST')).status, 400);
      assert.equal((await get(port, '/api/push', h, 'PUT')).status, 405);
    });
    await t.test('/api/hype: a number for everyone, one more from our own pages only, and a limit for each address', async () => {
      const h = { Host: 'mapa.example', 'Content-Length': 0 }, ours = { ...h, Origin: 'https://mapa.example' }, count = async () => JSON.parse((await get(port, '/api/hype')).body).hype;
      assert.equal(await count(), 0);
      assert.equal((await get(port, '/api/hype', h, 'POST')).status, 403);
      assert.equal((await get(port, '/api/hype', { ...h, Origin: 'https://other.example' }, 'POST')).status, 403);
      assert.equal((await get(port, '/api/hype', h, 'PUT')).status, 405);
      assert.deepEqual(JSON.parse((await get(port, '/api/hype', ours, 'POST')).body), { hype: 1 });
      const many = await Promise.all(Array.from({ length: 70 }, () => get(port, '/api/hype', { ...ours, 'X-Forwarded-For': '9.9.9.9' }, 'POST')));
      assert.equal(many.filter(r => r.status === 200).length, 60);
      assert.equal(many.filter(r => r.status === 429).length, 10);
      assert.equal(await count(), 61);
    });
    await t.test('WebSocket: our pages only, and it sends an answer', async () => {
      const ws = { Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13', Host: 'mapa.example' };
      assert.equal((await get(port, '/api/live', { ...ws, Origin: 'https://other.example' })).status, 403);
      assert.equal((await get(port, '/api/live', ws)).status, 403);
      assert.equal((await get(port, '/api/live', { ...ws, Origin: 'https://mapa.example' })).status, 101); // https outside, http inside
    });
    // no buses are asked for here: that would call Carris
    await t.test('/api/around: our pages only, and only for sources we know', async () => {
      const ws = { Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13', Host: 'mapa.example' };
      assert.equal((await get(port, '/api/around?on=carris', { ...ws, Origin: 'https://other.example' })).status, 403);
      for (const q of ['', '?on=', '?on=toString,x']) assert.equal((await get(port, '/api/around' + q, { ...ws, Origin: 'https://mapa.example' })).status, 400, q);
      assert.equal((await get(port, '/api/around?on=carris')).status, 400);
      for (const q of ['', '?at=XX', '?at=toString']) assert.equal((await get(port, '/api/around/stops' + q)).status, 404, q);
      assert.equal((await get(port, '/around/gira')).status, 404);
      assert.equal((await get(port, '/around/gira.json')).h['content-type'], 'application/json');
    });
  } finally { p.removeAllListeners('exit'); p.kill(); }
});
