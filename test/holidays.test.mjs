import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readHolidays, askHolidays } from '../src/holidays.js';

const SHIM = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, ctx, next) => name === 'cloudflare:workers' ? { url: SHIM, shortCircuit: true } : next(name, ctx) });
const { Live } = await import('../src/worker.js');

const day = (date, scope = 'national') => ({ date, scope, name: 'x' });
const YEARS = {
  2026: [day('2026-12-08'), day('2026-12-25')],
  2027: [day('2027-01-01'), day('2027-02-09', 'optional'), day('2027-03-26'), day('2027-06-10'), day('2027-06-13', 'municipal')]
};
// a made-up calendas.pt: nothing here calls the real one
async function withApi(answer, run) {
  const real = globalThis.fetch, error = console.error, asked = [];
  console.error = () => {};
  globalThis.fetch = async (url, o) => { const u = new URL(url); asked.push({ year: u.searchParams.get('year'), url: u.href, auth: o.headers.Authorization }); return answer(u.searchParams.get('year')); };
  try { return await run(asked); } finally { globalThis.fetch = real; console.error = error; }
}
const good = year => Response.json({ data: { holidays: YEARS[year] }, warnings: [] });

test('only national holidays count', () => {
  assert.deepEqual(readHolidays({ data: { holidays: YEARS[2027] } }), ['2027-01-01', '2027-03-26', '2027-06-10']);
  assert.throws(() => readHolidays({ error: { code: 'x' } }));
});

test('asks for the next year when it is near, never for the last, and keeps the key out of the address', () => withApi(good, async asked => {
  assert.deepEqual(await askHolidays('cal_x', '2026-12-29'), ['20270101']);
  assert.deepEqual(asked.map(a => a.year), ['2026', '2027']);
  assert.ok(asked.every(a => a.auth === 'Bearer cal_x' && !a.url.includes('cal_x')));
  asked.length = 0;
  assert.deepEqual(await askHolidays('cal_x', '2027-01-02'), ['20270101']); // yesterday: its last trains run after midnight
  assert.deepEqual(asked.map(a => a.year), ['2027']);
  assert.deepEqual(await askHolidays('cal_x', '2027-01-03'), []);
}));

const make = key => {
  const kept = new Map();
  return new Live({ waitUntil() {}, storage: { get: async k => kept.get(k), put: async (k, v) => void kept.set(k, v) } }, { CALENDAS_API_KEY: key });
};

test('one round for everyone, and none without a key', () => withApi(good, async asked => {
  const live = make('cal_x');
  await Promise.all([live.holidays(), live.holidays(), live.holidays()]);
  await live.holidays();
  assert.ok(asked.length >= 1 && asked.length <= 2);
  asked.length = 0;
  assert.deepEqual(await make('').holidays(), []);
  assert.equal(asked.length, 0);
}));

test('when it fails, the answer is empty and it is not asked again at once', () => withApi(() => new Response('', { status: 429 }), async asked => {
  const live = make('cal_x');
  assert.deepEqual(await live.holidays(), []);
  const n = asked.length;
  assert.deepEqual(await live.holidays(), []);
  assert.equal(asked.length, n);
}));
