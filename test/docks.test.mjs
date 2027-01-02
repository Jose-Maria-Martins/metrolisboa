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
test('a row makes room for the tracks, and stays where it is when there are none under it', () => {
  const { aside } = globalThis.window.Docks, near = (a, b) => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) < 1e-6, `${a} and not ${b}`));
  const across = [[0, -50], [0, 50]], along = [[-50, 1], [50, 1]]; // the bikes point north, so the row goes from west to east with its column in the east
  near(aside([0, 0], [0, 1], 8, 1, [[[30, -50], [30, 50]]], 5), [0, 0, 0, 0]);
  near(aside([0, 0], [0, 1], 8, 1, [across], 5).slice(0, 2), [13.3, 14.2]);
  near(aside([0, 0], [0, 1], 8, 1, [along], 5).slice(2), [7.4, 5.4]);
  near(aside([0, 0], [0, 1], 8, 1, [across, [[22, -50], [22, 50]]], 5).slice(0, 2), [35.3, 14.2]); // no room between the two
  // wherever it goes, no track is left under it, also when they come at an angle
  const slant = [[-60, -35], [-5, 2], [70, 30]], from = [3, -1], dir = [Math.SQRT1_2, Math.SQRT1_2], moves = aside(from, dir, 8, 1.5, [slant], 6), ways = [[dir[1], -dir[0]], [-dir[1], dir[0]], dir, dir.map(x => -x)];
  moves.forEach((m, i) => { assert.ok(m > 0 && Number.isFinite(m)); near(aside([0, 1].map(j => from[j] + ways[i][j] * (m + 1e-5)), dir, 8, 1.5, [slant], 6), [0, 0, 0, 0]); });
});
