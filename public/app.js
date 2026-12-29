// a function, not a bare block: before iOS 17.4 Safari hides a block's constants from the functions in it
(() => {
boot('app');
const M = window.METRO;
const COLOR = { A: '#4E84C4', B: '#F4BC18', C: '#00AAA6', D: '#DF096F' };
const LINE_IDS = ['A', 'B', 'C', 'D'];
const CODE = { A: 'Az', B: 'Am', C: 'Vd', D: 'Vm' };

// ---------- language ----------
const plural = (n, one, many, shown = n) => `${shown} ${n === 1 ? one : many}`;
const TXT = {
  en: {
    code: 'en', dec: '.', title: 'Metropolitano', other: 'PT', otherCode: 'pt-PT', switchLabel: 'Mudar para português',
    map: '3D map of the Lisbon metro', canvas: 'Map', panel: 'Panel details', placeholder: 'Station or line', search: 'Search stations and lines', closeSearch: 'Close search',
    following: 'Following train', north: 'Reset north', aboutBtn: 'About this map, and credits', nearest: 'Nearest station', nearMe: 'Near me', ago: s => `Live · ${s} s ago`,
    line: l => `${l} line`, showLine: l => `Show the ${l} line`, showWhole: 'Show whole line', station: s => `${s} station`, save: 'Save station', back: 'Back', followTrain: 'Follow train',
    trains: n => plural(n, 'train', 'trains'), running: (n, shown) => plural(n, 'train running now', 'trains running now', shown), stops: n => plural(n, 'stop', 'stops'),
    trainTo: h => `Train to ${h}`, trainAria: (l, h, s) => `${l} train to ${h}: ${s}`, atStation: s => `At ${s}`,
    firstTrains: t => `First trains from ${t}.`, resumes: 'Service resumes in the morning.', strike: 'Metro strike on 31 December. Closed from 6:30 to 19:00, then a few trains until 2:00, only at 18 stations.', strikeLive: 'We only show the trains Metro confirms.', strikeCarris: 'Carris buses and trams are on the map.', seeOpen: 'See open stations', hideOpen: 'Hide open stations', strikeOpen: 'Strike on 31 December: open from 19:00 to 2:00.', strikeClosed: 'Strike on 31 December: this station is closed.', saved: 'Saved', lines: 'Lines', noMatch: 'No station or line matches that.',
    fromYou: d => `${d} from you`, arrivals: 'Arrivals', liveTag: 'live', ttTag: 'timetable', noTrains: 'No trains listed right now.', noMore: 'No more trains tonight.',
    to: h => `to ${h}`, now: 'now', gone: 'No longer reporting', leaves: (s, t) => `Leaves ${s} at ${t}`, arrived: s => `Arrived at ${s}`, stopped: s => `Stopped at ${s}`,
    movingShort: 'Moving', waitingShort: 'Waiting', waiting: s => `Waiting · next: ${s}`, moving: (s, t) => `Next: ${s} · ${t}`, next: s => `Next ${s}`,
    stop: 'Stop', follow: 'Follow', stopFollow: 'Stop following', wholeLine: 'Whole line', nextStops: 'Next stops', more: (n, h) => `${plural(n, 'more stop', 'more stops')} to ${h}`,
    footLive: 'Times from Metro. The position between stations is an estimate.', footTt: 'From the timetable. Positions between stations are estimated.', stations: 'Stations',
    noGeo: 'Location isn’t available in this browser.', geoFail: 'Location seems to be off. Turn it on in your browser and try again.',
    srcTt: ['Timetable positions, not live GPS', 'Timetable'], srcLive: ['Live arrivals from Metro de Lisboa', 'Live'], srcOld: s => [`Live, ${s} s old`, `${s} s old`],
    days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date: (w, d, m) => `· ${w}, ${d} ${m} · Lisbon`,
    about: 'About', tag: 'Every Lisbon metro train, live.',
    howText: 'Metro publishes when the next trains reach each platform. The map uses those times to work out where each train is. Between two stations, that is an estimate. If live data is missing, it uses the timetable. Carris buses and trams are drawn where they last reported, usually less than a minute ago.',
    expired: 'Our timetable is out of date. Without live data, trains may be in the wrong place.',
    privacyText: 'Your location never leaves your device. No cookies, no accounts. Cloudflare counts visits.',
    dataText: (osm, ofm, omt) => `Data: Metropolitano de Lisboa (live arrivals, CC BY 4.0, and timetable), Carris (live positions and timetable, CC BY 4.0), © ${osm} contributors, ${ofm}, © ${omt}. Not affiliated with Metropolitano de Lisboa or Carris.`,
    madeBy: n => `Made by ${n}.`, source: 'Source code',
    keysHead: 'Keys', keys: ['Near me', 'Follow selected train', 'Search', 'Back', 'Move', 'Zoom'],
    layers: 'Layers', onMap: 'On the map', kinds: ['Buses', 'Trams'], vehicle: ['Bus', 'Tram'], count: [n => plural(n, 'bus', 'buses'), n => plural(n, 'tram', 'trams')],
    countNow: s => `${s} now`, zoomIn: s => `${s} · zoom in to see them`, hidden: 'Hidden', noCarris: 'No Carris data right now', loading: 'Loading',
    nextStop: s => `Next stop: ${s}`, posAge: s => `Position from ${s} s ago`, busGone: 'No longer reporting', footBus: 'Live from Carris. Positions arrive with some delay.'
  },
  pt: {
    code: 'pt-PT', dec: ',', title: 'Metropolitano', other: 'EN', otherCode: 'en', switchLabel: 'Switch to English',
    map: 'Mapa 3D do metro de Lisboa', canvas: 'Mapa', panel: 'Detalhes do painel', placeholder: 'Estação ou linha', search: 'Procurar estações e linhas', closeSearch: 'Fechar a pesquisa',
    following: 'Comboio que estás a seguir', north: 'Virar o mapa para norte', aboutBtn: 'Sobre este mapa, e créditos', nearest: 'Estação mais próxima', nearMe: 'Perto de mim', ago: s => `Em direto · há ${s} s`,
    line: l => `Linha ${l}`, showLine: l => `Mostrar a linha ${l}`, showWhole: 'Mostrar a linha completa', station: s => `Estação ${s}`, save: 'Guardar estação', back: 'Voltar', followTrain: 'Seguir o comboio',
    trains: n => plural(n, 'comboio', 'comboios'), running: (n, shown) => plural(n, 'comboio a circular', 'comboios a circular', shown), stops: n => plural(n, 'estação', 'estações'),
    trainTo: h => `Comboio para ${h}`, trainAria: (l, h, s) => `Comboio da linha ${l} para ${h}: ${s}`, atStation: s => `${s} · na estação`,
    firstTrains: t => `Primeiros comboios às ${t}.`, resumes: 'O serviço recomeça de manhã.', strike: 'Greve no Metro a 31 de dezembro. Fechado das 6:30 às 19:00, depois poucos comboios até às 2:00, só em 18 estações.', strikeLive: 'Só mostramos os comboios que o Metro confirmar.', strikeCarris: 'Os autocarros e elétricos da Carris estão no mapa.', seeOpen: 'Ver estações abertas', hideOpen: 'Esconder estações abertas', strikeOpen: 'Greve a 31 de dezembro: aberta das 19:00 às 2:00.', strikeClosed: 'Greve a 31 de dezembro: esta estação está fechada.', saved: 'Guardadas', lines: 'Linhas', noMatch: 'Nenhuma estação ou linha com esse nome.',
    fromYou: d => `a ${d} de ti`, arrivals: 'Chegadas', liveTag: 'em direto', ttTag: 'horário', noTrains: 'Sem comboios anunciados neste momento.', noMore: 'Já não há comboios hoje.',
    to: h => `para ${h}`, now: 'agora', gone: 'Sem dados deste comboio', leaves: (s, t) => `Parte às ${t}: ${s}`, arrived: s => `Chegou: ${s}`, stopped: s => `Parado: ${s}`,
    movingShort: 'Em andamento', waitingShort: 'À espera', waiting: s => `À espera · próxima: ${s}`, moving: (s, t) => `Próxima: ${s} · ${t}`, next: s => `Próxima: ${s}`,
    stop: 'Parar', follow: 'Seguir', stopFollow: 'Parar de seguir', wholeLine: 'Linha completa', nextStops: 'Próximas estações', more: (n, h) => `mais ${plural(n, 'estação', 'estações')} até ${h}`,
    footLive: 'Tempos do Metro. Entre estações, a posição é estimada.', footTt: 'Segundo o horário. As posições entre estações são estimadas.', stations: 'Estações',
    noGeo: 'A localização não está disponível neste navegador.', geoFail: 'A localização parece estar desligada. Liga-a no navegador e tenta outra vez.',
    srcTt: ['Posições pelo horário, sem GPS', 'Horário'], srcLive: ['Chegadas em direto do Metro de Lisboa', 'Em direto'], srcOld: s => [`Em direto, há ${s} s`, `há ${s} s`],
    days: ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], months: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], date: (w, d, m) => `· ${w}, ${d} ${m} · Lisboa`,
    about: 'Sobre', tag: 'Todos os comboios do metro de Lisboa, em direto.',
    howText: 'O Metro publica quando os próximos comboios chegam a cada cais. Com esses tempos, o mapa calcula onde está cada comboio. Entre duas estações, é uma estimativa. Se faltarem dados em direto, usa o horário. Os autocarros e elétricos da Carris aparecem onde comunicaram pela última vez, em geral há menos de um minuto.',
    expired: 'O horário que usamos já acabou. Sem dados em direto, os comboios podem estar no sítio errado.',
    privacyText: 'A tua localização nunca sai do teu dispositivo. Sem cookies nem contas. A Cloudflare conta as visitas.',
    dataText: (osm, ofm, omt) => `Dados: Metropolitano de Lisboa (chegadas em direto, CC BY 4.0, e horário), Carris (posições em direto e horário, CC BY 4.0), © contribuidores do ${osm}, ${ofm}, © ${omt}. Sem qualquer ligação ao Metropolitano de Lisboa nem à Carris.`,
    madeBy: n => `Feito por ${n}.`, source: 'Código-fonte',
    keysHead: 'Teclas', keys: ['Perto de mim', 'Seguir o comboio selecionado', 'Procurar', 'Voltar', 'Mover', 'Zoom'],
    layers: 'Camadas', onMap: 'No mapa', kinds: ['Autocarros', 'Elétricos'], vehicle: ['Autocarro', 'Elétrico'], count: [n => plural(n, 'autocarro', 'autocarros'), n => plural(n, 'elétrico', 'elétricos')],
    countNow: s => `${s} agora`, zoomIn: s => `${s} · aproxima o mapa para os ver`, hidden: 'Escondidos', noCarris: 'Sem dados da Carris neste momento', loading: 'A carregar',
    nextStop: s => `Próxima paragem: ${s}`, posAge: s => `Posição de há ${s} s`, busGone: 'Sem dados deste veículo', footBus: 'Em direto da Carris. As posições chegam com algum atraso.'
  }
};
// the saved choice, else Portuguese on /pt, else whichever of Portuguese or English the browser lists first
let lang;
try { lang = localStorage.getItem('lang'); } catch {}
if (lang !== 'pt' && lang !== 'en') lang = location.pathname === '/pt' || /^pt/i.test(navigator.languages.find(l => /^(pt|en)\b/i.test(l))) ? 'pt' : 'en';
let tr = TXT[lang];
const km = m => (m / 1000).toFixed(1).replace('.', tr.dec) + ' km';
const narrow = () => innerWidth <= 600;

// ---------- geometry ----------
// distances along a line use the timetable build's metric (KX, KY); positions are metres in the renderer's Mercator frame
const LAT0 = 38.73, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110540;
const TL = window.TrainLayer, { toXY, toLL } = TL.frame;
const TRAIN_LEN = 105, NCARS = 6, CAR = TL.LEN, STEP = CAR + 0.95;

const G = {};
for (const id of LINE_IDS) {
  const pts = M.lines[id].pts, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * KX, (pts[i][1] - pts[i - 1][1]) * KY));
  // round the corners (Chaikin), carrying the distance along so timetable positions still match
  let q = pts.map((p, i) => [...toXY(p), cum[i]]);
  for (let n = 0; n < 2; n++) q = [q[0], ...q.slice(1).flatMap((b, i) => [0.25, 0.75].map(f => b.map((v, j) => q[i][j] + (v - q[i][j]) * f))), q[q.length - 1]];
  G[id] = { xs: q.map(p => [p[0], p[1]]), cum: q.map(p => p[2]), len: cum[cum.length - 1] };
}
function at(g, m) {
  m = Math.max(0, Math.min(g.len, m));
  let lo = 0, hi = g.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (g.cum[mid] <= m) lo = mid; else hi = mid; }
  const t = (m - g.cum[lo]) / ((g.cum[hi] - g.cum[lo]) || 1);
  const a = g.xs[lo], b = g.xs[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function clampHead(line, head, dir) { const g = G[line]; return dir > 0 ? Math.max(head, TRAIN_LEN) : Math.min(head, g.len - TRAIN_LEN); }
// piece of track between two distances, shifted to the left-hand track, where Lisbon's trains run: [x, y, dirX, dirY]
function piece(g, m0, m1, off) {
  const a = at(g, m0), b = at(g, m1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  return [(a[0] + b[0]) / 2 - uy * off, (a[1] + b[1]) / 2 + ux * off, ux, uy];
}
// what the ride camera looks at (just behind the front car) and the compass heading there
function trainPose(t) {
  const g = G[t.p.line], dir = t.p.dir, m = clampHead(t.p.line, t.m, dir) - dir * 30, [x, y] = piece(g, m - dir * 25, m + dir * 25, OFF);
  const [, , ux, uy] = piece(g, m - dir * 40, m + dir * 40, 0);
  return { center: toLL([x, y]), bearing: Math.atan2(ux, uy) * 180 / Math.PI };
}
// trains are drawn at real size up close and thicker when zoomed out, so they stay visible
const OFF = 1.75, WPX = [[11, 2.6], [12, 3.2], [13, 4.4], [14, 6], [15, 8], [16, 9]];
function trainScale(z) {
  let w = z <= 11 ? 2.6 : 9;
  for (let i = 1; i < WPX.length; i++) if (z > WPX[i - 1][0] && z <= WPX[i][0]) w = WPX[i - 1][1] + (WPX[i][1] - WPX[i - 1][1]) * (z - WPX[i - 1][0]);
  return Math.max(1, w * MPP / 2 ** z / 2.8);
}
const MPP = 40075016.686 * Math.cos(38.745 * Math.PI / 180) / 512; // metres per pixel at zoom 0
const mpx = (m, z) => m / (MPP / 2 ** z);

// ---------- stations & patterns ----------
const ST = Object.fromEntries(M.stations.map(s => [s.id, s]));
// put each station on the drawn track; interchanges whose platforms are far apart get a second dot (alt)
for (const s of M.stations) {
  const [a, b] = s.lines.sort().map(l => toLL(at(G[l], M.lines[l].m[s.id])));
  const near = b && distM(a, b) <= 12;
  [s.lon, s.lat] = near ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : a;
  if (b && !near) s.alt = b;
}
const LO = {};
for (const l of LINE_IDS) LO[l] = Object.entries(M.lines[l].m).sort((a, b) => a[1] - b[1]);
const rank = (l, id) => LO[l].findIndex(e => e[0] === id);
const nb = (l, id, dir) => LO[l][rank(l, id) + dir]?.[0];
const P = M.patterns.map(([line, st, times]) => {
  const head = ST[st[st.length - 1]].name;
  const ms = st.map(s => M.lines[line].m[s]);
  const idx = Object.fromEntries(st.map((s, i) => [s, i]));
  return { line, st, times, head, ms, idx, dur: times[times.length - 1], dir: Math.sign(ms[ms.length - 1] - ms[0]) };
});
const ends = Object.fromEntries(LINE_IDS.map(l => [l, [ST[LO[l][0][0]].name, ST[LO[l][LO[l].length - 1][0]].name]]));

// ---------- Lisbon time ----------
let tzOff = 0;
function calcTz() {
  const d = new Date();
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
  tzOff = Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(d.getTime() / 1000) * 1000;
}
calcTz(); setInterval(calcTz, 60000);
function now() { const w = Date.now() + tzOff; const day = Math.floor(w / 864e5); return { day, sec: (w - day * 864e5) / 1000 }; }
const pad = n => String(n).padStart(2, '0');
function ymd(day) { const d = new Date(day * 864e5); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()); }
function dayType(day) {
  if (M.holidays.includes(ymd(day))) return 'we';
  const w = new Date(day * 864e5).getUTCDay();
  return w === 0 || w === 6 ? 'we' : 'wd';
}
const hhmm = s => { s = ((Math.round(s / 60) % 1440) + 1440) % 1440; return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };

// all runs of the service days touching "now": [day, offset] where offset shifts that day's clock to today's
function serviceDays(day) { return [[day - 1, -86400], [day, 0], [day + 1, 86400]]; }

function posOf(p, rel) {
  const T = p.times, n = p.st.length;
  for (let i = 0; i < n; i++) {
    const a = T[2 * i], d = T[2 * i + 1];
    if (rel <= d) {
      if (rel >= a || i === 0) return { m: p.ms[i], i, dwell: true };
      const pd = T[2 * i - 1], f = (rel - pd) / ((a - pd) || 1);
      const e = 0.5 - 0.5 * Math.cos(Math.PI * f);
      return { m: p.ms[i - 1] + (p.ms[i] - p.ms[i - 1]) * e, i, dwell: false };
    }
  }
  return { m: p.ms[n - 1], i: n - 1, dwell: true };
}

// days with a Metro strike, each with the stations that open: no timetable trains, only the ones Metro reports live
const STRIKES = { '20261231': ['RB', 'PO', 'CM', 'JZ', 'SS', 'MP', 'BC', 'SP', 'OD', 'CG', 'SA', 'RA', 'TE', 'AM', 'RO', 'CS', 'AP', 'OR'] };
const strike = day => ymd(day) in STRIKES;
// a day's service ends at 2:00 the next night
const serviceDay = () => { const { day, sec } = now(); return sec < 2 * 3600 ? day - 1 : day; };
// the strike to warn about, from 14:00 the day before: its open stations, and whether it is in force
function strikeNow() {
  const { day, sec } = now(), on = strike(serviceDay());
  const d = on ? serviceDay() : strike(day) ? day : sec >= 14 * 3600 && strike(day + 1) ? day + 1 : null;
  return d === null ? null : { on, open: STRIKES[ymd(d)] };
}
// no timetable trains today, or last night's strike service is still running
const strikeService = () => strike(now().day) || strike(serviceDay());

function activeTrains() {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day).slice(0, 2)) {
    if (strike(d)) continue;
    const t = sec - off;
    for (const [pi, t0] of M.trips[dayType(d)]) {
      if (t0 > t) break;
      const p = P[pi];
      if (t > t0 + p.dur) continue;
      out.push({ key: d + ':' + pi + ':' + t0, d, pi, t0, p, rel: t - t0, ...posOf(p, t - t0) });
    }
  }
  return out;
}
// ---------- live trains ----------
// each live train becomes a short pattern of its own, with times in unix seconds, so posOf drives it like a timetable one
const DW = 22, VMAX = 25; // seconds at a stop; fastest a train is shown moving, m/s
const RUN = { A: {}, B: {}, C: {}, D: {} }; // seconds from leaving a stop to reaching the next
for (const [l, st, times] of M.patterns) for (let i = 1; i < st.length; i++) RUN[l][st[i - 1] + '>' + st[i]] = times[2 * i] - times[2 * i - 1];
const run = (l, a, b) => RUN[l][a + '>' + b] || 80;
const LT = new Map();
let feed = null, skew = 0, isLive = false; // isLive: at least one line is
let on = {}; // which lines are live; the others follow the timetable
const srv = () => Date.now() + skew;
function pattern(line, rows, dir, head) { // rows: [stop, arrival, departure]
  const st = rows.map(r => r[0]);
  return { line, st, times: rows.flatMap(r => [r[1], r[2]]), head, ms: st.map(s => M.lines[line].m[s]), idx: Object.fromEntries(st.map((s, i) => [s, i])), dur: rows[rows.length - 1][2], dir };
}
function liveTrip(train) {
  const l = train.line, m = M.lines[l].m, [first, t0, dir, dest] = train.s[0], leg = [[first, t0]];
  let j = 1;
  for (; j < train.s.length && train.s[j][2] === dir; j++) if ((m[train.s[j][0]] - m[leg[leg.length - 1][0]]) * dir > 0) leg.push(train.s[j]);
  // most termini list only the departure: estimate the arrival there
  const [end, endAt] = leg[leg.length - 1], turn = train.s[j]?.[0];
  if (turn && turn !== end && nb(l, end, dir) === turn) leg.push([turn, endAt + DW + run(l, end, turn)]);
  const back = nb(l, first, -dir), ahead = nb(l, first, dir);
  if (!back && leg.length < 2) leg.push([ahead, t0 + run(l, first, ahead)]);
  const rows = leg.map(([s, a], i) => [s, a, !i && !back ? a : a + Math.min(DW, 0.3 * ((leg[i + 1]?.[1] ?? Infinity) - a))]);
  const q = train.p;
  if (back) { // leaves the stop behind when it really did, if known, and otherwise at the usual running time
    const r = run(l, back, first), d = q && q[0] === back && q[2] === dir ? Math.min(t0 - 0.8 * r, Math.max(t0 - 1.8 * r, q[1] + DW)) : t0 - r;
    rows.unshift([back, d, d]);
  }
  // about to start from a terminus it may still be rolling into: show that last stretch first
  let roll = null;
  if (!back && q && q[2] === -dir && q[0] === ahead) {
    const a = q[1] + DW + run(l, ahead, first);
    roll = { until: a + 5, p: pattern(l, [[ahead, q[1], q[1] + DW], [first, a, a]], q[2], ST[first].name) };
  }
  return { trip: pattern(l, rows, dir, ST[dest].name), roll, idle: !back && !q && t0 - srv() / 1000 > 600 };
}
// where a live train is shown: eases towards its estimate, and waits rather than reverse over small corrections
function step(t) {
  const rel = srv() / 1000, p = t.roll && rel < t.roll.until ? t.roll.p : t.trip, pos = posOf(p, rel), T = performance.now();
  let { m, i, dwell } = pos, held = false;
  const gap = t.p ? (m - t.m) * p.dir : 0;
  if (t.p && t.p.dir === p.dir && Math.abs(gap) <= 800) {
    held = gap < -20;
    const dt = T - t.T;
    m = gap >= 0 ? t.m + p.dir * Math.min(gap * (1 - Math.exp(-dt / 1500)), VMAX * dt / 1000) : gap > -150 ? t.m : t.m + (m - t.m) * (1 - Math.exp(-dt / 3000));
  }
  if (Math.abs(m - pos.m) > 1) { // next stop as seen from the shown position
    i = 0; while (i < p.st.length - 1 && (p.ms[i] - m) * p.dir < -2) i++;
    const d = Math.abs(p.ms[i] - m);
    dwell = d < 3 || (pos.dwell && pos.i === i && d < 30);
  }
  Object.assign(t, { p, rel, m, i, dwell, held: held && !dwell, T });
}
// a line is live when Metro was read recently; one without trains only counts if that is believable.
// When Metro says it is closed there are no trains to show, except at night: there the timetable has the first ones of the morning
function liveLines(tt) {
  const fresh = !!feed && srv() - feed.at < 120000, has = new Set();
  for (const [k, t] of LT) if (!t.gone) has.add(k.slice(-1));
  return Object.fromEntries(LINE_IDS.map(l => [l, fresh && (feed.closed ? tt.length > 0 : has.has(l) || !tt.some(t => t.p.line === l) || !!feed.lines?.[l])]));
}
const alertOf = l => (feed && srv() - feed.at < 600000 && feed.lines?.[l]) || '';
// back from another app, the live data needs a moment before a ride is judged lost
let shownAt = 0, gotAt = 0; // gotAt: when the last answer came in
document.addEventListener('visibilitychange', () => { shownAt = Date.now(); });
// pick the source of trains and drop the ones that stopped reporting
function refresh() {
  for (const [k, t] of LT) if (!t.here && Date.now() - t.seen > 30000) { t.gone = true; t.held = t.dwell = false; if (k !== S.train) LT.delete(k); }
  const tt = activeTrains();
  on = liveLines(tt); isLive = LINE_IDS.some(l => on[l]);
  live = [...[...LT.values()].filter(t => !t.gone && !t.idle && on[t.trip.line]), ...tt.filter(t => !on[t.p.line])];
  for (const t of live) if (t.live) step(t);
  // the selected train belongs to the other source: fall back to its line, leaving the camera alone
  const l = S.train && findTrain(S.train).p.line;
  if (l && !document.hidden && (S.train[0] === 'L') !== on[l] && Date.now() - shownAt > (gotAt > shownAt ? 5000 : 30000)) {
    if (S.view !== 'about') pickLine(l, true);
    else { S.under = 'line'; S.line = l; S.train = null; S.follow = false; applyLine(); }
  }
  paintSrc();
}
let srcHtml = '';
function paintSrc() {
  const age = isLive ? Math.round((srv() - feed.at) / 1000) : 0, old = age > 45;
  const [wide, small] = !isLive ? tr.srcTt : old ? tr.srcOld(age) : tr.srcLive;
  const h = (isLive ? `<span class="dot${old ? ' old' : ''}"></span>` : '') + `<span class="d">${wide}</span><span class="m">${narrow() && isLive ? tr.ago(Math.max(0, age)) : small}</span>`;
  if (h === srcHtml) return;
  const el = document.querySelector('.bar .src');
  el.innerHTML = srcHtml = h;
  if (narrow() && isLive && el.scrollWidth > el.clientWidth) el.querySelector('.m').textContent = tr.srcLive[1];
}
function receive(j) {
  if (!Array.isArray(j.trains)) return;
  gotAt = Date.now(); skew = j.now - gotAt; feed = j;
  for (const t of LT.values()) t.here = false;
  for (const train of j.trains) {
    const key = 'L' + train.id;
    let t = LT.get(key);
    if (!t) LT.set(key, t = { key, live: true });
    Object.assign(t, liveTrip(train), { here: true, gone: false, seen: Date.now() });
    step(t);
  }
  refresh(); render();
}
async function poll() {
  try {
    const r = await fetch('/api/live', { signal: AbortSignal.timeout?.(8000) });
    if (r.ok) receive(await r.json());
  } catch {}
}
// one WebSocket per visit, closed while the page is hidden; the server sends an answer about every 10 s
let ws = null, heard = 0, tries = 0, again = 0, gotFirst;
const first = new Promise(r => { gotFirst = r; });
function connect() {
  clearTimeout(again);
  if (ws || document.hidden) return;
  const s = ws = new WebSocket(location.origin.replace('http', 'ws') + '/api/live');
  heard = Date.now();
  asked = false; // a new connection gets the metro only, until told otherwise
  s.onopen = () => { if (ws === s) askCarris(); };
  s.onmessage = e => {
    if (ws !== s) return;
    heard = Date.now(); tries = 0;
    const j = JSON.parse(e.data);
    if (j.carris) return gotCarris(j); // nothing of the metro's changes
    receive(j); gotFirst();
  };
  s.onclose = () => { if (ws === s) lost(); };
}
// try again after 2, 4, 8... up to 60 s, not everyone at once; meanwhile ask for a single answer if ours is old
function lost() {
  ws = null;
  if (document.hidden) return;
  if (!feed || srv() - feed.at > 30000) poll().then(gotFirst);
  again = setTimeout(connect, Math.min(60, 2 ** ++tries) * 1000 * (0.75 + Math.random() / 2));
}
function hangUp() { const s = ws; ws = null; clearTimeout(again); s?.close(); }
setInterval(() => { if (ws && Date.now() - heard > 45000) { hangUp(); lost(); } }, 5000); // a phone that changed network may never hear that the connection died
document.addEventListener('visibilitychange', () => { if (document.hidden) hangUp(); else connect(); });

// move already-known trains to the current second without rescanning the timetable
function advance(ts) {
  const { day, sec } = now();
  for (const t of ts) if (t.live) { if (!t.gone) step(t); } else { t.rel = sec + (day - t.d) * 86400 - t.t0; Object.assign(t, posOf(t.p, Math.min(t.rel, t.p.dur))); }
}
function findTrain(key) {
  if (key[0] === 'L') { const t = LT.get(key); if (!t.gone) step(t); return t; }
  const [d, pi, t0] = key.split(':').map(Number);
  const { day, sec } = now();
  const p = P[pi];
  const rel = sec + (day - d) * 86400 - t0;
  return { key, d, pi, t0, p, rel, done: rel > p.dur, ...posOf(p, Math.min(rel, p.dur)) };
}

// ---------- static text ----------
// what index.html holds; runs before the first paint of the panel and again on a language switch
function applyStatic() {
  const $ = s => document.querySelector(s), label = (s, v) => $(s).setAttribute('aria-label', v);
  document.documentElement.lang = tr.code;
  document.title = tr.title;
  label('#map', tr.map); label('#handle', tr.panel); label('#q', tr.search); label('#sclose', tr.closeSearch);
  label('#ride', tr.following); label('#compass', tr.north); label('#infoBtn', tr.aboutBtn);
  $('#q').placeholder = tr.placeholder;
  $('#near .d').textContent = tr.nearest; $('#near .m').textContent = tr.nearMe;
  for (const b of document.querySelectorAll('.lng')) { b.textContent = tr.other; b.lang = tr.otherCode; b.setAttribute('aria-label', tr.switchLabel); }
  label('#layers', tr.onMap); label('#layersBtn', tr.layers);
  $('#layersBtn .d').textContent = tr.layers; $('#layers h3').textContent = tr.onMap;
  for (const [i, k] of [[1, 'trams'], [0, 'buses']]) { $(`[data-layer=${k}] b`).textContent = tr.kinds[i]; label(`[data-layer=${k}] .sw`, tr.kinds[i]); }
  srcHtml = ''; paintSrc();
  document.documentElement.classList.add('ready');
}
applyStatic();
boot('panel');

// ---------- map ----------
const mapEl = document.getElementById('map');
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const mo = o => RM.matches ? { ...o, duration: 0 } : o;
const hasCam = /[#&][cs]=/.test(location.hash);
// after our own back arrow the map stays where it is; registered before MapLibre's listener, which would move it
addEventListener('hashchange', e => { if (new URL(e.newURL).hash !== location.hash) e.stopImmediatePropagation(); }, true);
let last = null; // where this browser last looked, kept on the device
try { const a = JSON.parse(localStorage.getItem('view')); if (Array.isArray(a) && a.length === 5 && a.every(Number.isFinite)) last = a; } catch {}
const [lon0, lat0, zoom0, pitch0, bearing0] = last || [ST.BC.lon, ST.BC.lat, 14.6, 50, -20];
const map = new maplibregl.Map({
  container: 'map',
  style: 'style.json', antialias: devicePixelRatio < 2,
  center: [lon0, lat0], zoom: zoom0, pitch: pitch0, bearing: bearing0, maxPitch: 75,
  // phones: room south for the camera to centre a line above the sheet
  maxBounds: [[-9.34, narrow() ? 38.52 : 38.62], [-8.98, 38.86]], minZoom: 10.5, keyboard: false,
  hash: 'c', attributionControl: false // the credits are in About
});
boot('map');
// phones drop the graphics of a page left in the background, and the tracks and trains don't come back by themselves
map.on('webglcontextrestored', () => location.reload());
// a tile that fails once stays blank: ask for it again after 2, 5 and 15 s
map.on('error', e => {
  console.error(e.error); // listening replaces MapLibre's own log
  const t = e.tile, wait = t && [2000, 5000, 15000][t.retries || 0];
  if (!wait) return;
  t.retries = (t.retries || 0) + 1;
  setTimeout(() => {
    const cache = map.style.sourceCaches[e.sourceId];
    // 'expired' makes the vendored source fetch it afresh; a tile dropped meanwhile is left alone
    if (cache?._tiles[t.tileID.key] === t && t.state === 'errored') cache._reloadTile(t.tileID.key, 'expired');
  }, wait);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden || (S.follow && S.train)) return; // the ride camera is too close to come back to
  const c = map.getCenter();
  try { localStorage.setItem('view', JSON.stringify([c.lng, c.lat, map.getZoom(), map.getPitch(), map.getBearing()])); } catch {}
});
// start view: the last one, else the centre (see glideIn); the user's spot if location is already granted (never prompts)
let moved = false; // from here on the camera is the user's
for (const e of ['mousedown', 'touchstart', 'wheel']) map.once(e, () => { moved = true; });
if (!hasCam) {
  navigator.permissions?.query({ name: 'geolocation' }).then(r => {
    if (r.state !== 'granted') return;
    navigator.geolocation.getCurrentPosition(pos => {
      const u = [pos.coords.longitude, pos.coords.latitude];
      if (!moved && map.getMaxBounds().contains(u)) { moved = true; map.jumpTo({ center: u, zoom: 15, pitch: 50 }); }
    }, () => {}, { timeout: 8000 });
  }).catch(() => {});
}

const S = { view: 'home', under: 'home', station: null, train: null, bus: null, follow: false, settle: 0, tz: null, tp: null, line: null, prev: null, pl: false, ret: null, q: '', userPos: null, msg: '', more: false, openList: false };

// not on 'load': that one waits for every tile, and a single slow one would keep the tracks and trains away
map.once('style.load', () => { try { start(); boot('trains'); } catch (e) { setTimeout(() => { throw e; }); } }); // thrown again, or MapLibre keeps it from boot.js
map.once('load', () => boot('done')); // from here on an error no longer means it didn't start
function start() {
  const layers = map.getStyle().layers;
  const firstSym = layers.find(l => l.type === 'symbol')?.id;
  const bsrc = layers.find(l => l['source-layer'] === 'building')?.source || 'openmaptiles';
  map.addLayer({
    id: 'b3d', type: 'fill-extrusion', source: bsrc, 'source-layer': 'building', minzoom: 14,
    paint: {
      'fill-extrusion-color': '#ebe7e0',
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_height'], 8]],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.8
    }
  }, firstSym);

  map.setLight({ anchor: 'map', position: [1.3, 215, 35], intensity: 0.32 });
  map.addSource('tracks', { type: 'geojson', data: { type: 'FeatureCollection', features: LINE_IDS.map(id => ({ type: 'Feature', properties: { id, color: COLOR[id] }, geometry: { type: 'LineString', coordinates: G[id].xs.map(toLL) } })) } });
  const wz = (...s) => ['interpolate', ['exponential', 2], ['zoom'], ...s];
  const metres = (m, from = 17) => wz(from, mpx(m, from), 22, mpx(m, 22));
  // track bed: wide enough for both directions at every zoom, real metres from z17
  const bed = extra => ['interpolate', ['exponential', 2], ['zoom'], ...WPX.flatMap(([z, w]) => [z, w * 2.5 + extra]), 17, mpx(9.4, 17) + extra, 22, mpx(9.4, 22) + extra];
  const round = { 'line-join': 'round', 'line-cap': 'round' };
  map.addLayer({ id: 'track-edge', type: 'line', source: 'tracks', layout: round, paint: { 'line-color': '#fff', 'line-width': bed(3), 'line-opacity': 0.9 } });
  map.addLayer({ id: 'track-case', type: 'line', source: 'tracks', layout: round, paint: { 'line-color': '#474c54', 'line-width': bed(0) } });
  for (const s of [-1, 1]) {
    map.addLayer({ id: 'ties' + s, type: 'line', source: 'tracks', minzoom: 17, paint: { 'line-color': '#5f656e', 'line-width': metres(2.3), 'line-offset': metres(s * OFF), 'line-dasharray': [0.12, 0.2], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 17, 0, 17.6, 1] } });
    for (const r of [-0.72, 0.72]) map.addLayer({ id: 'rail' + s + r, type: 'line', source: 'tracks', minzoom: 16.5, paint: { 'line-color': '#aab0b8', 'line-width': wz(17, 0.7, 22, mpx(0.11, 22)), 'line-offset': metres(s * OFF + r), 'line-opacity': ['interpolate', ['linear'], ['zoom'], 16.5, 0, 17.2, 1] } });
  }
  map.addLayer({ id: 'track', type: 'line', source: 'tracks', layout: round, paint: { 'line-color': ['get', 'color'], 'line-width': wz(11, 1.8, 13, 2.4, 15, 3, 17, 3, 22, mpx(0.5, 22)) } });
  map.addLayer(trainGL.layer);
  map.on('render', placeBadges);
  applyLine();
  requestAnimationFrame(frame);
}

// station markers
const markers = {}, dots = []; // markers: the labelled one per station; dots: every marker as [station, element]
function addDot(s, lngLat, html) {
  const el = document.createElement('button');
  el.className = 'st';
  el.innerHTML = html;
  el.addEventListener('click', e => { e.stopPropagation(); openStation(s.id, true); });
  dots.push([s, el]);
  new maplibregl.Marker({ element: el, anchor: 'top-left', offset: [-6, -9] }).setLngLat(lngLat).addTo(map);
  return el;
}
for (const s of M.stations) {
  const el = markers[s.id] = addDot(s, [s.lon, s.lat], '<i></i><div><b></b><span class="chip">' + s.lines.map(l => `<span class="bdg ${l}">${CODE[l]}</span>`).join('') + '</span></div>');
  el.querySelector('b').textContent = s.name;
  if (s.alt) { const twin = addDot(s, s.alt, '<i></i>'); twin.setAttribute('aria-hidden', 'true'); twin.tabIndex = -1; twin.removeAttribute('aria-label'); }
}
// the labels MapLibre's own elements and the station markers carry
function mapLang() {
  map.getCanvas().setAttribute('aria-label', tr.canvas);
  for (const s of M.stations) markers[s.id].setAttribute('aria-label', tr.station(s.name));
}
mapLang();
const zoomCls = () => mapEl.classList.toggle('zoomed-out', map.getZoom() < 13.2);
map.on('zoom', zoomCls); zoomCls();
map.on('dragstart', e => { if (!(e.originalEvent?.touches?.length > 1)) S.follow = false; });
const compass = document.querySelector('#compass svg');
map.on('rotate', () => { compass.style.transform = `rotate(${-map.getBearing()}deg)`; });
compass.style.transform = `rotate(${-map.getBearing()}deg)`;

// ---------- trains on the map ----------
const RGB = Object.fromEntries(LINE_IDS.map(l => [l, [1, 3, 5].map(i => parseInt(COLOR[l].slice(i, i + 2), 16) / 255)]));
boot('markers');
const trainGL = TL.create(), BLACK = [0.05, 0.06, 0.08], BEAM = [1, 0.96, 0.82];
let live = activeTrains(), shown = live;

function drawTrain(t, s, z) {
  const g = G[t.p.line], dir = t.p.dir, head = clampHead(t.p.line, t.m, dir), rgb = RGB[t.p.line], off = OFF * s;
  const a = S.bus || (S.line && S.line !== t.p.line) ? 0.28 : 1, moving = !t.dwell && !t.held && !t.gone;
  t.xy = [];
  if (moving && z > 11.5) for (let k = 0; k < 8; k++) {
    const m = head - dir * (NCARS * STEP + k * 24), [x, y, ux, uy] = piece(g, m - dir * 24, m, off);
    trainGL.flat(2, x, y, ux, uy, 12, 0.9 * s, rgb, a * 0.6 * (1 - (k + 1) / 8), a * 0.6 * (1 - k / 8));
  }
  for (let k = 0; k < NCARS; k++) {
    const m = head - dir * k * STEP, [x, y, ux, uy] = piece(g, m - dir * CAR, m, off);
    t.xy.push([x, y]);
    trainGL.flat(0, x, y, ux, uy, CAR / 2 + 0.7, 2.3 * s, BLACK, 0.42 * a, 0.42 * a);
    trainGL.car(x, y, ux, uy, rgb, a, k === 0 ? 1 : k === 3 ? 3 : 0, k === 5 ? 2 : k === 2 ? 3 : 0);
    if (k === 0) { t.dir = [ux, uy]; if (z > 15) trainGL.flat(1, x + ux * (CAR / 2 + 15), y + uy * (CAR / 2 + 15), ux, uy, 15, 2.6 * s, BEAM, 0.55 * a, 0.55 * a); }
  }
}

// ride camera: flies in once, then stays with the train; zooming or rotating by hand changes the viewpoint and keeps following
let fly = null, look = { tb: 148, head: null, key: null }, holdUntil = 0, held = false, press = 0;
const wrap = d => ((d % 360) + 540) % 360 - 180;
const hold = ms => { if (S.follow && S.train) { held = true; holdUntil = performance.now() + ms; } };
// moving the camera cancels a drag before it starts, so it waits while one finger or the left button is down
const release = () => { if (press && fly) fly.t0 += performance.now() - press; press = 0; };
function rideCam(t, dt) {
  if (press) return;
  const { center, bearing } = trainPose(t), T = performance.now();
  if (look.key !== t.key) { look = { tb: 148, head: null, key: t.key }; fly = null; }
  look.head = look.head === null || RM.matches ? bearing : look.head + wrap(bearing - look.head) * (1 - Math.exp(-dt / 600));
  if (held) {
    if (T < holdUntil) return;
    held = false; look.tb = wrap(map.getBearing() - look.head); S.settle = 500; S.tz = map.getZoom(); S.tp = map.getPitch(); fly = null;
  }
  const b = look.head + look.tb;
  if (S.settle > 0 && !fly) {
    const c = map.getCenter(), d = distM([c.lng, c.lat], center) / (MPP / 2 ** map.getZoom()) / Math.max(innerWidth, innerHeight);
    fly = { c: [c.lng, c.lat], z: map.getZoom(), p: map.getPitch(), b: map.getBearing(), dip: Math.min(3, Math.log2(1 + d)), pd: map.getPadding(), to: pad4(), t0: T, T: RM.matches ? 0 : S.settle + Math.min(1400, d * 300) };
    S.settle = 0;
  }
  if (!fly) return map.jumpTo({ center, bearing: b });
  const f = fly.T ? Math.min(1, (T - fly.t0) / fly.T) : 1, e = f < 0.5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2, mix = (x, y) => x + (y - x) * e;
  const padding = Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, mix(fly.pd[k] || 0, fly.to[k])]));
  map.jumpTo({ padding, center: [mix(fly.c[0], center[0]), mix(fly.c[1], center[1])], zoom: mix(fly.z, S.tz ?? fly.z) - fly.dip * Math.sin(Math.PI * e), pitch: mix(fly.p, S.tp ?? fly.p), bearing: fly.b + wrap(b - fly.b) * e });
  if (f === 1) fly = null;
}
{
  const el = map.getCanvasContainer(), many = e => e.touches.length > 1;
  el.addEventListener('wheel', () => hold(250), { capture: true, passive: true });
  const down = new Set(); // fingers on the map only, since another can be resting on the panel
  el.addEventListener('pointerdown', e => { if (!e.button && !e.ctrlKey) { down.add(e.pointerId); press ||= performance.now(); } }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (down.delete(e.pointerId) && !down.size) release(); }, true);
  addEventListener('blur', () => { down.clear(); release(); });
  el.addEventListener('mousedown', e => { if (e.button === 2 || e.ctrlKey) { hold(1e9); addEventListener('mouseup', () => hold(60), { once: true }); } }, true);
  el.addEventListener('touchstart', e => { if (many(e)) hold(1e9); }, { capture: true, passive: true });
  for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, e => { if (held && !many(e)) hold(120); }, { capture: true, passive: true });
}

let lastT = performance.now(), lastUp = 0, faded = false;
function frame() {
  requestAnimationFrame(frame);
  const T = performance.now();
  if (document.hidden) { lastT = T; return; }
  const z = map.getZoom(), following = S.follow && S.train;
  // every frame while riding, otherwise about as often as the fastest train moves one pixel (75 ms at zoom 15)
  if (T - lastUp < (following ? 0 : Math.min(95, Math.max(30, 75 * 2 ** (15 - z))))) return;
  lastUp = T;
  const dt = Math.min(T - lastT, 250); lastT = T;
  advance(live);
  // a selected train that finished its run or stopped reporting stays parked until you leave it
  shown = !S.train || live.some(t => t.key === S.train) ? live : [...live, findTrain(S.train)];
  if (following) { const t = shown.find(x => x.key === S.train); if (t) rideCam(t, dt); } else fly = null;
  if (!!following !== faded) { faded = !!following; map.setPaintProperty('b3d', 'fill-extrusion-opacity', faded ? 0.45 : 0.8); }
  const s = trainScale(map.getZoom()), b = z > 14 ? map.getBounds() : null;
  trainGL.begin(s);
  drawVehicles(z, dt); // first, so trains lie on top
  for (const t of shown) {
    if (b) { const [lo, la] = toLL(at(G[t.p.line], t.m)); if (lo < b.getWest() - .004 || lo > b.getEast() + .004 || la < b.getSouth() - .003 || la > b.getNorth() + .003) { t.xy = null; continue; } }
    drawTrain(t, s, z);
  }
  map.triggerRepaint();
}

// ---------- train badges: direction pin plus "next stop · distance" ----------
const tb = document.createElement('div'); tb.className = 'tbs'; mapEl.appendChild(tb);
const badges = new Map(); let lastLab = 0;
const mTxt = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : km(m);
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
function placeBadges() {
  const T = performance.now(), z = map.getZoom(), s = trainScale(z), up = 3.6 * s, relabel = T - lastLab > 300, seen = new Set();
  const boxes = [];
  if (relabel) {
    lastLab = T;
    for (const t of badges.values()) if (t.sel) boxes.push(t.box);
    if (z >= 13.2) for (const st of M.stations) { const p = map.project([st.lon, st.lat]), w = markers[st.id].w ||= markers[st.id].offsetWidth; boxes.push([p.x - 8, p.y - 10, p.x - 8 + w, p.y + 30]); }
  }
  for (const t of shown) {
    const p = t.xy && trainGL.screen(t.xy[0][0], t.xy[0][1], up);
    if (!p || p[0] < -60 || p[1] < -40 || p[0] > innerWidth + 60 || p[1] > innerHeight + 40) continue;
    seen.add(t.key);
    let B = badges.get(t.key);
    if (!B) {
      const el = document.createElement('button');
      el.className = 'tb'; el.tabIndex = -1; el.innerHTML = `<i class="${t.p.line}"></i><b class="${t.p.line}">${CODE[t.p.line]}</b><span></span>`;
      el.addEventListener('click', e => { e.stopPropagation(); openTrain(t.key, true); });
      tb.appendChild(el); B = { el, pin: el.children[0], lab: el.children[2], txt: '' }; badges.set(t.key, B);
    }
    const q = trainGL.screen(t.xy[0][0] + t.dir[0] * 12 * s, t.xy[0][1] + t.dir[1] * 12 * s, up);
    B.el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    if (q) B.pin.style.transform = `rotate(${(Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI + 45).toFixed(0)}deg)`;
    if (!relabel) continue;
    const next = ST[t.p.st[t.i]].name, txt = t.dwell ? tr.atStation(next) : next + ' · ' + mTxt(Math.abs(t.p.ms[t.i] - t.m));
    if (txt !== B.txt) {
      B.txt = txt; const [n, d] = txt.split(' · '); B.lab.textContent = n; if (d) { const e = document.createElement('em'); e.textContent = ' · ' + d; B.lab.append(e); }
      B.el.setAttribute('aria-label', tr.trainAria(M.lines[t.p.line].name, t.p.head, txt)); B.w = B.lab.offsetWidth;
    }
    const sel = t.key === S.train, dim = S.bus || (S.line && S.line !== t.p.line), w = B.w / 2 + 4;
    B.box = [p[0] - w, p[1] - 50, p[0] + w, p[1] - 14];
    const show = sel || (z >= 13.6 && !dim && !boxes.some(o => hit(o, B.box)));
    if (show) boxes.push(B.box);
    B.sel = sel;
    const cls = 'tb' + (sel ? ' sel' : '') + (show ? ' lab' : '') + (dim ? ' dim' : '') + (z < 12.6 ? ' min' : '');
    if (B.el.className !== cls) B.el.className = cls;
  }
  for (const [k, B] of badges) if (!seen.has(k)) { B.el.remove(); badges.delete(k); }
  placePills();
}
// tapping anywhere on a train opens it
function trainAt({ x, y }) {
  const s = trainScale(map.getZoom()), r = Math.max(13, mpx(1.4 * s, map.getZoom()) + 8); let best = null, bd = r;
  for (const t of shown) for (let k = 0; t.xy && k < NCARS; k++) {
    const p = trainGL.screen(t.xy[k][0], t.xy[k][1], 1.8 * s), q = trainGL.screen(t.xy[Math.max(0, k - 1)][0], t.xy[Math.max(0, k - 1)][1], 1.8 * s);
    if (!p || !q) continue;
    const vx = q[0] - p[0], vy = q[1] - p[1], f = Math.max(0, Math.min(1, ((x - p[0]) * vx + (y - p[1]) * vy) / (vx * vx + vy * vy || 1))), d = Math.hypot(p[0] + vx * f - x, p[1] + vy * f - y);
    if (d < bd) { bd = d; best = t.key; }
  }
  return best;
}
map.on('click', e => { const k = trainAt(e.point), b = !k && busAt(e.point); if (k) openTrain(k, true); else if (b) openBus(b); });
map.on('mousemove', e => { map.getCanvas().style.cursor = trainAt(e.point) || busAt(e.point) ? 'pointer' : ''; });

// ---------- Carris: buses and trams ----------
// by a vehicle's tram flag: 0 bus, 1 tram. Fades in from zoom `from` to `full`; asked for from `ask`
const KIND = [{ key: 'buses', color: '#6C5FB0', from: 14.2, full: 14.5, ask: 14 }, { key: 'trams', color: '#FFC20E', from: 12.8, full: 13.1, ask: 12.6 }];
for (const k of KIND) k.rgb = [1, 3, 5].map(i => parseInt(k.color.slice(i, i + 2), 16) / 255);
const VPX = [[13, 5.5], [14.5, 8], [16, 12], [17, 14]]; // width on screen by zoom, px
const OLD = 180, FRESH = 60000, PILL_Z = 16.3, PILLS = 60;
const V = new Map(), drawn = [], pills = new Map(); // drawn: the vehicles on screen
let carrisAt = 0, carrisSkew = 0, carrisMsg = 0, asked = false, waitUntil = 0, vWid = 0, vLen = 0, names = null, naming = false;
const see = { trams: true, buses: true };
try { const a = JSON.parse(localStorage.getItem('layers')); for (const k in see) if (a?.[k] === false) see[k] = false; } catch {}
const carrisNow = () => Date.now() + carrisSkew;
const carrisFresh = () => carrisNow() - carrisAt < FRESH;

// glides in a straight line from where it is shown to where it reported
function place(o, T) {
  const f = o.ms ? Math.min(1, (T - o.t0) / o.ms) : 1;
  o.x = o.fx + (o.tx - o.fx) * f; o.y = o.fy + (o.ty - o.fy) * f;
}
function gotCarris(j) {
  carrisSkew = j.now - Date.now(); carrisAt = j.carris.at; waitUntil = 0; carrisMsg++;
  const T = performance.now(), now = carrisNow() / 1000;
  for (const [id, label, tram, lat, lon, at, route, dir, stop] of j.carris.v) {
    if (now - at > OLD) continue;
    const [x, y] = toXY([lon, lat]);
    let o = V.get(id);
    if (!o) V.set(id, o = { id, at: 0, x, y, fx: x, fy: y, tx: x, ty: y, t0: T, ms: 0, head: null, aim: null });
    o.seen = carrisMsg;
    if (at < o.at) { o.gone = false; continue; }
    if (o.at && at > o.at) {
      place(o, T);
      if (Math.hypot(x - o.tx, y - o.ty) > 12) o.aim = Math.atan2(y - o.ty, x - o.tx); // standing still keeps the last heading
      o.ms = RM.matches || Math.hypot(x - o.x, y - o.y) > 700 ? 0 : Math.max(5, Math.min(20, at - o.at)) * 1000;
      o.fx = o.x; o.fy = o.y; o.tx = x; o.ty = y; o.t0 = T;
    }
    Object.assign(o, { label, tram, at, route, dir, stop, gone: false });
  }
  if (carrisFresh()) for (const o of V.values()) if (o.seen !== carrisMsg) o.gone = true;
  render();
}
// drops the ones that stopped reporting; the selected one stays where it was until you leave it
function sweep() {
  const now = carrisNow() / 1000;
  for (const [id, o] of V) {
    if (now - o.at > OLD) o.gone = true;
    if (o.gone && id !== S.bus) V.delete(id);
  }
}
// tells the server whether to send buses and trams too
function askCarris() {
  const z = map.getZoom(), want = KIND.some(k => see[k.key] && z >= k.ask) || !layersCard.hidden || !!S.bus;
  if (ws?.readyState !== 1 || want === asked) return;
  ws.send(want ? 'carris' : 'metro'); asked = want;
}

function drawVehicles(z, dt) {
  drawn.length = 0;
  let px = z <= 13 ? 5.5 : 14;
  for (let i = 1; i < VPX.length; i++) if (z > VPX[i - 1][0] && z <= VPX[i][0]) px = VPX[i - 1][1] + (VPX[i][1] - VPX[i - 1][1]) * (z - VPX[i - 1][0]) / (VPX[i][0] - VPX[i - 1][0]);
  vWid = Math.max(2.5, px * MPP / 2 ** z); vLen = Math.max(12, 2.4 * vWid); // metres, never under real size
  if (!V.size) return;
  const T = performance.now(), b = map.getBounds(), turn = RM.matches ? 1 : 1 - Math.exp(-dt / 170);
  const [x0, y0] = toXY([b.getWest(), b.getSouth()]), [x1, y1] = toXY([b.getEast(), b.getNorth()]);
  const other = S.bus ? 0.28 : S.train || S.line ? 0.35 : 1;
  for (const o of V.values()) {
    const sel = o.id === S.bus, k = KIND[o.tram];
    if (!sel && (o.gone || !see[k.key] || z <= k.from)) continue;
    place(o, T);
    if (o.x < x0 - 100 || o.x > x1 + 100 || o.y < y0 - 100 || o.y > y1 + 100) continue;
    drawn.push(o);
    if (o.aim !== null) o.head = o.head === null ? o.aim : o.head + Math.atan2(Math.sin(o.aim - o.head), Math.cos(o.aim - o.head)) * turn;
    const a = sel ? 1 : other * Math.min(1, (z - k.from) / (k.full - k.from)), dot = o.head === null; // a dot until it moves, which shows its direction
    const dx = dot ? 0 : Math.cos(o.head), dy = dot ? 1 : Math.sin(o.head), hw = vWid * (dot ? 0.7 : 0.5), hl = dot ? hw : vLen / 2;
    if (z > 15 && !dot) trainGL.flat(0, o.x, o.y, dx, dy, hl * 1.02, hw * 1.5, BLACK, 0.35 * a, 0.35 * a);
    trainGL.flat(3, o.x, o.y, dx, dy, hl, hw, k.rgb, a, a);
  }
}
// route numbers above the vehicles, up close; the selected one's at any zoom
function placePills() {
  const z = map.getZoom(), up = mpx(vWid / 2, z) + 4, seen = new Set();
  const put = o => {
    const p = trainGL.screen(o.x, o.y, 0);
    if (!p || p[0] < 0 || p[1] < 0 || p[0] > innerWidth || p[1] > innerHeight) return;
    seen.add(o.id);
    let el = pills.get(o.id);
    if (!el) {
      el = document.createElement('button'); el.tabIndex = -1;
      el.addEventListener('click', e => { e.stopPropagation(); openBus(o.id); });
      tb.appendChild(el); pills.set(o.id, el);
    }
    if (el.textContent !== o.label) { el.textContent = o.label; el.setAttribute('aria-label', tr.vehicle[o.tram] + ' ' + o.label); }
    const cls = 'cb' + (o.tram ? ' tram' : '') + (o.id === S.bus ? ' sel' : S.bus ? ' dim' : '');
    if (el.className !== cls) el.className = cls;
    el.style.transform = `translate(${p[0].toFixed(1)}px,${(p[1] - up).toFixed(1)}px) translate(-50%,-100%)`;
  };
  if (!S.train && !S.line) {
    const sel = V.get(S.bus);
    if (sel) put(sel);
    if (z >= PILL_Z) for (const o of drawn) { if (seen.size >= PILLS) break; if (o.id !== S.bus) put(o); }
  }
  for (const [id, el] of pills) if (!seen.has(id)) { el.remove(); pills.delete(id); }
}
function busAt({ x, y }) {
  let best = null, bd = Math.max(14, mpx(vLen, map.getZoom()) / 2 + 6);
  for (const o of drawn) {
    const p = trainGL.screen(o.x, o.y, 0), d = p ? Math.hypot(p[0] - x, p[1] - y) : Infinity;
    if (d < bd) { bd = d; best = o.id; }
  }
  return best;
}

// stop and destination names, fetched at the first tap
function loadNames() {
  if (names || naming) return;
  naming = true;
  fetch('carris.json').then(r => r.ok ? r.json() : Promise.reject()).then(j => { names = j; render(); }).catch(() => {}).finally(() => { naming = false; });
}
function viewBus() {
  const o = V.get(S.bus), r = names?.routes.hasOwnProperty(o.route) && names.routes[o.route];
  const title = !names ? '' : r?.[3] || (r && r[1 + o.dir] ? tr.to(r[1 + o.dir]) : tr.vehicle[o.tram]);
  const stop = !o.gone && names?.stops.hasOwnProperty(o.stop) && names.stops[o.stop];
  return `<div class="bus"><div class="vh">${backBtn()}<span class="num${o.tram ? ' tram' : ''}">${esc(o.label)}</span><h2 class="grow">${esc(title)}</h2></div>` +
    (stop ? `<p>${esc(tr.nextStop(stop))}</p>` : '') +
    `<p class="muted">${o.gone ? tr.busGone : tr.posAge(Math.max(0, Math.round(carrisNow() / 1000 - o.at)))}</p><p class="muted foot">${tr.footBus}</p></div>`;
}
function openBus(id) {
  const o = V.get(id);
  if (!o) return;
  showLayers(false); clearQ(); loadNames();
  S.view = 'bus'; S.bus = id; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; S.line = null;
  for (const [, el] of dots) el.classList.remove('sel');
  applyLine(); render();
  map.easeTo(mo({ center: toLL([o.x, o.y]), zoom: Math.max(map.getZoom(), 16), padding: pad4(), duration: 900, essential: true }));
}
function dropBus() { if (S.bus) { S.bus = null; applyLine(); } }

// ---------- Layers ----------
const layersBtn = document.getElementById('layersBtn'), layersCard = document.getElementById('layers');
function showLayers(open) {
  if (layersCard.hidden !== open) return;
  layersCard.hidden = !open;
  layersBtn.setAttribute('aria-expanded', open);
  if (open) waitUntil = performance.now() + 5000;
  paintLayers(); askCarris();
}
// only the texts and switches change, so focus stays; above the button on computers, below the bar on phones
function paintLayers() {
  if (layersCard.hidden) return;
  const z = map.getZoom(), fresh = carrisFresh(), rows = layersCard.querySelectorAll('.ly');
  const set = (row, v) => { const el = row.querySelector('.muted'); if (el.textContent !== v) el.textContent = v; };
  set(rows[0], tr.trains(live.length));
  for (const row of [rows[1], rows[2]]) {
    const key = row.dataset.layer, i = KIND.findIndex(k => k.key === key);
    let n = 0;
    for (const o of V.values()) if (o.tram === i && !o.gone) n++;
    set(row, !see[key] ? tr.hidden : !fresh ? (performance.now() < waitUntil ? tr.loading : tr.noCarris) : z <= KIND[i].from ? tr.zoomIn(tr.count[i](n)) : tr.countNow(tr.count[i](n)));
    row.querySelector('.sw').setAttribute('aria-checked', see[key]);
  }
  const b = layersBtn.getBoundingClientRect(), w = layersCard.offsetWidth;
  layersCard.style.left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px';
  layersCard.style.top = narrow() ? bar.getBoundingClientRect().bottom + 8 + 'px' : 'auto';
  layersCard.style.bottom = narrow() ? 'auto' : innerHeight - bar.getBoundingClientRect().top + 8 + 'px';
}
layersBtn.addEventListener('click', e => {
  showLayers(layersCard.hidden);
  if (!layersCard.hidden && !e.detail) layersCard.focus(); // opened with the keyboard
});
layersCard.addEventListener('click', e => {
  const key = e.target.closest('[data-layer]')?.dataset.layer;
  if (!key) return;
  see[key] = !see[key];
  try { localStorage.setItem('layers', JSON.stringify(see)); } catch {}
  const o = V.get(S.bus);
  if (o && !see[KIND[o.tram].key]) goHome(); else render();
});
addEventListener('pointerdown', e => { if (!layersCard.contains(e.target) && !layersBtn.contains(e.target)) showLayers(false); }, true);
map.on('zoomend', () => { askCarris(); paintLayers(); });

// ---------- panel ----------
const body = document.getElementById('body');
const q = document.getElementById('q');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// what visitors type in English
const ENGLISH = { A: 'blueline', B: 'yellowline', C: 'greenline', D: 'redline', AP: 'airport' };
const badge = l => `<span class="bdg ${l}" role="img" aria-label="${esc(tr.line(M.lines[l].name))}">${CODE[l]}</span>`;
const svg = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: svg('<path d="m15 5-7 7 7 7"/>'),
  fit: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  follow: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
  star: svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>'),
  warn: svg('<path d="M12 4 2.8 20h18.4zM12 10.5v4M12 17.2v.1"/>')
};
const backBtn = () => `<button class="ibtn" data-back aria-label="${tr.back}">${ICON.back}</button>`;
const chev = '<span class="chev" aria-hidden="true">›</span>';
const minsTxt = s => s < 45 ? tr.now : Math.round(s / 60) + ' min';

const panel = document.getElementById('panel');
const ride = document.getElementById('ride');
const bar = document.querySelector('.bar');
const handle = document.getElementById('handle');
let expanded = false, peekH = 0;
const pad4 = () => narrow() ? { top: bar.offsetTop + bar.offsetHeight, bottom: peekH || innerHeight * 0.35, left: 0, right: 0 } : { top: 0, bottom: 0, left: 334, right: 0 };
const clearQ = () => { S.q = ''; q.value = ''; q.blur(); panel.classList.remove('sopen'); };
function openSearch() { panel.classList.add('sopen'); q.focus(); setExpanded(true); syncHash(); }
const searching = () => !!S.q || panel.classList.contains('sopen');
function closeSearch() { clearQ(); render(); setExpanded(false); }

// saved stations: kept in memory too, because storage can be blocked
let savedIds = [];
try { const a = JSON.parse(localStorage.getItem('saved')); if (Array.isArray(a)) savedIds = a.filter(id => ST.hasOwnProperty(id)); } catch {}
function toggleSaved(id) {
  savedIds = savedIds.includes(id) ? savedIds.filter(x => x !== id) : [...savedIds, id];
  try { localStorage.setItem('saved', JSON.stringify(savedIds)); } catch {}
  render();
}

// update the DOM in place, so focus, scroll and taps survive the once-a-second redraw
function patch(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => {
    const o = x[i];
    if (!o) a.appendChild(n);
    else if (o.nodeName !== n.nodeName) o.replaceWith(n);
    else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; }
    else if (n.nodeType === 1) {
      for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
      for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
      patch(o, n);
    }
  });
  for (const o of x.slice(y.length)) o.remove();
}
function patchHtml(el, h) { const t = document.createElement('template'); t.innerHTML = h; patch(el, t.content); }

let lastHtml = '', lastRide = '', drag = null;
function render() {
  const v = S.q ? 'search' : S.view;
  const key = v + ':' + ({ line: S.line, station: S.station, train: S.train, bus: S.bus }[v] || '');
  const fresh = body.dataset.vk !== key;
  if (fresh) {
    body.dataset.vk = key;
    expanded = v === 'search' || v === 'about' || panel.classList.contains('sopen');
    panel.classList.toggle('ishome', v === 'home');
    panel.classList.toggle('isabout', v === 'about');
    panel.classList.remove('anim');
  }
  sweep();
  if (v === 'line') renderLine(fresh);
  else if (!drag || fresh) { // a redraw would undo the slider's drag styles
    const h = v === 'search' ? viewSearch() : v === 'station' ? viewStation() : v === 'train' ? viewTrain() : v === 'bus' ? viewBus() : v === 'about' ? viewAbout() : viewHome();
    if (fresh) body.innerHTML = lastHtml = h;
    else if (h !== lastHtml) {
      const sl = body.querySelector('.slider'), left = sl?.scrollLeft, from = sl?.dataset.from;
      patchHtml(body, lastHtml = h);
      const now2 = body.querySelector('.slider');
      // keep the same stop under the thumb when one drops off the front of the slider
      if (sl && now2 === sl && from !== sl.dataset.from) sl.scrollLeft = Math.max(0, left - (sl.dataset.from - from) * (sl.querySelector('li')?.offsetWidth || 0));
    }
  }
  if (fresh) body.scrollTop = 0;
  paintClosed();
  renderRide();
  layout();
  syncHash();
  askCarris(); paintLayers();
}
setInterval(() => { refresh(); render(); }, 1000);

// stations closed by a strike fade while it is in force, and before that while the list of open ones is open
function paintClosed() {
  const st = strikeNow(), fade = st && (st.on || S.openList);
  for (const [s, el] of dots) el.classList.toggle('closed', !!fade && !st.open.includes(s.id));
}
// the warning on the home panel, which opens the list of open stations
function strikeWarn() {
  const st = strikeNow();
  if (!st) return '';
  const list = () => '<div class="opens">' + LINE_IDS.map(l => `<h4>${badge(l)}${esc(M.lines[l].name)}</h4><div>` +
    LO[l].filter(([id]) => st.open.includes(id)).map(([id]) => `<button data-station="${esc(id)}">${esc(ST[id].name)}</button>`).join('') + '</div>').join('') + '</div>';
  return `<div><button class="alert warn" data-strike aria-expanded="${S.openList}">${ICON.warn}<span>${esc(tr.strike)}${st.on ? ' ' + esc(tr.strikeLive) : ''} ${esc(tr.strikeCarris)}<b>${S.openList ? tr.hideOpen : tr.seeOpen}</b></span></button>${S.openList ? list() : ''}</div>`;
}
// says so when a line follows the timetable while others are live
const ttNote = l => isLive && !on[l] ? ' · ' + tr.ttTag : '';
// a saved station with the next train each way, on each of its lines
function savedRow(id) {
  const deps = departures(id);
  const rows = ST[id].lines.map(l => [l, [-1, 1].map(dir => deps.find(d => d.line === l && d.dir === dir)).filter(Boolean)]).filter(([, next]) => next.length);
  return `<button class="row sv" data-station="${esc(id)}"><span class="top"><span class="grow name">${esc(ST[id].name)}</span>${rows.length ? '' : ST[id].lines.map(badge).join('')}${chev}</span>` +
    (rows.map(([l, next]) => `<span class="nx">${badge(l)}${next.map(d => `<span class="to">${d.dir > 0 ? '↓' : '↑'} ${esc(d.head)}</span><b>${minsTxt(d.wait)}</b>`).join('')}</span>`).join('') ||
      `<span class="muted">${ST[id].lines.some(l => on[l]) || strikeService() ? tr.noTrains : tr.noMore}</span>`) + '</button>';
}
function viewHome() {
  const n = live.length;
  const per = Object.fromEntries(LINE_IDS.map(l => [l, live.filter(t => t.p.line === l).length]));
  const { day, sec } = now();
  let first = '';
  if (!n && !strikeService() && !(isLive && activeTrains().length)) {
    const next = M.trips[dayType(day)].find(([, t0]) => t0 > sec);
    first = next ? tr.firstTrains(hhmm(next[1])) : tr.resumes;
  }
  const notes = [S.msg && tr[S.msg], first].filter(Boolean).map(esc);
  const count = `<span class="dot" ${n ? '' : 'style="background:#b0b5bb;box-shadow:none"'}></span><span>${tr.running(n, `<b>${n}</b>`)}</span>`;
  const pills = '<div class="pills">' + LINE_IDS.map(l => `<button data-line="${l}" aria-label="${esc(M.lines[l].name)}: ${tr.trains(per[l])}${ttNote(l)}"${ttNote(l) ? ' class="tt"' : ''}>${badge(l)}${per[l]}${alertOf(l) ? '<i class="dot old"></i>' : ''}</button>`).join('') + '</div>';
  return '<div class="home">' + strikeWarn() +
    // phones: what the closed sheet ends on
    `<div class="peek"><div class="count">${count}</div>${notes.length ? notes.map(x => `<p class="muted">${x}</p>`).join('') : pills}</div>` +
    (S.msg ? `<p class="muted wide">${esc(tr[S.msg])}</p>` : '') +
    `<div class="live">${count}</div>` +
    (first ? `<p class="muted wide">${esc(first)}</p>` : '') +
    (savedIds.length ? `<div class="sec"><h3>${tr.saved}</h3></div>` + savedIds.map(savedRow).join('') + `<div class="sec"><h3>${tr.lines}</h3></div>` : '') +
    LINE_IDS.map(l => `<button class="row line-row" data-line="${l}">${badge(l)}
      <span class="grow"><span class="name">${esc(M.lines[l].name)}</span>${alertOf(l) ? '<span class="dot sm old al"></span>' : ''}<br><span class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</span></span>
      <span class="muted trains">${tr.trains(per[l])}${ttNote(l)}</span>${chev}</button>` + (alertOf(l) ? `<div class="alert" lang="pt">${esc(alertOf(l))}</div>` : '')).join('') +
    '</div>';
}

function viewSearch() {
  const k = norm(S.q);
  const lines = LINE_IDS.filter(l => ENGLISH[l].startsWith(k) || [TXT.pt, TXT.en].some(t => norm(t.line(M.lines[l].name)).includes(k)));
  const sts = M.stations.filter(s => norm(s.name).includes(k) || ENGLISH[s.id]?.startsWith(k)).sort((a, b) => norm(a.name).indexOf(k) - norm(b.name).indexOf(k));
  if (!lines.length && !sts.length) return `<p class="muted" style="padding:12px 0">${tr.noMatch}</p>`;
  return '<div class="results">' +
    lines.map(l => `<button data-line="${l}">${badge(l)}${esc(tr.line(M.lines[l].name))}</button>`).join('') +
    sts.map(s => `<button data-station="${esc(s.id)}"><span class="grow">${esc(s.name)}</span>${s.lines.map(badge).join('')}</button>`).join('') +
    '</div>';
}

function departures(sid) {
  return [...(isLive ? liveDepartures(sid) : []).filter(d => on[d.line]), ...(ST[sid].lines.every(l => on[l]) ? [] : ttDepartures(sid)).filter(d => !on[d.line])];
}
function ttDepartures(sid) {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day)) {
    if (strike(d)) continue;
    for (const [pi, t0] of M.trips[dayType(d)]) {
      const p = P[pi], i = p.idx[sid];
      if (i === undefined || i === p.st.length - 1) continue;
      const dep = t0 + p.times[2 * i + 1] + off;
      if (dep >= sec - 20 && dep < sec + 3 * 3600) out.push({ line: p.line, head: p.head, dir: p.dir, dep, key: d + ':' + pi + ':' + t0, wait: dep - sec, startsHere: i === 0 });
    }
  }
  return out.sort((a, b) => a.dep - b.dep);
}

function liveDepartures(sid) {
  const rel = srv() / 1000, out = [], seen = new Set();
  for (const train of feed.trains) for (const [stop, arr, dir, dest] of train.s) {
    const key = 'L' + train.id;
    if (stop !== sid || arr <= rel - 20 || !nb(train.line, sid, dir) || seen.has(key + dir)) continue; // no station beyond: it ends here
    seen.add(key + dir);
    out.push({ line: train.line, head: ST[dest].name, dir, dep: arr, key, wait: arr - rel, startsHere: !nb(train.line, sid, -dir) });
  }
  return out.sort((a, b) => a.dep - b.dep);
}

function viewStation() {
  const s = ST[S.station];
  const deps = departures(s.id), st = strikeNow();
  const dist = S.userPos ? Math.round(distM(S.userPos, [s.lon, s.lat])) : null;
  let html = `<div class="vh">${backBtn()}<h2 class="grow">${esc(s.name)}</h2><button class="ibtn star" data-save aria-pressed="${savedIds.includes(s.id)}" aria-label="${tr.save}">${ICON.star}</button></div>
    <div class="badges">${s.lines.map(l => `<button class="ibtn" data-line="${l}" aria-label="${esc(tr.showLine(M.lines[l].name))}">${badge(l)}</button>`).join('')}</div>` +
    (dist != null && S.near === s.id ? `<p class="muted">${tr.fromYou(dist < 1000 ? dist + ' m' : km(dist))}</p>` : '') +
    (st ? `<div class="alert warn">${ICON.warn}<span>${st.open.includes(s.id) ? tr.strikeOpen : tr.strikeClosed}</span></div>` : '') +
    s.lines.filter(alertOf).map(l => `<div class="alert warn">${badge(l)}<span lang="pt">${esc(alertOf(l))}</span></div>`).join('') +
    `<div class="sec"><h3>${tr.arrivals}</h3><span class="muted">${s.lines.some(l => on[l]) ? '<span class="dot sm"></span>' + tr.liveTag + s.lines.filter(l => !on[l]).map(l => ` · ${esc(M.lines[l].name)}: ${tr.ttTag}`).join('') : tr.ttTag}</span></div>`;
  for (const l of s.lines) {
    const groups = {};
    for (const d of deps) if (d.line === l) (groups[d.head] ||= []).push(d);
    const gs = Object.entries(groups).sort((a, b) => a[1][0].dir - b[1][0].dir || a[0].localeCompare(b[0]));
    if (!gs.length) { html += `<h4>${esc(M.lines[l].name)}</h4><p class="muted">${on[l] || strikeService() ? tr.noTrains : tr.noMore}</p>`; continue; }
    for (const [head, list] of gs) {
      // arrows match the line diagram: direction 1 runs down it
      html += `<h4>${list[0].dir > 0 ? '↓' : '↑'} ${esc(tr.to(head))}</h4>` + list.slice(0, 3).map(d => {
        const m = minsTxt(d.wait).split(' ');
        return `<button class="dep" data-train="${esc(d.key)}">${badge(l)}<span class="to">${esc(head)}</span><span class="t"><b>${m[0]}</b>${m[1] ? ` <span>${m[1]}</span>` : ''}</span></button>`;
      }).join('');
    }
  }
  return html;
}

// everything the train view and the ride card say about where a train is
function trainInfo(t) {
  const p = t.p, n = p.st.length, name = i => ST[p.st[i]].name;
  const metres = i => Math.abs(p.ms[i] - t.m);
  const dist = i => { const r = Math.round(metres(i) / 10) * 10; return r < 1000 ? r + ' m' : km(metres(i)); };
  const eta = i => t.gone ? '–' : minsTxt(p.times[2 * i] - t.rel);
  const moving = !t.done && !t.gone && !t.dwell && !t.held && t.rel >= 0;
  let a, f = 0; // progress bar: from stop a to stop a + 1
  if (t.done) { a = n - 2; f = 1; }
  else if (t.dwell) { a = Math.min(t.i, n - 2); if (t.i === n - 1) f = 1; }
  else { a = Math.max(0, t.i - 1); f = Math.max(0, Math.min(1, (t.m - p.ms[a]) / ((p.ms[a + 1] - p.ms[a]) || 1))); }
  const status = t.gone ? tr.gone
    : t.rel < 0 ? tr.leaves(name(0), hhmm(t.t0 + (t.d - now().day) * 86400))
    : t.done ? tr.arrived(name(n - 1))
    : t.dwell ? tr.stopped(name(t.i))
    : t.held ? tr.waiting(name(t.i))
    : tr.moving(name(t.i), eta(t.i));
  // phones show just this: the slider right below already says which stop, how far and when
  const short = t.gone || t.rel < 0 || t.done || t.dwell ? '' : t.held ? tr.waitingShort : tr.movingShort;
  const prog = `<div class="prog" style="--c:${COLOR[p.line]}"><div class="trk"><i style="transform:scaleX(${f.toFixed(3)})"></i></div><div class="ends"><span>${esc(name(a))}</span><span>${esc(name(a + 1))}</span></div></div>`;
  return { n, name, metres, dist, eta, moving, status, short, prog, from: t.done ? n - 1 : t.i };
}

function viewTrain() {
  const t = findTrain(S.train), p = t.p, l = p.line, x = trainInfo(t), stopped = t.dwell && !t.done && !t.gone;
  const rest = [];
  for (let i = x.from; i < x.n; i++) rest.push(i);
  const slider = rest.map((i, k) => `<li${k ? '' : ' class="cur"'}><b>${esc(x.name(i))}</b><span>${x.eta(i)}${!k && x.metres(i) >= 5 ? ' · ' + x.dist(i) : ''}</span></li>`).join('');
  const shown = S.more ? rest : rest.slice(0, 6), hidden = rest.length - shown.length;
  return `<div class="vh">${backBtn()}<button class="ibtn" data-line="${l}" aria-label="${esc(tr.showLine(M.lines[l].name))}">${badge(l)}</button><h2 class="grow">${esc(tr.to(p.head))}</h2><button class="ibtn tog" data-follow aria-pressed="${S.follow}" aria-label="${tr.followTrain}">${ICON.follow}</button></div>
    <p class="status"><span class="dot" style="background:${COLOR[l]}"></span>${x.short ? `<span class="d">${esc(x.status)}</span><span class="m">${x.short}</span>` : `<span>${esc(x.status)}</span>`}</p>
    <div class="slider${stopped ? ' stopped' : ''}" data-from="${t.live ? rank(l, p.st[x.from]) * p.dir : x.from}" style="--c:${COLOR[l]}"><ol>${slider}</ol></div>
    ${x.prog}
    <div class="acts"><button class="primary" data-follow>${S.follow ? tr.stopFollow : tr.follow}</button><button data-line="${l}">${tr.wholeLine}</button></div>
    <div class="sec"><h3>${tr.nextStops}</h3></div>
    <ol class="next" style="--c:${COLOR[l]}">${shown.map(i => `<li><button data-station="${esc(p.st[i])}"><span class="grow">${esc(x.name(i))}</span><span class="muted">${x.eta(i)}</span></button></li>`).join('')}</ol>
    ${hidden ? `<button class="more" data-more>${esc(tr.more(hidden, p.head))}</button>` : ''}
    <p class="muted foot">${t.live ? tr.footLive : tr.footTt}</p>`;
}

// card at the top right while following (CSS shows it on wide screens only)
function renderRide() {
  const on = !!(S.follow && S.train);
  ride.hidden = !on;
  if (!on) return;
  const t = findTrain(S.train), p = t.p, x = trainInfo(t);
  const next = x.moving ? `${tr.next(`<b>${esc(x.name(t.i))}</b>`)} · ${x.dist(t.i)} · ${x.eta(t.i)}` : esc(x.status);
  const h = `<div class="vh">${badge(p.line)}<h2 class="grow">${esc(tr.to(p.head))}</h2><button class="stop" data-stop>${tr.stop}</button></div><p>${next}</p>${x.prog}`;
  if (h !== lastRide) patchHtml(ride, lastRide = h);
}

function renderLine(fresh) {
  const l = S.line, ord = LO[l], trains = live.filter(t => t.p.line === l), n = trains.length;
  if (fresh) {
    body.innerHTML = `<div class="vh">${backBtn()}${badge(l)}<div class="grow"><h2>${esc(tr.line(M.lines[l].name))}</h2><p class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</p></div><button class="ibtn" data-fit aria-label="${tr.showWhole}">${ICON.fit}</button></div>
      <div class="alert" lang="pt" data-al></div>
      <p class="count" data-n></p>
      <div class="sec"><h3>${tr.stations}</h3><span class="muted">${tr.stops(ord.length)}</span></div>
      <div class="diag" style="--c:${COLOR[l]}"><ol>${ord.map(([id]) => {
        const other = ST[id].lines.filter(x => x !== l);
        return `<li><button class="stn${other.length ? ' x' : ''}" data-station="${esc(id)}"><b class="grow">${esc(ST[id].name)}</b>${other.map(badge).join('')}</button></li>`;
      }).join('')}</ol><div data-mk></div></div>`;
  }
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const al = body.querySelector('[data-al]');
  set(al, alertOf(l)); al.hidden = !al.textContent;
  const count = body.querySelector('[data-n]'), ct = tr.running(n, `<b>${n}</b>`) + ttNote(l);
  if (count.innerHTML !== ct) count.innerHTML = ct;
  const mk = body.querySelector('[data-mk]'), have = new Map([...mk.children].map(e => [e.dataset.train, e]));
  for (const t of trains) {
    let e = have.get(t.key);
    if (e) have.delete(t.key); else { e = document.createElement('button'); e.dataset.train = t.key; mk.appendChild(e); }
    let k = 0; while (k < ord.length - 2 && ord[k + 1][1] <= t.m) k++;
    const f = Math.max(0, Math.min(1, (t.m - ord[k][1]) / ((ord[k + 1][1] - ord[k][1]) || 1)));
    const cls = `mk ${l}${t.p.dir > 0 ? ' dn' : ''}`, top = +((k + f + 0.5) / ord.length * 100).toFixed(3) + '%', lab = tr.trainTo(t.p.head);
    if (e.className !== cls) e.className = cls;
    if (e.style.top !== top) e.style.top = top;
    if (e.ariaLabel !== lab) e.ariaLabel = lab;
  }
  for (const e of have.values()) e.remove();
}

const KEYS = ['N', 'F', '/', 'Esc', '← → ↑ ↓', '+ −']; // labels in TXT, same order
function viewAbout() {
  const day = now().day, expired = ymd(day) > M.feed.end;
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  return `<div class="about"><div class="vh">${backBtn()}<h2 class="grow">${tr.about}</h2></div><div class="ab"><p class="muted sub">Metropolitano</p>
    <p class="tag">${tr.tag}</p>
    <p>${tr.howText}</p>
    ${expired ? `<p>${tr.expired}</p>` : ''}
    <p>${tr.privacyText}</p>
    <p class="muted">${tr.dataText(link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'), link('https://openfreemap.org', 'OpenFreeMap'), link('https://openmaptiles.org/', 'OpenMapTiles'))}</p>
    <p class="muted">${tr.madeBy(link('https://portfolio.jose-maria-martins.workers.dev/', 'José Maria Martins'))} ${link('https://github.com/Jose-Maria-Martins/metrolisboa', tr.source)}</p>
    <div class="langs">${[['en', 'English'], ['pt', 'Português']].map(([k, name]) => `<button data-lang="${k}" lang="${TXT[k].code}" aria-pressed="${k === lang}">${name}</button>`).join('')}</div>
    <div class="keys"><h3>${tr.keysHead}</h3>${KEYS.map((k, i) => `<div><span>${k.split(' ').map(x => `<kbd class="k">${esc(x)}</kbd>`).join('')}</span>${tr.keys[i]}</div>`).join('')}</div></div></div>`;
}

// ---------- mobile bottom sheet ----------
// peek shows everything down to this element; the rest sits below the screen
function peekEl() {
  switch (body.dataset.vk.split(':')[0]) {
    case 'home': return body.querySelector('.peek');
    case 'train': return body.querySelector(S.follow ? '.slider' : '.acts');
    case 'bus': return body.querySelector('.bus');
    case 'station': case 'line': return body.lastElementChild; // as tall as it is, up to half the screen
    default: return body.querySelector('.vh, button, p');
  }
}
const sheetY = () => expanded ? 0 : Math.max(0, panel.offsetHeight - peekH);
function layout() {
  handle.setAttribute('aria-expanded', expanded);
  panel.classList.toggle('exp', expanded);
  panel.classList.toggle('riding', S.follow);
  if (!narrow()) { panel.style.transform = ''; return; }
  const el = peekEl(), was = peekH;
  if (el) {
    const h = el.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + body.scrollTop + (body.dataset.vk === 'home:' ? 0 : 8) + parseFloat(getComputedStyle(panel).paddingBottom);
    peekH = Math.round(Math.min(innerHeight * 0.5, h));
  }
  if (!sheet?.moved) panel.style.transform = `translateY(${sheetY()}px)`;
  if (peekH !== was && S.follow && S.train) map.setPadding(pad4());
}
function setExpanded(v) {
  expanded = v;
  if (!v) body.scrollTop = 0;
  panel.classList.add('anim');
  layout();
}
let sheet = null, dragged = false;
// the title drags the sheet; until it is fully open its content can't scroll, so that drags it too
panel.addEventListener('pointerdown', e => {
  if (!narrow() || e.button || e.target.closest('input, label')) return;
  const top = e.target.closest('header, .vh');
  if (top ? e.target.closest('button:not(.handle)') : expanded || drag) return;
  sheet = { y: e.clientY, from: sheetY(), moved: false };
});
// on window: a quick mouse drag leaves the panel before the first move arrives
addEventListener('pointermove', e => {
  if (!sheet) return;
  const dy = e.clientY - sheet.y;
  if (!sheet.moved) {
    if (Math.abs(dy) < 6) return;
    sheet.moved = true; panel.classList.remove('anim');
  }
  panel.style.transform = `translateY(${Math.max(0, Math.min(panel.offsetHeight - peekH, sheet.from + dy))}px)`;
});
function endSheet(e) {
  if (!sheet) return;
  const { y, moved } = sheet, dy = e.clientY - y; sheet = null;
  if (!moved) return;
  dragged = true; setTimeout(() => { dragged = false; }); // swallow the click that ends a drag
  setExpanded(e.type === 'pointercancel' || Math.abs(dy) < 30 ? expanded : dy < 0);
}
addEventListener('pointerup', endSheet); addEventListener('pointercancel', endSheet);
panel.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
handle.addEventListener('click', () => setExpanded(!expanded));
// keyboard focus moving below the fold opens the sheet
panel.addEventListener('focusin', e => { if (narrow() && !expanded && e.target.matches(':focus-visible') && e.target.getBoundingClientRect().bottom > innerHeight) setExpanded(true); });
addEventListener('resize', () => { srcHtml = ''; paintSrc(); render(); });

// ---------- URL ----------
// our own "s" parameter next to MapLibre's "c", which is left alone
function syncHash() {
  const v = S.view === 'about' ? S.under : S.view;
  const id = { line: S.line, station: S.station, train: S.train }[v];
  const parts = location.hash.slice(1).split('&').filter(x => x && !x.startsWith('s='));
  if (id) parts.push(`s=${v}:${id}`);
  const hash = parts.length ? '#' + parts.join('&') : '';
  if (leaving) return;
  let d = history.state?.d || 0;
  const want = depth(), url = location.pathname + location.search + hash;
  if (want < d) { leaving = url; history.go(want - d); }
  else if (want > d) while (d < want) history.pushState({ d: ++d }, '', url);
  else if (hash !== location.hash) history.replaceState(history.state, '', url);
}
// the browser's Back button does what the back arrow does: one history entry per step away from home
let leaving = ''; // the address to keep while our own back arrow drops entries
const depth = () => level(S.view) + (searching() ? 1 : 0);
const level = v => v === 'home' ? 0 : v === 'line' || v === 'bus' ? 1 : v === 'about' ? 1 + level(S.under) : v === 'station' ? (S.ret ? 2 : 1) : S.prev ? (S.ret ? 3 : 2) : S.pl ? 2 : 1;
addEventListener('popstate', () => {
  if (!history.state) { // a link pasted into this tab
    history.replaceState({ d: 0 }, '');
    leaving = '-'; clearQ(); goHome(); leaving = '';
    return restore();
  }
  if (leaving) history.replaceState(history.state, '', leaving);
  else { leaving = '-'; while (depth() > (history.state?.d || 0)) goBack(); }
  leaving = '';
  syncHash();
});
function runningTrain(key) {
  if (/^L\d+[ABCD]$/.test(key)) return on[key.slice(-1)] && LT.has(key) && !LT.get(key).gone;
  if (!/^\d+:\d+:\d+$/.test(key) || on[P[key.split(':')[1]]?.line]) return false;
  const [d, pi, t0] = key.split(':').map(Number), { day } = now();
  return Math.abs(d - day) <= 1 && M.trips[dayType(d)].some(([a, b]) => a === pi && b === t0) && !findTrain(key).done;
}
function restore() {
  const [kind, ...rest] = (new URLSearchParams(location.hash.slice(1)).get('s') || '').split(':'), id = rest.join(':');
  if (kind === 'line' && LINE_IDS.includes(id)) pickLine(id);
  else if (kind === 'station' && ST.hasOwnProperty(id)) openStation(id, true);
  else {
    render();
    // a train link needs to know which source is in use: give the first answer a moment
    if (kind === 'train') Promise.race([first, new Promise(r => setTimeout(r, 2500))]).then(() => { if (S.view === 'home' && runningTrain(id)) openTrain(id, true); });
  }
}

// ---------- actions ----------
function openStation(id, fly) {
  S.ret = S.view === 'line' ? S.line : S.view === 'train' ? S.ret : null;
  showLayers(false); dropBus(); clearQ(); S.view = 'station'; S.station = id; S.follow = false; S.train = null;
  for (const [s, el] of dots) el.classList.toggle('sel', s.id === id);
  render();
  if (fly) { const s = ST[id]; map.flyTo(mo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 15.2), padding: pad4(), essential: true })); }
}
function openTrain(key, follow) {
  if (S.view !== 'train') { S.prev = S.view === 'station' ? S.station : null; S.pl = S.view === 'line'; }
  if (S.train !== key) S.more = false;
  showLayers(false); dropBus(); clearQ(); S.view = 'train'; S.train = key; S.follow = !!follow;
  if (follow) { S.settle = 1800; S.tz = narrow() ? 18.3 : 18.9; S.tp = 68; }
  render();
}
function toggleFollow() {
  if (S.follow) S.follow = false;
  else if (S.view === 'train') return openTrain(S.train, true);
  else { S.follow = true; S.settle = 1000; }
  render();
}
function openAbout() { if (S.view !== 'about') S.under = S.view; clearQ(); S.view = 'about'; render(); }
function closeAbout() { S.view = S.under === 'about' ? 'home' : S.under; render(); }
function goHome() { dropBus(); S.view = 'home'; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; if (S.line) { S.line = null; applyLine(); } for (const [, el] of dots) el.classList.remove('sel'); render(); }
function goBack() {
  if (searching()) closeSearch();
  else if (S.view === 'about') closeAbout();
  else if (S.view === 'train' && S.prev) openStation(S.prev, false);
  else if ((S.view === 'train' && S.pl) || (S.view === 'station' && S.ret)) pickLine(S.view === 'train' ? S.line : S.ret);
  else goHome();
}
function applyLine() {
  mapEl.classList.toggle('dimmed', !!(S.line || S.bus)); // a selected bus or tram fades every line
  for (const [s, el] of dots) el.classList.toggle('on', !!S.line && s.lines.includes(S.line));
  if (!map.getLayer('track')) return;
  const dim = (on, off) => S.line ? ['case', ['==', ['get', 'id'], S.line], on, off] : S.bus ? off : on;
  map.setPaintProperty('track', 'line-opacity', dim(1, 0.3));
  map.setPaintProperty('track-case', 'line-opacity', dim(1, 0.22));
  map.setPaintProperty('track-edge', 'line-opacity', dim(0.9, 0.2));
  for (const { id } of map.getStyle().layers) if (/^(ties|rail-?1)/.test(id)) map.setFilter(id, S.line || S.bus ? ['==', ['get', 'id'], S.line || ''] : null);
}
// room left round a fit: beside the panel on wide screens
const fitPad = (top = 30, bottom = 30) => narrow() ? { top, bottom, left: 30, right: 30 } : { top: 60, bottom: 100, left: 352, right: 110 };
// zoom out no further than where the whole network fits this screen
const NET = M.stations.reduce((b, s) => b.extend([s.lon, s.lat]), new maplibregl.LngLatBounds());
function limitZoom() {
  const pad = fitPad(), own = map.getPadding(); // cameraForBounds adds the map's own padding on top
  for (const k in pad) pad[k] -= own[k];
  const cam = map.cameraForBounds(NET, { padding: pad });
  if (cam) map.setMinZoom(Math.max(10.5, cam.zoom - 0.3));
}
// a first visit starts above Baixa-Chiado, then glides down to the nearest train
function glideIn() {
  const c = [ST.BC.lon, ST.BC.lat], d = t => distM(c, trainPose(t).center);
  const t = live.reduce((a, b) => a && d(a) <= d(b) ? a : b, null);
  if (moved || S.view !== 'home' || !t) return;
  map.easeTo(mo({ center: trainPose(t).center, zoom: 16.3, pitch: 62, bearing: 10, duration: 9000, easing: x => 1 - (1 - x) ** 3 }));
}
if (!hasCam && !last) {
  map.setPadding(pad4());
  Promise.all([map.once('load'), Promise.race([first, new Promise(r => setTimeout(r, 2500))])]).then(glideIn);
}
map.on('load', limitZoom);
map.on('resize', limitZoom);
function fitLine(l) {
  const b = new maplibregl.LngLatBounds();
  for (const pt of M.lines[l].pts) b.extend(pt);
  const pad = pad4();
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); // fitBounds adds its own on top
  map.fitBounds(b, mo({ padding: fitPad(pad.top + 20, pad.bottom + 20), pitch: 45, duration: 900 }));
}
function pickLine(l, stay) {
  if (!stay) { showLayers(false); clearQ(); }
  dropBus(); S.line = l; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null;
  for (const [, el] of dots) el.classList.remove('sel');
  applyLine();
  S.view = 'line'; render();
  if (!stay) fitLine(l);
}
function distM(a, b) { return Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY); }

body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.line) pickLine(b.dataset.line);
  else if (b.dataset.station) openStation(b.dataset.station, true);
  else if (b.dataset.train) openTrain(b.dataset.train, true);
  else if ('follow' in b.dataset) toggleFollow();
  else if ('strike' in b.dataset) { S.openList = !S.openList; render(); if (S.openList && narrow()) setExpanded(true); }
  else if ('fit' in b.dataset) { if (narrow()) setExpanded(false); fitLine(S.line); }
  else if ('save' in b.dataset) toggleSaved(S.station);
  else if ('more' in b.dataset) {
    S.more = true; render();
    if (!e.detail) body.querySelectorAll('.next button')[6]?.focus({ preventScroll: true }); // keyboard: the button is gone
  }
  else if ('back' in b.dataset) goBack();
  else if (b.dataset.lang) setLang(b.dataset.lang);
});
ride.addEventListener('click', e => { if (e.target.closest('[data-stop]')) { S.follow = false; render(); } });
// dragging or rotating the map stops following (handled above): show it at once
map.on('dragstart', () => render());
map.on('rotatestart', e => { if (e.originalEvent) render(); });
// mouse drag-to-scroll for the stops slider (touch and trackpad scroll natively)
body.addEventListener('pointerdown', e => {
  const sl = e.pointerType === 'mouse' && !e.button && e.target.closest('.slider'); if (!sl) return;
  drag = { sl, x: e.clientX, l: sl.scrollLeft }; sl.style.scrollSnapType = 'none'; sl.style.cursor = 'grabbing'; sl.setPointerCapture(e.pointerId);
});
body.addEventListener('pointermove', e => { if (drag) drag.sl.scrollLeft = drag.l - (e.clientX - drag.x); });
const endDrag = () => { if (drag) { drag.sl.style.scrollSnapType = ''; drag.sl.style.cursor = ''; drag = null; } };
body.addEventListener('pointerup', endDrag); body.addEventListener('pointercancel', endDrag);
q.addEventListener('input', () => { S.q = q.value.trim(); render(); });
q.addEventListener('focus', () => { if (narrow() && !panel.classList.contains('sopen')) openSearch(); });
q.addEventListener('keydown', e => {
  if (e.key === 'Enter') { body.querySelector('.results button')?.click(); q.blur(); }
  if (e.key === 'Escape') { e.stopPropagation(); q.blur(); closeSearch(); }
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key, pan = { ArrowLeft: [-120, 0], ArrowRight: [120, 0], ArrowUp: [0, -120], ArrowDown: [0, 120] }[k];
  if (k === '/') { e.preventDefault(); openSearch(); }
  else if (k === 'Escape') {
    if (!layersCard.hidden) { showLayers(false); layersBtn.focus(); }
    else if (S.view === 'about') closeAbout();
    else if (S.follow) { S.follow = false; render(); }
    else if (S.view !== 'home') goBack();
  }
  else if (k === 'n' || k === 'N') document.getElementById('near').click();
  else if (k === 'f' || k === 'F') { if (S.train) toggleFollow(); }
  else if (pan) { e.preventDefault(); S.follow = false; render(); map.panBy(pan, mo({ duration: 300 })); }
  else if (k === '+' || k === '=') map.zoomIn();
  else if (k === '-' || k === '_') map.zoomOut();
  else if (k === '?') openAbout();
});

document.getElementById('near').addEventListener('click', () => {
  if (!navigator.geolocation) { S.msg = 'noGeo'; goHome(); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    const u = [pos.coords.longitude, pos.coords.latitude];
    S.userPos = u;
    const best = M.stations.reduce((a, s) => distM(u, [s.lon, s.lat]) < distM(u, [a.lon, a.lat]) ? s : a);
    S.near = best.id; S.msg = '';
    openStation(best.id, true);
  }, () => { S.msg = 'geoFail'; goHome(); }, { enableHighAccuracy: true, timeout: 10000 });
});
document.getElementById('sclose').addEventListener('click', closeSearch);
document.getElementById('compass').addEventListener('click', () => map.easeTo(mo({ bearing: 0, duration: 600 })));
document.getElementById('infoBtn').addEventListener('click', () => { if (S.view === 'about') closeAbout(); else openAbout(); });

// clock + feed note
function tick() {
  const { day, sec } = now();
  document.getElementById('clock').textContent = hhmm(sec - 30);
  const d = new Date(day * 864e5);
  document.getElementById('date').textContent = tr.date(tr.days[d.getUTCDay()], d.getUTCDate(), tr.months[d.getUTCMonth()]);
}
tick(); setInterval(tick, 5000);

// switch in place: view, train, camera and follow stay; whatever was cached is redrawn
function setLang(l) {
  if (l === lang) return;
  lang = l; tr = TXT[l];
  try { localStorage.setItem('lang', l); } catch {}
  applyStatic(); mapLang(); tick();
  for (const B of badges.values()) B.el.remove();
  badges.clear(); lastLab = 0;
  for (const el of pills.values()) el.remove();
  pills.clear();
  lastHtml = lastRide = '';
  if (body.dataset.vk.startsWith('line:')) { const y = body.scrollTop; renderLine(true); body.scrollTop = y; } // built once, so build it again
  render();
  map.triggerRepaint();
}
for (const b of document.querySelectorAll('.lng')) b.addEventListener('click', () => setLang(lang === 'pt' ? 'en' : 'pt'));
connect();
if (!history.state) history.replaceState({ d: 0 }, '');
restore();
boot('first view');
})();
