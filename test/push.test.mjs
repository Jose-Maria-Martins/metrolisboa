import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { encrypt, sign, b64, unb64, changes, lineMessages, dueDay, tripMessage, dockChanges, dockMessages, noticeNews, noticeMessages, rideMessage, openDay, dockTroubles, checkMessage, read, Push } from '../src/push.js';

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { Live } = await import('../src/worker.js');

const OK = { A: '', B: '', C: '', D: '' }, BAD = 'Existem perturbações na circulação';
const UA = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', AUTH = 'BTBZMqHH6r4Tts7J_aSIgg';
const sub = (n = 1) => ({ endpoint: `https://web.push.apple.com/${n}`, keys: { p256dh: UA, auth: AUTH } });
const trip = { from: 'RA', to: 'SA', days: '12345', at: 510, before: 0, name: 'Rato → Saldanha' };
const storage = () => { const m = new Map(); let alarm = null; return { m, get: async k => structuredClone(m.get(k)), put: async (k, v) => void m.set(k, structuredClone(v)), delete: async k => m.delete(k), list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix))), getAlarm: async () => alarm, setAlarm: async at => { alarm = at; } }; };

test('encrypts as in the example of RFC 8291', async () => {
  const pub = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', raw = unb64(pub), alg = { name: 'ECDH', namedCurve: 'P-256' };
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(raw.slice(1, 33)), y: b64(raw.slice(33)) };
  const own = { publicKey: await crypto.subtle.importKey('jwk', jwk, alg, true, []), privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' }, alg, true, ['deriveBits']) };
  assert.equal(b64(await encrypt('When I grow up, I want to be a watermelon', { p256dh: UA, auth: AUTH }, own, unb64('DGv6ra1nlYgDCS1FRnbzlw'))),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('signs with a key it makes once and keeps', async () => {
  const s = storage(), keys = await new Push(s).vapid();
  assert.deepEqual(await new Push(s).vapid(), keys);
  const [, t, k] = /^vapid t=(.*), k=(.*)$/.exec(await sign(keys, 'https://web.push.apple.com/x', 'https://mapa.example', 0)), [h, p, sig] = t.split('.');
  assert.equal(k, keys.public);
  assert.deepEqual(JSON.parse(Buffer.from(p, 'base64url')), { aud: 'https://web.push.apple.com', exp: 43200, sub: 'https://mapa.example' });
  const key = await crypto.subtle.importKey('raw', unb64(k), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, unb64(sig), new TextEncoder().encode(`${h}.${p}`)));
});
test('only takes the push services of browsers, and trips that make sense', () => {
  const ask = o => read({ sub: sub(), lines: ['B', 'X'], trips: [trip], ...o }, 'https://mapa.example');
  assert.deepEqual(ask().lines, ['B']);
  for (const endpoint of ['http://web.push.apple.com/1', 'https://127.0.0.1/1', 'https://web.push.apple.com.evil.example/1', 'https://evil.example/https://fcm.googleapis.com/', 'https://fcm.googleapis.com@evil.example/']) assert.equal(ask({ sub: { ...sub(), endpoint } }), null, endpoint);
  for (const bad of [{ from: 'ZZ' }, { to: 'RA' }, { at: 1440 }, { at: '510' }, { before: 7 }, { days: '' }]) assert.equal(ask({ trips: [{ ...trip, ...bad }] }), null, JSON.stringify(bad));
});
test('tells what changed on the lines, once, and good news only when it lasts', () => {
  let [news, was] = changes(null, { ...OK, B: BAD });
  assert.deepEqual(news, []); // the first look is not news
  [news, was] = changes(was, { ...OK, B: BAD + '.', C: BAD });
  assert.deepEqual(news.map(n => n.line + n.kind), ['Cdelays']);
  [news, was] = changes(was, { ...OK, C: BAD }); assert.deepEqual(news, []); // B: maybe a flicker
  [news, was] = changes(was, { ...OK, C: 'A circulação está interrompida' });
  assert.deepEqual(news.map(n => n.line + n.kind), ['B', 'Chalted']);
  [news] = changes(was, Object.fromEntries('ABCD'.split('').map(l => [l, 'Serviço encerrado']))); assert.deepEqual(news, []); // every night
});
test('one message for lines with the same problem, and only the lines asked for', () => {
  const news = [{ line: 'B', kind: 'delays', text: BAD }, { line: 'C', kind: 'delays', text: BAD }, { line: 'D', kind: '', text: '' }];
  assert.deepEqual(lineMessages(news, ['B', 'C'], 'pt').map(m => m.title), ['Linhas Amarela e Verde: perturbações']);
  assert.deepEqual(lineMessages(news, ['D'], 'en').map(m => m.title), ['Red line: back to normal']);
});
test('a reminder is due for five minutes, on its days, in Lisbon time', () => {
  const at = s => Date.parse(s); // 28 Dec 2026 is a Monday, and 1 July 2026 a Wednesday in summer time
  assert.equal(dueDay(trip, at('2026-12-28T08:29Z')), '');
  assert.equal(dueDay(trip, at('2026-12-28T08:30Z')), '2026-12-28');
  assert.equal(dueDay(trip, at('2026-12-28T08:34Z')), '2026-12-28');
  assert.equal(dueDay(trip, at('2026-12-28T08:35Z')), '');
  assert.equal(dueDay(trip, at('2026-12-27T08:30Z')), ''); // Sunday
  assert.equal(dueDay(trip, at('2026-07-01T07:30Z')), '2026-07-01');
  assert.equal(dueDay({ ...trip, at: 30, before: 120, days: '1' }, at('2026-12-27T22:30Z')), '2026-12-28'); // the evening before
});
test('a reminder says the next trains that way and what is wrong on the way', () => {
  const ms = Date.parse('2026-12-28T08:30Z'), T = ms / 1000, trains = [
    { line: 'B', s: [['RA', T + 120, 1, 'OD']] }, { line: 'B', s: [['RA', T + 60, 1, 'PI']] }, { line: 'B', s: [['RA', T + 90, -1, 'RA']] }, { line: 'B', s: [['RA', T + 420, 1, 'CG']] }
  ];
  assert.deepEqual(tripMessage(trip, ms, { trains, lines: OK }), { title: 'Rato → Saldanha às 08:30', body: 'Próximos comboios: 2 e 7 min. Sem perturbações no caminho.', tag: 'trip-RA-SA', url: '#s=station:RA' });
  assert.equal(tripMessage({ ...trip, before: 60 }, ms, { trains, lines: { ...OK, B: BAD } }).title, 'Daqui a 1 h: Rato → Saldanha');
  assert.equal(tripMessage({ ...trip, before: 60 }, ms, { trains, lines: { ...OK, B: BAD } }).body, 'Linha Amarela: perturbações.');
  assert.equal(tripMessage(trip, ms, {}, 'en').body, 'Tap to see the next trains.'); // no live data
});

test('from signing up to the message, with nobody on the page', async () => {
  const real = globalThis.fetch, sent = [], says = { azul: 'Ok', amarela: 'Ok', verde: 'Ok', vermelha: 'Ok' };
  let answer = 201, asked = 0;
  globalThis.fetch = async (url, o) => {
    if (String(url).startsWith('https://web.push.apple.com/')) { sent.push([String(url).slice(-1), o.headers]); return new Response(null, { status: answer }); }
    if (String(url).endsWith('/token')) return Response.json({ access_token: 'x', expires_in: 3600 });
    asked++;
    return Response.json({ resposta: String(url).includes('estadoLinha') ? says : [] });
  };
  try {
    const s = storage(), live = new Live({ storage: s, waitUntil() {}, getWebSockets: () => [] }, { NOTIFICATIONS: 'true', METRO_CONSUMER_KEY: 'k', METRO_CONSUMER_SECRET: 's' });
    live.push.waits = [];
    await live.alarm();
    assert.equal(asked, 0); // nobody waits for anything: Metro is left alone
    assert.equal(await s.getAlarm(), null);
    assert.equal(await live.subscribe({ sub: sub(1), lang: 'pt', lines: ['B'], trips: [] }, 'https://mapa.example'), 200);
    assert.equal(sent.length, 1); // "notifications are on"
    assert.equal(sent[0][1]['Content-Encoding'], 'aes128gcm');
    assert.notEqual(await s.getAlarm(), null);
    assert.equal(await live.subscribe({ sub: sub(1), lang: 'pt', lines: ['B', 'C'], trips: [] }, 'https://mapa.example'), 200);
    assert.equal(sent.length, 1); // a change is not a new start
    await live.push.tellLines(OK); await live.push.tellLines({ ...OK, B: BAD }); await live.push.flush();
    assert.equal(sent.length, 2);
    const again = new Push(s); await again.tellLines({ ...OK, B: BAD }); await again.flush(); // after a restart it knows what it already told
    assert.equal(sent.length, 2);
    answer = 410; // turned off in the browser
    await live.push.tellLines({ ...OK, B: 'Circulação interrompida' }); await live.push.flush();
    assert.equal(await live.push.any(), false);
    assert.equal(await live.subscribe({ sub: sub(2), lines: ['B'], trips: [] }, 'https://mapa.example'), 502);
    assert.equal(await live.push.any(), false);
  } finally { globalThis.fetch = real; }
});
test('a trip is reminded once a day, also after a restart', async () => {
  const real = globalThis.fetch; let n = 0;
  globalThis.fetch = async () => { n++; return new Response(null, { status: 201 }); };
  try {
    const s = storage(), ms = Date.parse('2026-12-28T08:30Z'), p = new Push(s);
    await p.save({ sub: sub(), lines: [], trips: [trip] }, 'https://mapa.example');
    await p.tellTrips(await p.due(ms), {}, ms); await p.flush(ms);
    assert.equal(n, 2);
    assert.equal((await new Push(s).due(ms + 60000)).length, 0);
    await p.save({ sub: sub(), lines: ['A'], trips: [trip] }, 'https://mapa.example');
    assert.equal((await p.due(ms + 60000)).length, 0); // changing something else doesn't repeat it
    assert.equal((await p.due(ms + 86400000)).length, 1);
  } finally { globalThis.fetch = real; }
});

test('a new address the push service does not know yet is tried again', async () => {
  const real = globalThis.fetch, answers = [410, 410, 201];
  let n = 0;
  globalThis.fetch = async () => new Response(null, { status: answers[Math.min(n++, 2)] });
  try {
    const p = new Push(storage()); p.waits = [1, 1, 1];
    assert.equal(await p.save({ sub: sub(1), lines: ['A'], trips: [] }, 'https://mapa.example'), 200);
    assert.equal(n, 3);
    assert.equal(await p.any(), true);
    answers.fill(410); n = 0;
    assert.equal(await p.save({ sub: sub(2), lines: ['A'], trips: [] }, 'https://mapa.example'), 502);
    assert.equal(n, 4);
  } finally { globalThis.fetch = real; }
});

// ---------- buses and Gira ----------
const station = (bikes, free, out = 0, name = 'Praça Duque de Saldanha') => [bikes, free, null, 0, out, name, -9.14, 38.73, 18];
test('keeps the buses and stations asked for, and nothing that is not one', () => {
  const ask = o => read({ sub: sub(), ...o }, 'https://mapa.example');
  assert.deepEqual(ask({ gira: { stations: ['407', 407, 'x', '../1', '12345'], tell: ['bikes', 'all'] } }).gira, { stations: ['407'], tell: ['bikes'] });
  assert.deepEqual(ask({ buses: { lines: ['1711', '17', 'x'] } }).buses, { lines: ['1711'] });
  assert.equal(ask({}).buses, null);
  assert.equal(ask({ gira: { stations: Array.from({ length: 50 }, (_, i) => i + 100), tell: [] } }).gira.stations.length, 20);
  const ride = { from: 'CM', line: '1711', days: '12345', at: 510, name: 'Colégio Militar/Luz' };
  assert.equal(ask({ rides: [ride] }).rides[0].before, 0);
  for (const bad of [{ from: 'ZZ' }, { line: '17' }, { at: 1440 }, { days: '' }]) assert.equal(ask({ rides: [{ ...ride, ...bad }] }), null, JSON.stringify(bad));
});
test('a station is news when two readings agree, and one bike more or less is not', () => {
  const steps = (...list) => { let was = null; return list.map(d => { const [news, next] = dockChanges(was, { 407: d }, ['407']); was = next; return news.map(n => n.what + n.on).join(); }); };
  assert.deepEqual(steps(station(0, 9), station(3, 6), station(3, 6), station(3, 6)), ['', '', 'bikes1', '']);
  assert.deepEqual(steps(station(0, 9), station(3, 6), station(0, 9), station(0, 9)), ['', '', '', '']); // a flicker
  assert.deepEqual(steps(station(0, 9), station(1, 8), station(1, 8), station(0, 9), station(0, 9)), ['', '', '', '', '']); // one is not enough
  assert.deepEqual(steps(station(4, 5), station(1, 8), station(1, 8), station(0, 9), station(0, 9)), ['', '', '', '', 'bikes0']);
  assert.deepEqual(steps(station(5, 0), station(3, 2), station(3, 2)), ['', '', 'docks1']);
  assert.deepEqual(steps(station(5, 4), station(0, 0, 1), station(0, 0, 1), station(5, 4), station(5, 4)), ['', '', 'idle1', '', 'idle0']); // empty because it is out of service is no other news
  const [, kept] = dockChanges({ 407: { idle: [0, 0] } }, {}, ['407']); assert.deepEqual(kept, { 407: { idle: [0, 0] } }); // missing from one answer
});
test('says what happened at a station, only to those who follow it', () => {
  const news = [{ id: '407', what: 'bikes', on: 1, now: station(3, 1) }, { id: '407', what: 'idle', on: 1, now: station(0, 0, 1) }], gira = { stations: ['407'], tell: ['bikes', 'idle'] };
  assert.deepEqual(dockMessages(news, gira, 'pt').map(m => [m.title, m.body]), [['Gira Praça Duque de Saldanha: já há bicicletas', '3 bicicletas e 1 doca livre.'], ['Gira Praça Duque de Saldanha: fora de serviço', 'Não dá para levantar nem devolver bicicletas.']]);
  assert.equal(dockMessages(news, gira, 'en')[0].url, '#s=dock:407');
  assert.equal(dockMessages(news, { ...gira, tell: ['docks'] }, 'pt').length, 0);
  assert.equal(dockMessages(news, { ...gira, stations: ['408'] }, 'pt').length, 0);
  const none = [{ id: '407', what: 'bikes', on: 0, now: station(0, 4) }]; // none left is asked for on its own
  assert.equal(dockMessages(none, gira, 'pt').length, 0);
  assert.equal(dockMessages(none, { ...gira, tell: ['nobikes'] }, 'pt')[0].title, 'Gira Praça Duque de Saldanha: sem bicicletas');
});
test('new notices of the buses, by line, and many of them as one', () => {
  const n = (title, lines, at = 1, does = 'detour') => [title, lines, does, at, 0, 'texto'], a = n('Obras', ['1711']), b = n('Corrida', ['1002', '1711', '1712', '1713', '2801']);
  const [first, was] = noticeNews(null, [a]); assert.deepEqual(first, []);
  const [news] = noticeNews(was, [b, a]); assert.deepEqual(news, [b]);
  assert.equal(noticeMessages(news, [], 'pt')[0].title, 'Autocarros 1002, 1711 e mais 3: desvio');
  assert.equal(noticeMessages(news, ['1711', '1712'], 'pt')[0].title, 'Autocarros 1711 e 1712: desvio');
  assert.equal(noticeMessages([a], [], 'en')[0].title, 'Bus 1711: detour');
  assert.deepEqual(noticeMessages(news, ['9999'], 'pt'), []);
  assert.deepEqual(noticeMessages([a, a, a, b], [], 'pt').map(m => m.title), ['4 avisos novos nos autocarros']);
});
test('a bus reminder says when they come, and which times are only the timetable', () => {
  const ms = Date.parse('2026-12-28T08:30Z'), T = ms / 1000, ride = { from: 'CM', line: '1711', name: 'Colégio Militar/Luz' };
  const list = [['1711', 'Odivelas', T + 240, true, 0], ['1711', 'Odivelas', T + 1260, false, 0], ['1711', 'Amadora', T + 420, true, 0], ['2801', 'Loures', T + 60, true, 0]];
  assert.deepEqual(rideMessage(ride, ms, { list }), { title: 'Autocarro 1711 · Colégio Militar/Luz', body: 'Para Odivelas: 4 min, 08:51 (horário). Para Amadora: 7 min.', tag: 'ride-CM-1711', url: '#s=station:CM' });
  assert.equal(rideMessage(ride, ms, { list: [] }).body, 'Sem autocarros na próxima hora e meia.');
  assert.equal(rideMessage(ride, ms, null, 'en').body, 'Tap to see the next buses.');
});
test('Gira is only read for notifications in the hours of who follows a station, every two minutes', async () => {
  const real = globalThis.fetch, now = Date.now, sent = []; let T = Date.parse('2026-12-28T12:00Z'), read = 0, bikes = 0, noticed = 0;
  globalThis.fetch = async (url, o) => { sent.push(o); return new Response(null, { status: 201 }); }; Date.now = () => T;
  try {
    const s = storage(), near = { docks: async () => { read++; return { 407: station(bikes, 5) }; }, notices: async () => { noticed++; return []; }, stops: async () => null }, tasks = [];
    const fresh = () => new Live({ storage: s, waitUntil: p => tasks.push(p), getWebSockets: () => [] }, { NOTIFICATIONS: 'true', AROUND: { idFromName: x => x, get: () => near } }); // as Cloudflare does: nothing in memory between alarms
    const go = async minutes => { for (let i = 0; i < minutes; i++) { T += 60000; await fresh().alarm(); await Promise.all(tasks.splice(0)); } };
    await fresh().subscribe({ sub: sub(), lines: ['A'], trips: [] }, 'https://mapa.example'); await go(6);
    assert.deepEqual([read, noticed], [0, 0]);
    await fresh().subscribe({ sub: sub(), lines: [], trips: [], gira: { stations: ['407'], tell: ['bikes'] }, hours: { gira: { from: 420, to: 1380, days: '0123456' } } }, 'https://mapa.example'); await go(6);
    assert.deepEqual([read, noticed, sent.length], [3, 0, 1]); // 1: "notifications are on"
    bikes = 4; await go(6); assert.deepEqual([read, sent.length], [6, 2]);
    T = Date.parse('2026-12-28T23:30Z'); await go(6); assert.equal(read, 6); // at night
    T = Date.parse('2026-12-29T12:00Z'); await fresh().subscribe({ sub: sub(), lines: [], trips: [], buses: { lines: [] } }, 'https://mapa.example'); await go(10);
    assert.deepEqual([read, noticed], [6, 2]);
  } finally { globalThis.fetch = real; Date.now = now; }
});
test('people kept from before buses and Gira still get what they asked for', async () => {
  const s = storage(), p = read({ sub: sub(), lines: ['A'], trips: [trip] }, 'https://mapa.example'); for (const k of ['rides', 'gira', 'buses']) delete p[k];
  await s.put('push:old', p); const push = new Push(s);
  assert.equal((await push.due(Date.parse('2026-12-28T08:30Z'))).length, 1);
  assert.deepEqual([await push.stations(), await push.wantsBuses(), await push.wantsLines()], [[], false, true]);
});

test('hours to be told in: also past midnight, on the days they begin', () => {
  const at = s => Date.parse(s), h = { from: 420, to: 600, days: '12345' }, night = { from: 1320, to: 120, days: '5' }; // 2026-12-28 is a Monday, and Lisbon is on UTC in winter
  assert.deepEqual(['2026-12-28T06:59Z', '2026-12-28T07:00Z', '2026-12-28T09:59Z', '2026-12-28T10:00Z', '2026-12-27T08:00Z'].map(s => openDay(h, at(s))), ['', '2026-12-28', '2026-12-28', '', '']);
  assert.deepEqual(['2027-01-01T21:59Z', '2027-01-01T22:00Z', '2027-01-02T01:59Z', '2027-01-02T02:00Z', '2027-01-02T22:00Z', '2027-01-01T01:00Z'].map(s => openDay(night, at(s))), ['', '2027-01-01', '2027-01-01', '', '', '']);
  assert.equal(openDay({ from: 0, to: 0, days: '1' }, at('2026-12-28T23:59Z')), '2026-12-28'); // the whole day
});
test('hours and set times are kept only when they make sense', () => {
  const ask = o => read({ sub: sub(), ...o }, 'https://mapa.example'), h = { from: 420, to: 600, days: '51' }, c = { station: '407', days: '12345', at: 510, name: 'Saldanha' };
  assert.deepEqual(ask({ hours: { gira: h, x: h } }).hours, { metro: null, buses: null, gira: { from: 420, to: 600, days: '15' } });
  for (const bad of [{ from: -1 }, { to: 1440 }, { days: '' }, { from: '7' }]) assert.equal(ask({ hours: { metro: { ...h, ...bad } } }), null, JSON.stringify(bad));
  assert.equal(ask({ checks: [c] }).checks[0].station, '407');
  for (const bad of [{ station: 'x' }, { station: undefined }, { at: 2000 }, { days: '8' }]) assert.equal(ask({ checks: [{ ...c, ...bad }] }), null, JSON.stringify(bad));
});
test('says how a station is at a set time', () => {
  const c = { station: '407', at: 510, name: 'Saldanha' };
  assert.deepEqual(checkMessage(c, { 407: station(6, 3) }), { title: 'Gira Praça Duque de Saldanha às 08:30', body: 'Em serviço: 6 bicicletas e 3 docas livres.', tag: 'check-407', url: '#s=dock:407' });
  assert.equal(checkMessage(c, { 407: station(0, 0, 1) }, 'en').body, 'Out of service. You can’t take or return bikes there.');
  assert.deepEqual([checkMessage(c, null).title, checkMessage(c, null).body], ['Gira Saldanha às 08:30', 'Sem dados da Gira neste momento.']);
  assert.deepEqual(dockTroubles({ 1: station(0, 0, 1), 2: station(0, 5), 3: station(5, 0), 4: station(2, 2) }, ['1', '2', '3', '4', '5']).map(n => n.id + n.what + n.on), ['1idle1', '2bikes0', '3docks0']);
});
// people who signed up, and what reaches them
async function crowd(run) {
  const real = globalThis.fetch, now = Date.now; let T = 0, sent = 0;
  globalThis.fetch = async () => { sent++; return new Response(null, { status: 201 }); }; Date.now = () => T;
  const s = storage(), push = () => new Push(s); // a new one each time: nothing may depend on memory
  try { await run({ at: t => { T = Date.parse(t); }, push, join: (n, o) => push().save({ sub: sub(n), ...o }, 'https://mapa.example'), got: async f => { const had = sent, p = push(); await f(p); await p.flush(); return sent - had; } }); } finally { globalThis.fetch = real; Date.now = now; }
}
test('a station is only told of in the hours chosen, and what is already wrong when they begin is told once', () => crowd(async ({ at, join, got }) => {
  const empty = { 407: station(0, 9) }, tell = d => p => p.tellDocks(d);
  at('2026-12-28T06:00Z'); await join(1, { gira: { stations: ['407'], tell: ['nobikes'] }, hours: { gira: { from: 480, to: 540, days: '12345' } } });
  assert.equal(await got(async p => assert.deepEqual(await p.stations(), [])), 0);
  at('2026-12-28T08:00Z'); assert.equal(await got(tell(empty)), 1);
  at('2026-12-28T08:02Z'); assert.equal(await got(tell(empty)), 0);
  at('2026-12-29T08:01Z'); assert.equal(await got(tell({ 407: station(5, 4) })), 0); // the next day all is well, until it isn't
  at('2026-12-29T08:03Z'); assert.equal(await got(tell(empty)), 0);
  at('2026-12-29T08:05Z'); assert.equal(await got(tell(empty)), 1);
  at('2026-12-30T08:30Z'); await join(2, { gira: { stations: ['407'], tell: ['nobikes'] }, hours: { gira: { from: 480, to: 540, days: '12345' } } });
  assert.equal(await got(tell(empty)), 1); // only the first one: for the other they began before they were chosen
}));
test('lines have hours too, and good news can be left out', () => crowd(async ({ at, join, got }) => {
  const morning = { metro: { from: 480, to: 540, days: '12345' } }, tell = lines => p => p.tellLines({ ...OK, ...lines });
  at('2026-12-28T07:40Z'); await join(1, { lines: ['A'], hours: morning }); await join(2, { lines: ['A'], good: false });
  assert.equal(await got(tell({})), 0);
  at('2026-12-28T07:45Z'); assert.equal(await got(tell({ A: BAD })), 1);
  at('2026-12-28T08:00Z'); assert.equal(await got(tell({ A: BAD })), 1);
  at('2026-12-28T08:01Z'); assert.equal(await got(tell({ A: BAD })), 0);
  at('2026-12-28T08:02Z'); await got(tell({})); at('2026-12-28T08:03Z'); assert.equal(await got(tell({})), 1); // back to normal, only for the first
}));
test('a notice of the buses that came at another hour waits for the ones chosen', () => crowd(async ({ at, join, got }) => {
  const a = ['Obras', ['1711'], 'detour', 1, 0, ''], b = ['Corrida', ['1711'], 'detour', 2, 0, ''], c = ['Já acabou', ['1711'], 'detour', 3, 0, ''];
  at('2026-12-28T12:00Z'); await join(1, { buses: { lines: [] }, hours: { buses: { from: 480, to: 540, days: '12345' } } }); await join(2, { buses: { lines: [] } });
  assert.equal(await got(p => p.tellNotices([a])), 0);
  at('2026-12-28T20:00Z'); assert.equal(await got(p => p.tellNotices([a, b])), 1); assert.equal(await got(p => p.tellNotices([a, b, c])), 1);
  at('2026-12-29T08:10Z'); assert.equal(await got(p => p.tellNotices([a, b])), 1); assert.equal(await got(p => p.tellNotices([a, b])), 0);
}));
test('a set time reads Gira once, also with nobody following, and asks again when it does not answer', async () => {
  const real = globalThis.fetch, now = Date.now; let T = Date.parse('2026-12-28T08:20Z'), read = 0, sent = 0, up = true;
  globalThis.fetch = async () => { sent++; return new Response(null, { status: 201 }); }; Date.now = () => T;
  try {
    const s = storage(), near = { docks: async () => { read++; return up ? { 407: station(6, 3) } : null; } }, tasks = [];
    const fresh = () => new Live({ storage: s, waitUntil: p => tasks.push(p), getWebSockets: () => [] }, { NOTIFICATIONS: 'true', AROUND: { idFromName: x => x, get: () => near } });
    const go = async minutes => { for (let i = 0; i < minutes; i++) { T += 60000; await fresh().alarm(); await Promise.all(tasks.splice(0)); } };
    await fresh().subscribe({ sub: sub(), checks: [{ station: '407', days: '12', at: 510, name: 'Saldanha' }] }, 'https://mapa.example');
    await go(9); assert.deepEqual([read, sent], [0, 1]);
    await go(10); assert.deepEqual([read, sent], [1, 2]);
    T = Date.parse('2026-12-29T08:29Z'); up = false; await go(10); assert.deepEqual([read, sent], [3, 3]); // the second time it says there is no data
  } finally { globalThis.fetch = real; Date.now = now; }
});

// ---------- the queue ----------
const ORIGIN = 'https://mapa.example', TROUBLE = { ...OK, A: BAD };
// n people on the blue line, and a clock and a push service of our own. answer(address): the status, or an error to throw
async function post(n, run) {
  const real = globalThis.fetch, now = Date.now, log = console.error, got = []; let T = Date.parse('2026-12-28T12:00Z'), answer = () => 201;
  globalThis.fetch = async (url, o) => { const id = String(url).split('/').at(-1), a = answer(id); if (a instanceof Error) throw a; if (a === 201) got.push([id, +o.headers.TTL]); return new Response(null, { status: a }); };
  Date.now = () => T; console.error = () => {};
  const s = storage(), first = new Push(s);
  try {
    for (let i = 0; i < n; i++) await first.save({ sub: sub(i), lines: ['A'] }, ORIGIN);
    await first.tellLines(OK); got.length = 0;
    await run({ s, got, first, says: f => { answer = f; }, wait: ms => { T += ms; }, left: () => [...s.m.keys()].filter(k => k.startsWith('out:')).length });
  } finally { globalThis.fetch = real; Date.now = now; console.error = log; }
}
test('many people are told in several runs, 40 messages at most in each, and everyone once', () => post(90, async ({ s, got, wait, left }) => {
  const live = () => new Live({ storage: s, waitUntil() {}, getWebSockets: () => [] }, { NOTIFICATIONS: 'true' });
  await new Push(s).tellLines(TROUBLE); assert.equal(left(), 3);
  const runs = [];
  for (let i = 0; i < 4; i++) { const had = got.length; await live().alarm(); runs.push(got.length - had); if (i < 2) assert.equal(await s.getAlarm(), Date.now() + 1000); wait(1000); } // nothing in memory in between
  assert.deepEqual(runs, [40, 40, 10, 0]);
  assert.equal(new Set(got.map(g => g[0])).size, 90); assert.equal(left(), 0);
  assert.ok(await s.getAlarm() > Date.now() + 30000); // back to once a minute
}));
test('a message is only gone from the list once it was sent, also when it stops in between', () => post(2, async ({ s, got }) => {
  await new Push(s).tellLines(TROUBLE); // and here the server stops
  assert.equal(got.length, 0);
  await new Push(s).flush(); assert.deepEqual(got.map(g => g[0]).sort(), ['0', '1']);
  await new Push(s).flush(); assert.equal(got.length, 2);
}));
test('only what failed is tried again, later each time, for as long as it is worth it', () => post(3, async ({ s, got, says, wait, left }) => {
  const start = Date.now(), p = new Push(s); let tries = 0;
  says(id => id === '1' ? (tries++, new Error('no network')) : 201);
  await p.tellLines(TROUBLE); await p.flush();
  assert.equal(got.length, 2); assert.equal(await p.next(), start + 5000);
  await p.flush(); assert.equal(tries, 1); // not yet
  wait(5000); says(id => id === '1' ? (tries++, 503) : 201); await p.flush();
  assert.equal(await p.next(), start + 20000);
  wait(15000); says(() => 201); await new Push(s).flush(); // also after a restart
  assert.deepEqual([got.length, got.at(-1), left()], [3, ['1', 1780], 0]);
  says(() => 500); // a service that never comes back
  const q = new Push(s); await q.tellLines({ ...OK, A: 'Circulação interrompida' });
  for (let i = 0; i < 9; i++) { await q.flush(); wait(Math.max(0, (await q.next() ?? 0) - Date.now())); }
  assert.deepEqual([await q.next(), left()], [null, 0]);
}));
test('a refusal is not tried again, and who left gets nothing', () => post(3, async ({ s, got, says, left }) => {
  const p = new Push(s); says(id => id === '0' ? 403 : id === '1' ? 410 : 201);
  await p.tellLines(TROUBLE); await p.flush();
  assert.deepEqual([got.length, left(), (await p.load()).size], [1, 0, 2]);
  await p.tellLines({ ...OK, A: 'Circulação interrompida' }); await p.remove(sub(2).endpoint); got.length = 0; says(() => 201); await p.flush();
  assert.deepEqual(got.map(g => g[0]), ['0']);
}));
test('with notifications off nobody is told, and Metro is left alone', () => post(1, async ({ s, got }) => {
  await new Push(s).tellLines(TROUBLE); await new Live({ storage: s, waitUntil() {}, getWebSockets: () => [] }, {}).alarm();
  assert.deepEqual([got.length, await s.getAlarm()], [0, null]);
}));
