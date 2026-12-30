// Runs the site without Cloudflare: serves public/, /api/live and /api/around from one Node process, with no packages to install.
// src/worker.js is used as it is. This file only stands in for what Cloudflare gives it: storage, alarms and WebSockets.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { readFileSync, readdirSync, writeFileSync, renameSync } from 'node:fs';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';

const PUBLIC = new URL('../public/', import.meta.url);
const PORT = Number(process.env.PORT ?? 8080);
const IP_HEADER = (process.env.IP_HEADER || 'x-forwarded-for').toLowerCase();
const PER_IP = 200, MAX = 20000; // open connections, the same limits as in src/worker.js
const PING = 30000;
const DATA = process.env.DATA_DIR; // where notifications are kept; without it they last until the server stops

// ---- Cloudflare's part

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { default: worker, Live, Around } = await import('../src/worker.js');
const { wanted } = await import('../src/around.js');

// storage: one small file, written whole each time. It holds the key that signs notifications, so only we may read it
const FILE = DATA && `${DATA}/store.json`;
let kept = new Map(), canWrite = !!DATA;
if (DATA) try { kept = new Map(Object.entries(JSON.parse(readFileSync(FILE, 'utf8')))); } catch (e) {
  if (e.code !== 'ENOENT') { console.error(`${FILE} can't be read: ${e.message}`); try { renameSync(FILE, `${FILE}.broken`); } catch {} }
}
function write() {
  if (!canWrite) return;
  try { writeFileSync(`${FILE}.new`, JSON.stringify(Object.fromEntries(kept)), { mode: 0o600 }); renameSync(`${FILE}.new`, FILE); }
  catch (e) { canWrite = false; console.error(`Notifications won't survive a restart, ${DATA} can't be written: ${e.message}`); }
}

// what each Durable Object finds around it: its own connections and alarm
const sockets = new Set(), timers = new Map();
const place = self => ({
  waitUntil: p => void Promise.resolve(p).catch(e => console.error(e.message)),
  getWebSockets: tag => [...sockets].filter(s => s.of === self && (tag === undefined || s.tags.includes(tag))),
  storage: {
    get: async k => structuredClone(kept.get(k)),
    put: async (k, v) => { kept.set(k, structuredClone(v)); write(); },
    delete: async k => { if (kept.delete(k)) write(); },
    list: async ({ prefix }) => new Map([...kept].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)])),
    getAlarm: async () => timers.get(self)?.at ?? null,
    setAlarm: async at => {
      clearTimeout(timers.get(self)?.timer);
      timers.set(self, { at, timer: setTimeout(async () => {
        timers.delete(self);
        const it = self === 'live' ? live : near;
        try { await it.alarm(); }
        catch (e) { console.error('alarm failed:', e.message); timers.has(self) || it.ctx.storage.setAlarm(Date.now() + 10000); }
      }, Math.max(0, at - Date.now())) });
    }
  }
});
const near = new Around(place('around'), process.env), aroundIt = { idFromName: name => name, get: () => near };
const live = new Live(place('live'), { ...process.env, AROUND: aroundIt });
const keys = process.env.METRO_CONSUMER_KEY?.trim() && process.env.METRO_CONSUMER_SECRET?.trim();
if (!keys) live.refresh = () => null; // nothing to ask Metro with
await live.wake(); // reminders go on after a restart
const env = { LIVE: { idFromName: name => name, get: () => live }, AROUND: aroundIt };

// ---- WebSockets: we only ever send, so all we read is close, ping and pong

function frame(op, body) {
  const n = body.length;
  const head = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : Buffer.alloc(10);
  if (n >= 65536) { head[0] = 0x80 | op; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, body]);
}

class Socket {
  alive = true;
  left = Buffer.alloc(0);

  constructor(tcp, of, tags) {
    this.tcp = tcp; this.of = of; this.tags = tags; // the Durable Object it belongs to, and what that one finds it by
    sockets.add(this);
    tcp.setNoDelay(true);
    tcp.setTimeout(0);
    tcp.on('data', d => this.read(d)).on('error', () => tcp.destroy()).on('end', () => tcp.end()).on('close', () => sockets.delete(this));
  }

  send(text) {
    if (this.tcp.writableLength > 1e6) return this.tcp.destroy(); // stopped reading
    this.write(1, Buffer.from(text));
  }

  write(op, body) { if (this.tcp.writable) this.tcp.write(frame(op, body)); }

  close(code, reason = '') {
    sockets.delete(this);
    const body = Buffer.alloc(2 + Buffer.byteLength(reason));
    body.writeUInt16BE(code);
    body.write(reason, 2);
    this.write(8, body);
    this.tcp.end();
    setTimeout(() => this.tcp.destroy(), 2000).unref();
  }

  read(data) {
    if (!sockets.has(this)) return;
    let b = Buffer.concat([this.left, data]);
    while (b.length >= 2) {
      const op = b[0] & 15, n = b[1] & 127;
      if (![8, 9, 10].includes(op)) return this.close(1008, 'Read only');
      if (!(b[0] & 128) || !(b[1] & 128) || n > 125) return this.close(1002);
      if (b.length < 6 + n) break;
      const body = Buffer.from(b.subarray(6, 6 + n).map((x, i) => x ^ b[2 + i % 4]));
      b = b.subarray(6 + n);
      this.alive = true;
      if (op === 8) return this.close(1000);
      if (op === 9) this.write(10, body);
    }
    this.left = b;
  }
}

setInterval(() => {
  for (const s of sockets) {
    if (!s.alive) { s.tcp.destroy(); continue; }
    s.alive = false;
    s.write(9, Buffer.alloc(0));
  }
}, PING).unref();

// the proxy adds the visitor's address at the end; anything before it was written by the visitor
const ipOf = req => String(req.headers[IP_HEADER] ?? '').split(',').pop().trim() || req.socket.remoteAddress;

function upgrade(req, tcp) {
  const refuse = status => tcp.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  tcp.on('error', () => tcp.destroy());
  const key = req.headers['sec-websocket-key'], ip = ipOf(req);
  let from = null;
  try { from = new URL(req.headers.origin).host; } catch {}
  const [path, query] = req.url.split('?'), bus = path === '/api/around', it = bus ? near : live;
  const on = bus ? wanted(new URLSearchParams(query)) : [], tags = bus ? ['ip:' + ip, ...on] : [ip];
  if (!bus && path !== '/api/live') return refuse('404 Not Found');
  if (req.method !== 'GET' || req.headers.upgrade?.toLowerCase() !== 'websocket' || !key || req.headers['sec-websocket-version'] !== '13' || (bus && !on.length)) return refuse('400 Bad Request');
  if (from !== req.headers.host?.toLowerCase()) return refuse('403 Forbidden'); // our own pages only
  if (sockets.size >= MAX || it.ctx.getWebSockets(tags[0]).length >= PER_IP) return refuse('429 Too Many Requests');

  const accept = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  tcp.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
  const s = new Socket(tcp, bus ? 'around' : 'live', tags);
  if (bus) return near.ctx.waitUntil(near.welcome(s, on));
  live.ctx.waitUntil(live.soon());
  live.ctx.waitUntil(live.get().then(d => live.send([s], d)));
}

// ---- the files in public/, read once at the start

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8', xml: 'application/xml', png: 'image/png', ico: 'image/x-icon', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json'
};

// public/_headers: a path (* at the end matches the rest), then its headers, indented
const rules = [];
for (const l of readFileSync(new URL('_headers', PUBLIC), 'utf8').split(/\r?\n/)) {
  if (/^\S/.test(l)) rules.push([l.trim(), {}]);
  else if (l.trim()) { const i = l.indexOf(':'); rules.at(-1)[1][l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
}
const headersFor = path => Object.assign({}, ...rules.filter(([p]) => p.endsWith('*') ? path.startsWith(p.slice(0, -1)) : p === path).map(([, h]) => h));

// the pages say metropolitano.pt for link previews and search engines: say this site's own address instead
const HOME = 'https://metropolitano.pt', hosts = new Map();
const pack = (type, body, text) => ({
  type, body, own: text && body.includes(HOME),
  etag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 22)}"`,
  br: text && brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
  gzip: text && gzipSync(body)
});
function ours(path, f, host) {
  if (!f.own || !host || (!hosts.has(host) && hosts.size >= 8)) return f; // the visitor writes the host: don't keep any number of them
  if (!hosts.has(host)) hosts.set(host, new Map());
  const made = hosts.get(host), site = `${/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https'}://${host}`;
  if (!made.has(path)) made.set(path, pack(f.type, Buffer.from(f.body.toString().replaceAll(HOME, site)), true));
  return made.get(path);
}

const files = new Map();
for (const f of readdirSync(PUBLIC, { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || f.name.startsWith('_') || f.name.startsWith('.')) continue;
  const full = `${f.parentPath}/${f.name}`.replaceAll('\\', '/'), path = full.slice(full.lastIndexOf('/public/') + 7).replace(/\/+/g, '/');
  const ext = f.name.split('.').pop();
  let body = readFileSync(full);
  // visits counted by Cloudflare, and the other name, belong to the original site
  if (ext === 'html') body = Buffer.from(body.toString().replace(/<script[^>]*static\.cloudflareinsights\.com[^>]*><\/script>\s*/, '').replace('"alternateName":"metropolitano.pt",', ''));
  const text = ['html', 'js', 'css', 'json', 'svg', 'txt', 'xml', 'webmanifest'].includes(ext);
  files.set(path.replace(/(^|\/)index\.html$/, '/').replace(/\.html$/, ''), pack(TYPES[ext] ?? 'application/octet-stream', body, text));
}

function file(req, res, path) {
  const host = /^[\w.-]+(:\d+)?$/.test(req.headers.host ?? '') ? req.headers.host.toLowerCase() : '';
  let f = files.get(path);
  if (!f) {
    const to = path.endsWith('.html') && path.replace(/index\.html$/, '').replace(/\.html$/, '');
    if (to && files.has(to)) return res.writeHead(307, { Location: to }).end();
    return res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
  }
  f = ours(path, f, host);
  const h = { 'Cache-Control': 'public, max-age=0, must-revalidate', ...headersFor(path), ETag: f.etag, 'Content-Type': f.type };
  // older Safari needs the address of the WebSocket spelled out: put this site's own there
  const csp = 'Content-Security-Policy';
  if (h[csp]) h[csp] = h[csp].replace(/( wss:\/\/\S+)+/, host && ` wss://${host}`);
  if (f.br) h.Vary = 'Accept-Encoding';
  if (req.headers['if-none-match']?.includes(f.etag)) return res.writeHead(304, h).end();
  const enc = f.br && ['br', 'gzip'].find(e => new RegExp(`\\b${e}\\b(?!;q=0(\\.0*)?(,|$))`).test(req.headers['accept-encoding'] ?? ''));
  const body = enc ? f[enc] : f.body;
  if (enc) h['Content-Encoding'] = enc;
  res.writeHead(200, { ...h, 'Content-Length': body.length }).end(req.method === 'HEAD' ? undefined : body);
}

async function read(req) {
  const parts = [];
  let size = 0;
  for await (const p of req) { if ((size += p.length) > 8000) return ''; parts.push(p); }
  return Buffer.concat(parts).toString();
}

const server = createServer(async (req, res) => {
  try {
    const path = req.url.split('?')[0];
    if (path.startsWith('/api/')) {
      // the page's own address, if this comes from our own page: outside it is https, and in here http
      let site = 'http://localhost';
      try { const from = new URL(req.headers.origin); if (from.host === req.headers.host?.toLowerCase()) site = from.origin; } catch {}
      const body = req.method === 'POST' || req.method === 'DELETE' ? await read(req) : undefined;
      const r = await worker.fetch(new Request(site + req.url, { method: req.method, headers: { 'CF-Connecting-IP': ipOf(req) ?? '', ...(site === 'http://localhost' ? {} : { Origin: site }) }, body }), env);
      return res.writeHead(r.status, Object.fromEntries(r.headers)).end(await r.text());
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    file(req, res, path);
  } catch (e) {
    console.error(e.message);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).on('upgrade', upgrade);

server.listen(PORT, () => {
  console.log(`metrolisboa on port ${server.address().port}, ${files.size} files`);
  if (!keys) console.log('No Metro keys: trains follow the timetable');
});

for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => {
  for (const { timer } of timers.values()) clearTimeout(timer);
  for (const s of [...sockets]) s.close(1001);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 3000).unref();
});
