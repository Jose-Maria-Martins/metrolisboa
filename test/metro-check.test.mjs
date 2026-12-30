import test from 'node:test';
import assert from 'node:assert/strict';
import { changed, ours, report } from '../tools/metro-check.mjs';
import { daysOf } from '../tools/around.mjs';

// two trips on weekdays and one at the weekend. 1 January 2027 is a Friday
const metro = { patterns: [['A', ['BC', 'TP'], [0, 0, 79, 116]]], trips: { wd: [[0, 23400], [0, 24000]], we: [[0, 25000]] }, holidays: ['20270101'], feed: { end: '20270731' } };
const week = (id, from, to, days) => ({ id, from, to, week: days });
const WD = [0, 1, 1, 1, 1, 1, 0], WE = [1, 0, 0, 0, 0, 0, 1];
const feed = (changes = [], trips = {}) => ({ to: '20270731', trips: { 0: ours(metro).wd, 1: ours(metro).we, ...trips }, days: daysOf([week('wd', '20261201', '20270731', WD), week('we', '20261201', '20270731', WE)], changes, ['wd', 'we'], '20261201', '20270731') });
const swap = day => [{ id: 'wd', day, added: false }, { id: 'we', day, added: true }];

test('nothing to say while they are the same', () => {
  assert.deepEqual(changed(metro, feed(swap('20270101')), '20261230'), []);
  assert.equal(report(metro, feed(swap('20270101')), '20261230'), 0);
});
test('a holiday Metro has not listed yet is no difference', () => assert.deepEqual(changed(metro, feed(), '20261230'), []));
test('one that only Metro lists is', () => assert.deepEqual(changed(metro, feed(swap('20270113')), '20261230'), [{ day: '20270113', n: 3 }]));
test('a trip at another time is noticed on every weekday, and written down', () => {
  const moved = feed([], { 0: [ours(metro).wd[0], ours(metro).wd[1].replace('24000', '24060')] }), days = changed(metro, moved, '20270104');
  assert.equal(days[0].n, 2);
  assert.equal(days.some(d => ['20270109', '20270110'].includes(d.day)), false);
  assert.match(report(metro, moved, '20270104'), /4 January 2027: 2 trips[^]*and \d+ more days/);
});
test('a file that only starts in some days is still compared', () => {
  const later = feed([], { 0: [] });
  for (const day of Object.keys(later.days)) if (day < '20270111') delete later.days[day];
  assert.equal(changed(metro, later, '20270104')[0].day, '20270111');
});
test('says so a month before our timetable ends', () => {
  assert.equal(report(metro, feed(), '20270615'), 0);
  assert.match(report(metro, feed(), '20270705'), /ends on 31 July 2027/);
});
