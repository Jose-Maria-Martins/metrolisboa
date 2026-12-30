import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { config, script } from '../src/config.js';

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { default: worker } = await import('../src/worker.js');
const file = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');

test('without variables it is Metropolitano, with everything else off', () => {
  for (const env of [undefined, {}, { SITE_NAME: ' ', HYPE: '', MUSIC: 'false', NOTIFICATIONS: '0', GIRA_KEY: ' ' }]) assert.deepEqual(config(env), { name: 'Metropolitano', hype: false, music: false, push: false, gira: false });
  assert.deepEqual(config({ SITE_NAME: 'Transportes', HYPE: 'true', MUSIC: '1', NOTIFICATIONS: 'on', GIRA_KEY: 'k' }), { name: 'Transportes', hype: true, music: true, push: true, gira: true });
});
test('the page gets them as a script, without any key and without a way out of it', async () => {
  const r = await worker.fetch(new Request('https://mapa.example/api/config'), { GIRA_KEY: 'secret', SITE_NAME: '</script>' }), text = await r.text();
  assert.match(r.headers.get('Content-Type'), /javascript/); assert.equal(r.headers.get('Cache-Control'), 'no-store');
  assert.doesNotMatch(text, /secret|<\/script/);
  const window = {}; new Function('window', text)(window);
  assert.deepEqual(window.CONFIG, { name: '</script>', hype: false, music: false, push: false, gira: true });
  assert.equal(script({}), script());
});
test('/api/hype is only there when it is on', async () => {
  const env = more => ({ ...more, LIVE: { idFromName: x => x, get: () => ({ hype: async () => 7 }) } }), ask = e => worker.fetch(new Request('https://mapa.example/api/hype'), e);
  assert.equal((await ask(env({}))).status, 404);
  assert.deepEqual(await (await ask(env({ HYPE: 'true' }))).json(), { hype: 7 });
});
test('/api/push is only there when it is on', async () => {
  const env = more => ({ ...more, LIVE: { idFromName: x => x, get: () => ({ pushKey: async () => 'k' }) } }), ask = e => worker.fetch(new Request('https://mapa.example/api/push'), e);
  assert.equal((await ask(env({}))).status, 404);
  assert.deepEqual(await (await ask(env({ NOTIFICATIONS: 'true' }))).json(), { key: 'k' });
});
test('the drawing of the name is the one in the page, and a letter that is not drawn gives none', () => {
  const window = {}; new Function('window', file('public/wordmark.js'))(window);
  assert.ok(file('public/index.html').includes(window.Wordmark('Metropolitano')));
  assert.ok(window.Wordmark('Transportes'));
  assert.equal(window.Wordmark('Metro 2'), '');
});
