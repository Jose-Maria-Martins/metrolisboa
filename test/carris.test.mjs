import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readVehicles } from '../src/carris.js';

const MS = Date.UTC(2026, 11, 29, 12, 0, 0), T = MS / 1000;

// just enough of a protobuf writer for made-up feeds
const varint = v => { const out = []; for (; v > 127; v = Math.floor(v / 128)) out.push((v % 128) | 128); return [...out, v]; };
const num = (n, v) => [...varint(n * 8), ...varint(v)];
const bytes = (n, b) => [...varint(n * 8 + 2), ...varint(b.length), ...b];
const string = (n, s) => bytes(n, [...new TextEncoder().encode(s)]);
const float = (n, v) => [...varint(n * 8 + 5), ...new Uint8Array(new Float32Array([v]).buffer)];
function vehicle({ id = '565_736', route = '79_0', dir, lat = 38.7251, lon = -9.1502, at = T - 30, plate = 'AA-00-BB', stop = '804', extra = [] } = {}) {
  const trip = [...string(1, 't1'), ...string(5, route), ...(dir === undefined ? [] : num(6, dir))];
  const v = [...bytes(1, trip), ...bytes(2, [...float(1, lat), ...float(2, lon)]), ...num(5, at), ...(stop ? string(7, stop) : []), ...bytes(8, [...string(1, id.split('_')[0]), ...(plate ? string(3, plate) : [])]), ...extra];
  return bytes(2, [...string(1, id), ...bytes(4, v)]);
}
const feed = (...v) => Uint8Array.from([...bytes(1, num(3, T)), ...v.flat()]);
const read = (b, ms = MS, mem = new Map()) => readVehicles(b, ms, mem);

test('a bus has a plate, a tram has none or an empty one', () => {
  const rows = read(feed(vehicle({ dir: 1 }), vehicle({ id: '543_28E', plate: '' }), vehicle({ id: '544_12E', plate: null })));
  assert.deepEqual(rows[0], ['565', '736', 0, 38.7251, -9.1502, T - 30, '79_0', 1, '804']);
  assert.deepEqual(rows.map(r => [r[1], r[2]]), [['736', 0], ['28E', 1], ['12E', 1]]);
});
test('no direction is 0, no stop is empty', () => {
  const [r] = read(feed(vehicle({ stop: '' })));
  assert.equal(r[7], 0); assert.equal(r[8], '');
});
test('skips old, future, outside Lisbon, and without position, id or route', () => {
  const noPosition = bytes(2, [...string(1, '1_736'), ...bytes(4, [...bytes(1, string(5, '79_0')), ...num(5, T)])]);
  assert.deepEqual(read(feed(
    vehicle({ at: T - 181 }), vehicle({ at: T - 3 * 365 * 86400 }), vehicle({ at: T + 121 }), vehicle({ lat: 41.15, lon: -8.61 }), vehicle({ lon: -9.4 }),
    vehicle({ id: '736' }), vehicle({ id: '_736' }), vehicle({ route: '' }), noPosition
  )), []);
  assert.equal(read(feed(vehicle({ at: T - 180 }), vehicle({ id: '2_736', at: T + 120 }))).length, 2);
});
test('an older answer never replaces a newer position', () => {
  const mem = new Map();
  read(feed(vehicle({ at: T - 10, lat: 38.73 })), MS, mem);
  const [r] = read(feed(vehicle({ at: T - 30, lat: 38.72 })), MS, mem);
  assert.equal(r[3], 38.73); assert.equal(r[5], T - 10);
  assert.equal(read(feed(vehicle({ at: T + 5, lat: 38.74 })), MS + 10000, mem)[0][3], 38.74);
});
test('a vehicle missing from one answer stays until its position is 180 s old', () => {
  const mem = new Map();
  read(feed(vehicle()), MS, mem);
  assert.equal(read(feed(), MS + 150000, mem).length, 1);
  assert.equal(read(feed(), MS + 151000, mem).length, 0);
  assert.equal(mem.size, 0);
});
test('garbage throws or gives nothing', () => {
  const whole = feed(vehicle());
  assert.throws(() => read(whole.subarray(0, whole.length - 3)));
  assert.throws(() => read(new TextEncoder().encode('<!DOCTYPE html><html><body>502 Bad Gateway</body></html>')));
  assert.throws(() => read(Uint8Array.of(0x80, 0x80))); // a varint that never ends
  assert.throws(() => read(new Uint8Array(40).fill(0xff)));
  assert.deepEqual(read(new Uint8Array(0)), []);
});
test('varints above 32 bits are read whole', () => {
  const [r] = read(feed(vehicle({ extra: num(99, 2 ** 40 + 7) })));
  assert.equal(r[1], '736');
  assert.deepEqual(read(feed(vehicle({ at: 2 ** 32 + T }))), []); // cut to 32 bits it would pass for now
});
