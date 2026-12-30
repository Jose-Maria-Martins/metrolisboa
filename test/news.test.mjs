import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

globalThis.window = globalThis;
await import('../public/news.js');
const { PARTS, DAY } = globalThis.News;
const app = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'); // Git gives Windows its own line ends
// the two `news: { ... },` in TXT: English first
// and what they say depends on what the site has
const read = CONFIG => [...app.matchAll(/^    news: (\{\n[\s\S]*?\n    \}),$/gm)].map(m => Function('CONFIG', `return ${m[1]}`)(CONFIG));

test("what's new says the same in both languages, part by part", () => { for (const texts of [read({}), read({ gira: true }), read({ push: true }), read({ gira: true, push: true })]) {
  assert.equal(texts.length, 2);
  const [en, pt] = texts;
  assert.deepEqual(Object.keys(en), Object.keys(pt));
  for (const t of texts) assert.equal(t.parts.length, PARTS.length);
  assert.ok(texts.every(w => w.thanks && w.site && w.role));
  en.parts.forEach(([, first, rest, button], i) => {
    const [title, ...other] = pt.parts[i];
    assert.equal(!button, !other[2], title);
    for (const s of [first, rest, other[0], other[1]]) assert.match(s, /[.!]$/, title); // whole sentences
    assert.equal(rest.split('. ').length, other[1].split('. ').length, title);
  });
} });

test("what's new has a real date", () => {
  assert.equal(new Date(DAY).toISOString().slice(0, 10), DAY);
});

test("what's new has all its pictures", () => {
  for (const [k, , n] of PARTS) for (const f of n > 2 ? ['pt', 'en'].flatMap(l => [`${k}-${l}-light`, `${k}-${l}-dark`]) : n > 1 ? [`${k}-light`, `${k}-dark`] : n ? [k] : []) assert.ok(existsSync(new URL(`../public/news/${f}.webp`, import.meta.url)), f);
});
