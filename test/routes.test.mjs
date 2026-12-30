import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/routes.js';
import { ORDER } from '../src/feed.js';

const way = (a, b) => globalThis.Routes.find(ORDER, a, b)?.map(l => `${l.line}${l.dir > 0 ? '+' : '-'}${l.from}>${l.to}`).join(' ');
test('finds the way, with as few changes as make sense', () => {
  assert.equal(way('RA', 'SA'), 'B+RA>SA');
  assert.equal(way('OD', 'RA'), 'B-OD>RA');
  assert.equal(way('OD', 'AP'), 'B-OD>SA D+SA>AP');
  assert.ok(way('RB', 'TE').split(' ').length <= 3);
  assert.equal(way('RA', 'RA'), undefined);
});
