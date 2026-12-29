import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { encrypt, sign, b64, unb64, changes, lineMessages, dueDay, tripMessage, read, Push } from '../src/push.js';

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
    const s = storage(), live = new Live({ storage: s, waitUntil() {}, getWebSockets: () => [] }, { METRO_CONSUMER_KEY: 'k', METRO_CONSUMER_SECRET: 's' });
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
    await live.push.tellLines(OK); await live.push.tellLines({ ...OK, B: BAD });
    assert.equal(sent.length, 2);
    await new Push(s).tellLines({ ...OK, B: BAD }); // after a restart it knows what it already told
    assert.equal(sent.length, 2);
    answer = 410; // turned off in the browser
    await live.push.tellLines({ ...OK, B: 'Circulação interrompida' });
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
    await p.tellTrips(await p.due(ms), {}, ms);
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
