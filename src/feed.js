// Turns Metro de Lisboa's arrival boards (one row per platform, next 3 trains each) into one list of upcoming stops per train.

// stations in the order of data.js: direction 1 runs left to right
const LINES = {
  A: 'SP TP BC RE AV MP PA SS PE JZ LA AH CM CA PO AF AS RB',
  B: 'RA MP PI SA CP EC CU CG QC LU AX SR OD',
  C: 'CS BC RO MM IN AN AR AM AE RM AL CG TE',
  D: 'SS SA AM OL BV CH OS CR OR MO EN AP',
};
export const ORDER = Object.fromEntries(Object.entries(LINES).map(([l, s]) => [l, s.split(' ')]));
// Metro's destination codes (infoDestinos) -> station ids
const DEST = {
  33: 'RB', 34: 'AS', 35: 'PO', 36: 'CM', 37: 'LA', 38: 'SS', 39: 'AV', 40: 'BC', 41: 'TP', 42: 'SP', 43: 'OD', 44: 'LU',
  45: 'CG', 46: 'CP', 48: 'RA', 50: 'TE', 51: 'AL', 52: 'AM', 53: 'MM', 54: 'CS', 56: 'BV', 57: 'CH', 59: 'MO', 60: 'AP'
};
const STALE = 120; // seconds: platforms that stopped updating are ignored
const MOST = 200; // trains in one answer, far more than Metro has: a broken one can't fill the memory

const wall = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function lisbonOffset(ms) {
  const p = Object.fromEntries(wall.formatToParts(ms).map(x => [x.type, +x.value]));
  return Math.round(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) / 1000 - ms / 1000);
}

// the day and minute it is in Lisbon: { date: '2026-12-31', wd: '4' (0 is Sunday), min: minutes since midnight }
export function lisbon(ms) {
  const d = new Date(ms + lisbonOffset(ms) * 1000);
  return { date: d.toISOString().slice(0, 10), wd: String(d.getUTCDay()), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

// rows: tempoEspera "resposta"; memory: Map kept between polls, so we know the stop each train last left
// returns [{ id, line, s: [[stop, arrival (unix s), direction, destination], ...], p: [stop, arrival, direction] | null }]
export function readTrains(rows, ms, memory) {
  const now = ms / 1000, off = lisbonOffset(ms), by = new Map();
  for (const r of rows) {
    if (!r) continue;
    const h = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/.exec(r.hora), dest = DEST[r.destino];
    if (!h || !dest) continue;
    const at = Date.UTC(h[1], h[2] - 1, h[3], h[4], h[5], h[6]) / 1000 - off;
    if (Math.abs(now - at) > STALE) continue;
    for (const [id, wait] of [[r.comboio, r.tempoChegada1], [r.comboio2, r.tempoChegada2], [r.comboio3, r.tempoChegada3]]) {
      const line = /^\d+([ABCD])$/.exec(id)?.[1], sec = wait === '' || wait === null ? NaN : Number(wait);
      if (!line || !(sec >= 0)) continue;
      const o = ORDER[line], i = o.indexOf(r.stop_id), j = o.indexOf(dest);
      if (i < 0 || j < 0) continue;
      const dir = Math.sign(j - i) || (i === 0 ? -1 : 1); // a train arriving at its terminus is still heading outwards
      if (!by.has(id) && by.size >= MOST) continue;
      if (!by.has(id)) by.set(id, { id, line, s: [], p: null });
      by.get(id).s.push([r.stop_id, Math.round(at + sec), dir, dest]);
    }
  }
  const same = (a, b) => a[0] === b[0] && a[2] === b[2];
  for (const t of by.values()) {
    t.s.sort((a, b) => a[1] - b[1]);
    t.s = t.s.filter((e, k) => t.s.findIndex(x => same(x, e)) === k); // both platforms of a terminus list the same train
    const old = memory.get(t.id);
    if (old) {
      const k = old.s.findIndex(e => same(e, t.s[0]));
      if (k > 0) { const e = old.s[k - 1]; t.p = [e[0], Math.min(e[1], Math.round(now)), e[2]]; }
      else if (k === 0) t.p = old.p;
    }
    memory.set(t.id, { s: t.s, p: t.p, seen: now });
  }
  for (const [id, m] of memory) if (now - m.seen > 300) memory.delete(id);
  return [...by.values()];
}

// for the log: per line, how many platforms name a train and when the newest of them was updated (Lisbon time)
export function lastHeard(rows) {
  const out = {};
  for (const r of rows) {
    const l = /^\d+([ABCD])$/.exec(r?.comboio)?.[1];
    if (l) out[l] = { platforms: (out[l]?.platforms ?? 0) + 1, newest: r.hora > (out[l]?.newest ?? '') ? r.hora : out[l]?.newest ?? '' };
  }
  return out;
}

// when the metro is closed Metro answers with this sentence where a list should be
export const isClosed = r => typeof r === 'string' && /^\s*(circula[cç][aã]o|servi[cç]o) encerrad[ao]/i.test(r);
// the lines while it is closed: a notice stays, and the others say so in the words Metro uses for a closed line
export const closedLines = lines => Object.fromEntries(['A', 'B', 'C', 'D'].map(l => [l, lines?.[l] || 'Serviço encerrado']));

// estadoLinha "resposta" -> { A: '' when normal, otherwise Metro's message }
export function readStatus(r) {
  const msg = v => { const s = String(v ?? '').trim(); return /^ok$/i.test(s) ? '' : s.slice(0, 300); };
  return { A: msg(r.azul), B: msg(r.amarela), C: msg(r.verde), D: msg(r.vermelha) };
}
