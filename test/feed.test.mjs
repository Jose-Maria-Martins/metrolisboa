import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readTrains, readStatus, lastHeard, isClosed } from '../src/feed.js';

const MS = Date.UTC(2026, 11, 21, 20, 0, 0), T = MS / 1000; // winter: Lisbon = UTC
const row = (stop_id, destino, hora, ...a) => ({ stop_id, destino, hora, comboio: a[0], tempoChegada1: a[1], comboio2: a[2] ?? '', tempoChegada2: a[3] ?? '', comboio3: a[4] ?? '', tempoChegada3: a[5] ?? '' });

test('groups platforms by train, in time order, with direction', () => {
  const [t] = readTrains([row('AE', '54', '20261221195950', '29C', 130), row('RM', '54', '20261221195955', '29C', 20)], MS, new Map());
  assert.deepEqual(t, { id: '29C', line: 'C', s: [['RM', T + 15, -1, 'CS'], ['AE', T + 120, -1, 'CS']], p: null });
});
test('a train arriving at its terminus still points outwards', () => {
  const [t] = readTrains([row('TE', '50', '20261221200000', '21C', 5), row('TE', '54', '20261221200000', '21C', 300)], MS, new Map());
  assert.deepEqual(t.s.map(e => e[2]), [1, -1]);
});
test('remembers the stop a train just left', () => {
  const mem = new Map(), rows = [row('RM', '54', '20261221200000', '29C', 5), row('AE', '54', '20261221200000', '29C', 100)];
  readTrains(rows, MS, mem);
  const later = [row('AE', '54', '20261221200030', '29C', 70)];
  assert.deepEqual(readTrains(later, MS + 30000, mem)[0].p, ['RM', T + 5, -1]);
  assert.deepEqual(readTrains(later, MS + 40000, mem)[0].p, ['RM', T + 5, -1]);
});
test('ignores stale platforms, "--" waits, unknown trains and duplicates', () => {
  const r = readTrains([
    row('CS', '54', '20260823070234', '34C', '--'), row('RM', '54', '20261221195000', '30C', 10), row('AN', '54', '20261221200000', '29C', '--', 'X', 5, '--', '--'),
    row('CS', '50', '20261221200000', '25C', 60), row('CS', '50', '20261221200000', '25C', 60)
  ], MS, new Map());
  assert.equal(r.length, 1); assert.equal(r[0].s.length, 1);
});
test('a broken row costs only itself', () => {
  const rows = [null, undefined, 'x', 7, {}, { comboio: '29C' }, row('RM', '54', '20261221200000', '29C', 10)];
  assert.deepEqual(readTrains(rows, MS, new Map()).map(t => t.id), ['29C']);
  assert.deepEqual(lastHeard(rows).C, { platforms: 2, newest: '20261221200000' });
});
test('an answer with thousands of trains is cut short', () => {
  const mem = new Map(), rows = Array.from({ length: 5000 }, (_, i) => row('RM', '54', '20261221200000', i + 'C', 10));
  assert.equal(readTrains(rows, MS, mem).length, 200); assert.equal(mem.size, 200);
});
test('summer time is handled', () => {
  const ms = Date.UTC(2026, 6, 1, 12, 0, 0);
  assert.equal(readTrains([row('RM', '54', '20260701130000', '29C', 10)], ms, new Map())[0].s[0][1], ms / 1000 + 10);
});
test('last heard: platforms and newest time per line, also when the line went quiet', () => {
  assert.deepEqual(lastHeard([row('RM', '54', '20261226103000', '29C', 5), row('AE', '54', '20261226103010', '30C', 5), row('PO', '34', '20261226110000', '5A', 40), row('PO', '34', '20261226110000', '', '--')]),
    { C: { platforms: 2, newest: '20261226103010' }, A: { platforms: 1, newest: '20261226110000' } });
});
test('line status: Ok is empty, anything else is kept', () => {
  assert.deepEqual(readStatus({ azul: ' Ok', amarela: 'Ok ', verde: ' Perturbação', vermelha: ' Ok' }), { A: '', B: '', C: 'Perturbação', D: '' });
});
test('knows the sentence Metro sends when it is closed', () => {
  assert.equal(isClosed('Circulação encerrada'), true);
  assert.equal(isClosed([]), false); assert.equal(isClosed('Erro interno'), false); assert.equal(isClosed(undefined), false);
});
