// Is the timetable of the metro in public/data.js still the one Metro publishes? node tools/metro-check.mjs [report.md]
// It changes nothing: the file is written only when there is something to do, and the weekly task (.github/workflows/timetables.yml) opens an issue with it.
// To rebuild the timetable, see docs/development.md
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { daysOf, rows } from './around.mjs';
import { lisbon } from './around-check.mjs';

const FEED = 'https://www.metrolisboa.pt/google_transit/googleTransit.zip';
const AHEAD = 60, SOON = 30; // days looked at; days before the end when it is time to say so
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const date = day => new Date(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}T00:00Z`);
const plus = (day, n) => new Date(+date(day) + n * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
const nice = day => date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const secs = t => { const [h, m, s] = t.split(':'); return h * 3600 + m * 60 + +s; };

// a trip in few words: its line, its stations, when it starts and when it ends
const trip = (line, stations, from, to) => `${line} ${stations.join('-')} ${from} ${to}`;
const unlike = (a, b) => { const left = new Map(); for (const x of a) left.set(x, (left.get(x) || 0) + 1); let n = 0; for (const x of b) { const k = left.get(x) || 0; if (k) left.set(x, k - 1); else n++; } return n + [...left.values()].reduce((x, y) => x + y, 0); };

// the trips of the page: { wd: [...], we: [...] }
export const ours = metro => Object.fromEntries(['wd', 'we'].map(k => [k, metro.trips[k].map(([i, t0]) => { const [line, stations, times] = metro.patterns[i]; return trip(line, stations, t0, t0 + times.at(-1)); })]));

// the days on which they aren't the same: [{ day, n }], n being how many trips are only in one of the two.
// feed: { trips: { kind: [...] }, days: { '20261230': [kind, ...] } }
export function changed(metro, feed, today) {
  const mine = ours(metro), out = [];
  for (let i = 0; i < AHEAD; i++) {
    const day = plus(today, i); if (!feed.days[day] || day > metro.feed.end) continue; // a new file may only start in some days
    const theirs = feed.days[day].flatMap(k => feed.trips[k] || []), weekend = [0, 6].includes(date(day).getUTCDay()), holiday = metro.holidays.includes(day);
    let n = unlike(mine[weekend || holiday ? 'we' : 'wd'], theirs);
    if (n && holiday && !weekend && !unlike(mine.wd, theirs)) n = 0; // Metro lists its holidays only shortly before
    if (n) out.push({ day, n });
  }
  return out;
}

// what to do about it, for an issue, or nothing
export function report(metro, feed, today) {
  const days = changed(metro, feed, today), out = [];
  if (days.length) out.push(`In the next ${AHEAD} days, ${days.length === 1 ? 'one day has' : `${days.length} days have`} trips that are not the same in Metro's file and in \`public/data.js\`:`, '', ...days.slice(0, 10).map(d => `- ${nice(d.day)}: ${d.n} trips`), ...(days.length > 10 ? [`- and ${days.length - 10} more days`] : []), '');
  if (metro.feed.end < plus(today, SOON)) out.push(`The timetable in \`public/data.js\` ends on ${nice(metro.feed.end)}. Metro's file goes to ${nice(feed.to)}.`, '');
  return out.length && [...out, 'How to rebuild it: "Refresh the timetable" in `docs/development.md`. The page keeps working meanwhile, with live trains and the old timetable.', ''].join('\n');
}

export async function readFeed(zip) {
  const at = {}, lines = {}, runs = new Map(), calendar = [], changes = []; let from, to;
  await rows(zip, 'feed_info.txt', ['feed_start_date', 'feed_end_date'], (a, b) => { from = a; to = b; });
  await rows(zip, 'stops.txt', ['stop_id', 'parent_station'], (id, parent) => { at[id] = parent || id; });
  await rows(zip, 'calendar.txt', ['service_id', 'start_date', 'end_date', ...WEEK], (id, a, b, ...w) => calendar.push({ id, from: a, to: b, week: w.map(Number) }));
  await rows(zip, 'calendar_dates.txt', ['service_id', 'date', 'exception_type'], (id, day, type) => changes.push({ id, day, added: type === '1' }));
  await rows(zip, 'trips.txt', ['trip_id', 'route_id', 'service_id'], (id, line, kind) => { lines[id] = [line, kind]; });
  await rows(zip, 'stop_times.txt', ['trip_id', 'stop_sequence', 'stop_id', 'arrival_time', 'departure_time'], (id, n, stop, a, b) => { let r = runs.get(id); if (!r) runs.set(id, r = []); r.push([+n, at[stop], secs(a), secs(b)]); });
  const kinds = [...new Set([...calendar, ...changes].map(c => c.id))].sort(), trips = {};
  for (const [id, run] of runs) { const [line, kind] = lines[id]; run.sort((a, b) => a[0] - b[0]); (trips[kinds.indexOf(kind)] ||= []).push(trip(line, run.map(r => r[1]), run[0][2], run.at(-1)[3])); }
  return { from, to, trips, days: daysOf(calendar, changes, kinds, from, to) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const web = {}; new Function('window', readFileSync('public/data.js', 'utf8'))(web);
  const folder = mkdtempSync(join(tmpdir(), 'metro-')), zip = join(folder, 'metro.zip');
  try {
    const r = await fetch(FEED, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`${FEED} ${r.status}`);
    writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
    const feed = await readFeed(zip), text = report(web.METRO, feed, lisbon());
    console.log(text || `The same as Metro's file, which goes from ${nice(feed.from)} to ${nice(feed.to)}`);
    if (text && process.argv[2]) writeFileSync(process.argv[2], text);
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
