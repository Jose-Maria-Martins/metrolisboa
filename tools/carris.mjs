// Writes public/carris.json, the names behind the ids in Carris's live feed: stops, and each route's last stops.
// node tools/carris.mjs <gtfs_dir> public/carris.json
import { createReadStream, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

const [dir, out] = process.argv.slice(2);
const split = line => {
  const cells = [''];
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c !== '"') cells[cells.length - 1] += c;
      else if (line[i + 1] === '"') cells[cells.length - 1] += line[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') cells.push('');
    else cells[cells.length - 1] += c;
  }
  return cells;
};
async function read(name, row) {
  let head;
  for await (const line of createInterface({ input: createReadStream(`${dir}/${name}.txt`), crlfDelay: Infinity })) {
    if (!head) head = split(line.replace(/^\uFEFF/, ''));
    else if (line) { const c = split(line); row(Object.fromEntries(head.map((h, i) => [h, c[i] ?? '']))); }
  }
}

const routes = new Map(), stops = new Map(), trips = new Map();
await read('routes', r => routes.set(r.route_id, r));
await read('stops', s => stops.set(s.stop_id, s.stop_name));
await read('trips', t => trips.set(t.trip_id, { route: t.route_id, dir: t.direction_id === '1' ? 1 : 0, calls: [] }));
await read('stop_times', s => trips.get(s.trip_id)?.calls.push([+s.stop_sequence, s.stop_id]));

const used = new Set(), patterns = new Map(); // route -> [direction 0, direction 1], each a Map of stop list -> trips
for (const { route, dir, calls } of trips.values()) {
  if (!calls.length) continue;
  const list = calls.sort((a, b) => a[0] - b[0]).map(c => c[1]);
  for (const s of list) used.add(s);
  if (!patterns.has(route)) patterns.set(route, [new Map(), new Map()]);
  const p = patterns.get(route)[dir], key = list.join(' ');
  p.set(key, (p.get(key) || 0) + 1);
}
const sorted = a => [...a].sort((x, y) => x < y ? -1 : x > y ? 1 : 0);
const byRoute = sorted(patterns.keys()).map(id => {
  const r = routes.get(id);
  let loop = false;
  const ends = patterns.get(id).map(p => {
    // the stop list most trips use; ties go to the first in order
    const best = sorted(p.keys()).reduce((a, k) => a === undefined || p.get(k) > p.get(a) ? k : a, undefined)?.split(' ');
    if (best && best[0] === best[best.length - 1]) loop = true;
    return best ? stops.get(best[best.length - 1]) : '';
  });
  return [id, [r.route_short_name, ...ends, ...(loop ? [r.route_long_name.replace(/\s*\/\s*/g, ' / ')] : [])]];
});
const obj = entries => '{' + entries.map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',') + '}'; // by hand: an object would reorder number ids
writeFileSync(out, `{"stops":${obj(sorted(used).map(id => [id, stops.get(id)]))},"routes":${obj(byRoute)}}`);
console.log(`${byRoute.length} routes, ${used.size} stops, ${byRoute.filter(r => r[1].length > 3).length} loops`);
