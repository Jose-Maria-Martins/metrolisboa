import test from 'node:test';
import assert from 'node:assert/strict';
import { Hype, PER_IP } from '../src/hype.js';

const shelf = (had = {}) => { const kept = new Map(Object.entries(had)); return { kept, get: async k => kept.get(k), put: async (k, v) => { kept.set(k, v); } }; };

test('it starts at none, goes on from what is stored, and stores each one', async () => {
  assert.equal(await new Hype(shelf()).count(), 0);
  const s = shelf({ hype: 41 }), h = new Hype(s);
  assert.equal(await h.add('1.1.1.1', '2026-12-30'), 42);
  assert.equal(s.kept.get('hype'), 42);
  assert.equal(await new Hype(s).count(), 42);
});

test('many at the same time all count', async () => {
  const s = shelf({ hype: 5 }), h = new Hype(s);
  await Promise.all(Array.from({ length: 50 }, (_, i) => h.add('10.0.0.' + i, '2026-12-30')));
  assert.equal(s.kept.get('hype'), 55);
});

test('an address can only add so many a day, and no address is stored', async () => {
  const s = shelf(), h = new Hype(s);
  for (let i = 0; i < PER_IP; i++) assert.equal(await h.add('1.1.1.1', '2026-12-30'), i + 1);
  assert.equal(await h.add('1.1.1.1', '2026-12-30'), null);
  assert.equal(await h.count(), PER_IP);
  assert.equal(await h.add('2.2.2.2', '2026-12-30'), PER_IP + 1);
  assert.equal(await h.add('1.1.1.1', '2026-12-31'), PER_IP + 2);
  assert.deepEqual([...s.kept.keys()], ['hype']);
});
