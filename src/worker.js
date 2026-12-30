import { DurableObject } from 'cloudflare:workers';
import { readTrains, readStatus, lastHeard, isClosed, closedLines, lisbon } from './feed.js';
import { around } from './around.js';
export { Around } from './around.js';
import { askHolidays } from './holidays.js';
import { Hype } from './hype.js';
import { config, script } from './config.js';

const METRO = 'https://api.metrolisboa.pt:8243';
const EVERY = 9500, STATUS_EVERY = 60000, KEEP = 180000, DAY = 864e5; // ms
const PER_IP = 200, MAX = 20000; // open connections: many people can share one address (schools, mobile networks)

// One instance for everyone: Metro gets at most one arrivals call every ~10 s, however many people are watching, and none when nobody is.
export class Live extends DurableObject {
  memory = new Map();
  trains = null; at = 0; tried = 0;
  lines = null; linesTried = 0; closed = false;
  token = null; tokenEnd = 0;
  busy = null;
  had = '';
  asking = null;
  liked = new Hype(this.ctx.storage);

  // asks Metro again, unless it was asked less than EVERY ago
  refresh() {
    if (!this.busy && Date.now() - this.tried > EVERY) {
      this.tried = Date.now();
      this.busy = this.poll().catch(e => console.error('poll failed:', e.message)).finally(() => { this.busy = null; });
      this.ctx.waitUntil(this.busy);
    }
    return this.busy;
  }

  async get() {
    const busy = this.refresh();
    if (busy && Date.now() - this.at > 2 * EVERY) await busy; // otherwise answer now and refresh behind
    return Date.now() - this.at < KEEP ? { at: this.at, trains: this.trains, closed: this.closed, lines: this.closed ? closedLines(this.lines) : this.lines } : null;
  }

  // Each visitor holds one WebSocket and gets every new answer through it: one request per visit instead of one per answer.
  async fetch(req) {
    const ip = req.headers.get('CF-Connecting-IP') ?? '';
    if (this.ctx.getWebSockets(ip).length >= PER_IP || this.ctx.getWebSockets().length >= MAX) return new Response('Too many connections', { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [ip]);
    await this.soon();
    this.ctx.waitUntil(this.get().then(d => this.send([server], d)));
    return new Response(null, { status: 101, webSocket: client });
  }

  // someone is here: start asking
  async soon() {
    const next = await this.ctx.storage.getAlarm(), at = Date.now() + EVERY + 500;
    if (next === null || next > at) await this.ctx.storage.setAlarm(at);
  }

  // runs every ~10 s while anyone is connected
  async alarm() {
    if (!this.ctx.getWebSockets().length) return;
    await this.ctx.storage.setAlarm(Date.now() + EVERY + 500);
    await this.refresh();
    this.send(this.ctx.getWebSockets(), await this.get());
  }

  // The coming public holidays, asked once a day for everyone, and only while someone visits. After a failure, again six hours later.
  async holidays() {
    const key = this.env.CALENDAS_API_KEY?.trim(), had = await this.ctx.storage.get('holidays') ?? { at: 0, tried: 0, dates: [] }, now = Date.now();
    if (key && !this.asking && now - had.at > DAY && now - had.tried > DAY / 4) {
      this.asking = (async () => {
        await this.ctx.storage.put('holidays', { ...had, tried: now });
        await this.ctx.storage.put('holidays', { at: now, tried: now, dates: await askHolidays(key, lisbon(now).date) });
      })().catch(e => console.error(e.message)).finally(() => { this.asking = null; });
      this.ctx.waitUntil(this.asking);
    }
    if (!had.at) await this.asking; // otherwise answer now and ask behind
    return (await this.ctx.storage.get('holidays'))?.dates ?? [];
  }

  // what /api/hype asks for
  async hype(ip) { return ip === undefined ? this.liked.count() : this.liked.add(ip, lisbon(Date.now()).date); }

  send(sockets, data) {
    const text = JSON.stringify(answer(data));
    for (const ws of sockets) try { ws.send(text); } catch {} // already closing
  }

  webSocketMessage(ws) { ws.close(1008, 'Read only'); }
  webSocketClose(ws) { ws.close(); }

  // the notices, at most once a minute
  async status() {
    if (Date.now() - this.linesTried <= STATUS_EVERY) return;
    this.linesTried = Date.now();
    try { const r = await this.call('estadoLinha/todos'); this.lines = isClosed(r) ? closedLines() : readStatus(r); } catch (e) { console.error('status failed:', e.message); }
  }

  async poll() {
    await this.status();
    const r = await this.call('tempoEspera/Estacao/todos'), at = Date.now(), rows = isClosed(r) ? [] : r;
    this.closed = isClosed(r);
    this.trains = readTrains(rows, at, this.memory);
    this.at = at;
    const has = [...new Set(this.trains.map(t => t.line))].sort().join('');
    if (has !== this.had) console.log(`lines with trains: ${this.had || 'none'} -> ${has || 'none'}`, JSON.stringify(lastHeard(rows)));
    this.had = has;
  }

  async call(path, again = true) {
    if (!this.token || Date.now() > this.tokenEnd) await this.login();
    const r = await fetch(`${METRO}/estadoServicoML/1.0.1/${path}`, { headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (r.status === 401 && again) { this.token = null; return this.call(path, false); }
    if (!r.ok) throw new Error(`${path} ${r.status}`);
    const { resposta } = await r.json();
    if (isClosed(resposta)) return resposta;
    if (!resposta || typeof resposta !== 'object') throw new Error(`${path}: ${String(resposta).slice(0, 100)}`);
    return resposta;
  }

  async login() {
    const { METRO_CONSUMER_KEY: k, METRO_CONSUMER_SECRET: s } = this.env;
    const r = await fetch(`${METRO}/token`, {
      method: 'POST', body: 'grant_type=client_credentials', signal: AbortSignal.timeout(8000),
      headers: { Authorization: 'Basic ' + btoa(`${k.trim()}:${s.trim()}`), 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    if (!r.ok) throw new Error(`login ${r.status}`);
    const j = await r.json();
    this.token = j.access_token;
    this.tokenEnd = Date.now() + (j.expires_in - 5) * 1000;
  }
}

const answer = data => data ? { now: Date.now(), ...data } : { now: Date.now(), error: 'No live data right now' };
const HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" };

// GET: how much hype there is. POST: one more, and the new number.
async function hype(req, live, origin) {
  const say = (status, body = {}) => Response.json(body, { status, headers: HEADERS });
  if (req.method === 'GET') return say(200, { hype: await live.hype() });
  if (req.method !== 'POST') return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'GET, POST' } });
  if (req.headers.get('Origin') !== origin) return say(403); // our own pages only
  const n = await live.hype(req.headers.get('CF-Connecting-IP') ?? '');
  return n === null ? say(429) : say(200, { hype: n });
}

let days = [], daysAt = 0;
let memo = null, memoAt = 0; // spares the Durable Object when many people share this server

export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url), live = () => env.LIVE.get(env.LIVE.idFromName('lisbon'), { locationHint: 'weur' });
    // what this site has on, for the page. A script and not data, so the page has it before it starts
    if (pathname === '/api/config.js') return new Response(script(env), { headers: { ...HEADERS, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'public, max-age=300' } });
    if (pathname === '/api/hype' && config(env).hype) return hype(req, live(), origin);
    if (pathname.startsWith('/api/around')) return around(req, env, HEADERS);
    if (pathname === '/api/holidays') {
      if (req.method !== 'GET') return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'GET' } });
      if (Date.now() - daysAt > 600000) try { days = await live().holidays(); daysAt = Date.now(); } catch (e) { console.error(e.message); }
      return Response.json({ holidays: days }, { headers: { ...HEADERS, 'Cache-Control': 'public, max-age=3600' } });
    }
    if (pathname !== '/api/live') return new Response('Not found', { status: 404, headers: HEADERS });
    if (req.method !== 'GET') return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'GET' } });
    if (req.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      if (req.headers.get('Origin') !== origin) return new Response(null, { status: 403, headers: HEADERS }); // our own pages only
      return live().fetch(req);
    }
    // for browsers that can't open a WebSocket
    if (Date.now() - memoAt > 4000) {
      try { memo = await live().get(); memoAt = Date.now(); }
      catch (e) { console.error(e.message); memo = null; }
    }
    return Response.json(answer(memo), { status: memo ? 200 : 503, headers: HEADERS });
  }
};
