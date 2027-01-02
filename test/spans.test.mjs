import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/spans.js';

const { WAYS, lay, deck, mesh } = globalThis.Spans, KX = 111320 * Math.cos(38.745 * Math.PI / 180), KY = 110990;
const ways = WAYS.map(w => lay(w, ([lo, la]) => [(lo + 9.15) * KX, (la - 38.745) * KY])), [abril, gama] = ways, near = (a, b, by, what) => assert.ok(Math.abs(a - b) < by, `${what}: ${a}, not ${b}`);

test('the towers stand where they do in the city', () => {
  for (const [w, at] of [[abril, [[-9.17804, 38.69401], [-9.176047, 38.685017]]], [gama, [[-9.090475, 38.786078], [-9.085692, 38.785538]]]])
    at.forEach(([lo, la], i) => { const [x, y] = w.at(w.towers[i]); near(Math.hypot(x - (lo + 9.15) * KX, y - (la - 38.745) * KY), 0, 8, w.id); });
  near(abril.towers[1] - abril.towers[0], 1013, 2, 'span'); near(gama.towers[1] - gama.towers[0], 420, 2, 'span');
});
test('ships fit under both, and the road comes down to the ground at each end', () => {
  near(deck(abril, 2133), 82, 1, 'middle'); near(deck(gama, 1456), 50, 1, 'middle'); near(deck(gama, 6000), 17, 1, 'over the river');
  for (const w of ways) for (const land of [0, 60]) { assert.ok(deck(w, 0, land) - land < 1); assert.ok(deck(w, w.len, land) - land < 1); }
  for (const w of ways) for (let m = 10; m < w.len; m += 10) assert.ok(Math.abs(deck(w, m) - deck(w, m - 10)) < 2, `${w.id} at ${m}`); // no steps, and nothing steeper than a road could be on this map
});
test('hills never cover the road', () => { for (const w of ways) for (let m = 0; m < w.len; m += 50) assert.ok(deck(w, m, 90) > 90); });
test('the pieces are whole triangles, with nothing that is not a number', () => {
  for (const w of ways) for (const [ground, flat] of [[undefined, true], [([x]) => Math.abs(x) % 50, false]]) {
    const { body, ropes } = mesh(w, ground, flat);
    assert.equal(body.length % 30, 0); assert.equal(ropes.length % 66, 0); assert.ok(body.every(Number.isFinite) && ropes.every(Number.isFinite)); assert.ok(body.length / 30 < 20000 && ropes.length / 66 < 2000, `${w.id}: ${body.length / 30}, ${ropes.length / 66}`);
  }
});
