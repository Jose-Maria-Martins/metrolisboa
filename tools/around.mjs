// Makes what the map needs of Carris, Carris Metropolitana and Gira that isn't live: stops, cycle lanes, the way each line goes, and the
// timetable of Carris near each metro station. Run it again before the date it prints: node tools/around.mjs
// It downloads about 200 MB. `node tools/around.mjs <folder>` keeps the files there and uses them again.
import { openSync, readSync, closeSync, fstatSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createInflateRaw } from 'node:zlib';
import { createInterface } from 'node:readline';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BOX, bare, inBox } from '../src/transit.js';

const FILES = { 'carris.zip': 'https://gateway.carris.pt/gateway/gtfs/api/v2.8/GTFS', 'cm.zip': 'https://api.carrismetropolitana.pt/v2/gtfs' };
const EMEL = 'https://dados.emel.pt/api/3/action/package_show?id=57181518-0708-4fb5-a7d1-69875dee8478';
const CITY = 'https://services.arcgis.com/1dSrzEWVQn5kHHyK/arcgis/rest/services/Ciclovias/FeatureServer', LANES = CITY + '/0', DOCKS = CITY + '/2';
const REACH = 300, MOST = 16; // metres from a metro station to a stop; stops asked about at each one

// ---------- reading ----------
// the files inside a zip: { name: { at, size } }
function entries(path) {
  const fd = openSync(path, 'r'), size = fstatSync(fd).size, read = (at, n) => { const b = Buffer.alloc(n); readSync(fd, b, 0, n, at); return b; };
  try {
    const tail = read(Math.max(0, size - 65557), Math.min(size, 65557)), end = tail.lastIndexOf('PK\x05\x06', undefined, 'latin1');
    if (end < 0) throw new Error(`${path} is not a zip file`);
    const list = read(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12)), out = {};
    for (let i = 0; i < list.length;) {
      const n = list.readUInt16LE(i + 28), head = list.readUInt32LE(i + 42), local = read(head, 30);
      out[list.toString('utf8', i + 46, i + 46 + n)] = { at: head + 30 + local.readUInt16LE(26) + local.readUInt16LE(28), size: list.readUInt32LE(i + 20) };
      i += 46 + n + list.readUInt16LE(i + 30) + list.readUInt16LE(i + 32);
    }
    return out;
  } finally { closeSync(fd); }
}
// one line of a table, with or without quotes
export function cells(line) {
  if (!line.includes('"')) return line.split(',');
  const out = [''];
  for (let i = 0, quoted = false; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (quoted && line[i + 1] === '"') { out[out.length - 1] += '"'; i++; } else quoted = !quoted; }
    else if (c === ',' && !quoted) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}
// each row of a table in a zip, with only the columns asked for
export async function rows(zip, name, cols, row) {
  const e = entries(zip)[name];
  if (!e) throw new Error(`no ${name} in ${zip}`);
  let at = null;
  for await (const line of createInterface({ input: createReadStream(zip, { start: e.at, end: e.at + e.size - 1 }).pipe(createInflateRaw()), crlfDelay: Infinity })) {
    if (!line) continue;
    const c = cells(line);
    if (at) row(...at.map(i => c[i] ?? ''));
    else { at = cols.map(k => c.map(x => x.replace(/^\uFEFF/, '').trim()).indexOf(k)); if (at.includes(-1)) throw new Error(`${name} has no ${cols[at.indexOf(-1)]}`); }
  }
}

// ---------- working out ----------
const metres = (a, b) => Math.hypot((a[0] - b[0]) * 86830, (a[1] - b[1]) * 110540);
const round = x => Math.round(x * 1e5) / 1e5;
export const minutes = t => { const [h, m] = t.split(':'); return h * 60 + +m; };
// numbers going up, written as the steps between them
export const steps = list => list.sort((a, b) => a - b).map((x, i) => x - (i ? list[i - 1] : 0));

// some stops are WRITTEN LIKE THIS
export const calm = name => /\p{Ll}/u.test(name) ? name : name.toLowerCase().replace(/\p{L}+/gu, (w, i) => i && /^(d[aeo]s?|e|à|ao)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1));

// which kinds of day run on each date the timetable covers: { '20261229': [0, 2] }
export function daysOf(calendar, changes, kinds, from, to) {
  const out = {};
  for (let d = new Date(`${from.slice(0, 4)}-${from.slice(4, 6)}-${from.slice(6)}T00:00Z`); ; d = new Date(+d + 864e5)) {
    const day = d.toISOString().slice(0, 10).replaceAll('-', '');
    if (day > to) return out;
    const on = new Set(calendar.filter(c => day >= c.from && day <= c.to && c.week[d.getUTCDay()]).map(c => c.id));
    for (const c of changes) if (c.day === day) { if (c.added) on.add(c.id); else on.delete(c.id); }
    out[day] = [...on].map(id => kinds.indexOf(id)).filter(i => i >= 0).sort((a, b) => a - b);
  }
}

// EMEL's list: [number, name, lon, lat, from, to]
export const readGira = list => list.map(s => {
  const [, id, name] = /^\s*(\d+)\s*-\s*(.+?)\s*$/.exec(s.estacaolocalizacao) || [, s.id_expl, s.estacaolocalizacao], hours = /(\d+)h(\d\d)\s*-\s*(\d+)h(\d\d)/.exec(s.horariofuncionamento || '');
  return [id, name, round(+s.longitude), round(+s.latitude), ...(hours ? [`${hours[1].padStart(2, '0')}:${hours[2]}`, `${hours[3].padStart(2, '0')}:${hours[4]}`] : [])];
}).filter(s => s[2] && s[3]);

// does a bus still go somewhere after this stop? Not when all that is left of its way is by the same metro station
export const leaves = (station, list, i, stops) => list.slice(i + 1).some(id => stops[id] ? metres(station, stops[id].at) > REACH * 1.5 : true);

// fewer points for the same line: none of the ones left out is further than `off` metres from it
export function thin(line, off) {
  if (line.length < 3) return line;
  const a = line[0], b = line.at(-1), x = (b[0] - a[0]) * 86830, y = (b[1] - a[1]) * 110540, l2 = x * x + y * y;
  let far = 0, at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const px = (line[i][0] - a[0]) * 86830, py = (line[i][1] - a[1]) * 110540, f = l2 ? Math.max(0, Math.min(1, (px * x + py * y) / l2)) : 0, d = Math.hypot(px - f * x, py - f * y);
    if (d > far) { far = d; at = i; }
  }
  return far > off ? [...thin(line.slice(0, at + 1), off).slice(0, -1), ...thin(line.slice(at), off)] : [a, b];
}
// the city's cycle network. own: lanes and tracks for bikes, or for bikes and people on foot; shared: quiet streets with cars.
// Trails through the woods and what isn't built yet stay out. A line is [lon, lat, step, step, ...] in hundred-thousandths of a degree
export function readLanes(json) {
  if (!Array.isArray(json?.features) || json.properties?.exceededTransferLimit || json.exceededTransferLimit) throw new Error('not the whole cycle network');
  const out = { own: [], shared: [] };
  for (const { geometry: g, properties: p } of json.features) {
    if (!g || p.SITUACAO !== 'Executado' || p.TIPOLOGIA === 'Trilho') continue;
    for (const line of g.type === 'MultiLineString' ? g.coordinates : [g.coordinates]) {
      const pts = thin(line, 1.5).map(c => [Math.round(c[0] * 1e5), Math.round(c[1] * 1e5)]);
      if (pts.length > 1) out[/^30|Coexist/.test(p.TIPOLOGIA) ? 'shared' : 'own'].push(pts.flatMap((c, i) => i ? [c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]] : c));
    }
  }
  return out;
}

// Where a bus goes, for the map: [line, stops, more]. The line is written as in readLanes; stops are [id, metres along it, seconds since the first one, ...];
// more is how many come after the last one shown, since what is far from the city is left out.
// shape: [[lon, lat, distance], ...]; run: [[id, distance, seconds, [lon, lat]], ...], both with the timetable's own distances. Those drift, by 350 m at the end
// of some lines, so each stop goes to the nearest point of the line around there: a street the bus takes twice still gets it right
export function route(shape, run) {
  const near = p => p[0] > BOX[0] - 0.012 && p[0] < BOX[2] + 0.012 && p[1] > BOX[1] - 0.01 && p[1] < BOX[3] + 0.01;
  const all = shape.length > 1 ? shape : run.map(r => [...r[3], r[1]]), a = all.findIndex(near), b = all.findLastIndex(near);
  if (a < 0 || b <= a) return null;
  const pts = all.slice(a, b + 1), kept = thin(pts, 2.5), grid = kept.map(p => [Math.round(p[0] * 1e5), Math.round(p[1] * 1e5)]), along = [0];
  for (let i = 1; i < grid.length; i++) along.push(along[i - 1] + metres(grid[i - 1].map(x => x / 1e5), grid[i].map(x => x / 1e5)));
  const stops = []; let i = 1, more = 0, drift = 0, last = 0;
  for (const [id, d, s, at] of run) {
    if (d < kept[0][2] - 1e-6) continue;
    if (d > kept.at(-1)[2] + 1e-6 && b < all.length - 1) { more++; continue; } // past the edge, not just a little after the end of the line
    while (i < kept.length - 1 && kept[i][2] < d) i++;
    const step = kept[i][2] - kept[i - 1][2], f = step > 0 ? Math.max(0, Math.min(1, (d - kept[i - 1][2]) / step)) : 0;
    const hope = along[i - 1] + (along[i] - along[i - 1]) * f + drift; let best = null;
    if (at) for (let j = 1; j < kept.length; j++) {
      if (along[j] < Math.max(last, hope - 200) || along[j - 1] > hope + 200) continue;
      const p = kept[j - 1], x = (kept[j][0] - p[0]) * 86830, y = (kept[j][1] - p[1]) * 110540, u = (at[0] - p[0]) * 86830, v = (at[1] - p[1]) * 110540, g = Math.max(0, Math.min(1, (u * x + v * y) / (x * x + y * y || 1)));
      const m = Math.max(last, along[j - 1] + (along[j] - along[j - 1]) * g), off = Math.hypot(u - g * x, v - g * y), score = off + Math.abs(m - hope) / 10;
      if (off < 60 && (!best || score < best[0])) best = [score, m];
    }
    const m = Math.min(along.at(-1), Math.max(last, best ? best[1] : hope));
    if (best) drift += m - hope;
    stops.push(id, Math.round(last = m), s);
  }
  return [grid.flatMap((c, k) => k ? [c[0] - grid[k - 1][0], c[1] - grid[k - 1][1]] : c), stops, more];
}
const clock = t => { const [h, m, s] = t.split(':'); return h * 3600 + m * 60 + +s; };

// the lines of Carris Metropolitana at each metro station. at: as in src/stops.js
export const linesNear = at => Object.fromEntries(Object.entries(at).map(([id, stops]) => [id, [...new Set(stops.flatMap(s => s[3]).map(way => way.split('_')[0]))].sort()]).filter(([, l]) => l.length));

// at each metro station, the nearest stop for each way a bus goes
export function nearest(station, ways, stops) { // ways: { key: [stop, stop, ...] } -> [[key, stop, metres], ...]
  const out = [];
  for (const [key, list] of Object.entries(ways)) {
    let best = null;
    for (const [i, id] of list.entries()) { const s = stops[id], d = s && metres(station, s.at); if (s && d <= REACH && (!best || d < best[2]) && leaves(station, list, i, stops)) best = [key, id, Math.round(d)]; }
    if (best) out.push(best);
  }
  return out;
}

// ---------- Carris ----------
async function carris(zip, metro) {
  const stops = {}, routes = {}, trips = {}, calendar = [], changes = [], runs = new Map(), WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  let from, to;
  await rows(zip, 'feed_info.txt', ['feed_start_date', 'feed_end_date'], (a, b) => { from = a; to = b; });
  await rows(zip, 'stops.txt', ['stop_id', 'stop_name', 'stop_lon', 'stop_lat'], (id, name, lon, lat) => { stops[id] = { name, at: [+lon, +lat], lines: new Set() }; });
  await rows(zip, 'routes.txt', ['route_id', 'route_short_name', 'route_long_name'], (id, name, long) => { routes[id] = { name, long }; });
  await rows(zip, 'calendar.txt', ['service_id', 'start_date', 'end_date', ...WEEK], (id, a, b, ...w) => calendar.push({ id, from: a, to: b, week: w.map(Number) }));
  await rows(zip, 'calendar_dates.txt', ['service_id', 'date', 'exception_type'], (id, day, type) => changes.push({ id, day, added: type === '1' }));
  await rows(zip, 'trips.txt', ['trip_id', 'route_id', 'service_id', 'direction_id', 'shape_id'], (id, route, kind, dir, shape) => { trips[id] = { route, kind, dir: dir === '1' ? 1 : 0, shape }; });
  await rows(zip, 'stop_times.txt', ['trip_id', 'stop_sequence', 'stop_id', 'departure_time', 'shape_dist_traveled'], (trip, n, stop, t, d) => { let r = runs.get(trip); if (!r) runs.set(trip, r = []); r.push([+n, stop, t, +d]); });
  const shapes = {};
  await rows(zip, 'shapes.txt', ['shape_id', 'shape_pt_lon', 'shape_pt_lat', 'shape_pt_sequence', 'shape_dist_traveled'], (id, lon, lat, n, d) => { (shapes[id] ||= []).push([+lon, +lat, +d, +n]); });
  const kinds = [...new Set([...calendar, ...changes].map(c => c.id))].sort(), days = daysOf(calendar, changes, kinds, from, to), used = new Set(Object.values(days).flat());

  // the trips that run in these days, by where they go: { "703|Sta. Cruz": ... }
  const ends = {}, groups = {}, sorts = {}; // sorts: by line and direction, the trips with the same stops
  for (const [id, run] of runs) {
    const t = trips[id], kind = kinds.indexOf(t?.kind); if (!used.has(kind)) continue;
    run.sort((a, b) => a[0] - b[0]);
    const list = run.map(r => r[1]), last = list.at(-1), { name, long } = routes[t.route], head = list[0] === last ? long : stops[last].name;
    const end = ends[`${t.route}/${t.dir}`] ||= {}; end[head] = (end[head] || 0) + 1;
    for (const s of list) stops[s].lines.add(name);
    ((sorts[`${t.route}/${t.dir}`] ||= {})[list.join()] ||= []).push([clock(run.at(-1)[2]) - clock(run[0][2]), run, t.shape]);
    const g = groups[`${name}|${head}`] ||= { ways: {}, runs: [] };
    g.ways[list.join()] = list; g.runs.push([kind, run]);
  }
  const map = Object.fromEntries(Object.entries(ends).map(([k, end]) => [k, [routes[k.split('/')[0]].name, Object.entries(end).sort((a, b) => b[1] - a[1])[0][0]]]));

  // the way each one usually goes, at the speed of a trip neither fast nor slow
  const ways = {};
  for (const [key, by] of Object.entries(sorts)) {
    const same = Object.values(by).sort((a, b) => b.length - a.length)[0].sort((a, b) => a[0] - b[0]), [, run] = same[same.length >> 1], shape = (shapes[same.find(x => x[2])?.[2]] || []).sort((a, b) => a[3] - b[3]);
    const r = route(shape, run.map(([, id, t, d], i) => [id, shape.length ? d : i, clock(t) - clock(run[0][2]), stops[id].at])); if (r) ways[key] = r;
  }

  const at = {};
  for (const m of metro) {
    const list = [];
    for (const [key, g] of Object.entries(groups)) {
      const [name, head] = key.split('|'), found = nearest([m.lon, m.lat], g.ways, stops).sort((a, b) => a[2] - b[2])[0]; if (!found) continue;
      const times = {};
      for (const [kind, run] of g.runs) { const i = run.findIndex(r => r[1] === found[1]); if (i >= 0 && leaves([m.lon, m.lat], run.map(r => r[1]), i, stops)) (times[kind] ||= new Set()).add(minutes(run[i][2])); }
      list.push([name, head, stops[found[1]].name, found[2], Object.fromEntries(Object.entries(times).map(([k, v]) => [k, steps([...v])]))]);
    }
    at[m.id] = { from, to, days, list: list.sort((a, b) => a[3] - b[3]) };
  }
  return { stops, map, ways, at, to };
}

// ---------- Carris Metropolitana ----------
// its timetable calls some stops 360363 and its live data 060363: the number to ask about, or nothing if it isn't the same place
export const liveId = (id, at, live) => [id, '0' + id.slice(1)].find(i => live[i] && metres(at, live[i]) < 100);

async function cm(zip, metro, live) {
  const stops = {}, routes = {}, ways = {}, first = new Map(), runs = new Map();
  await rows(zip, 'stops.txt', ['stop_id', 'stop_name', 'stop_lon', 'stop_lat'], (id, name, lon, lat) => { if (inBox(+lon, +lat)) stops[id] = { name: calm(name), at: [+lon, +lat], lines: new Set() }; });
  await rows(zip, 'routes.txt', ['route_id', 'route_short_name'], (id, name) => { routes[id] = name; });
  // every trip of a pattern has the same stops, so one of each is enough: the first one there is
  await rows(zip, 'trips.txt', ['trip_id', 'route_id', 'pattern_id', 'trip_headsign', 'shape_id'], (id, route, pattern, head, shape) => { const k = bare(pattern); if (!ways[k]) { ways[k] = { line: routes[route], head, shape, stops: [] }; first.set(id, k); runs.set(k, []); } });
  await rows(zip, 'stop_times.txt', ['trip_id', 'stop_sequence', 'stop_id', 'departure_time', 'shape_dist_traveled'], (trip, n, stop, t, d) => { const k = first.get(trip); if (k) runs.get(k).push([+n, stop, t, +d]); });
  for (const [k, run] of runs) {
    const w = ways[k]; w.stops = run.sort((a, b) => a[0] - b[0]).map(r => r[1]);
    if (!w.stops.some(s => stops[s])) delete ways[k]; else for (const s of w.stops) stops[s]?.lines.add(w.line);
  }
  const shapes = new Map(Object.values(ways).map(w => [w.shape, []])), roads = {};
  await rows(zip, 'shapes.txt', ['shape_id', 'shape_pt_lon', 'shape_pt_lat', 'shape_pt_sequence', 'shape_dist_traveled'], (id, lon, lat, n, d) => { shapes.get(id)?.push([+lon, +lat, +d, +n]); });
  for (const [k, w] of Object.entries(ways)) {
    const run = runs.get(k), r = route(shapes.get(w.shape).sort((a, b) => a[3] - b[3]), run.map(([, id, t, d]) => [id, d, clock(t) - clock(run[0][2]), stops[id]?.at]));
    if (!r) continue;
    // stops outside the box have no name here: they count as more. Those before it are behind any bus we see
    const own = []; for (let i = 0; i < r[1].length; i += 3) if (stops[r[1][i]]) own.push(...r[1].slice(i, i + 3)); else if (own.length) r[2]++;
    roads[k] = [r[0], own, r[2]];
  }
  const lists = Object.fromEntries(Object.entries(ways).map(([k, w]) => [k, w.stops])), at = {};
  for (const m of metro) {
    const by = {};
    for (const [key, id, d] of nearest([m.lon, m.lat], lists, stops)) (by[id] ||= [id, stops[id].name, d, []])[3].push(key);
    const gone = Object.values(by).filter(b => !liveId(b[0], stops[b[0]].at, live));
    if (gone.length) console.log(`${m.id}: no live data for ${gone.map(b => `${b[0]} ${b[1]}`).join(', ')}`);
    at[m.id] = Object.values(by).filter(b => !gone.includes(b)).map(([id, ...b]) => [liveId(id, stops[id].at, live), ...b]).sort((a, b) => b[3].length - a[3].length).slice(0, MOST).sort((a, b) => a[2] - b[2]);
  }
  return { stops, map: Object.fromEntries(Object.entries(ways).map(([k, w]) => [k, [w.line, w.head]])), ways: roads, at };
}

// ---------- all of it ----------
async function make(folder) {
  const web = {}; new Function('window', readFileSync('public/data.js', 'utf8'))(web);
  const metro = web.METRO.stations, get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(300000) }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r; };
  await Promise.all(Object.entries(FILES).map(async ([name, url]) => { if (!existsSync(join(folder, name))) writeFileSync(join(folder, name), Buffer.from(await (await get(url)).arrayBuffer())); }));
  const pack = (await (await get(EMEL)).json()).result, file = pack.resources.find(r => r.format === 'JSON' && /girastations\.json$/.test(r.url));
  const live = Object.fromEntries((await (await get('https://api.carrismetropolitana.pt/v2/stops')).json()).map(s => [s.id, [s.lon, s.lat]]));
  const [a, b, gira] = await Promise.all([carris(join(folder, 'carris.zip'), metro), cm(join(folder, 'cm.zip'), metro, live), get(file.url).then(r => r.json()).then(readGira)]);
  const lanes = readLanes(await (await get(`${LANES}/query?where=1%3D1&outFields=TIPOLOGIA,SITUACAO&outSR=4326&f=geojson`)).json()), edited = (await (await get(`${LANES}?f=json`)).json()).editingInfo?.dataLastEditDate;
  // the city counts the docks of each station; EMEL doesn't
  const docks = Object.fromEntries((await (await get(`${DOCKS}/query?where=1%3D1&outFields=ID_C,N_DOCAS&returnGeometry=false&f=json`)).json()).features.map(f => [f.attributes.ID_C, f.attributes.N_DOCAS]));
  for (const s of gira) if (docks[s[0]] > 0) { while (s.length < 6) s.push(''); s.push(docks[s[0]]); }
  if (!gira.length || !lanes.own.length || !Object.keys(a.map).length || !Object.keys(b.map).length) throw new Error('something came back empty: nothing written');

  const DIR = 'public/around', kb = {}, put = (f, x) => { const t = typeof x === 'string' ? x : JSON.stringify(x); writeFileSync(f, t); kb[f] = Math.round(t.length / 1024); };
  rmSync(DIR, { recursive: true, force: true }); mkdirSync(DIR, { recursive: true });
  const stops = x => Object.entries(x).filter(([, s]) => s.lines.size && inBox(...s.at)).map(([id, s]) => [id, s.name, ...s.at.map(round), [...s.lines].sort().join(' ')]);
  put(`${DIR}/map.json`, { carris: { ways: a.map, stops: stops(a.stops) }, cm: { ways: b.map, stops: stops(b.stops) } });
  put(`${DIR}/ways-carris.json`, a.ways); put(`${DIR}/ways-cm.json`, b.ways);
  put(`${DIR}/gira.json`, { source: 'EMEL, https://dados.emel.pt', licence: 'CC BY-SA 4.0', date: (file.last_modified || file.created).slice(0, 10), stations: gira });
  put(`${DIR}/lanes.json`, { source: 'Câmara Municipal de Lisboa, https://geodados-cml.hub.arcgis.com', licence: 'CC0 1.0', date: new Date(edited || Date.now()).toISOString().slice(0, 10), ...lanes });
  for (const m of metro) put(`${DIR}/${m.id}.json`, a.at[m.id]);
  put(`${DIR}/near.json`, linesNear(b.at)); // for the reminders
  put('src/stops.js', `// Made by tools/around.mjs: the stops of Carris Metropolitana near each metro station, as [stop, name, metres, the ways that go on from it]\nexport default ${JSON.stringify(b.at)};\n`);
  const each = metro.map(m => kb[`${DIR}/${m.id}.json`]);
  console.log(`${stops(a.stops).length} stops of Carris, ${stops(b.stops).length} of Carris Metropolitana, ${gira.length} of Gira, ${lanes.own.length + lanes.shared.length} stretches of cycle lane`);
  console.log(`ways: ${['carris', 'cm'].map(k => kb[`${DIR}/ways-${k}.json`] + ' KB').join(' and ')}; ${gira.filter(s => s[6]).length} stations of Gira with their docks`);
  console.log(`map.json ${kb[`${DIR}/map.json`]} KB, lanes.json ${kb[`${DIR}/lanes.json`]} KB, stops.js ${kb['src/stops.js']} KB, stations up to ${Math.max(...each)} KB, ${each.reduce((x, y) => x + y)} KB in all`);
  console.log(`The timetable of Carris ends on ${a.to}: run this again before then`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const own = process.argv[2], folder = own || mkdtempSync(join(tmpdir(), 'around-'));
  if (own) mkdirSync(own, { recursive: true });
  try { await make(folder); } finally { if (!own) rmSync(folder, { recursive: true, force: true }); }
}
