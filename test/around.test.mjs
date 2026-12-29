import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { cells, minutes, steps, daysOf, nearest, readGira, calm, liveId, thin, readLanes, route } from '../tools/around.mjs';
import { bare } from '../src/transit.js';

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { Around, around } = await import('../src/around.js');

// made-up sources: nothing here calls the real ones. answer(url) gives what fetch would
async function world(answer, run, env = {}) {
  const real = globalThis.fetch, error = console.error, asked = [];
  console.error = () => {};
  globalThis.fetch = async url => { asked.push(String(url)); return answer(String(url)); };
  const sockets = [], alarms = [];
  const it = new Around({ waitUntil() {}, getWebSockets: tag => sockets.filter(s => tag === undefined || s.tags.includes(tag)), storage: { getAlarm: async () => alarms.at(-1) ?? null, setAlarm: async at => { alarms.push(at); } } }, env);
  const join = on => { const s = { tags: ['ip:', ...on], got: [], send: t => s.got.push(JSON.parse(t)) }; sockets.push(s); return s; };
  try { return await run({ it, join, asked, sockets, alarms }); } finally { globalThis.fetch = real; console.error = error; }
}
const secs = () => Math.floor(Date.now() / 1000);
const cmBus = () => ({ id: '[X]1', lat: 38.75, lon: -9.2, pattern_id: '[X]1706_0_2', timestamp: Date.now() - 20000 });

test('asks only for what somebody has on, once for everyone, and not when nobody is there', () => world(() => Response.json([cmBus()]), async ({ it, join, asked, sockets, alarms }) => {
  await it.alarm();
  assert.deepEqual([asked, alarms], [[], []]);
  const a = join(['cm']), b = join(['cm']);
  await Promise.all([it.welcome(a, ['cm']), it.welcome(b, ['cm'])]);
  assert.equal(asked.length, 1);
  assert.match(asked[0], /carrismetropolitana/);
  assert.equal(alarms.length > 0, true);
  assert.equal(a.got[0].of, 'cm');
  assert.deepEqual(b.got[0].v.map(v => [v[0], v[3]]), [['1', '1706_0_2']]);
  sockets.length = 0; alarms.length = 0;
  await it.alarm();
  assert.deepEqual(alarms, []);
}));
const rack = (Name, bikes, free, docks, ServiceStatus = 'AVAILABLE') => ({ document: { fields: { Name: { stringValue: Name }, Location: { geoPointValue: { latitude: 38.7140007, longitude: -9.1932401 } }, AvailableBikes: { integerValue: String(bikes) }, FreeDocks: { integerValue: String(free) }, DockLimit: { integerValue: String(docks) }, ServiceStatus: { stringValue: ServiceStatus } } } });
test('Gira: asked once a minute for everyone, and never without the key', async () => {
  const list = () => Response.json([rack('102 - Porta do Mar', 3, 10, 14)]);
  await world(list, async ({ it, join, asked }) => { const a = join(['gira']); await it.welcome(a, ['gira']); assert.equal(asked.length, 0); assert.equal(a.got[0].v, null); });
  await world(list, async ({ it, join, asked }) => {
    const a = join(['gira']), b = join(['gira']); await it.welcome(a, ['gira']); await it.welcome(b, ['gira']); await it.alarm();
    assert.equal(asked.length, 1); assert.ok(!asked[0].includes('made-up')); // the key is not in the address
    assert.equal(a.got.length, 1); assert.deepEqual(b.got[0].v['102'].slice(0, 3), [3, 10, null]);
    it.tried.gira -= 60000; await it.alarm(); assert.equal(asked.length, 2); assert.equal(a.got.length, 2);
  }, { GIRA_KEY: 'made-up' });
});
test('one source failing leaves the other alone, and says it has nothing', () => world(url => /carris\.pt/.test(url) ? new Response('no', { status: 500 }) : Response.json([cmBus()]), async ({ it, join }) => {
  const s = join(['carris', 'cm']);
  await it.welcome(s, ['carris', 'cm']);
  assert.equal(s.got.find(m => m.of === 'carris').v, null);
  assert.equal(s.got.find(m => m.of === 'cm').v.length, 1);
}));
test('the last answer stays for a minute when a source stops answering', () => world(() => Response.json({}), async ({ it, join }) => {
  const s = join(['cm']);
  it.got.cm = { at: Date.now() - 30000, v: [] };
  await it.alarm();
  it.got.cm.at -= 40000; it.tried = {};
  await it.alarm();
  assert.deepEqual(s.got.map(m => m.v), [[], null]);
}));
test('stops near a metro station: asked together, then remembered; null when none answers', async () => {
  const row = { line_id: '[X]1706', headsign: 'Casal Mira', scheduled_arrival_unix: secs() + 300, estimated_arrival_unix: null, observed_arrival_unix: null };
  const { default: STOPS } = await import('../src/stops.js'), [stop, name, m, [way]] = STOPS.CM[0];
  await world(url => Response.json(url.endsWith('/' + stop) ? [{ ...row, pattern_id: way }] : []), async ({ it, asked }) => {
    const r = await it.stops('CM'); await it.stops('CM');
    assert.equal(asked.length, STOPS.CM.length);
    assert.deepEqual([r.stops[0], r.list[0].slice(0, 2), r.list[0].slice(3)], [[name, m], ['1706', 'Casal Mira'], [false, 0]]);
  });
  await world(() => new Response('', { status: 502 }), async ({ it }) => assert.equal(await it.stops('CM'), null));
  await world(() => { throw new Error('asked'); }, async ({ it }) => assert.deepEqual(await it.stops('BC'), { stops: [], list: [] })); // no buses of theirs there
});
test('/api/around/stops says when there is nothing to be had', async () => {
  const env = v => ({ AROUND: { idFromName: n => n, get: () => ({ stops: async () => v }) } }), get = v => around(new Request('https://x/api/around/stops?at=CM'), env(v), {});
  assert.equal((await get(null)).status, 503);
  assert.equal((await get({ stops: [], list: [] })).status, 200);
  assert.equal((await around(new Request('https://x/api/around/stops?at=CM', { method: 'POST' }), env(null), {})).status, 405);
});

test('timetable: a line of a table', () => {
  assert.deepEqual(cells('1,"Lg. Rato, 2",x'), ['1', 'Lg. Rato, 2', 'x']);
  assert.deepEqual(cells('a,"b ""c""",'), ['a', 'b "c"', '']);
  assert.equal(minutes('25:07:59'), 1507);
  assert.deepEqual(steps([500, 480, 530]), [480, 20, 30]);
  assert.equal(calm('AV CALOUSTE GULBENK (PÇ DE ESPANHA)'), 'Av Calouste Gulbenk (Pç de Espanha)');
  assert.equal(calm('Pç. Espanha'), 'Pç. Espanha');
});
test('timetable: which kind of day each date is, holidays too', () => {
  const week = [0, 1, 1, 1, 1, 1, 0], sun = [1, 0, 0, 0, 0, 0, 0];
  const days = daysOf([{ id: 'week', from: '20260601', to: '20270701', week }, { id: 'sunday', from: '20260601', to: '20270701', week: sun }], [{ id: 'week', day: '20270101', added: false }, { id: 'sunday', day: '20270101', added: true }], ['sunday', 'week'], '20261231', '20270103');
  assert.deepEqual(days, { 20261231: [1], 20270101: [0], 20270102: [], 20270103: [0] });
});
test('timetable: the nearest stop for each way, but not when it is about to end', () => {
  const stops = { a: { at: [-9.14, 38.72] }, b: { at: [-9.141, 38.72] }, far: { at: [-9.2, 38.72] } };
  assert.deepEqual(nearest([-9.14, 38.72], { x: ['far', 'b', 'a', 'far'], ends: ['far', 'a'], ending: ['far', 'b', 'a'], starts: ['b', 'far'], y: ['far', 'far'] }, stops), [['x', 'a', 0], ['starts', 'b', 87]]);
});
test('Carris Metropolitana: the live number of a stop, only when it is the same place', () => {
  const at = [-9.18, 38.75], live = { '060363': at, 110000: at, 220000: [-9.3, 38.6], '020000': [-9.3, 38.6] };
  assert.deepEqual(['360363', '110000', '220000', '999999'].map(id => liveId(id, at, live)), ['060363', '110000', undefined, undefined]);
});
test('Gira: number, name, place and hours', () => {
  const s = { id_expl: '105', estacaolocalizacao: '105 - CC Vasco da Gama', latitude: 38.768548, longitude: -9.096222, horariofuncionamento: '||> 6h00 - 2h00' };
  assert.deepEqual(readGira([s, { ...s, latitude: null }]), [['105', 'CC Vasco da Gama', -9.09622, 38.76855, '06:00', '02:00']]);
  assert.deepEqual(readGira([{ ...s, estacaolocalizacao: 'Rossio', horariofuncionamento: null }]), [['105', 'Rossio', -9.09622, 38.76855]]);
});

test('cycle lanes: built ones only, apart from the streets shared with cars', () => {
  const lane = (TIPOLOGIA, more) => ({ geometry: { type: 'LineString', coordinates: [[-9.15, 38.74], [-9.149, 38.74], [-9.148, 38.74]] }, properties: { TIPOLOGIA, SITUACAO: 'Executado', ...more } });
  const two = { geometry: { type: 'MultiLineString', coordinates: [[[-9.1, 38.7], [-9.1, 38.701]], [[-9.1, 38.7]]] }, properties: { TIPOLOGIA: 'Faixa Ciclável', SITUACAO: 'Executado' } };
  const r = readLanes({ features: [lane('Pista Ciclável Bidirecional'), lane('30+Bici'), lane('Trilho'), lane('Percurso Ciclopedonal', { SITUACAO: 'Em projeto' }), { ...lane('Faixa Ciclável'), geometry: null }, two] });
  assert.deepEqual(r, { own: [[-915000, 3874000, 200, 0], [-910000, 3870000, 0, 100]], shared: [[-915000, 3874000, 200, 0]] });
  assert.throws(() => readLanes({ error: { code: 400 } }));
  assert.throws(() => readLanes({ features: [], properties: { exceededTransferLimit: true } }));
  assert.deepEqual(thin([[-9.15, 38.74], [-9.149, 38.741], [-9.148, 38.74]], 1.5).length, 3); // a corner stays
});

test('the way of a bus: stops go to the nearest point of the line, whatever the timetable\u2019s distances drifted', () => {
  const deg = 1 / 86830, shape = [0, 500, 1000, 2000].map(m => [-9.15 + m * deg, 38.74, m * 1.02]); // the timetable measures 2% more
  shape.splice(1, 1); shape.push([-9.15 + 2000 * deg, 38.75, 3167]);
  const [line, stops, more] = route(shape, [['a', 0, 0, [-9.15, 38.74]], ['b', 1080, 60, [-9.15 + 1000 * deg, 38.7401]], ['c', 3167, 200, [-9.15 + 2000 * deg, 38.75]]]);
  assert.deepEqual([line.length, stops[0], stops[1], stops[3], stops[5], stops[6], more], [6, 'a', 0, 'b', 60, 'c', 0]);
  assert.ok(Math.abs(stops[4] - 1000) < 3 && Math.abs(stops[7] - 3105) < 5, String(stops));
  assert.equal(route([[-8, 38, 0], [-8.1, 38, 9]], [['x', 0, 0, [-8, 38]]]), null); // nowhere near the city
  const out = route([[-9.15, 38.74, 0], [-9.1, 38.74, 4000], [-8.9, 38.74, 20000]], [['a', 0, 0, [-9.15, 38.74]], ['far', 19000, 900, null], ['end', 20000, 990, null]]);
  assert.deepEqual([out[1].filter((_, i) => i % 3 === 0), out[2]], [['a'], 2]);
});
const page = {}; new Function('window', readFileSync(new URL('../public/around.js', import.meta.url), 'utf8'))(page);
test('a bus on its line: where it is, when the line passes twice in the same street', () => {
  const { road, pointAt, place, ahead } = page.Around, M = 100000 / 86830; // steps of a hundred-thousandth of a degree in a metre
  const r = road([[-915000, 3874000, Math.round(1000 * M), 0, Math.round(-1000 * M), 0], ['a', 0, 0, 'b', 500, 60, 'c', 1000, 120, 'd', 1500, 180, 'e', 2000, 300], 0]); // there and back
  assert.ok(Math.abs(r.len - 2000) < 2);
  const at = pointAt(r, 700), near = (x, y) => assert.ok(Math.abs(x - y) < 5, `${x} is not ${y}`);
  near(place(r, at, 'c'), 700); near(place(r, at, 'd'), 1300);
  near(place(r, at, '', 650), 700); near(place(r, at, '', 1250), 1300); // no stop said: near where it was
  assert.equal(place(r, [at[0], at[1] + 0.001], 'c'), null); // 110 m away
  assert.deepEqual(ahead(r, 700, 10, 700).map(([s, t]) => [s[0], Math.round(t / 5) * 5]), [['c', 25], ['d', 85], ['e', 205]]);
  assert.deepEqual(ahead(r, 700, 400, 700).map(x => x[1]), [0, 0, 0]); // never less than now
});

test('a bus never jumps: it goes faster, along its line or over to it, and only fades in when it is really far', () => {
  const { road, aim, spot } = page.Around, M = 100000 / 86830, r = road([[0, 0, Math.round(5000 * M), 0], ['a', 0, 0, 'b', 5000, 600], 0]);
  const at = m => [m / 86830, 0], b = { to: at(100), ms: 15500 }, far = (p, q) => Math.hypot((p[0] - q[0]) * 86830, (p[1] - q[1]) * 110540);
  let T = 0, on = r;
  const see = (to, line = r) => { b.to = to; on = line; const was = b.go && spot(b, T).at; aim(b, on, T); if (was) assert.ok(far(was, spot(b, T).at) < 0.6, 'moved at once by ' + far(was, spot(b, T).at)); };
  const run = ms => { for (const end = T + ms; T < end; T += 16) { const p = spot(b, T).at, q = spot(b, T + 16).at; assert.ok(far(p, q) < 1.2, 'too fast: ' + far(p, q)); } return spot(b, T); };
  const near = (a, x) => assert.ok(Math.abs(a - x) < 2, a + ' is not ' + x);
  see(at(100)); near(run(1000).m, 100);
  see(at(250)); near(run(7750).m, 175); near(run(9000).m, 250); // there in the time between two reports
  see(at(1450)); assert.ok(run(15500).m < 900); // 1200 m at once: as fast as it may go...
  see(at(1500)); near(run(26000).m, 1500); // ...and it makes up for the rest later
  see(at(1430)); near(run(15500).m, 1500); // a little back: it waits
  see(at(1000)); run(30000); near(spot(b, T).m, 1000); // a lot: it goes there
  see([at(1100)[0], 0.002], null); run(30000); see(at(1200)); near(run(30000).m, 1200); // off its line and back
  b.to = at(4900); aim(b, r, T); assert.equal(b.go.born, T); near(spot(b, T).m, 4900); // over 1500 m away: it appears there
  b.to = at(4950); aim(b, r, T, true); near(spot(b, T).m, 4950); // no movement for who asked for none
});
test('what tools/around.mjs wrote fits together', async () => {
  const read = f => JSON.parse(readFileSync(new URL(`../public/around/${f}.json`, import.meta.url), 'utf8')), map = read('map'), gira = read('gira'), { default: STOPS } = await import('../src/stops.js');
  assert.ok(map.carris.stops.length > 1500 && map.cm.stops.length > 1000 && gira.stations.length > 100);
  assert.match(gira.licence, /BY-SA/);
  for (const k of ['carris', 'cm']) {
    const ways = read('ways-' + k), known = Object.keys(map[k].ways); assert.ok(known.filter(w => ways[w]).length > known.length * 0.95, k);
    for (const [w, [line, stops, more]] of Object.entries(ways)) for (let i = 0; i < stops.length; i += 3) assert.ok(line.length > 3 && more >= 0 && (!i || (stops[i + 1] >= stops[i - 2] && stops[i + 2] >= stops[i - 1])), w);
  }
  assert.ok(gira.stations.filter(s => s[6] > 0).length > 100);
  const lanes = read('lanes');
  assert.ok(lanes.own.length > 300 && [...lanes.own, ...lanes.shared].every(l => l.length > 3 && l.length % 2 === 0 && l.every(Number.isInteger)));
  const web = {}; new Function('window', readFileSync(new URL('../public/data.js', import.meta.url), 'utf8'))(web);
  for (const { id } of web.METRO.stations) {
    const t = read(id);
    assert.ok(t.from <= t.to && Object.keys(t.days).length && Array.isArray(STOPS[id]), id);
    for (const [, , , ways] of STOPS[id]) for (const w of ways) assert.ok(map.cm.ways[w] && w === bare(w), w);
  }
});
test('notices: asked once for everyone, and null when they can’t be had', async () => {
  const { default: STOPS } = await import('../src/stops.js'), line = STOPS.CM[0][3][0].split('_')[0], pt = text => ({ translation: [{ language: 'pt', text }] });
  await world(() => Response.json([{ header_text: pt(`Lisboa | ${line}: Desvio`), description_text: pt('Obras'), effect: 'DETOUR', active_period: [{ start: 1, end: secs() + 900 }], informed_entity: [{ route_id: `[X]${line}_0` }] }]), async ({ it, asked }) => {
    assert.deepEqual((await it.notices()).map(n => n.slice(0, 3)), [['Desvio', [line], 'detour']]); await it.notices();
    assert.equal(asked.length, 1);
  });
  await world(() => new Response('', { status: 502 }), async ({ it }) => assert.equal(await it.notices(), null));
  const env = v => ({ AROUND: { idFromName: n => n, get: () => ({ notices: async () => v }) } }), get = v => around(new Request('https://x/api/around/notices'), env(v), {});
  assert.deepEqual([(await get([])).status, (await get(null)).status], [200, 503]);
});
