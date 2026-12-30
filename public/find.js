// The search of everything but the metro: the routes, the stops and the Gira stations that match what was typed. It only looks:
// around.js gives it the lists and draws what it finds.
window.Find = (() => {
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // the timetables write Pç., Av. and Estr., people write praça, avenida and estrada, and both have to find the same stop
  const LONG = { pc: 'praca', pca: 'praca', av: 'avenida', r: 'rua', estr: 'estrada', en: 'estrada nacional', qta: 'quinta', cc: 'calcada', esc: 'escola', lg: 'largo', lgo: 'largo', sta: 'santa', sto: 'santo', prof: 'professor', hosp: 'hospital', az: 'azinhaga', dr: 'doutor', inf: 'infante', rot: 'rotunda', tv: 'travessa', trav: 'travessa', mq: 'marques', pq: 'parque', al: 'alameda', gen: 'general', eng: 'engenheiro', b: 'bairro', s: 'sao', univ: 'universidade', alm: 'almirante', cons: 'conselheiro', inst: 'instituto', ten: 'tenente', pe: 'padre' };
  const SMALL = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'a', 'o', 'the', 'of']);
  const split = s => plain(s).split(/[^a-z0-9]+/).filter(Boolean);
  const words = s => split(s).filter(w => !SMALL.has(w)).flatMap(w => [w, ...(LONG[w] || '').split(' ')]).filter(Boolean);
  // what was typed: its words, without the small ones unless there is nothing else
  function ask(typed) {
    const all = split(typed), big = all.filter(w => !SMALL.has(w));
    return { words: big.length ? big : all, whole: all.join('') };
  }
  // how well a name answers: 0 the very name, 1 it starts like that, 2 all the words are there, or null
  function rank(own, q) {
    if (!q.words.length || !q.words.every(w => own.words.some(x => x.startsWith(w)))) return own.whole.startsWith(q.whole) && q.whole ? 1 : null;
    return own.whole === q.whole ? 0 : own.words[0].startsWith(q.words[0]) ? 1 : 2;
  }
  const known = name => ({ words: words(name), whole: split(name).join('') });
  const natural = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0); // 28E before 750, and 750 before 2801
  const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * 110540);

  // the routes of a network: { line, heads: [[where it goes, its ways], ...] }, the usual ways first. ways: { id: [line, where it goes] },
  // where the id ends in the variant and the direction: 106_0/1, 1510_0_2
  function routes(ways) {
    const all = new Map(), usual = id => +id.split(/[_/]/).at(-2) || 0;
    for (const id of Object.keys(ways).sort((a, b) => usual(a) - usual(b) || (a < b ? -1 : 1))) {
      const [line, head] = ways[id]; if (!line) continue;
      const r = all.get(line) || { line, heads: [] }, h = r.heads.find(x => x[0] === head); all.set(line, r);
      if (h) h[1].push(id); else r.heads.push([head, [id]]);
    }
    return [...all.values()];
  }
  // the two sides of a street are one stop here: { name, lines, stop }, where stop is the one with the most lines. stops: [[id, name, lon, lat, 'line line'], ...]
  const NEAR = 600;
  function places(stops) {
    const all = new Map();
    for (const s of stops) {
      const key = split(s[1]).join(' '), lines = (s[4] || '').split(' ').filter(Boolean), same = all.get(key) || []; all.set(key, same);
      const p = same.find(p => metres([p.stop[2], p.stop[3]], [s[2], s[3]]) < NEAR);
      if (!p) { same.push({ name: s[1], stop: s, most: lines.length, lines: new Set(lines), own: known(s[1]) }); continue; }
      for (const l of lines) p.lines.add(l);
      if (lines.length > p.most) { p.stop = s; p.most = lines.length; }
    }
    return [...all.values()].flat().map(p => ({ ...p, lines: [...p.lines].sort(natural) }));
  }

  const KINDS = new Set(['autocarro', 'autocarros', 'bus', 'buses', 'eletrico', 'eletricos', 'tram', 'trams', 'carreira', 'linha', 'route', 'line', 'carris', 'metropolitana']);
  // "28", "28e", "elétrico 28" or "750 algés". list: what routes() gives
  function findRoutes(list, typed) {
    const all = ask(typed).words, q = all.length > 1 ? all.filter((w, i) => !(KINDS.has(w) && all.slice(0, i).every(x => KINDS.has(x)))) : all;
    if (!q.length) return [];
    const [number, ...rest] = q;
    return list.filter(r => { const own = split(r.line).join(''); return (own.startsWith(number) && rest.every(w => r.heads.some(h => words(h[0]).some(x => x.startsWith(w))))) || own === q.join(''); })
      .sort((a, b) => natural(a.line, b.line));
  }
  function findPlaces(list, typed) {
    const q = ask(typed);
    return list.map(p => [rank(p.own, q), p]).filter(x => x[0] !== null)
      .sort((a, b) => a[0] - b[0] || b[1].lines.length - a[1].lines.length || a[1].name.localeCompare(b[1].name, 'pt')).map(x => x[1]);
  }
  // Gira: by name, or by the number on the station. list: [[id, name, ...], ...]
  function findDocks(list, typed) {
    const q = ask(typed);
    return list.map(s => [s[0] === q.whole ? 0 : rank(known(s[1]), q), s]).filter(x => x[0] !== null).sort((a, b) => a[0] - b[0] || a[1][1].localeCompare(b[1][1], 'pt')).map(x => x[1]);
  }
  // the networks themselves. names: { carris: ['Carris', 'autocarros'...], ... }; at least two letters, or one would bring them all
  function findNets(names, typed) {
    const { words: q, whole } = ask(typed);
    return whole.length < 2 ? [] : Object.keys(names).filter(k => names[k].some(n => rank(known(n), { words: q, whole }) !== null));
  }
  return { routes, places, findRoutes, findPlaces, findDocks, findNets };
})();
