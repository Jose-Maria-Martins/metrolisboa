import { DurableObject } from 'cloudflare:workers';
import { readTrains, readStatus } from './feed.js';

const METRO = 'https://api.metrolisboa.pt:8243';
const EVERY = 9500, STATUS_EVERY = 60000, KEEP = 180000; // ms

// One instance for everyone: Metro gets at most one arrivals call every ~10 s, however many people are watching, and none when nobody is.
export class Live extends DurableObject {
  memory = new Map();
  trains = null; at = 0; tried = 0;
  lines = null; linesTried = 0;
  token = null; tokenEnd = 0;
  busy = null;

  async get() {
    const now = Date.now();
    if (!this.busy && now - this.tried > EVERY) {
      this.tried = now;
      this.busy = this.poll().catch(e => console.error('poll failed:', e.message)).finally(() => { this.busy = null; });
      this.ctx.waitUntil(this.busy);
    }
    if (this.busy && now - this.at > 2 * EVERY) await this.busy; // otherwise answer now and refresh behind
    return Date.now() - this.at < KEEP ? { at: this.at, trains: this.trains, lines: this.lines } : null;
  }

  async poll() {
    const status = Date.now() - this.linesTried > STATUS_EVERY;
    if (status) {
      this.linesTried = Date.now();
      try { this.lines = readStatus(await this.call('estadoLinha/todos')); } catch (e) { console.error('status failed:', e.message); }
    }
    const rows = await this.call('tempoEspera/Estacao/todos'), at = Date.now();
    this.trains = readTrains(rows, at, this.memory);
    this.at = at;
  }

  async call(path, again = true) {
    if (!this.token || Date.now() > this.tokenEnd) await this.login();
    const r = await fetch(`${METRO}/estadoServicoML/1.0.1/${path}`, { headers: { Authorization: `Bearer ${this.token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    if (r.status === 401 && again) { this.token = null; return this.call(path, false); }
    if (!r.ok) throw new Error(`${path} ${r.status}`);
    const { resposta } = await r.json();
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

const HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'" };
let memo = null, memoAt = 0; // spares the Durable Object when many people share this server

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api/live') return new Response('Not found', { status: 404, headers: HEADERS });
    if (req.method !== 'GET') return new Response(null, { status: 405, headers: { ...HEADERS, Allow: 'GET' } });
    if (Date.now() - memoAt > 4000) {
      try { memo = await env.LIVE.get(env.LIVE.idFromName('lisbon'), { locationHint: 'weur' }).get(); memoAt = Date.now(); }
      catch (e) { console.error(e.message); memo = null; }
    }
    return Response.json(memo ? { now: Date.now(), ...memo } : { error: 'No live data right now' }, { status: memo ? 200 : 503, headers: HEADERS });
  }
};
