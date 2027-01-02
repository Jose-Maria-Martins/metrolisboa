// Keeps a copy of the site on the device, so it also opens without internet, on the timetable.
// The network always goes first: after a deploy nobody is left on the old files.
const CACHE = 'site', WAIT = 3000; // ms before a slow network loses to the copy
const MAP = 'https://tiles.openfreemap.org';

// our own files, and what the map needs to start. Live data is never kept, and the browser already keeps the map's tiles for years
function keeps({ origin, pathname }) {
  if (origin === MAP) return /^\/(planet$|sprites\/|fonts\/)/.test(pathname);
  return origin === location.origin && (/^\/api\/(config|holidays)$/.test(pathname) || !/^\/(api|stopped)\//.test(pathname));
}
// a page is kept without what follows the "?"
const keyOf = req => req.mode === 'navigate' ? new URL(req.url).pathname : req.url;

async function copyOf(req) {
  const cache = await caches.open(CACHE), copy = await cache.match(keyOf(req));
  return copy || (req.mode === 'navigate' ? await cache.match('/') : undefined);
}

async function answer(req, net) {
  const late = new Promise(r => setTimeout(r, WAIT));
  const r = await Promise.race([net, late]).catch(() => {});
  return r || await copyOf(req) || net;
}

addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add('/'))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !keeps(new URL(req.url))) return;
  const net = fetch(req);
  e.waitUntil(net.then(async r => { if (r.status === 200) { const copy = r.clone(); await (await caches.open(CACHE)).put(keyOf(req), copy); } }).catch(() => {}));
  e.respondWith(answer(req, net));
});
// the first visit loaded before this was here: the page says what it used
addEventListener('message', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(e.data.filter(u => keeps(new URL(u))).map(async u => { if (!await cache.match(u)) await cache.add(u).catch(() => {}); }));
})()));
