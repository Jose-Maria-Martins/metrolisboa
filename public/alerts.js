// Reads Metro's notices: one Portuguese sentence per line, always built from the same few parts.
// The wording was catalogued by disturbancesmlx (github.com/underlx/disturbancesmlx, types/status.go).
(typeof window === 'undefined' ? globalThis : window).Notices = (() => { // also read by src/push.js
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tight = s => plain(s).replace(/[^a-z0-9]/g, '');
  // the first match wins, so the worst comes first
  const KINDS = [['halted', /interromp|suspens|sem circulacao/], ['closed', /^servico encerrado/], ['special', /servico especial/], ['delays', /perturba|superior(es)? ao normal|demora|atraso|condiciona/]];
  const CAUSES = [['signal', /sinalizacao/], ['train', /avaria (de|do|no|num) comboio/], ['power', /energia/], ['outside', /alheia/], ['passenger', /passageiro/], ['station', /anomalia na estacao/]];
  const first = (list, s) => list.find(([, re]) => re.test(s))?.[0] || '';

  // stations: [[id, name], ...] of the line, in order. between: the two ends of a closed stretch, in that same order
  function read(text, stations) {
    const s = plain(text).trim(), kind = first(KINDS, s) || 'notice', from = s.indexOf('entre ');
    let between = null;
    if (from >= 0) {
      const part = tight(s.slice(from, from + 90));
      const named = stations.map(([id, name], i) => [part.indexOf(tight(name)), i, id]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0]).slice(0, 2);
      if (named.length === 2) between = named.sort((a, b) => a[1] - b[1]).map(x => x[2]);
    }
    return { kind, cause: first(CAUSES, s), between };
  }

  // lines: { A: '' or text, ... }. The same sentence on several lines is one notice
  function list(lines, stationsOf) {
    const out = [];
    for (const [l, text] of Object.entries(lines)) {
      if (!text) continue;
      const same = out.find(n => n.text === text);
      if (same) same.lines.push(l); else out.push({ text, lines: [l], ...read(text, stationsOf(l)) });
    }
    const rank = n => ['halted', 'delays', 'notice', 'special', 'closed'].indexOf(n.kind);
    return out.sort((a, b) => rank(a) - rank(b));
  }
  return { read, list };
})();
