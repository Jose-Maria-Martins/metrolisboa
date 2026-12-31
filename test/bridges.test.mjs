import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../public/bridges.js';

const { Bridges } = globalThis, w = {};
new Function('window', readFileSync(new URL('../public/data.js', import.meta.url), 'utf8'))(w);
const KX = 111320 * Math.cos(38.73 * Math.PI / 180), KY = 110540;
const G = Object.fromEntries(Object.entries(w.METRO.lines).map(([l, { pts }]) => {
  const xs = pts.map(([x, y]) => [x * KX, y * KY]), cum = [0];
  for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i][0] - xs[i - 1][0], xs[i][1] - xs[i - 1][1]));
  return [l, { xs, cum }];
}));
const all = Bridges.find(G);

test('one line goes over the other at each of the five crossings', () => {
  assert.deepEqual(all.map(b => b.line + b.under).sort(), ['AB', 'BC', 'BD', 'CA', 'CD']);
});

test('trains fit under every viaduct, at every zoom', () => {
  for (const b of all) for (const [s, half] of [[1, 4.7], [1.5, 4.83], [3, 9.7], [5.6, 18]]) {
    Bridges.fit(b, s, half, 1);
    for (const d of [-b.open, 0, b.open]) assert.ok(Bridges.height(b, b.m + d) - b.thick > 3.58 * s, `${b.line} over ${b.under} at ${s}`);
    assert.ok(Bridges.height(b, b.m + b.end) < 1e-6);
  }
});

test('no line is lifted where it is the one below', () => {
  for (const b of all) for (const c of all) if (c.line === b.under) {
    const m = G[c.line], at = i => m.xs[i], p = (() => { for (let i = 1; i < G[b.line].cum.length; i++) if (G[b.line].cum[i] >= b.m) return G[b.line].xs[i]; })();
    let best = [Infinity]; for (let i = 0; i < m.xs.length; i++) { const d = Math.hypot(at(i)[0] - p[0], at(i)[1] - p[1]); if (d < best[0]) best = [d, m.cum[i]]; }
    Bridges.fit(c, 5.6, 18, 1);
    assert.equal(Bridges.height(c, best[1]), 0);
  }
});

test('the track on the ground is cut wider than the gap and inside the ramps', () => {
  const SPAN = 90; // as in app.js
  for (const b of all) for (const [s, half] of [[1, 4.7], [1.5, 4.83], [3, 9.7], [5.6, 18]]) {
    Bridges.fit(b, s, half, 1);
    assert.ok(b.open < SPAN && b.end > SPAN, `${b.line} over ${b.under} at ${s}`);
  }
});
