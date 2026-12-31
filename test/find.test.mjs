import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
globalThis.window = {}; (0, eval)(read('find.js'));
const { routes, places, findRoutes, findPlaces, findDocks, findNets } = globalThis.window.Find;

// the real lists, as the page gets them
const map = JSON.parse(read('around/map.json')), docks = JSON.parse(read('around/gira.json')).stations;
const lines = Object.values(map).flatMap(n => routes(n.ways)), stops = Object.values(map).flatMap(n => places(n.stops));
const NAMES = { gira: ['Gira', 'bicicletas'], carris: ['Carris', 'autocarros'], cm: ['Carris Metropolitana', 'autocarros'] };
const line = typed => findRoutes(lines, typed).map(r => r.line), stop = typed => findPlaces(stops, typed).map(p => p.name);

test('finds every route by its number, and by the start of it', () => {
  for (const n of ['750', '15E', '28E', '1510']) assert.deepEqual(line(n), [n]);
  assert.equal(line('28')[0], '28E');
  assert.deepEqual(line('28e'), ['28E']);
  assert.ok(!line('28').includes('728'));
  for (const r of lines) assert.ok(line(r.line).includes(r.line), r.line);
});
test('a route by what people call it, or with where it goes', () => {
  for (const t of ['elétrico 28E', 'carris 28e', 'tram 28E', 'linha 28E', '28E prazeres']) assert.deepEqual(line(t), ['28E'], t);
  assert.deepEqual(line('28E oriente'), []);
  assert.deepEqual(line('carris'), []);
});
test('places with stops but no metro, with and without accents', () => {
  assert.equal(stop('Belém')[0], 'Belém');
  assert.deepEqual(stop('belem'), stop('Belém'));
  assert.equal(stop('Graça')[0], 'Graça');
  assert.deepEqual(stop('zzzz'), []);
});
test('short words of the timetable are found by the whole ones', () => {
  assert.deepEqual(stop('praça do comércio'), ['Pç. Comércio']);
  assert.ok(stop('hospital santa maria').includes('Hosp. Sta. Maria'));
  assert.ok(stop('avenida da liberdade').includes('Av. Liberdade'));
});
test('the two sides of a street are one stop, and the same name far away is another', () => {
  const l = places([['1', 'Igreja', -9.15, 38.7, '750'], ['2', 'Igreja', -9.1502, 38.7001, '28E 750'], ['3', 'Igreja', -9.3, 38.8, '1510']]);
  assert.deepEqual(l.map(p => [p.stop[0], p.lines]), [['2', ['28E', '750']], ['3', ['1510']]]);
});
test('the usual way of a route comes first', () => {
  assert.deepEqual(routes({ '1_4/0': ['9', 'Short'], '1_0/1': ['9', 'Back'], '1_0/0': ['9', 'There'], '1_2/0': ['9', 'There'] }), [{ line: '9', heads: [['There', ['1_0/0', '1_2/0']], ['Back', ['1_0/1']], ['Short', ['1_4/0']]] }]);
});
test('Gira by the name of a station or its number', () => {
  assert.equal(findDocks(docks, '105')[0][0], '105');
  assert.ok(findDocks(docks, 'vasco da gama').some(s => s[1] === 'CC Vasco da Gama'));
});
test('the networks by name, from two letters on', () => {
  assert.deepEqual(findNets(NAMES, 'carris'), ['carris', 'cm']);
  assert.deepEqual(findNets(NAMES, 'Gira'), ['gira']);
  assert.deepEqual(findNets(NAMES, 'c'), []);
  assert.deepEqual(findNets(NAMES, ''), []);
});
