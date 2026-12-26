import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toPortuguese } from '../tools/pt.mjs';

const read = f => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
test('pt.html matches index.html: run node tools/pt.mjs', () => {
  assert.ok(read('pt.html') === toPortuguese(read('index.html')));
});
