// Notifications: who asked for what, when to tell them, and Web Push itself (RFC 8291 and VAPID, RFC 8292) with nothing installed.
import '../public/alerts.js';
import '../public/routes.js';
import { ORDER, lisbon } from './feed.js';

const { Notices, Routes } = globalThis;
const LINES = Object.keys(ORDER), STATIONS = new Set(Object.values(ORDER).flat());
const MAX = 5000, TRIPS = 10, BEFORE = [0, 15, 30, 60, 120]; // people, trips each, and minutes ahead of a trip
const PICKS = 20, TELL = ['nobikes', 'bikes', 'nodocks', 'docks', 'idle']; // bus lines and Gira stations each; what can be told about a station
const WAYS = ['metro', 'buses', 'gira']; // each with its own hours
const FLOOD = 3; // notices of the buses in one go: more than these come as one message
const LATE = 5; // minutes: a reminder that could not go out in time still does, up to here
const RUN = 40; // messages in one go: Cloudflare's free plan lets one run ask other sites 50 times, and Metro and its login need some of those
const WAITS = [5, 15, 45, 135, 405].map(s => s * 1000); // before each new try of a message that failed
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
    trains: list => `Próximos comboios: ${list} min.`, clear: 'Sem perturbações no caminho.', open: 'Toca para ver os próximos comboios.',
    bus: ls => ls.length > 3 ? `Autocarros ${ls.slice(0, 2).join(', ')} e mais ${ls.length - 2}` : `${ls.length > 1 ? 'Autocarros' : 'Autocarro'} ${ls.length > 1 ? ls.slice(0, -1).join(', ') + ' e ' : ''}${ls.at(-1)}`,
    does: { detour: 'desvio', delays: 'atrasos', fewer: 'menos autocarros', none: 'sem serviço', changed: 'serviço alterado', more: 'alteração de horário', stop: 'paragem mudada', '': 'aviso' },
    many: n => `${n} avisos novos nos autocarros`, manyBody: ls => `Linhas ${ls}.`,
    ride: (line, name) => `Autocarro ${line} · ${name}`, to: (head, list) => `Para ${head}: ${list}.`, left: m => `${m} min`, listed: at => `${at} (horário)`, noBus: 'Sem autocarros na próxima hora e meia.', openBus: 'Toca para ver os próximos autocarros.',
    dock: { idle: ['de volta ao serviço', 'fora de serviço'], bikes: ['sem bicicletas', 'já há bicicletas'], docks: ['sem docas livres', 'já há docas livres'] },
    has: (b, d) => `${b} ${b === 1 ? 'bicicleta' : 'bicicletas'} e ${d} ${d === 1 ? 'doca livre' : 'docas livres'}.`, idle: 'Não dá para levantar nem devolver bicicletas.',
    check: (name, at) => `Gira ${name} às ${at}`, works: 'Em serviço', broken: 'Fora de serviço', noDock: 'Sem dados da Gira neste momento.'
  },
  en: {
    names: { A: 'Blue', B: 'Yellow', C: 'Green', D: 'Red' }, line: (n, many) => `${n} ${many ? 'lines' : 'line'}`, and: 'and',
    kinds: { halted: 'service suspended', delays: 'delays', special: 'special service', notice: 'notice', closed: 'service closed' },
    good: 'back to normal', goodBody: 'Trains are running normally again.',
    on: 'Notifications are on', onBody: 'This is how we’ll let you know.',
    trip: (name, at, left) => left ? `In ${left}: ${name}` : `${name} at ${at}`,
    trains: list => `Next trains: ${list} min.`, clear: 'No problems on the way.', open: 'Tap to see the next trains.',
    bus: ls => ls.length > 3 ? `Buses ${ls.slice(0, 2).join(', ')} and ${ls.length - 2} more` : `${ls.length > 1 ? 'Buses' : 'Bus'} ${ls.length > 1 ? ls.slice(0, -1).join(', ') + ' and ' : ''}${ls.at(-1)}`,
    does: { detour: 'detour', delays: 'delays', fewer: 'fewer buses', none: 'no service', changed: 'changed service', more: 'timetable change', stop: 'stop moved', '': 'notice' },
    many: n => `${n} new notices for the buses`, manyBody: ls => `Lines ${ls}.`,
    ride: (line, name) => `Bus ${line} · ${name}`, to: (head, list) => `To ${head}: ${list}.`, left: m => `${m} min`, listed: at => `${at} (timetable)`, noBus: 'No buses in the next hour and a half.', openBus: 'Tap to see the next buses.',
    dock: { idle: ['back in service', 'out of service'], bikes: ['no bikes left', 'bikes available'], docks: ['no free docks', 'docks available'] },
    has: (b, d) => `${b} ${b === 1 ? 'bike' : 'bikes'} and ${d} free ${d === 1 ? 'dock' : 'docks'}.`, idle: 'You can’t take or return bikes there.',
    check: (name, at) => `Gira ${name} at ${at}`, works: 'In service', broken: 'Out of service', noDock: 'No data from Gira right now.'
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

// What is new at the Gira stations somebody follows. was: { id: { idle, bikes, docks } }, each [what it was, was it different last time?].
// Something is new when two readings in a row say so, and there are bikes (or docks) from two on: one that comes and goes is no news.
// docks: as readDocks gives them. Returns [[{ id, what, on, now }, ...], what to compare with next time]
export function dockChanges(was, docks, ids) {
  const news = [], next = {};
  for (const id of ids) {
    const now = docks[id], old = was?.[id];
    if (!now) { if (old) next[id] = old; continue; }
    const some = (n, had) => n > 1 ? 1 : n ? had ?? 1 : 0, out = now[4] ? 1 : 0, s = next[id] = { ...old };
    for (const [what, on] of [['idle', out], ...(out ? [] : [['bikes', some(now[0], old?.bikes?.[0])], ['docks', some(now[1], old?.docks?.[0])]])]) {
      const had = old?.[what];
      if (!had || had[0] === on) s[what] = [on, 0];
      else if (!had[1]) s[what] = [had[0], 1];
      else { s[what] = [on, 0]; news.push({ id, what, on, now }); }
    }
  }
  return [news, next];
}
const wish = ({ what, on }) => what === 'idle' || on ? what : 'no' + what; // as in TELL
export function dockMessages(news, gira, lang) {
  const t = SAY[lang];
  return news.filter(n => gira.stations.includes(n.id) && gira.tell.includes(wish(n))).map(({ id, what, on, now }) => ({
    title: `Gira ${now[5]}: ${t.dock[what][on]}`, body: what === 'idle' && on ? t.idle : t.has(now[0], now[1]), tag: `gira-${id}-${what}`, url: `#s=dock:${id}`
  }));
}

// what is wrong at these stations now, for somebody whose hours have just begun
export const dockTroubles = (docks, ids) => ids.flatMap(id => { const now = docks[id]; return !now ? [] : now[4] ? [{ id, what: 'idle', on: 1, now }] : [['bikes', 0], ['docks', 1]].filter(([, i]) => !now[i]).map(([what]) => ({ id, what, on: 0, now })); });
// how a station is at the time somebody chose. docks: as readDocks gives them, or null
export function checkMessage(check, docks, lang = 'pt') {
  const t = SAY[lang], now = docks?.[check.station];
  return { title: t.check(now?.[5] || check.name || check.station, clock(check.at)), body: !now ? t.noDock : now[4] ? `${t.broken}. ${t.idle}` : `${t.works}: ${t.has(now[0], now[1])}`, tag: `check-${check.station}`, url: `#s=dock:${check.station}` };
}

// the notices that were not there before: [new ones, what to compare with next time]
const key = n => n[3] + n[0];
export function noticeNews(was, list) {
  return [was ? list.filter(n => !was.includes(key(n))) : [], list.map(key)];
}
// lines: the ones this person wants, or none for all of them
export function noticeMessages(news, lines, lang) {
  const t = SAY[lang], own = news.map(n => [n, lines.length ? n[1].filter(l => lines.includes(l)) : n[1]]).filter(([, ls]) => ls.length);
  if (own.length > FLOOD) { const ls = [...new Set(own.flatMap(([, ls]) => ls))].sort(); return [{ title: t.many(own.length), body: t.manyBody(ls.length > 12 ? ls.slice(0, 12).join(', ') + '…' : and(ls, t.and)), tag: 'buses', url: '#s=alerts' }]; }
  return own.map(([n, ls]) => ({ title: `${t.bus(ls)}: ${t.does[n[2]] ?? t.does['']}`, body: n[0], tag: `bus-${n[3]}-${n[1][0]}`, url: '#s=alerts' }));
}

// the next buses of a line at a metro station. stops: what Around.stops() says, or null. What is only in the timetable is said as such
export function rideMessage(ride, ms, stops, lang = 'pt') {
  const t = SAY[lang], by = new Map();
  for (const [line, head, at, live] of stops?.list ?? []) {
    const s = at - ms / 1000; if (line !== ride.line || s < 0) continue;
    const list = by.get(head) ?? []; by.set(head, list);
    if (list.length < 3) list.push(live ? t.left(Math.max(1, Math.round(s / 60))) : t.listed(clock(lisbon(at * 1000).min)));
  }
  return { title: t.ride(ride.line, ride.name), body: [...by].map(([head, list]) => t.to(head, list.join(', '))).join(' ') || (stops ? t.noBus : t.openBus), tag: `ride-${ride.from}-${ride.line}`, url: `#s=station:${ride.from}` };
}

// The hours somebody wants to be told in: { from, to, days }, or null for always. to before from goes past midnight, the same twice is the whole day.
// Returns the day they began if they are on now, else ''
export function openDay(hours, ms) {
  const today = lisbon(ms), { from, to, days } = hours;
  if (from < to) return today.min >= from && today.min < to && days.includes(today.wd) ? today.date : '';
  if (today.min >= from) return days.includes(today.wd) ? today.date : '';
  const before = lisbon(ms - 86400000);
  return today.min < to && days.includes(before.wd) ? before.date : '';
}
const awake = (p, way, ms) => !p.hours?.[way] || !!openDay(p.hours[way], ms);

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
const LINE = /^\d{4}$/, DOCK = /^\d{1,4}$/; // of Carris Metropolitana, and of Gira
// a request as we keep it, or null when it isn't one
export function read(body, site) {
  const { endpoint, keys } = body?.sub ?? {};
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !SERVICES.test(endpoint)) return null;
  try { if (unb64(keys.p256dh).length !== 65 || unb64(keys.auth).length !== 16) return null; } catch { return null; }
  const list = x => Array.isArray(x) ? x : [], picks = (x, like) => [...new Set(list(x).map(String).filter(s => like.test(s)))].slice(0, PICKS);
  const when = t => ({ from: t?.from, days: [...'0123456'].filter(d => String(t?.days).includes(d)).join(''), at: t?.at, name: String(t?.name ?? '').slice(0, 80) }), fine = t => STATIONS.has(t.from) && t.days && Number.isInteger(t.at) && t.at >= 0 && t.at <= 1439;
  const trips = list(body.trips).slice(0, TRIPS).map(t => ({ ...when(t), to: t?.to, before: t?.before }));
  if (trips.some(t => !fine(t) || !STATIONS.has(t.to) || t.from === t.to || !BEFORE.includes(t.before))) return null;
  // the same for a bus of Carris Metropolitana at a metro station, always on time
  const rides = list(body.rides).slice(0, TRIPS).map(t => ({ ...when(t), line: String(t?.line), before: 0 }));
  if (rides.some(t => !fine(t) || !LINE.test(t.line))) return null;
  // how a Gira station is, at a set time
  const checks = list(body.checks).slice(0, TRIPS).map(t => ({ ...when(t), from: undefined, station: String(t?.station), before: 0 }));
  if (checks.some(t => !fine({ ...t, from: ORDER.A[0] }) || !DOCK.test(t.station))) return null;
  const hours = {};
  for (const w of WAYS) {
    const h = body.hours?.[w]; if (!h) { hours[w] = null; continue; }
    const { days, at: from } = when({ days: h.days, at: h.from }), to = h.to;
    if (![from, to].every(m => Number.isInteger(m) && m >= 0 && m <= 1439) || !days) return null;
    hours[w] = { from, to, days };
  }
  const gira = { stations: picks(body.gira?.stations, DOCK), tell: TELL.filter(w => list(body.gira?.tell).includes(w)) };
  return { endpoint, p256dh: keys.p256dh, auth: keys.auth, site, lang: body.lang === 'en' ? 'en' : 'pt', lines: LINES.filter(l => list(body.lines).includes(l)), good: body.good !== false, hours, trips, rides, checks, gira, buses: body.buses ? { lines: picks(body.buses.lines, LINE) } : null };
}
const same = (a, b) => ['from', 'to', 'line', 'station', 'days', 'at', 'before'].every(k => a[k] === b[k]);
// people kept from before there were buses, Gira and hours have none of them
const trails = p => [...p.trips, ...(p.rides ?? []), ...(p.checks ?? [])], follows = p => p.gira?.tell.length ? p.gira.stations : [];
const nothing = p => !p.lines.length && !trails(p).length && !p.buses && !follows(p).length;

export class Push {
  people = null; waiting = null; keys = null; was = null; wasAt = 0;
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
  async wantsLines(ms = Date.now()) { return [...(await this.load()).values()].some(p => p.lines.length && awake(p, 'metro', ms)); }
  async wantsBuses(ms = Date.now()) { return [...(await this.load()).values()].some(p => p.buses && awake(p, 'buses', ms)); }
  async stations(ms = Date.now()) { return [...new Set([...(await this.load()).values()].filter(p => awake(p, 'gira', ms)).flatMap(follows))]; } // of Gira, the ones somebody follows at this hour
  // Somebody's hours have just begun: once for each time they do. writes: what to keep, see keep()
  begins(writes, id, p, way, ms) {
    const day = p.hours?.[way] && openDay(p.hours[way], ms);
    if (!day || p.begun?.[way] === day) return false;
    p.begun = { ...p.begun, [way]: day }; writes.set(id, p);
    return true;
  }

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
    if (nothing(p)) { await this.drop(id); return 200; }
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
    for (const t of trails(p)) t.last = (old ? trails(old) : []).find(x => same(x, t))?.last ?? '';
    // hours that are on already when they are chosen don't begin now
    p.begun = {}; for (const w of WAYS) if (p.hours[w]) p.begun[w] = JSON.stringify(old?.hours?.[w]) === JSON.stringify(p.hours[w]) ? old.begun?.[w] : openDay(p.hours[w], Date.now());
    if (p.buses && old?.held) p.held = old.held;
    people.set(id, p); await this.storage.put(id, p);
    return 200;
  }
  async remove(endpoint) { await this.load(); await this.drop(await this.id(String(endpoint))); }
  async drop(id) { if (this.people.delete(id)) await this.storage.delete(id); }

  // true when it went, false when it may work later, null when the address no longer exists, undefined when it never will
  async send(p, message, ttl) {
    try {
      const r = await fetch(p.endpoint, {
        method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), body: await encrypt(JSON.stringify(message), p),
        headers: { TTL: String(ttl), Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await sign(await this.vapid(), p.endpoint, p.site) }
      });
      if (r.status === 404 || r.status === 410) { await this.drop(await this.id(p.endpoint)); return null; } // notifications were turned off there
      if (!r.ok) console.error(`push ${new URL(p.endpoint).host}: ${r.status}`);
      return r.ok || (r.status === 429 || r.status >= 500 ? false : undefined);
    } catch (e) { console.error('push failed:', e.message); return false; }
  }

  // ---------- what is waiting to be sent ----------
  // Messages are written down in groups of RUN, in the same write that says they were told: a crash loses neither. Each group goes away only
  // after it was sent, so a crash in the middle may repeat it, and the `tag` then puts the second message over the first.
  async queue() { if (this.waiting) return this.waiting; const all = await this.storage.list({ prefix: 'out:' }); return this.waiting ??= new Map(all); }
  // writes: what else to keep, by key. list: [[id of the person, message, seconds it is worth sending for], ...]
  async keep(writes, list, ms) {
    const queue = await this.queue();
    for (let i = 0; i < list.length; i += RUN) {
      const id = `out:${ms}-${crypto.randomUUID()}`, group = { list: list.slice(i, i + RUN).map(([to, message, s]) => ({ to, message, until: ms + s * 1000 })), tries: 0, after: ms };
      queue.set(id, group); writes.set(id, group);
    }
    await Promise.all([...writes].map(([k, v]) => this.storage.put(k, v))); // with no wait in between, Cloudflare keeps all of them or none
  }
  // sends what is waiting, RUN at most. What failed is tried again a little later, while it is still worth it
  flush(ms = Date.now()) { return this.flushing ??= this.empty(ms).finally(() => { this.flushing = null; }); }
  async empty(ms) {
    const people = await this.load(), queue = await this.queue();
    let room = RUN;
    for (const [id, group] of [...queue]) {
      if (group.after > ms) continue;
      const list = group.list.filter(x => x.until > ms && people.has(x.to));
      if (list.length > room) break;
      room -= list.length;
      const went = await Promise.all(list.map(x => this.send(people.get(x.to), x.message, Math.ceil((x.until - ms) / 1000))));
      const after = ms + (WAITS[group.tries] ?? Infinity), failed = list.filter((x, i) => went[i] === false), left = failed.filter(x => x.until > after);
      if (left.length < failed.length) console.error(`push: gave up on ${failed.length - left.length}`);
      if (left.length) { const next = { list: left, tries: group.tries + 1, after }; queue.set(id, next); await this.storage.put(id, next); }
      else { queue.delete(id); await this.storage.delete(id); }
    }
  }
  // when there is something to send again, or null
  async next() { const all = [...(await this.queue()).values()]; return all.length ? Math.min(...all.map(g => g.after)) : null; }

  // new answer about the lines
  async tellLines(lines, ms = Date.now()) {
    const people = await this.load(), writes = new Map(), out = [];
    const was = this.was && ms - this.wasAt > STALE ? Object.fromEntries(LINES.map(l => [l, { kind: '' }])) : this.was;
    const [news, next] = changes(was, lines), moved = JSON.stringify(next) !== JSON.stringify(this.was);
    const wrote = this.wroteAt ?? 0;
    this.was = next; this.wasAt = ms;
    if (moved || ms - wrote > STALE / 3) { this.wroteAt = ms; writes.set('lines', { was: next, at: ms }); }
    for (const [id, p] of people) {
      if (!p.lines.length || !awake(p, 'metro', ms)) continue;
      const own = p.good === false ? news.filter(n => n.kind) : [...news];
      // trains that stopped or run late before these hours began. Other notices can last for weeks
      if (this.begins(writes, id, p, 'metro', ms)) for (const l of LINES) if (['halted', 'delays'].includes(next[l].kind) && !next[l].calm && !news.some(n => n.line === l)) own.push({ line: l, kind: next[l].kind, text: lines[l] });
      out.push(...lineMessages(own, p.lines, p.lang).map(m => [id, m, 1800]));
    }
    await this.keep(writes, out, ms);
  }

  // new answers about the stations and the notices. What was known is kept, so that a restart repeats nothing; when it is too old, this is a first look
  async compare(writes, key, stale, ms, look) {
    const kept = await this.storage.get(key), [news, next] = look(kept && ms - kept.at < stale ? kept.was : null);
    if (!kept || ms - kept.at > STALE / 3 || JSON.stringify(next) !== JSON.stringify(kept.was)) writes.set(key, { was: next, at: ms });
    return news;
  }
  async tellDocks(docks, ms = Date.now()) {
    const people = await this.load(), ids = await this.stations(ms), writes = new Map();
    const news = await this.compare(writes, 'gira', STALE, ms, was => dockChanges(was, docks, ids));
    const out = [];
    for (const [id, p] of people) {
      if (!follows(p).length || !awake(p, 'gira', ms)) continue;
      const late = this.begins(writes, id, p, 'gira', ms) ? dockTroubles(docks, follows(p)).filter(x => !news.some(n => n.id === x.id && n.what === x.what)) : [];
      out.push(...dockMessages([...news, ...late], p.gira, p.lang).map(m => [id, m, 900]));
    }
    await this.keep(writes, out, ms);
  }
  async tellNotices(list, ms = Date.now()) {
    const people = await this.load(), writes = new Map(), news = await this.compare(writes, 'notices', 8 * 86400000, ms, was => noticeNews(was, list));
    const out = [];
    for (const [id, p] of people) {
      if (!p.buses) continue;
      const had = p.held ?? [], on = awake(p, 'buses', ms);
      if (on && (news.length || had.length)) out.push(...noticeMessages(list.filter(n => news.includes(n) || had.includes(key(n))), p.buses.lines, p.lang).map(m => [id, m, 14400]));
      const held = on ? [] : [...had, ...news.map(key)].slice(-50); // outside their hours: kept for when they begin
      if (held.length !== had.length) { p.held = held; writes.set(id, p); }
    }
    await this.keep(writes, out, ms);
  }

  // trips and buses to remind of now; each once a day
  async due(ms = Date.now()) {
    return [...await this.load()].flatMap(([id, p]) => trails(p).map(t => [id, p, t, dueDay(t, ms)]).filter(([, , t, day]) => day && t.last !== day));
  }
  told(due) { const writes = new Map(); for (const [id, p, t, day] of due) { t.last = day; writes.set(id, p); } return writes; } // in memory at once, so the next round can't tell them too
  // ask(station): the next buses there
  async tellRides(due, ask, ms = Date.now()) {
    const writes = this.told(due);
    const stops = Object.fromEntries(await Promise.all([...new Set(due.map(([, , t]) => t.from))].map(async id => [id, await ask(id).catch(() => null)])));
    await this.keep(writes, due.map(([id, p, t]) => [id, rideMessage(t, ms, stops[t.from], p.lang), 900]), ms);
  }
  // docks: null when Gira didn't answer: then we ask again, and only say so when it is getting late
  async tellChecks(due, docks, ms = Date.now()) {
    if (!docks) due = due.filter(([, , t]) => (lisbon(ms).min - t.at + 1440) % 1440 >= LATE - 3);
    await this.keep(this.told(due), due.map(([id, p, t]) => [id, checkMessage(t, docks, p.lang), 900]), ms);
  }
  async tellTrips(due, data, ms = Date.now()) {
    await this.keep(this.told(due), due.map(([id, p, t]) => [id, tripMessage(t, ms, data, p.lang), 900]), ms);
  }
}
