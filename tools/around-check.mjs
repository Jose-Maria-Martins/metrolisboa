// Looks at what tools/around.mjs has just written, next to what is committed, and stops if something is missing: node tools/around-check.mjs
// The weekly task (.github/workflows/timetables.yml) publishes nothing unless this passes. If the network really did shrink, look at the files and commit them by hand
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const DAYS = 10; // the timetable has to cover today and the days after it: the next run is a week away, and it may fail once
const plus = (day, n) => new Date(Date.parse(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}`) + n * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
const size = x => Object.keys(x).length, sum = (list, of) => list.reduce((n, x) => n + of(x), 0);

// how many buses of Carris leave from near the metro on a day
const leaving = (all, day) => sum(Object.values(all.at), s => sum(s.days[day] || [], kind => sum(s.list, row => row[4][kind]?.length || 0)));
const busiest = all => Math.max(0, ...Object.keys(Object.values(all.at)[0]?.days || {}).map(day => leaving(all, day)));

// what is counted, and how much of it has to be left
const COUNTS = [
  ['buses of Carris on the busiest day', busiest, 0.7], // fewer in the school holidays
  ['metro stations with Carris', all => Object.values(all.at).filter(s => s.list.length).length, 0.95],
  ['metro stations with Carris Metropolitana', all => Object.values(all.near).filter(s => s.length).length, 0.95],
  ...['carris', 'cm'].flatMap(k => [
    [`stops of ${k}`, all => all.map[k].stops.length, 0.85],
    [`ways of ${k}`, all => size(all.map[k].ways), 0.85],
    [`ways of ${k} on the street`, all => size(all.ways[k]), 0.85],
  ]),
  ['stations of Gira', all => all.gira.stations.length, 0.85],
  ['stations of Gira with their docks', all => all.gira.stations.filter(s => s[6]).length, 0.85],
  ['cycle lanes', all => all.lanes.own.length, 0.85],
  ['streets shared with bikes', all => all.lanes.shared.length, 0.85],
];

// was, all: as read() gives them; today: '20261230'. What is wrong, in words: nothing when it can be published
export function wrong(was, all, today) {
  const out = Object.keys(was.at).filter(id => !all.at[id]).map(id => `no file for the metro station ${id}`);
  for (let i = 0; i < DAYS; i++) if (!leaving(all, plus(today, i))) out.push(`no buses of Carris on ${plus(today, i)}`);
  for (const [what, count, left] of COUNTS) { const a = count(was), b = count(all); if (b < a * left) out.push(`${what}: ${b}, and there were ${a}`); }
  return out;
}

// everything tools/around.mjs writes. text(path) gives a file, or null if it isn't there
export function read(text, stations) {
  const json = name => { const t = text(`public/around/${name}.json`); if (t === null) throw new Error(`no ${name}.json`); return JSON.parse(t); };
  json('near'); // made from src/stops.js, so it only has to be there
  const at = Object.fromEntries(stations.map(id => [id, text(`public/around/${id}.json`)]).filter(([, t]) => t !== null).map(([id, t]) => [id, JSON.parse(t)]));
  return { at, map: json('map'), ways: { carris: json('ways-carris'), cm: json('ways-cm') }, gira: json('gira'), lanes: json('lanes'), near: JSON.parse(text('src/stops.js').replace(/^[^]*?export default /, '').replace(/;\s*$/, '')) };
}
export const onDisk = path => { try { return readFileSync(path, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } };
const committed = path => { try { return execFileSync('git', ['show', `HEAD:${path}`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
export const metroStations = () => { const web = {}; new Function('window', readFileSync('public/data.js', 'utf8'))(web); return web.METRO.stations.map(s => s.id); };
export const lisbon = (at = new Date()) => at.toLocaleDateString('sv-SE', { timeZone: 'Europe/Lisbon' }).replaceAll('-', '');

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const ids = metroStations(), was = read(committed, ids), all = read(onDisk, ids), bad = wrong(was, all, lisbon());
  for (const [what, count] of COUNTS) console.log(`${what}: ${count(was)} -> ${count(all)}`);
  console.log(`the timetable of Carris goes to ${Object.values(all.at)[0]?.to}`);
  if (bad.length) { console.error(`\nNot good enough to publish:\n${bad.map(b => `- ${b}`).join('\n')}`); process.exitCode = 1; } else console.log('\nAll there');
}
