import { DurableObject } from 'cloudflare:workers';
import { readTrains, readStatus, lastHeard, isClosed, closedLines } from './feed.js';

const METRO = 'https://api.metrolisboa.pt:8243';
const EVERY = 9500, STATUS_EVERY = 60000, KEEP = 180000; // ms
const PER_IP = 200, MAX = 20000; // open connections: many people can share one address (schools, mobile networks)

// One instance for everyone: Metro gets at most one arrivals call every ~10 s, however many people are watching, and none when nobody is.
export class Live extends DurableObject {
  memory = new Map();
  trains = null; at = 0; tried = 0;
  lines = null; linesTried = 0; closed = false;
  token = null; tokenEnd = 0;
  busy = null;
  had = '';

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
    return Date.now() - this.at < KEEP ? { at: this.at, trains: this.trains, lines: this.closed ? closedLines(this.lines) : this.lines } : null;
  }

  // Each visitor holds one WebSocket and gets every new answer through it: one request per visit instead of one per answer.
  async fetch(req) {
    const ip = req.headers.get('CF-Connecting-IP') ?? '';
    if (this.ctx.getWebSockets(ip).length >= PER_IP || this.ctx.getWebSockets().length >= MAX) return new Response('Too many connections', { status: 429 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [ip]);
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + EVERY + 500);
    this.ctx.waitUntil(this.get().then(d => this.send([server], d)));
    return new Response(null, { status: 101, webSocket: client });
  }

  // runs every ~10 s while anyone is connected
  async alarm() {
    if (!this.ctx.getWebSockets().length) return;
    await this.ctx.storage.setAlarm(Date.now() + EVERY + 500);
    await this.refresh();
    this.send(this.ctx.getWebSockets(), await this.get());
  }

  send(sockets, data) {
    const text = JSON.stringify(answer(data));
    for (const ws of sockets) try { ws.send(text); } catch {} // already closing
  }

  webSocketMessage(ws) { ws.close(1008, 'Read only'); }
  webSocketClose(ws) { ws.close(); }

  async poll() {
    const status = Date.now() - this.linesTried > STATUS_EVERY;
    if (status) {
      this.linesTried = Date.now();
      try { const r = await this.call('estadoLinha/todos'); this.lines = isClosed(r) ? closedLines() : readStatus(r); } catch (e) { console.error('status failed:', e.message); }
    }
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
let memo = null, memoAt = 0; // spares the Durable Object when many people share this server

export default {
  async fetch(req, env) {
    const { pathname, origin } = new URL(req.url), live = () => env.LIVE.get(env.LIVE.idFromName('lisbon'), { locationHint: 'weur' });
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
