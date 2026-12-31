import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, report } from '../tools/metro.mjs';
import { daysOf } from '../tools/around.mjs';

// three stations, two trips on weekdays and one at the weekend. 4 January 2027 is a Monday
const WAY = ['A', ['BC', 'TP', 'SP'], [0, 0, 79, 116, 200, 200], 'Santa Apolónia'], WD = [0, 1, 1, 1, 1, 1, 0], WE = [1, 0, 0, 0, 0, 0, 1];
const metro = () => ({
  lines: { A: { m: { BC: 100, TP: 600, SP: 1300 } } }, stations: ['BC', 'TP', 'SP'].map(id => ({ id, name: id })),
  patterns: [WAY], trips: { wd: [[0, 23400], [0, 24000]], we: [[0, 25000]] }, holidays: ['20270101', '20270326'], feed: { start: '20261201', end: '20270731', version: '1' }
});
const trip = (t0, way = WAY) => ({ way: JSON.stringify(way), t0 }), wd = [trip(23400), trip(24000)], we = [trip(25000)];
// periods: [[from, to, weekday trips, weekend trips], ...]
const feed = (periods = [['20261201', '20270731', wd, we]], changes = []) => {
  const from = periods[0][0], to = periods.at(-1)[1], calendar = periods.flatMap(([a, b], i) => [{ id: `wd${i}`, from: a, to: b, week: WD }, { id: `we${i}`, from: a, to: b, week: WE }]), kinds = calendar.map(c => c.id);
  return { from, to, version: '2', trips: Object.fromEntries(periods.flatMap(([, , a, b], i) => [[2 * i, a], [2 * i + 1, b]])), days: daysOf(calendar, changes, kinds, from, to) };
};
const free = day => [{ id: 'wd0', day, added: false }, { id: 'we0', day, added: true }];
const all = (a, b = we) => feed([['20261201', '20270731', a, b]]);

test('nothing to do while they are the same, on any day of the week', () => {
  for (const day of ['20261230', '20270101', '20270102', '20270103', '20270104']) assert.deepEqual(plan(metro(), feed(), day), { metro: null, problems: [] });
});
test('new trips are written as the page reads them, and the tracks stay', () => {
  const short = ['A', ['TP', 'SP'], [0, 0, 80, 80], 'Santa Apolónia'], { metro: m, problems } = plan(metro(), all([trip(24060), trip(23400), trip(23000, short)]), '20270104');
  assert.deepEqual(problems, []);
  assert.deepEqual(m.trips.wd.map(([i, t0]) => [m.patterns[i], t0]), [[short, 23000], [WAY, 23400], [WAY, 24060]]);
  assert.deepEqual(m.trips.we.map(([i, t0]) => [m.patterns[i], t0]), [[WAY, 25000]]);
  assert.deepEqual([m.lines, m.stations, m.holidays], [metro().lines, metro().stations, metro().holidays]);
  assert.deepEqual(plan(m, all([trip(24060), trip(23400), trip(23000, short)]), '20270104'), { metro: null, problems: [] }); // and once is enough
});
test('a later last day is enough', () => assert.equal(plan(metro(), feed([['20261201', '20271231', wd, we]]), '20270104').metro.feed.end, '20271231'));
test('a new period waits for the week it starts', () => {
  const two = feed([['20261201', '20270117', wd, we], ['20270118', '20270731', [trip(23500), trip(24000)], we]]);
  assert.deepEqual(plan(metro(), two, '20270111'), { metro: null, problems: [] });
  assert.equal(plan(metro(), two, '20270118').metro.trips.wd[0][1], 23500);
});
test('one that starts in the middle of a week is for someone to look at', () => {
  const two = feed([['20261201', '20270113', wd, we], ['20270114', '20270731', [trip(23500), trip(24000)], we]]), p = plan(metro(), two, '20270104');
  assert.equal(p.metro, null);
  assert.match(p.problems[0], /week of 11 January 2027: 14 January 2027 has trips of its own/);
});
test('a holiday that Metro lists is added, and one it does not list yet stays', () => {
  assert.deepEqual(plan(metro(), feed(undefined, free('20270113')), '20270104').metro.holidays, ['20270101', '20270113', '20270326']);
});
test('what the page cannot show is told and never written', () => {
  const why = (f, m = metro()) => { const p = plan(m, f, '20270104'); assert.equal(p.metro, null); assert.equal(p.problems.length, 1); return p.problems[0]; };
  assert.match(why(all([...wd, trip(1, ['A', ['BC', 'XX'], [0, 0, 9, 9], ''])])), /a station the map doesn't have on line A: XX/);
  assert.match(why(all([...wd, trip(1, ['E', ['BC', 'TP'], [0, 0, 9, 9], ''])])), /a line the map doesn't have: E/);
  assert.match(why(all([...wd, trip(1, ['A', ['BC', 'SP', 'TP'], [0, 0, 9, 9, 20, 20], ''])])), /doesn't follow line A/);
  assert.match(why(all([wd[0]])), /1 trips on weekdays, and there were 2/);
  assert.match(why(all([trip(23400, ['A', ['BC', 'TP'], [0, 0, 9, 9], '']), trip(24000, ['A', ['BC', 'TP'], [0, 0, 9, 9], ''])], [trip(25000, ['A', ['BC', 'TP'], [0, 0, 9, 9], ''])])), /no trains at SP/);
  assert.match(why(feed(undefined, [{ id: 'wd0', day: '20270106', added: false }])), /6 January 2027 has trips of its own/);
});
test("says so a month before Metro's file ends", () => {
  assert.deepEqual(plan(metro(), feed(), '20270614').problems, []);
  assert.match(report(plan(metro(), feed(), '20270705').problems), /^- Metro's own file ends on 31 July 2027[^]*docs\/development\.md/);
});
