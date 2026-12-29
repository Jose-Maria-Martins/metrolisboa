// Notifications: who asked for what, when to tell them, and Web Push itself (RFC 8291 and VAPID, RFC 8292) with nothing installed.
import '../public/alerts.js';
import '../public/routes.js';
import { ORDER, lisbon } from './feed.js';

const { Notices, Routes } = globalThis;
const LINES = Object.keys(ORDER), STATIONS = new Set(Object.values(ORDER).flat());
const MAX = 5000, TRIPS = 10, BEFORE = [0, 15, 30, 60, 120]; // people, trips each, and minutes ahead of a trip
const LATE = 5; // minutes: a reminder that could not go out in time still does, up to here
const STALE = 15 * 60000; // what we last knew of the lines is too old to say one is back to normal
// only the push services of the browsers, so nobody can point us at another address
const SERVICES = /^https:\/\/(fcm\.googleapis\.com|android\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com)\//;

// ---------- Web Push ----------
const utf8 = new TextEncoder(), S = crypto.subtle;
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(String(s).replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const DH = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' };

async function hkdf(salt, secret, info, length) {
  const key = await S.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

// the text as only that browser can read it. `own` and `salt` are new every time, except in the test
export async function encrypt(text, { p256dh, auth }, own, salt = crypto.getRandomValues(new Uint8Array(16))) {
  own ??= await S.generateKey(DH, true, ['deriveBits']);
  const theirs = unb64(p256dh), ours = new Uint8Array(await S.exportKey('raw', own.publicKey));
  const shared = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', theirs, DH, false, []) }, own.privateKey, 256));
  const secret = await hkdf(unb64(auth), shared, join(utf8.encode('WebPush: info\0'), theirs, ours), 32);
  const key = await S.importKey('raw', await hkdf(salt, secret, utf8.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, secret, utf8.encode('Content-Encoding: nonce\0'), 12);
  const body = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, key, join(utf8.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, body); // records of 4096 bytes, of which there is one
}

// says to the push service who we are
export async function sign(keys, endpoint, site, ms = Date.now()) {
  const part = o => b64(utf8.encode(JSON.stringify(o)));
  const text = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: new URL(endpoint).origin, exp: Math.floor(ms / 1000) + 12 * 3600, sub: site });
  const key = await S.importKey('jwk', keys.private, SIGN, false, ['sign']);
  return `vapid t=${text}.${b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8.encode(text)))}, k=${keys.public}`;
}

// ---------- what to say ----------
const and = (list, word) => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ` ${word} ` + list.at(-1);
const SAY = {
  pt: {
    names: { A: 'Azul', B: 'Amarela', C: 'Verde', D: 'Vermelha' }, line: (n, many) => `${many ? 'Linhas' : 'Linha'} ${n}`, and: 'e',
    kinds: { halted: 'circulação interrompida', delays: 'perturbações', special: 'serviço especial', notice: 'aviso', closed: 'serviço encerrado' },
    good: 'de volta ao normal', goodBody: 'A circulação já está normal.',
    on: 'Notificações ligadas', onBody: 'É assim que te vamos avisar.',
    trip: (name, at, left) => left ? `Daqui a ${left}: ${name}` : `${name} às ${at}`,
    trains: list => `Próximos comboios: ${list} min.`, clear: 'Sem perturbações no caminho.', open: 'Toca para ver os próximos comboios.'
  },
  en: {
    names: { A: 'Blue', B: 'Yellow', C: 'Green', D: 'Red' }, line: (n, many) => `${n} ${many ? 'lines' : 'line'}`, and: 'and',
    kinds: { halted: 'service suspended', delays: 'delays', special: 'special service', notice: 'notice', closed: 'service closed' },
    good: 'back to normal', goodBody: 'Trains are running normally again.',
    on: 'Notifications are on', onBody: 'This is how we’ll let you know.',
    trip: (name, at, left) => left ? `In ${left}: ${name}` : `${name} at ${at}`,
    trains: list => `Next trains: ${list} min.`, clear: 'No problems on the way.', open: 'Tap to see the next trains.'
  }
};
const lineNames = (t, ls) => t.line(and(ls.map(l => t.names[l]), t.and), ls.length > 1);
const kindOf = text => text ? Notices.read(text, []).kind : '';
const clock = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// what is new on the lines since `was`, { A: { kind, calm }, ... }: [[{ line, kind, text }, ...], what to compare with next time]
export function changes(was, lines) {
  const news = [], next = {};
  for (const l of LINES) {
    const text = lines[l] || '', kind = kindOf(text), old = was?.[l];
    if (kind === 'closed') { next[l] = { kind: '' }; continue; } // every night
    if (old?.kind && !kind) { // Metro's answer flickers: normal twice in a row before we say so
      if (old.calm) news.push({ line: l, kind: '', text: '' });
      next[l] = old.calm ? { kind: '' } : { kind: old.kind, calm: true };
      continue;
    }
    if (old && kind && kind !== old.kind) news.push({ line: l, kind, text });
    next[l] = { kind };
  }
  return [news, next];
}

// one message for the lines that share a problem
export function lineMessages(news, lines, lang) {
  const t = SAY[lang], groups = [];
  for (const n of news) {
    if (!lines.includes(n.line)) continue;
    const g = groups.find(x => x.kind === n.kind && x.text === n.text);
    if (g) g.lines.push(n.line); else groups.push({ ...n, lines: [n.line] });
  }
  return groups.map(g => ({
    title: `${lineNames(t, g.lines)}: ${g.kind ? t.kinds[g.kind] : t.good}`, body: g.kind ? g.text : t.goodBody,
    tag: 'line-' + g.lines.join(''), url: `#s=line:${g.lines[0]}`
  }));
}

// the day this reminder belongs to if it is due now, else ''. days: '12345', where 0 is Sunday
export function dueDay(trip, ms) {
  for (const ahead of [0, 1]) { // two hours before a trip just after midnight is the evening before
    const day = lisbon(ms + ahead * 86400000);
    if (!trip.days.includes(day.wd)) continue;
    const late = lisbon(ms).min - (trip.at - trip.before + ahead * 1440);
    if (late >= 0 && late < LATE) return day.date;
  }
  return '';
}

export function tripMessage(trip, ms, { trains, lines } = {}, lang = 'pt') {
  const t = SAY[lang], legs = Routes.find(ORDER, trip.from, trip.to), first = legs[0], o = ORDER[first.line], say = [];
  // trains that go at least as far as where you change or get off
  const next = (trains || []).filter(x => x.line === first.line).flatMap(x => x.s)
    .filter(([stop, , dir, dest]) => stop === trip.from && dir === first.dir && (o.indexOf(dest) - o.indexOf(first.to)) * dir >= 0)
    .map(([, at]) => at - ms / 1000).filter(s => s > 0).sort((a, b) => a - b).slice(0, 3).map(s => Math.max(1, Math.round(s / 60)));
  if (next.length && trip.before <= 15) say.push(t.trains(and([...new Set(next)], t.and)));
  const bad = [...new Set(legs.map(l => l.line))].filter(l => lines?.[l]);
  if (bad.length) say.push(...bad.map(l => `${lineNames(t, [l])}: ${t.kinds[kindOf(lines[l])]}.`)); else if (lines) say.push(t.clear);
  const left = trip.before >= 60 ? trip.before / 60 + ' h' : trip.before ? trip.before + ' min' : '';
  return { title: t.trip(trip.name, clock(trip.at), left), body: say.join(' ') || t.open, tag: `trip-${trip.from}-${trip.to}`, url: `#s=station:${trip.from}` };
}

// ---------- who asked for what ----------
// a request as we keep it, or null when it isn't one
export function read(body, site) {
  const { endpoint, keys } = body?.sub ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !SERVICES.test(endpoint)) return null;
  try { if (unb64(keys.p256dh).length !== 65 || unb64(keys.auth).length !== 16) return null; } catch { return null; }
  const trips = (Array.isArray(body.trips) ? body.trips : []).slice(0, TRIPS).map(t => ({
    from: t?.from, to: t?.to, days: [...'0123456'].filter(d => String(t?.days).includes(d)).join(''), at: t?.at, before: t?.before, name: String(t?.name ?? '').slice(0, 80)
  }));
  if (trips.some(t => !STATIONS.has(t.from) || !STATIONS.has(t.to) || t.from === t.to || !t.days || !Number.isInteger(t.at) || t.at < 0 || t.at > 1439 || !BEFORE.includes(t.before))) return null;
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth, site, lang: body.lang === 'en' ? 'en' : 'pt', lines: LINES.filter(l => Array.isArray(body.lines) && body.lines.includes(l)), trips };
}
const same = (a, b) => ['from', 'to', 'days', 'at', 'before'].every(k => a[k] === b[k]);

export class Push {
  people = null; keys = null; was = null; wasAt = 0;
  waits = [1000, 2000, 4000]; // before trying a new address again, in ms
  constructor(storage) { this.storage = storage; }

  async load() {
    if (this.people) return this.people;
    const all = await this.storage.list({ prefix: 'push:' });
    const saved = await this.storage.get('lines');
    if (saved) { this.was = saved.was; this.wasAt = saved.at; }
    return this.people ??= new Map(all);
  }
  async any() { return (await this.load()).size > 0; }
  async wantsLines() { return [...(await this.load()).values()].some(p => p.lines.length); }

  // made once, and kept: a browser that signed up with one key only takes messages signed with it
  async vapid() {
    return this.keys ??= await (this.making ??= (async () => {
      const kept = await this.storage.get('vapid');
      if (kept) return kept;
      const pair = await S.generateKey(SIGN, true, ['sign', 'verify']);
      const made = { public: b64(await S.exportKey('raw', pair.publicKey)), private: await S.exportKey('jwk', pair.privateKey) };
      await this.storage.put('vapid', made);
      return made;
    })());
  }
  async id(endpoint) { return 'push:' + b64(await S.digest('SHA-256', utf8.encode(endpoint))); }

  // returns what to answer: 200, 400, 503 when full, or 502 when the browser's push service refuses us
  async save(body, site) {
    const p = read(body, site);
    if (!p) return 400;
    const people = await this.load(), id = await this.id(p.endpoint), old = people.get(id);
    if (!p.lines.length && !p.trips.length) { await this.drop(id); return 200; }
    if (!old) {
      if (people.size >= MAX) return 503;
      const t = SAY[p.lang];
      let sent = null;
      for (const ms of [0, ...this.waits]) { // Google often says "expired" for a second or two about an address it has just given out
        if (ms) await new Promise(r => setTimeout(r, ms));
        sent = await this.send(p, { title: t.on, body: t.onBody, tag: 'on', url: '' }, 300);
        if (sent !== null) break;
      }
      if (!sent) return 502;
    }
    for (const t of p.trips) t.last = old?.trips.find(x => same(x, t))?.last ?? '';
    people.set(id, p); await this.storage.put(id, p);
    return 200;
  }
  async remove(endpoint) { await this.load(); await this.drop(await this.id(String(endpoint))); }
  async drop(id) { if (this.people.delete(id)) await this.storage.delete(id); }

  // true when it went, false when it failed, null when the address no longer exists
  async send(p, message, ttl) {
    try {
      const r = await fetch(p.endpoint, {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), body: await encrypt(JSON.stringify(message), p),
        headers: { TTL: String(ttl), Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await sign(await this.vapid(), p.endpoint, p.site) }
      });
      if (r.status === 404 || r.status === 410) { await this.drop(await this.id(p.endpoint)); return null; } // notifications were turned off there
      if (!r.ok) console.error(`push ${new URL(p.endpoint).host}: ${r.status}`);
      return r.ok;
    } catch (e) { console.error('push failed:', e.message); return false; }
  }
  async sendAll(list) { // [[person, message, ttl], ...], a few at a time
    for (let i = 0; i < list.length; i += 40) await Promise.all(list.slice(i, i + 40).map(x => this.send(...x)));
  }

  // new answer about the lines
  async tellLines(lines, ms = Date.now()) {
    const people = await this.load();
    const was = this.was && ms - this.wasAt > STALE ? Object.fromEntries(LINES.map(l => [l, { kind: '' }])) : this.was;
    const [news, next] = changes(was, lines), moved = JSON.stringify(next) !== JSON.stringify(this.was);
    const wrote = this.wroteAt ?? 0;
    this.was = next; this.wasAt = ms;
    if (moved || ms - wrote > STALE / 3) { this.wroteAt = ms; await this.storage.put('lines', { was: next, at: ms }); }
    if (news.length) await this.sendAll([...people.values()].flatMap(p => lineMessages(news, p.lines, p.lang).map(m => [p, m, 1800])));
  }

  // trips to remind of now; each once a day
  async due(ms = Date.now()) {
    return [...await this.load()].flatMap(([id, p]) => p.trips.map(t => [id, p, t, dueDay(t, ms)]).filter(([, , t, day]) => day && t.last !== day));
  }
  async tellTrips(due, data, ms = Date.now()) {
    for (const [id, p, t, day] of due) { t.last = day; await this.storage.put(id, p); } // first, so a crash can't repeat them
    await this.sendAll(due.map(([, p, t]) => [p, tripMessage(t, ms, data, p.lang), 900]));
  }
}
