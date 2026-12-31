import test from 'node:test';
import assert from 'node:assert/strict';
import { headline, readNotices, readDocks, readCarris, readCM, readArrivals, bare, OLD } from '../src/transit.js';

const NOW = 1798551700;
// writes GTFS Realtime, the other way round from src/transit.js
const varint = n => { const b = []; do { b.push(n % 128 + (n > 127 ? 128 : 0)); n = Math.floor(n / 128); } while (n); return b; };
const num = (f, n) => [...varint(f * 8), ...varint(n)], bytes = (f, b) => [...varint(f * 8 + 2), ...varint(b.length), ...b], str = (f, s) => bytes(f, [...Buffer.from(s)]);
const float = (f, n) => { const b = Buffer.alloc(4); b.writeFloatLE(n); return [...varint(f * 8 + 5), ...b]; };
const bus = ({ id = '5237', route = '103_0', dir = 1, lat = 38.749, lon = -9.1439, t = NOW - 40 } = {}) => bytes(2, [...str(1, 'e'), ...bytes(4, [
  ...bytes(1, [...str(1, '4467_103_0_6'), ...num(4, 0), ...str(5, route), ...(dir === null ? [] : num(6, dir))]), ...bytes(2, [...float(1, lat), ...float(2, lon)]), ...num(3, 43), ...num(4, 2), ...num(5, t), ...str(7, '53'), ...bytes(8, [...str(1, id), ...str(3, 'CF-85-UH')])])]);
const HEAD = bytes(1, [...str(1, '2.0'), ...num(3, NOW)]), feed = (...b) => Uint8Array.from([...HEAD, ...b.flat()]);

test('Carris: where each vehicle is, its line, direction and stop, and nothing else', () => {
  assert.deepEqual(readCarris(feed(bus(), bus({ id: '7', route: '75_0', dir: null })), NOW), [['5237', -9.1439, 38.749, '103_0/1', NOW - 40, '53'], ['7', -9.1439, 38.749, '75_0/0', NOW - 40, '53']]);
});
test('Carris: old positions, and those away from the metro, stay out', () => {
  assert.deepEqual(readCarris(feed(bus({ t: NOW - OLD }), bus({ lat: 38.5 }), bus({ t: 1 })), NOW), []);
  assert.equal(readCarris(feed(bus({ t: NOW + 5 })), NOW)[0][4], NOW); // its clock is a little ahead
});
test('Carris: no buses is an answer, a broken file or a web page is not', () => {
  assert.deepEqual(readCarris(feed(), NOW), []);
  assert.throws(() => readCarris(feed(bus()).subarray(0, 60), NOW));
  assert.throws(() => readCarris(new Uint8Array(Buffer.from('<!DOCTYPE html><html>')), NOW));
  assert.throws(() => readCarris(new Uint8Array(), NOW));
});

const cm = o => ({ id: '[LA77N]540', lat: 38.75, lon: -9.2, bearing: 203, line_id: '1706', pattern_id: '[0YAF4][LA77N]1706_0_2', license_plate: 'AA-00-AA', timestamp: (NOW - 20) * 1000, ...o });
test('Carris Metropolitana: milliseconds become seconds, and the timetable is taken off the names', () => {
  assert.deepEqual(readCM([cm(), cm({ id: '[LA77N]7', stop_id: '060363' })], NOW), [['540', -9.2, 38.75, '1706_0_2', NOW - 20, ''], ['7', -9.2, 38.75, '1706_0_2', NOW - 20, '060363']]);
  assert.deepEqual(readCM([cm({ lat: 38.868, lon: -9.354 }), cm({ timestamp: (NOW - OLD) * 1000 }), cm({ pattern_id: null }), cm({ lat: null }), cm({ timestamp: null })], NOW), []);
  assert.throws(() => readCM({ message: 'error' }, NOW));
  assert.equal(bare('1706_0_2'), '1706_0_2');
});

const stop = o => ({ line_id: '[LA77N]1706', pattern_id: '[LA77N]1706_0_1', headsign: 'Casal Mira', scheduled_arrival_unix: NOW + 600, estimated_arrival_unix: null, observed_arrival_unix: null, ...o });
test('arrivals: an estimate is live, without one it is the timetable', () => {
  const list = [stop(), stop({ scheduled_arrival_unix: NOW + 120, estimated_arrival_unix: NOW + 240 }), stop({ scheduled_arrival_unix: NOW - 300, estimated_arrival_unix: NOW + 30 })];
  assert.deepEqual(readArrivals(list, ['1706_0_1'], NOW), [['1706', 'Casal Mira', NOW + 30, true], ['1706', 'Casal Mira', NOW + 240, true], ['1706', 'Casal Mira', NOW + 600, false]]);
});
test('arrivals: not the ones that passed, end here, come much later or are listed twice', () => {
  const list = [stop({ observed_arrival_unix: NOW - 5 }), stop({ scheduled_arrival_unix: NOW - 60 }), stop({ pattern_id: '[LA77N]1706_2_2' }), stop({ scheduled_arrival_unix: NOW + 9000 }), stop(), stop()];
  assert.equal(readArrivals(list, ['1706_0_1'], NOW).length, 1);
  assert.throws(() => readArrivals({ message: 'x' }, [], NOW));
});

test('Gira: bikes and free docks by station number, and which are out of use', () => {
  const of = (Name, bikes, free, docks, ServiceStatus) => ({ document: { fields: { Name: { stringValue: Name }, Location: { geoPointValue: { latitude: 38.7140007019043, longitude: -9.19324016571045 } }, AvailableBikes: { integerValue: String(bikes) }, FreeDocks: { integerValue: String(free) }, DockLimit: { integerValue: String(docks) }, ServiceStatus: ServiceStatus ? { stringValue: ServiceStatus } : { nullValue: null } } }, readTime: 'x' });
  const got = readDocks([of('315 - Rua Passos Manuel/ Jardim Constantino', 1, 19, 20, 'AVAILABLE'), of('253 - FMV', 0, 0, 32, 'UNAVAILABLE_BY_OPERATOR'), of('999 - Oficina', 0, 0, 0), of('no number', 1, 1, 2, 'AVAILABLE'), { readTime: 'x' }], 1000);
  assert.deepEqual(got, { 315: [1, 19, null, 1000, 0, 'Rua Passos Manuel / Jardim Constantino', -9.19324, 38.714, 20], 253: [0, 0, null, 1000, 1, 'FMV', -9.19324, 38.714, 32] });
  assert.throws(() => readDocks({ error: {} }, 1000)); assert.throws(() => readDocks([{ readTime: 'x' }], 1000));
});

test('notices of Carris Metropolitana: only near the metro and only for about now, with the lines apart from the title', () => {
  const near = new Set(['1510', '3703']), text = t => ({ translation: [{ language: 'pt', text: t }] });
  const note = (title, lines, start, end) => ({ header_text: text(title), description_text: text(' Porque sim. '), effect: 'DETOUR', active_period: [{ start, end }], informed_entity: lines.map(l => ({ agency_id: 'LA77N', route_id: `[LA77N]${l}_0` })) });
  assert.deepEqual(readNotices([note('Sintra | 1510 e 1512: Desvio de percurso Queluz', ['1512', '1510', '1510'], NOW - 50, NOW + 50), note('Lisboa | 3703: Atrasos', ['3703'], NOW + 3600, NOW + 7200),
    note('Longe', ['4404'], NOW - 50, NOW + 50), note('Acabou', ['1510'], NOW - 50, NOW - 1), note('Daqui a uma semana', ['1510'], NOW + 604800, NOW + 700000)], near, NOW),
  [['Atrasos', ['3703'], 'detour', NOW + 3600, NOW + 7200, 'Porque sim.'], ['Desvio de percurso Queluz', ['1510', '1512'], 'detour', NOW - 50, NOW + 50, 'Porque sim.']]);
  assert.equal(headline('Vila Franca de Xira | Linhas 2328, 2335 e 2793 : Condicionamento | Av. Dom Vicente '), 'Condicionamento · Av. Dom Vicente');
  assert.equal(headline('1528 | Alteração de Horário'), 'Alteração de Horário');
  assert.throws(() => readNotices({ message: 'error' }, near, NOW));
});
