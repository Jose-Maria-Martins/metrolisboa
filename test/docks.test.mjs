import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.window = {}; (0, eval)(readFileSync(new URL('../public/docks.js', import.meta.url), 'utf8'));
const { stalls, meshes } = globalThis.window.Docks, count = (l, x) => l.filter(y => y === x).length;

test('as many bikes and free docks as Gira says, and the rest as neither', () => {
  const s = stalls('407', 18, 4, 9);
  assert.deepEqual([s.length, count(s, 1), count(s, 2), count(s, 0)], [18, 4, 9, 5]);
  assert.equal(stalls('407', 10, 8, 6).length, 14); // more than the city counted
});
test('when a bike leaves, the others stay where they are', () => {
  const a = stalls('407', 18, 5, 8), b = stalls('407', 18, 4, 9);
  assert.equal(a.filter((x, i) => x !== b[i]).length, 1);
  assert.notDeepEqual(stalls('407', 18, 5, 8), stalls('408', 18, 5, 8));
});
test('the pieces are whole triangles, with nothing that is not a number', () => {
  for (const k in meshes) { const m = meshes[k](); assert.equal(m.length % 21, 0, k); assert.ok(m.every(Number.isFinite), k); assert.ok(m.length / 21 < 2600, `${k}: ${m.length / 21}`); }
});
