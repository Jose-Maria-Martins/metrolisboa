// The way from one station to another: which lines, where to change and which way to go. Used by the page and by src/push.js.
(typeof window === 'undefined' ? globalThis : window).Routes = (() => {
  const CHANGE = 6; // changing lines costs about as much as this many stops

  // order: { A: ['SP', 'TP', ...], ... }, each line from one end to the other. Returns [{ line, from, to, dir }, ...] or null
  function find(order, from, to) {
    let best = null, cost = Infinity;
    const go = (at, legs, sum, used) => {
      if (sum >= cost) return;
      for (const [line, o] of Object.entries(order)) {
        const i = o.indexOf(at);
        if (i < 0 || used.includes(line)) continue;
        o.forEach((id, j) => {
          if (j === i) return;
          const all = [...legs, { line, from: at, to: id, dir: Math.sign(j - i) }], s = sum + Math.abs(j - i);
          if (id === to) { if (s < cost) { best = all; cost = s; } }
          else if (all.length < 4 && Object.values(order).some(x => x !== o && x.includes(id))) go(id, all, s + CHANGE, [...used, line]);
        });
      }
    };
    if (from !== to) go(from, [], 0, []);
    return best;
  }
  return { find };
})();
