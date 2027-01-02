import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const window = {};
new Function('window', readFileSync(new URL('../public/alerts.js', import.meta.url), 'utf8'))(window);
new Function('window', readFileSync(new URL('../public/data.js', import.meta.url), 'utf8'))(window);
const M = window.METRO, name = Object.fromEntries(M.stations.map(s => [s.id, s.name]));
const of = l => Object.entries(M.lines[l].m).sort((a, b) => a[1] - b[1]).map(([id]) => [id, name[id]]);
const read = (t, l = 'C') => window.Notices.read(t, of(l));

test('reads the kind and the cause of a notice', () => {
  assert.deepEqual(read('Devido a avaria na sinalização, a circulação encontra-se com perturbações. O tempo de espera pode ser superior ao normal. Pedimos desculpa pelo incómodo'), { kind: 'delays', cause: 'signal', between: null });
  assert.deepEqual(read('Devido a causa alheia ao Metro, a circulação está interrompida desde as 08:15. Esperamos retomar a circulação dentro de instantes'), { kind: 'halted', cause: 'outside', between: null });
  assert.equal(read('existem perturbações na circulação. O tempo de espera pode ser superior ao normal.').kind, 'delays');
  assert.equal(read('Serviço encerrado').kind, 'closed');
  assert.equal(read('Serviço especial de passagem de ano').kind, 'special');
  assert.equal(read('Uma frase que nunca vimos').kind, 'notice');
});

test('finds the closed stretch, in the order of the line', () => {
  const t = (a, b) => `Devido a incidente com passageiro está interrompida a circulação na linha entre as estações ${a} e ${b}. Não é possível prever a duração da interrupção`;
  assert.deepEqual(read(t('Alvalade', 'Anjos')), { kind: 'halted', cause: 'passenger', between: ['AN', 'AL'] });
  assert.deepEqual(read(t('Baixa-Chiado', 'Martim Moniz')).between, ['BC', 'MM']);
  assert.equal(read(t('Anjos', 'Odivelas')).between, null); // not on this line
});

test('joins lines with the same notice, the worst first', () => {
  const l = window.Notices.list({ A: 'Serviço especial', B: 'existem perturbações na circulação', C: '', D: 'existem perturbações na circulação' }, of);
  assert.deepEqual(l.map(n => [n.kind, n.lines.join('')]), [['delays', 'BD'], ['special', 'A']]);
});
