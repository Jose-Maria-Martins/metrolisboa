import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
vm.runInNewContext(readFileSync('public/scene.js', 'utf8'), { window, matchMedia: () => ({ matches: false }), performance, Float32Array, Math, Date });
const { sun, now, dark } = window.Scene;

// sunset in Lisbon: 20:05 UTC on 21 June, 17:19 UTC on 21 December
test('the sun is at the horizon when it sets in Lisbon', () => {
  assert.ok(Math.abs(sun(new Date('2026-06-21T20:05Z'))) < 1.5);
  assert.ok(Math.abs(sun(new Date('2026-12-21T17:19Z'))) < 1.5);
});
test('boot.js turns dark at the same minute as scene.js', () => {
  const down = vm.runInNewContext('(' + /function down[\s\S]*?\n  }/.exec(readFileSync('public/boot.js', 'utf8').replaceAll('\r\n', '\n'))[0] + ')');
  for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 17 * 60000) assert.equal(down(new Date(t)), sun(new Date(t)) < 0);
});
test('high at noon, well below the horizon at midnight', () => {
  assert.ok(sun(new Date('2026-06-21T12:40Z')) > 70);
  assert.ok(sun(new Date('2026-12-21T00:30Z')) < -60);
});
test('a scene picked by hand stays; only the dark ones force a dark page', () => {
  assert.equal(now('snow'), 'snow');
  assert.deepEqual(['plain', 'dusk', 'night', 'snow', 'rain'].filter(dark), ['dusk', 'night']);
});
