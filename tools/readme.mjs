// Draws the two charts at the end of README.md from the history in Git, in light and dark: docs/readme/activity-*.svg and
// person-<place>-*.svg. Nothing is asked of any website. Run after a round of commits: node tools/readme.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = 'docs/readme/', DAY = 864e5, FEWEST = 14, MOST = 30; // days in the chart
const LOGINS = { 'José Maria Martins': 'Jose-Maria-Martins', Rodaviva: 'Rodaviva29' }; // name in the commits: name on GitHub
const NAMES = { 'Jose-Maria-Martins': 'José Maria Martins', Rodaviva29: 'João Chung' };
const THEMES = {
  light: { card: '#f6f7f8', edge: '#dfe2e6', ink: '#14181e', soft: '#5f6975', bar: '#3a424d', none: '#dfe2e6' },
  dark: { card: '#1b1d23', edge: '#30343c', ink: '#f2f4f7', soft: '#98a1ae', bar: '#c3cad4', none: '#30343c' }
};
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const dayName = at => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

const log = execFileSync('git', ['log', '--no-merges', '--date=short', '--format=%ad%x09%an'], { encoding: 'utf8' }).trim().split('\n').map(l => l.split('\t')).filter(([, name]) => !name.endsWith('[bot]')); // the weekly timetables aren't anybody's work
const perDay = {}, perPerson = {};
for (const [date, name] of log) { perDay[date] = (perDay[date] || 0) + 1; const who = LOGINS[name] || name; perPerson[who] = (perPerson[who] || 0) + 1; }
const dates = Object.keys(perDay).sort(), end = Date.parse(dates.at(-1)), age = (end - Date.parse(dates[0])) / DAY + 1, shown = Math.min(MOST, Math.max(FEWEST, age));
const days = Array.from({ length: shown }, (_, i) => { const at = end - (shown - 1 - i) * DAY; return { at, n: perDay[new Date(at).toISOString().slice(0, 10)] || 0 }; });

const page = (w, h, c, title, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif"><title>${esc(title)}</title><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="16" fill="${c.card}" stroke="${c.edge}"/>${body}</svg>\n`;

function activity(c) {
  const w = 880, h = 250, left = 268, right = w - 32, base = 196, tall = 132, step = (right - left) / days.length, wide = Math.min(34, step * 0.62), top = Math.max(1, ...days.map(d => d.n));
  const facts = [[log.length, log.length === 1 ? 'commit' : 'commits'], [dates.length, dates.length === 1 ? 'day with changes' : 'days with changes']];
  let s = facts.map(([n, what], i) => `<text x="32" y="${76 + i * 76}" font-size="40" font-weight="600" letter-spacing="-1" fill="${c.ink}">${n}</text><text x="32" y="${98 + i * 76}" font-size="14" fill="${c.soft}">${what}</text>`).join('');
  s += `<text x="32" y="222" font-size="13" fill="${c.soft}">Last change ${dayName(end)}</text>`;
  const every = Math.ceil(days.length / 7);
  days.forEach((d, i) => {
    const x = left + step * (i + 0.5), high = d.n ? Math.max(8, d.n / top * tall) : 4;
    s += `<rect x="${(x - wide / 2).toFixed(1)}" y="${(base - high).toFixed(1)}" width="${wide.toFixed(1)}" height="${high.toFixed(1)}" rx="${d.n ? 5 : 2}" fill="${d.n ? c.bar : c.none}"/>`;
    if (d.n) s += `<text x="${x.toFixed(1)}" y="${(base - high - 8).toFixed(1)}" font-size="12" font-weight="600" text-anchor="middle" fill="${c.ink}">${d.n}</text>`;
    if ((days.length - 1 - i) % every === 0) s += `<text x="${x.toFixed(1)}" y="222" font-size="12" text-anchor="middle" fill="${c.soft}">${dayName(d.at)}</text>`;
  });
  return page(w, h, c, `${many(log.length, 'commit')} on ${many(dates.length, 'day')}, the last on ${dayName(end)}`, s);
}

function person(c, who, n, place) {
  const w = 432, h = 112, share = n / log.length; let face = '';
  try { face = `<clipPath id="r"><circle cx="56" cy="56" r="28"/></clipPath><image x="28" y="28" width="56" height="56" clip-path="url(#r)" href="data:image/jpeg;base64,${readFileSync(`public/people/${who.toLowerCase()}.jpg`).toString('base64')}"/>`; } catch { face = `<circle cx="56" cy="56" r="28" fill="${c.none}"/>`; }
  return page(w, h, c, `${place}. ${NAMES[who] || who}, ${many(n, 'commit')}`, `${face}<text x="104" y="46" font-size="17" font-weight="600" fill="${c.ink}">${esc(NAMES[who] || who)}</text><text x="104" y="67" font-size="13" fill="${c.soft}">${many(n, 'commit')}</text><text x="${w - 28}" y="46" font-size="15" font-weight="600" text-anchor="end" fill="${c.soft}">#${place}</text><rect x="104" y="80" width="${w - 132}" height="6" rx="3" fill="${c.none}"/><rect x="104" y="80" width="${((w - 132) * share).toFixed(1)}" height="6" rx="3" fill="${c.bar}"/>`);
}

const people = Object.entries(perPerson).sort((a, b) => b[1] - a[1]);
for (const [theme, c] of Object.entries(THEMES)) {
  writeFileSync(`${OUT}activity-${theme}.svg`, activity(c));
  people.slice(0, 4).forEach(([who, n], i) => writeFileSync(`${OUT}person-${i + 1}-${theme}.svg`, person(c, who, n, i + 1)));
}
console.log(`${log.length} commits, ${dates.length} days; ${people.map(([who, n], i) => `${i + 1}. ${who} ${n}`).join(', ')}. README.md links each card by hand: check it if the order changed.`);
