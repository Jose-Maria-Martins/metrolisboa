import test from 'node:test';
import assert from 'node:assert/strict';
import { wrong, read, onDisk, metroStations, lisbon } from '../tools/around-check.mjs';

const ids = metroStations(), real = () => read(onDisk, ids), first = real().at.CG.from; // the committed timetable, on the day it was made

test('the committed files pass, and are compared with themselves', () => assert.deepEqual(wrong(real(), real(), first), []));
test('a timetable that is about to end is not published', () => {
  const all = real();
  for (const s of Object.values(all.at)) for (const day of Object.keys(s.days).slice(6)) delete s.days[day];
  const bad = wrong(real(), all, first);
  assert.equal(bad.length, 4);
  assert.match(bad[0], /^no buses of Carris on \d{8}$/);
});
test('nor one with days that have no trips', () => {
  const all = real(), day = Object.keys(all.at.CG.days)[2];
  for (const s of Object.values(all.at)) s.days[day] = [];
  assert.deepEqual(wrong(real(), all, first), [`no buses of Carris on ${day}`]);
});
test('a metro station without its file is noticed', () => {
  const all = real(); delete all.at.CG;
  assert.deepEqual(wrong(real(), all, first), ['no file for the metro station CG']);
});
test('a few stops or lines less are fine, many are not', () => {
  const few = real(), many = real();
  few.map.carris.stops.length -= 20; few.gira.stations.pop();
  assert.deepEqual(wrong(real(), few, first), []);
  many.map.cm.stops.length = 100; many.gira.stations.length = 3; many.near = {};
  assert.deepEqual(wrong(real(), many, first).map(b => b.split(':')[0]), ['metro stations with Carris Metropolitana', 'stops of cm', 'stations of Gira', 'stations of Gira with their docks']);
});
test('a file that never came stops everything', () => assert.throws(() => read(path => path.endsWith('lanes.json') ? null : onDisk(path), ids), /no lanes\.json/));
test('the day is the one in Lisbon', () => assert.equal(lisbon(new Date('2026-07-01T23:30Z')), '20260702'));
