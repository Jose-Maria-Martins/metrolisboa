import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// a made-up browser: `net` answers or fails, `kept` is what is on the device
function browser(net) {
  const on = {}, kept = new Map(), at = u => new URL(u?.url ?? u, 'https://x.pt').href;
  const cache = { match: async u => kept.get(at(u))?.clone(), put: async (u, r) => { kept.set(at(u), r); }, add: async u => { const r = await net(at(u)); if (!r.ok) throw new Error(); kept.set(at(u), r); } };
  vm.runInNewContext(readFileSync('public/sw.js', 'utf8').replace('WAIT = 3000', 'WAIT = 30'), { addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim() {} }, caches: { open: async () => cache }, fetch: r => net(at(r)), location: new URL('https://x.pt/sw.js'), URL, Promise, setTimeout });
  const run = async (k, e) => { let said; const jobs = []; on[k]({ ...e, waitUntil: p => jobs.push(p), respondWith: p => { said = p; } }); const r = await said; await Promise.all(jobs); return r; };
  return { kept, install: () => run('install', {}), tell: data => run('message', { data }), get: (path, mode = 'no-cors', method = 'GET') => run('fetch', { request: { url: at(path), mode, method } }) };
}
const down = () => Promise.reject(new TypeError('no network'));

test('the network goes first, and its answer replaces the copy', async () => {
  let n = 0; const b = browser(async () => new Response('v' + ++n));
  assert.equal(await (await b.get('/app.js')).text(), 'v1');
  assert.equal(await (await b.get('/app.js')).text(), 'v2');
  assert.equal(await b.kept.get('https://x.pt/app.js').text(), 'v2');
});
test('without internet every page opens, also one never visited', async () => {
  let net = async u => new Response(u); const b = browser(u => net(u));
  await b.install(); await b.get('/pt?s=AL', 'navigate'); net = down;
  assert.equal(await (await b.get('/pt', 'navigate')).text(), 'https://x.pt/pt?s=AL');
  assert.equal(await (await b.get('/other', 'navigate')).text(), 'https://x.pt/');
  await assert.rejects(b.get('/never.js'));
});
test('a network that never answers loses to the copy', async () => {
  let net = async () => new Response('copy'); const b = browser(u => net(u));
  await b.get('/app.js'); let end; net = () => new Promise(r => { end = r; });
  const e = b.get('/app.js'); await new Promise(r => setTimeout(r, 60)); end(new Response('late'));
  assert.equal(await (await e).text(), 'copy');
  assert.equal(await b.kept.get('https://x.pt/app.js').text(), 'late');
});
test('live data, errors and the map tiles are left alone', async () => {
  const b = browser(async u => new Response('', { status: u.endsWith('/gone.js') ? 404 : 200 }));
  for (const u of ['/api/live', '/api/around?on=gira', '/stopped/x', 'https://tiles.openfreemap.org/planet/1/14/1/1.pbf', 'https://static.cloudflareinsights.com/beacon.min.js']) assert.equal(await b.get(u), undefined, u);
  assert.equal(await b.get('/api/hype', 'cors', 'POST'), undefined);
  assert.equal((await b.get('/gone.js')).status, 404);
  assert.equal(b.kept.size, 0);
});
test('the first visit: what the page used is kept', async () => {
  const b = browser(async u => new Response(u));
  await b.tell(['https://x.pt/pt', 'https://x.pt/app.js', 'https://tiles.openfreemap.org/planet', 'https://x.pt/api/live']);
  assert.deepEqual([...b.kept.keys()], ['https://x.pt/pt', 'https://x.pt/app.js', 'https://tiles.openfreemap.org/planet']);
});
