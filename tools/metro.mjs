// Puts the trips Metro publishes in public/data.js, when they have changed: node tools/metro.mjs [report.md]
// Only the trips, the public holidays and the last day change: the tracks and the stations stay as tools/build.py made them.
// What the page can't show (a new station, a third kind of day...) is never written. It goes into the report instead, for someone to look at,
// and the weekly task (.github/workflows/timetables.yml) opens an issue with it
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { daysOf, rows } from './around.mjs';
import { lisbon } from './around-check.mjs';

const FEED = 'https://www.metrolisboa.pt/google_transit/googleTransit.zip', DATA = 'public/data.js';
const WEEKS = 8, SOON = 30; // weeks looked at, to warn early; days before the end of Metro's own file when it is time to say so
const LEFT = 0.6; // of the trips there were: fewer than this looks like a mistake
const WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const date = day => new Date(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6)}T00:00Z`);
const plus = (day, n) => new Date(+date(day) + n * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
const nice = day => date(day).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const weekend = day => [0, 6].includes(date(day).getUTCDay());
const secs = t => { const [h, m, s] = t.split(':'); return h * 3600 + m * 60 + +s; };

// A trip is { way, t0 }: way is a pattern as in public/data.js, [line, stations, [arrival, departure, ...], where it goes], written as text, and t0 when it starts.
// A day's trips in one text, to know whether two days are the same
const sign = trips => trips.map(t => `${t.t0} ${t.way}`).sort().join('\n');
const ours = metro => { const ways = metro.patterns.map(p => JSON.stringify(p)); return Object.fromEntries(['wd', 'we'].map(k => [k, metro.trips[k].map(([i, t0]) => ({ way: ways[i], t0 }))])); };

// The timetable of the week from a day to its Sunday, as the page keeps it: { wd, we, holidays } or { why } when it doesn't fit; null when Metro's file doesn't have that week.
// feed: { from, to, trips: { kind: [trip, ...] }, days: { '20261230': [kind, ...] } }
export function week(metro, feed, from) {
  const signs = {}, on = day => (feed.days[day] || []).flatMap(k => feed.trips[k] || []), same = (a, b) => (signs[a] ??= sign(on(a))) === (signs[b] ??= sign(on(b)));
  const days = Array.from({ length: 14 }, (_, i) => plus(from, i)).filter(day => feed.days[day]), sat = days.find(weekend);
  const free = day => metro.holidays.includes(day) || (sat && same(day, sat)), work = days.find(day => !weekend(day) && !free(day));
  if (!sat || !work || !feed.days[from]) return null;
  const last = plus(from, (7 - date(from).getUTCDay()) % 7);
  for (const day of days.filter(day => day <= last)) if (!same(day, sat) && (weekend(day) || !same(day, work))) return { why: `${nice(day)} has trips of its own, neither those of the other weekdays nor those of the weekend` };
  const wd = on(work), we = on(sat), before = ours(metro), seen = new Set();
  for (const [name, list, old] of [['weekdays', wd, before.wd], ['the weekend', we, before.we]]) if (list.length < old.length * LEFT) return { why: `${list.length} trips on ${name}, and there were ${old.length}` };
  for (const way of new Set([...wd, ...we].map(t => t.way))) {
    const [line, stations] = JSON.parse(way), m = metro.lines[line]?.m; if (!m) return { why: `a line the map doesn't have: ${line}` };
    for (const id of stations) { if (!(id in m)) return { why: `a station the map doesn't have on line ${line}: ${id}` }; seen.add(id); }
    const steps = stations.slice(1).map((id, i) => Math.sign(m[id] - m[stations[i]]));
    if (!steps.length || !steps[0] || steps.some(s => s !== steps[0])) return { why: `a trip that doesn't follow line ${line} from one end to the other: ${stations.join(', ')}` };
  }
  const shut = metro.stations.filter(s => !seen.has(s.id)); if (shut.length) return { why: `no trains at ${shut.map(s => s.name).join(', ')}` };
  // the holidays Metro lists: weekdays with the trips of the weekend. The ones it doesn't list yet stay
  const listed = Array.from({ length: 7 * WEEKS }, (_, i) => plus(from, i)).filter(day => feed.days[day] && !weekend(day) && same(day, sat));
  return { wd, we, holidays: [...new Set([...metro.holidays, ...listed])].sort() };
}

// What to do today: { metro, problems }. metro is the new timetable, or null when there is nothing to change or it can't be done
export function plan(metro, feed, today) {
  const problems = [], old = ours(metro); let next = null;
  // this week, and then each Monday: a file that won't fit is known before it is needed
  const starts = [today, ...Array.from({ length: WEEKS - 1 }, (_, i) => plus(today, 7 * (i + 1) - (date(today).getUTCDay() + 6) % 7))];
  for (const [i, from] of starts.entries()) {
    const w = week(metro, feed, from); if (!w) continue;
    if (w.why) { problems.push(`In the week of ${nice(from)}: ${w.why}.`); break; }
    if (i) continue;
    if (sign(w.wd) === sign(old.wd) && sign(w.we) === sign(old.we) && w.holidays.length === metro.holidays.length && feed.to === metro.feed.end) continue;
    const ways = new Map(), put = list => list.map(t => { if (!ways.has(t.way)) ways.set(t.way, ways.size); return [ways.get(t.way), t.t0]; }).sort((a, b) => a[1] - b[1]);
    const trips = { wd: put(w.wd), we: put(w.we) };
    next = { ...metro, patterns: [...ways.keys()].map(way => JSON.parse(way)), trips, holidays: w.holidays, feed: { start: feed.from, end: feed.to, version: feed.version } };
  }
  if (feed.to < plus(today, SOON)) problems.push(`Metro's own file ends on ${nice(feed.to)}, and there isn't a new one yet.`);
  return { metro: next, problems };
}

export const report = problems => [...problems.map(p => `- ${p}`), '', 'The weekly task does not change the timetable of the metro when it finds this, so the page keeps the one it has. How to make it by hand: "Refresh the timetable" in `docs/development.md`.', ''].join('\n');

export async function readFeed(zip) {
  const at = {}, lines = {}, runs = new Map(), calendar = [], changes = []; let from, to, version;
  await rows(zip, 'feed_info.txt', ['feed_start_date', 'feed_end_date', 'feed_version'], (a, b, v) => { from = a; to = b; version = v; });
  await rows(zip, 'stops.txt', ['stop_id', 'parent_station'], (id, parent) => { at[id] = parent || id; });
  await rows(zip, 'calendar.txt', ['service_id', 'start_date', 'end_date', ...WEEK], (id, a, b, ...w) => calendar.push({ id, from: a, to: b, week: w.map(Number) }));
  await rows(zip, 'calendar_dates.txt', ['service_id', 'date', 'exception_type'], (id, day, type) => changes.push({ id, day, added: type === '1' }));
  await rows(zip, 'trips.txt', ['trip_id', 'route_id', 'service_id', 'trip_headsign'], (id, line, kind, head) => { lines[id] = [line, kind, head]; });
  await rows(zip, 'stop_times.txt', ['trip_id', 'stop_sequence', 'stop_id', 'arrival_time', 'departure_time'], (id, n, stop, a, b) => { let r = runs.get(id); if (!r) runs.set(id, r = []); r.push([+n, at[stop], secs(a), secs(b)]); });
  const kinds = [...new Set([...calendar, ...changes].map(c => c.id))].sort(), trips = {};
  for (const [id, run] of runs) {
    const [line, kind, head] = lines[id], t0 = run.sort((a, b) => a[0] - b[0])[0][2];
    (trips[kinds.indexOf(kind)] ||= []).push({ way: JSON.stringify([line, run.map(r => r[1]), run.flatMap(r => [r[2] - t0, r[3] - t0]), head]), t0 });
  }
  return { from, to, version, trips, days: daysOf(calendar, changes, kinds, from, to) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const web = {}; new Function('window', readFileSync(DATA, 'utf8'))(web);
  const folder = mkdtempSync(join(tmpdir(), 'metro-')), zip = join(folder, 'metro.zip');
  try {
    const r = await fetch(FEED, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`${FEED} ${r.status}`);
    writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
    const feed = await readFeed(zip), { metro, problems } = plan(web.METRO, feed, lisbon());
    if (metro) { writeFileSync(DATA, `window.METRO=${JSON.stringify(metro)};\n`); console.log(`New timetable: ${metro.trips.wd.length} trips on weekdays and ${metro.trips.we.length} at the weekend, up to ${nice(metro.feed.end)}`); }
    else if (!problems.length) console.log(`The same as Metro's file, which goes from ${nice(feed.from)} to ${nice(feed.to)}`);
    if (problems.length) { const text = report(problems); console.log(text); if (process.argv[2]) writeFileSync(process.argv[2], text); }
  } finally { rmSync(folder, { recursive: true, force: true }); }
}
