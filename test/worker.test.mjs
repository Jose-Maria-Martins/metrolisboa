import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { Live } = await import('../src/worker.js');

// a made-up Metro: `says` is what each address answers in "resposta". Nothing here calls the real one
async function ask(says) {
  const real = globalThis.fetch, error = console.error, errors = [];
  console.error = (...a) => errors.push(a.join(' '));
  globalThis.fetch = async url => Response.json(String(url).endsWith('/token') ? { access_token: 'x', expires_in: 3600 } : { resposta: says[String(url).split('/1.0.1/')[1]] });
  try {
    const live = new Live({ waitUntil() {} }, { METRO_CONSUMER_KEY: 'k', METRO_CONSUMER_SECRET: 's' });
    return { data: await live.get(), errors };
  } finally { globalThis.fetch = real; console.error = error; }
}
const OK = { azul: ' Ok', amarela: ' Ok', verde: ' Ok', vermelha: ' Ok' }, NIGHT = 'Circulação encerrada';
const SHUT = { A: 'Serviço encerrado', B: 'Serviço encerrado', C: 'Serviço encerrado', D: 'Serviço encerrado' };

test('at night Metro answers with a sentence instead of a list: no trains, and every line closed', async () => {
  for (const lines of [OK, NIGHT, { azul: 'Serviço encerrado', amarela: 'Serviço encerrado', verde: 'Serviço encerrado', vermelha: 'Serviço encerrado' }]) {
    const { data, errors } = await ask({ 'tempoEspera/Estacao/todos': NIGHT, 'estadoLinha/todos': lines });
    assert.deepEqual(errors, []);
    assert.deepEqual(data?.trains, []);
    assert.deepEqual(data.lines, SHUT);
  }
});

test('a notice stays when the metro closes', async () => {
  const { data } = await ask({ 'tempoEspera/Estacao/todos': NIGHT, 'estadoLinha/todos': { ...OK, verde: 'Circulação interrompida' } });
  assert.deepEqual(data?.lines, { ...SHUT, C: 'Circulação interrompida' });
});

test('any other sentence is still a failure', async () => {
  const { data, errors } = await ask({ 'tempoEspera/Estacao/todos': 'Erro interno', 'estadoLinha/todos': OK });
  assert.equal(data, null);
  assert.match(errors[0], /Erro interno/);
});

test('while it runs, the lines are what Metro says', async () => {
  const { data } = await ask({ 'tempoEspera/Estacao/todos': [], 'estadoLinha/todos': OK });
  assert.deepEqual(data.lines, { A: '', B: '', C: '', D: '' });
});
