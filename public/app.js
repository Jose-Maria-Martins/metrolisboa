{
const M = window.METRO;
const COLOR = { A: '#4E84C4', B: '#F4BC18', C: '#00AAA6', D: '#DF096F' };
const LINE_IDS = ['A', 'B', 'C', 'D'];
const CODE = { A: 'Az', B: 'Am', C: 'Vd', D: 'Vm' };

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
// piece of track between two distances, shifted to the right-hand track: [x, y, dirX, dirY]
function piece(g, m0, m1, off) {
  const a = at(g, m0), b = at(g, m1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
  return [(a[0] + b[0]) / 2 + uy * off, (a[1] + b[1]) / 2 - ux * off, ux, uy];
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
  const near = b && distM(a, b) <= 40;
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

function activeTrains() {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day).slice(0, 2)) {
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
const DW = 22;
const RUN = { A: {}, B: {}, C: {}, D: {} }; // seconds from leaving a stop to reaching the next
for (const [l, st, times] of M.patterns) for (let i = 1; i < st.length; i++) RUN[l][st[i - 1] + '>' + st[i]] = times[2 * i] - times[2 * i - 1];
const run = (l, a, b) => RUN[l][a + '>' + b] || 80;
const LT = new Map();
let feed = null, skew = 0, polledAt = 0, polling = false, isLive = false;
const srv = () => Date.now() + skew;
function pattern(line, rows, dir, head) { // rows: [stop, arrival, departure]
  const st = rows.map(r => r[0]);
  return { line, st, times: rows.flatMap(r => [r[1], r[2]]), head, ms: st.map(s => M.lines[line].m[s]), idx: Object.fromEntries(st.map((s, i) => [s, i])), dur: rows[rows.length - 1][2], dir };
}
function liveTrip(tr) {
  const l = tr.line, m = M.lines[l].m, [first, t0, dir, dest] = tr.s[0], leg = [[first, t0]];
  let j = 1;
  for (; j < tr.s.length && tr.s[j][2] === dir; j++) if ((m[tr.s[j][0]] - m[leg[leg.length - 1][0]]) * dir > 0) leg.push(tr.s[j]);
  // most termini list only the departure: estimate the arrival there
  const [end, endAt] = leg[leg.length - 1], turn = tr.s[j]?.[0];
  if (turn && turn !== end && nb(l, end, dir) === turn) leg.push([turn, endAt + DW + run(l, end, turn)]);
  const back = nb(l, first, -dir), ahead = nb(l, first, dir);
  if (!back && leg.length < 2) leg.push([ahead, t0 + run(l, first, ahead)]);
  const rows = leg.map(([s, a], i) => [s, a, !i && !back ? a : a + Math.min(DW, 0.3 * ((leg[i + 1]?.[1] ?? Infinity) - a))]);
  if (back) { const d = t0 - run(l, back, first); rows.unshift([back, d, d]); }
  // about to start from a terminus it may still be rolling into: show that last stretch first
  let roll = null;
  const q = tr.p;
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
    held = gap < -1;
    m = gap < 0 && gap > -150 ? t.m : t.m + (m - t.m) * (1 - Math.exp(-(T - t.T) / (gap < 0 ? 3000 : 1500)));
  }
  if (Math.abs(m - pos.m) > 1) { // next stop as seen from the shown position
    i = 0; while (i < p.st.length - 1 && (p.ms[i] - m) * p.dir < -2) i++;
    const d = Math.abs(p.ms[i] - m);
    dwell = d < 3 || (pos.dwell && pos.i === i && d < 30);
  }
  Object.assign(t, { p, rel, m, i, dwell, held: held && !dwell, T });
}
// live when Metro was read recently; an empty answer only counts if it is believable
const usable = () => !!feed && srv() - feed.at < 120000 && (feed.trains.length > 0 || !activeTrains().length || LINE_IDS.some(l => feed.lines?.[l]));
const alertOf = l => (feed && srv() - feed.at < 600000 && feed.lines?.[l]) || '';
// pick the source of trains and drop the ones that stopped reporting
function refresh() {
  isLive = usable();
  for (const [k, t] of LT) if (!t.here && Date.now() - t.seen > 30000) { t.gone = true; t.held = t.dwell = false; if (k !== S.train) LT.delete(k); }
  live = isLive ? [...LT.values()].filter(t => !t.gone && !t.idle) : activeTrains();
  if (isLive) live.forEach(step);
  // the selected train belongs to the other source: fall back to its line, leaving the camera alone
  if (S.train && (S.train[0] === 'L') !== isLive) {
    const l = findTrain(S.train).p.line;
    if (S.view !== 'about') pickLine(l, true);
    else { S.under = 'line'; S.line = l; S.train = null; S.follow = false; applyLine(); }
  }
  paintSrc();
}
let srcHtml = '';
function paintSrc() {
  const age = isLive ? Math.round((srv() - feed.at) / 1000) : 0, old = age > 45;
  const [wide, small] = !isLive ? ['Timetable positions, not live GPS', 'Timetable'] : old ? [`Live, ${age} s old`, `${age} s old`] : ['Live arrivals from Metro de Lisboa', 'Live'];
  const h = (isLive ? `<span class="dot${old ? ' old' : ''}"></span>` : '') + `<span class="d">${wide}</span><span class="m">${small}</span>`;
  if (h !== srcHtml) document.querySelector('.bar .src').innerHTML = srcHtml = h;
}
function receive(j) {
  if (!Array.isArray(j.trains)) return;
  skew = j.now - Date.now(); feed = j;
  for (const t of LT.values()) t.here = false;
  for (const tr of j.trains) {
    const key = 'L' + tr.id;
    let t = LT.get(key);
    if (!t) LT.set(key, t = { key, live: true });
    Object.assign(t, liveTrip(tr), { here: true, gone: false, seen: Date.now() });
    step(t);
  }
  refresh(); render();
}
async function poll() {
  if (polling) return;
  polling = true; polledAt = Date.now();
  try {
    const r = await fetch('/api/live', { signal: AbortSignal.timeout(8000) });
    if (r.ok) receive(await r.json());
  } catch {}
  polling = false;
}
setInterval(() => { if (!document.hidden) poll(); }, 12000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - polledAt > 12000) poll(); });

// move already-known trains to the current second without rescanning the timetable
function advance(ts) {
  if (isLive) return ts.forEach(t => { if (!t.gone) step(t); });
  const { day, sec } = now();
  for (const t of ts) { t.rel = sec + (day - t.d) * 86400 - t.t0; Object.assign(t, posOf(t.p, Math.min(t.rel, t.p.dur))); }
}
function findTrain(key) {
  if (key[0] === 'L') { const t = LT.get(key); if (!t.gone) step(t); return t; }
  const [d, pi, t0] = key.split(':').map(Number);
  const { day, sec } = now();
  const p = P[pi];
  const rel = sec + (day - d) * 86400 - t0;
  return { key, d, pi, t0, p, rel, done: rel > p.dur, ...posOf(p, Math.min(rel, p.dur)) };
}

// ---------- map ----------
const mapEl = document.getElementById('map');
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const mo = o => RM.matches ? { ...o, duration: 0 } : o;
const hasCam = /[#&][cs]=/.test(location.hash);
const map = new maplibregl.Map({
  container: 'map',
  style: 'style.json', antialias: devicePixelRatio < 2,
  center: [ST.CG.lon, ST.CG.lat], zoom: 15, pitch: 50, bearing: -20, maxPitch: 75,
  maxBounds: [[-9.40, 38.62], [-8.95, 38.86]], minZoom: 10.5, keyboard: false,
  hash: 'c', attributionControl: { compact: true }
});

// start view: Campo Grande, or the user's spot if location is already granted (never prompts)
if (!hasCam) {
  let moved = false;
  map.once('dragstart', () => { moved = true; });
  navigator.permissions?.query({ name: 'geolocation' }).then(r => {
    if (r.state !== 'granted') return;
    navigator.geolocation.getCurrentPosition(pos => {
      const u = [pos.coords.longitude, pos.coords.latitude];
      if (!moved && map.getMaxBounds().contains(u)) map.jumpTo({ center: u, zoom: 15, pitch: 50 });
    }, () => {}, { timeout: 8000 });
  }).catch(() => {});
}

const S = { view: 'home', under: 'home', station: null, train: null, follow: false, settle: 0, tz: null, tp: null, line: null, prev: null, pl: false, ret: null, q: '', userPos: null, msg: '', more: false };

map.on('load', () => {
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
});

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
  el.setAttribute('aria-label', s.name + ' station');
  el.querySelector('b').textContent = s.name;
  if (s.alt) { const twin = addDot(s, s.alt, '<i></i>'); twin.setAttribute('aria-hidden', 'true'); twin.tabIndex = -1; }
}
const zoomCls = () => mapEl.classList.toggle('zoomed-out', map.getZoom() < 13.2);
map.on('zoom', zoomCls); zoomCls();
map.on('dragstart', e => { if (!(e.originalEvent?.touches?.length > 1)) S.follow = false; });
const compass = document.querySelector('#compass svg');
map.on('rotate', () => { compass.style.transform = `rotate(${-map.getBearing()}deg)`; });
compass.style.transform = `rotate(${-map.getBearing()}deg)`;

// ---------- trains on the map ----------
const RGB = Object.fromEntries(LINE_IDS.map(l => [l, [1, 3, 5].map(i => parseInt(COLOR[l].slice(i, i + 2), 16) / 255)]));
const trainGL = TL.create(), BLACK = [0.05, 0.06, 0.08], BEAM = [1, 0.96, 0.82];
let live = activeTrains(), shown = live;

function drawTrain(t, s, z) {
  const g = G[t.p.line], dir = t.p.dir, head = clampHead(t.p.line, t.m, dir), rgb = RGB[t.p.line], off = OFF * s;
  const a = S.line && S.line !== t.p.line ? 0.28 : 1, moving = !t.dwell && !t.held && !t.gone;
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
let fly = null, look = { tb: 148, head: null, key: null }, holdUntil = 0, held = false;
const wrap = d => ((d % 360) + 540) % 360 - 180;
const hold = ms => { if (S.follow && S.train) { held = true; holdUntil = performance.now() + ms; } };
function rideCam(t, dt) {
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
  // every frame while riding, less often when a train moves under a pixel per update anyway
  if (T - lastUp < (following ? 0 : z < 14 ? 95 : z < 16 ? 45 : 30)) return;
  lastUp = T;
  const dt = Math.min(T - lastT, 250); lastT = T;
  advance(live);
  // a selected train that finished its run or stopped reporting stays parked until you leave it
  shown = !S.train || live.some(t => t.key === S.train) ? live : [...live, findTrain(S.train)];
  if (following) { const t = shown.find(x => x.key === S.train); if (t) rideCam(t, dt); } else fly = null;
  if (!!following !== faded) { faded = !!following; map.setPaintProperty('b3d', 'fill-extrusion-opacity', faded ? 0.45 : 0.8); }
  const s = trainScale(map.getZoom()), b = z > 14 ? map.getBounds() : null;
  trainGL.begin(s);
  for (const t of shown) {
    if (b) { const [lo, la] = toLL(at(G[t.p.line], t.m)); if (lo < b.getWest() - .004 || lo > b.getEast() + .004 || la < b.getSouth() - .003 || la > b.getNorth() + .003) { t.xy = null; continue; } }
    drawTrain(t, s, z);
  }
  map.triggerRepaint();
}

// ---------- train badges: direction pin plus "next stop · distance" ----------
const tb = document.createElement('div'); tb.className = 'tbs'; mapEl.appendChild(tb);
const badges = new Map(); let lastLab = 0;
const mTxt = m => m < 995 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1) + ' km';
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
    const next = ST[t.p.st[t.i]].name, txt = t.dwell ? 'At ' + next : next + ' · ' + mTxt(Math.abs(t.p.ms[t.i] - t.m));
    if (txt !== B.txt) {
      B.txt = txt; const [n, d] = txt.split(' · '); B.lab.textContent = n; if (d) { const e = document.createElement('em'); e.textContent = ' · ' + d; B.lab.append(e); }
      B.el.setAttribute('aria-label', `${M.lines[t.p.line].name} train to ${t.p.head}: ${txt}`); B.w = B.lab.offsetWidth;
    }
    const sel = t.key === S.train, dim = S.line && S.line !== t.p.line, w = B.w / 2 + 4;
    B.box = [p[0] - w, p[1] - 50, p[0] + w, p[1] - 14];
    const show = sel || (z >= 13.6 && !dim && !boxes.some(o => hit(o, B.box)));
    if (show) boxes.push(B.box);
    B.sel = sel;
    const cls = 'tb' + (sel ? ' sel' : '') + (show ? ' lab' : '') + (dim ? ' dim' : '') + (z < 12.6 ? ' min' : '');
    if (B.el.className !== cls) B.el.className = cls;
  }
  for (const [k, B] of badges) if (!seen.has(k)) { B.el.remove(); badges.delete(k); }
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
map.on('click', e => { const k = trainAt(e.point); if (k) openTrain(k, true); });
map.on('mousemove', e => { map.getCanvas().style.cursor = trainAt(e.point) ? 'pointer' : ''; });

// ---------- panel ----------
const body = document.getElementById('body');
const q = document.getElementById('q');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const badge = l => `<span class="bdg ${l}" role="img" aria-label="${esc(M.lines[l].name)} line">${CODE[l]}</span>`;
const svg = d => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  back: svg('<path d="m15 5-7 7 7 7"/>'),
  fit: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  follow: svg('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
  star: svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>')
};
const backBtn = '<button class="ibtn" data-back aria-label="Back">' + ICON.back + '</button>';
const chev = '<span class="chev" aria-hidden="true">›</span>';
const minsTxt = s => s < 45 ? 'now' : Math.round(s / 60) + ' min';

const panel = document.getElementById('panel');
const cnt = document.getElementById('cnt');
const ride = document.getElementById('ride');
const bar = document.querySelector('.bar');
const handle = document.getElementById('handle');
const narrow = () => innerWidth <= 600;
let expanded = false, peekH = 0;
const pad4 = () => narrow() ? { top: bar.offsetTop + bar.offsetHeight, bottom: peekH || innerHeight * 0.35, left: 0, right: 0 } : { top: 0, bottom: 0, left: 360, right: 0 };
const clearQ = () => { S.q = ''; q.value = ''; panel.classList.remove('sopen'); };
function openSearch() { panel.classList.add('sopen'); q.focus(); setExpanded(true); }
function closeSearch() { clearQ(); render(); setExpanded(false); }

// saved stations: kept in memory too, because storage can be blocked
let savedIds = [];
try { const a = JSON.parse(localStorage.getItem('saved')); if (Array.isArray(a)) savedIds = a.filter(id => Object.hasOwn(ST, id)); } catch {}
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
  const n = live.length, ct = n + (n === 1 ? ' train' : ' trains');
  if (cnt.textContent !== ct) cnt.textContent = ct;
  const v = S.q ? 'search' : S.view;
  const key = v + ':' + ({ line: S.line, station: S.station, train: S.train }[v] || '');
  const fresh = body.dataset.vk !== key;
  if (fresh) {
    body.dataset.vk = key;
    expanded = v === 'search' || v === 'about' || panel.classList.contains('sopen');
    panel.classList.toggle('ishome', v === 'home');
    panel.classList.remove('anim');
  }
  if (v === 'line') renderLine(fresh);
  else if (!drag || fresh) { // a redraw would undo the slider's drag styles
    const h = v === 'search' ? viewSearch() : v === 'station' ? viewStation() : v === 'train' ? viewTrain() : v === 'about' ? viewAbout() : viewHome();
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
  renderRide();
  layout();
  syncHash();
}
setInterval(() => { refresh(); render(); }, 1000);

function viewHome() {
  const n = live.length;
  const per = Object.fromEntries(LINE_IDS.map(l => [l, live.filter(t => t.p.line === l).length]));
  let first = '';
  if (!n && !(isLive && activeTrains().length)) {
    const { day, sec } = now();
    const next = M.trips[dayType(day)].find(([, t0]) => t0 > sec);
    first = next ? `First trains from ${hhmm(next[1])}.` : 'Service resumes in the morning.';
  }
  return '<div class="home">' + (S.msg ? `<p class="muted">${esc(S.msg)}</p>` : '') +
    `<div class="pills">${LINE_IDS.map(l => `<button class="lp ${l}${alertOf(l) ? ' al' : ''}" data-line="${l}" aria-label="${esc(M.lines[l].name)} line, ${per[l]} trains${alertOf(l) ? ', service alert' : ''}">${esc(M.lines[l].name)} ${per[l]}</button>`).join('')}</div>` +
    `<div class="live"><span class="dot" ${n ? '' : 'style="background:#b0b5bb;box-shadow:none"'}></span><span><b>${n}</b> trains running now</span></div>` +
    (first ? `<p class="muted">${esc(first)}</p>` : '') +
    LINE_IDS.map(l => `<button class="row line-row" data-line="${l}">${badge(l)}
      <span class="grow"><span class="name">${esc(M.lines[l].name)}</span><br><span class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</span></span>
      <span class="muted">${per[l]} trains</span>${chev}</button>` + (alertOf(l) ? `<div class="alert">${esc(alertOf(l))}</div>` : '')).join('') +
    (savedIds.length ? '<div class="sec"><h3>Saved</h3></div>' + savedIds.map(id => `<button class="row" data-station="${esc(id)}"><span class="grow name">${esc(ST[id].name)}</span>${ST[id].lines.map(badge).join('')}${chev}</button>`).join('') : '') +
    '</div>';
}

function viewSearch() {
  const k = norm(S.q);
  const lines = LINE_IDS.filter(l => norm(M.lines[l].name).includes(k) || norm('linha ' + M.lines[l].name).includes(k));
  const sts = M.stations.filter(s => norm(s.name).includes(k)).sort((a, b) => norm(a.name).indexOf(k) - norm(b.name).indexOf(k));
  if (!lines.length && !sts.length) return '<p class="muted" style="padding:12px 0">No station or line matches that.</p>';
  return '<div class="results">' +
    lines.map(l => `<button data-line="${l}">${badge(l)}${esc(M.lines[l].name)} line</button>`).join('') +
    sts.map(s => `<button data-station="${esc(s.id)}"><span class="grow">${esc(s.name)}</span>${s.lines.map(badge).join('')}</button>`).join('') +
    '</div>';
}

function departures(sid) {
  if (isLive) return liveDepartures(sid);
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day)) {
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
  for (const tr of feed.trains) for (const [stop, arr, dir, dest] of tr.s) {
    const key = 'L' + tr.id;
    if (stop !== sid || arr <= rel - 20 || !nb(tr.line, sid, dir) || seen.has(key + dir)) continue; // no station beyond: it ends here
    seen.add(key + dir);
    out.push({ line: tr.line, head: ST[dest].name, dir, dep: arr, key, wait: arr - rel, startsHere: !nb(tr.line, sid, -dir) });
  }
  return out.sort((a, b) => a.dep - b.dep);
}

function viewStation() {
  const s = ST[S.station];
  const deps = departures(s.id);
  const dist = S.userPos ? Math.round(distM(S.userPos, [s.lon, s.lat])) : null;
  let html = `<div class="vh">${backBtn}<h2 class="grow">${esc(s.name)}</h2><button class="ibtn star" data-save aria-pressed="${savedIds.includes(s.id)}" aria-label="Save station">${ICON.star}</button></div>
    <div class="badges">${s.lines.map(l => `<button class="ibtn" data-line="${l}" aria-label="Show the ${esc(M.lines[l].name)} line">${badge(l)}</button>`).join('')}</div>` +
    (dist != null && S.near === s.id ? `<p class="muted">${dist < 1000 ? dist + ' m' : (dist / 1000).toFixed(1) + ' km'} from you</p>` : '') +
    `<div class="sec"><h3>Arrivals</h3><span class="muted">${isLive ? '<span class="dot sm"></span>live' : 'timetable'}</span></div>`;
  for (const l of s.lines) {
    const groups = {};
    for (const d of deps) if (d.line === l) (groups[d.head] ||= []).push(d);
    const gs = Object.entries(groups).sort((a, b) => a[1][0].dir - b[1][0].dir || a[0].localeCompare(b[0]));
    if (!gs.length) { html += `<h4>${esc(M.lines[l].name)}</h4><p class="muted">${isLive ? 'No trains listed right now.' : 'No more trains tonight.'}</p>`; continue; }
    for (const [head, list] of gs) {
      // arrows match the line diagram: direction 1 runs down it
      html += `<h4>${list[0].dir > 0 ? '↓' : '↑'} to ${esc(head)}</h4>` + list.slice(0, 3).map(d => {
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
  const dist = i => { const r = Math.round(metres(i) / 10) * 10; return r < 1000 ? r + ' m' : (metres(i) / 1000).toFixed(1) + ' km'; };
  const eta = i => t.gone ? '–' : minsTxt(p.times[2 * i] - t.rel);
  const moving = !t.done && !t.gone && !t.dwell && !t.held && t.rel >= 0;
  let a, f = 0; // progress bar: from stop a to stop a + 1
  if (t.done) { a = n - 2; f = 1; }
  else if (t.dwell) { a = Math.min(t.i, n - 2); if (t.i === n - 1) f = 1; }
  else { a = Math.max(0, t.i - 1); f = Math.max(0, Math.min(1, (t.m - p.ms[a]) / ((p.ms[a + 1] - p.ms[a]) || 1))); }
  const status = t.gone ? 'No longer reporting'
    : t.rel < 0 ? `Leaves ${name(0)} at ${hhmm(t.t0 + (t.d - now().day) * 86400)}`
    : t.done ? `Arrived at ${name(n - 1)}`
    : t.dwell ? `Stopped at ${name(t.i)}`
    : t.held ? `Waiting · next stop ${name(t.i)} · ${dist(t.i)}`
    : `Moving · next stop ${name(t.i)} · ${dist(t.i)} · ${eta(t.i)}`;
  const prog = `<div class="prog" style="--c:${COLOR[p.line]}"><div class="trk"><i style="transform:scaleX(${f.toFixed(3)})"></i></div><div class="ends"><span>${esc(name(a))}</span><span>${esc(name(a + 1))}</span></div></div>`;
  return { n, name, metres, dist, eta, moving, status, prog, from: t.done ? n - 1 : t.i };
}

function viewTrain() {
  const t = findTrain(S.train), p = t.p, l = p.line, x = trainInfo(t), stopped = t.dwell && !t.done && !t.gone;
  const rest = [];
  for (let i = x.from; i < x.n; i++) rest.push(i);
  const slider = rest.map((i, k) => `<li${k ? '' : ' class="cur"'}><b>${esc(x.name(i))}</b><span>${x.eta(i)}${!k && x.metres(i) >= 5 ? ' · ' + x.dist(i) : ''}</span></li>`).join('');
  const shown = S.more ? rest : rest.slice(0, 6), hidden = rest.length - shown.length;
  return `<div class="vh">${backBtn}<button class="ibtn" data-line="${l}" aria-label="Show the ${esc(M.lines[l].name)} line">${badge(l)}</button><h2 class="grow">to ${esc(p.head)}</h2><button class="ibtn tog" data-follow aria-pressed="${S.follow}" aria-label="Follow train">${ICON.follow}</button></div>
    <p class="status"><span class="dot" style="background:${COLOR[l]}"></span><span>${esc(x.status)}</span></p>
    <div class="slider${stopped ? ' stopped' : ''}" data-from="${t.live ? rank(l, p.st[x.from]) * p.dir : x.from}" style="--c:${COLOR[l]}"><ol>${slider}</ol></div>
    ${x.prog}
    <div class="acts"><button class="primary" data-follow>${S.follow ? 'Stop following' : 'Follow'}</button><button data-line="${l}">Whole line</button></div>
    <div class="sec"><h3>Next stops</h3></div>
    <ol class="next" style="--c:${COLOR[l]}">${shown.map(i => `<li><button data-station="${esc(p.st[i])}"><span class="grow">${esc(x.name(i))}</span><span class="muted">${x.eta(i)}</span></button></li>`).join('')}</ol>
    ${hidden ? `<button class="more" data-more>${hidden} more stop${hidden === 1 ? '' : 's'} to ${esc(p.head)}</button>` : ''}
    <p class="muted foot">${t.live ? 'Live arrival times from Metro.' : 'From the timetable.'} Positions between stations are estimated.</p>`;
}

// card at the top right while following (CSS shows it on wide screens only)
function renderRide() {
  const on = !!(S.follow && S.train);
  ride.hidden = !on;
  if (!on) return;
  const t = findTrain(S.train), p = t.p, x = trainInfo(t);
  const next = x.moving ? `Next <b>${esc(x.name(t.i))}</b> · ${x.dist(t.i)} · ${x.eta(t.i)}` : esc(x.status);
  const h = `<div class="vh">${badge(p.line)}<h2 class="grow">to ${esc(p.head)}</h2><button class="stop" data-stop>Stop</button></div><p>${next}</p>${x.prog}`;
  if (h !== lastRide) patchHtml(ride, lastRide = h);
}

function renderLine(fresh) {
  const l = S.line, ord = LO[l], trains = live.filter(t => t.p.line === l), n = trains.length;
  if (fresh) {
    body.innerHTML = `<div class="vh">${backBtn}${badge(l)}<div class="grow"><h2>${esc(M.lines[l].name)} line</h2><p class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</p></div><button class="ibtn" data-fit aria-label="Show whole line">${ICON.fit}</button></div>
      <div class="alert" data-al></div>
      <p class="count"><b data-n></b> <span data-nt></span></p>
      <div class="sec"><h3>Stations</h3><span class="muted">${ord.length} stops</span></div>
      <div class="diag" style="--c:${COLOR[l]}"><ol>${ord.map(([id]) => {
        const other = ST[id].lines.filter(x => x !== l);
        return `<li><button class="stn${other.length ? ' x' : ''}" data-station="${esc(id)}"><b class="grow">${esc(ST[id].name)}</b>${other.map(badge).join('')}</button></li>`;
      }).join('')}</ol><div data-mk></div></div>`;
  }
  const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const al = body.querySelector('[data-al]');
  set(al, alertOf(l)); al.hidden = !al.textContent;
  set(body.querySelector('[data-n]'), String(n));
  set(body.querySelector('[data-nt]'), `train${n === 1 ? '' : 's'} running now`);
  const mk = body.querySelector('[data-mk]'), have = new Map([...mk.children].map(e => [e.dataset.train, e]));
  for (const t of trains) {
    let e = have.get(t.key);
    if (e) have.delete(t.key); else { e = document.createElement('button'); e.dataset.train = t.key; mk.appendChild(e); }
    let k = 0; while (k < ord.length - 2 && ord[k + 1][1] <= t.m) k++;
    const f = Math.max(0, Math.min(1, (t.m - ord[k][1]) / ((ord[k + 1][1] - ord[k][1]) || 1)));
    const cls = `mk ${l}${t.p.dir > 0 ? ' dn' : ''}`, top = ((k + f) * 44 + 22) + 'px', lab = `Train to ${t.p.head}`;
    if (e.className !== cls) e.className = cls;
    if (e.style.top !== top) e.style.top = top;
    if (e.ariaLabel !== lab) e.ariaLabel = lab;
  }
  for (const e of have.values()) e.remove();
}

const KEYS = [['N', 'Nearest station'], ['F', 'Follow selected train'], ['/', 'Search'], ['Esc', 'Stop following, back'], ['← → ↑ ↓', 'Move'], ['+ −', 'Zoom'], ['?', 'About']];
function viewAbout() {
  const day = now().day, expired = ymd(day) > M.feed.end;
  const feed = `Timetable version ${M.feed.version}, valid ${fmtD(M.feed.start)} – ${fmtD(M.feed.end)}.` + (expired ? ' It has expired: the timetable fallback still follows its weekday and weekend pattern, so the data needs a refresh.' : '');
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  return `<div class="about"><div class="vh">${backBtn}<h2 class="grow">About</h2></div><p class="muted sub">Subterrâneo</p>
    <p class="tag">Every Lisbon metro train, on a 3D map.</p>
    <h3>How it works</h3>
    <p>Train positions are estimated from Metro de Lisboa’s live arrival times, updated about every 10 seconds. Between stations, trains move along the real track to match those times. When live data is missing, the map falls back to the published timetable, which doesn’t show delays or disruptions. This is not GPS tracking.</p>
    <p class="muted">${esc(feed)}</p>
    <h3>Privacy</h3>
    <p>Your location is only used on this device, to find the nearest station. Saved stations are stored only in this browser. No cookies, no analytics, no accounts.</p>
    <h3>Data</h3>
    <p>Live arrivals: Metropolitano de Lisboa, EstadoServicoML API (CC BY 4.0). Metropolitano de Lisboa timetable (GTFS, via Mobility Database). © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap')} contributors for track geometry and the map. Tiles by ${link('https://openfreemap.org', 'OpenFreeMap')}, © ${link('https://openmaptiles.org/', 'OpenMapTiles')}. Not affiliated with Metropolitano de Lisboa.</p>
    <h3>Author</h3>
    <p>Made by ${link('https://github.com/Jose-Maria-Martins', 'José Maria Martins')}. ${link('https://github.com/Jose-Maria-Martins/metrolisboa', 'Source code')}</p>
    <h3>Keys</h3>
    <div class="keys">${KEYS.map(([k, l]) => `<div><span>${k.split(' ').map(x => `<kbd class="k">${esc(x)}</kbd>`).join(' ')}</span>${l}</div>`).join('')}</div></div>`;
}

// ---------- mobile bottom sheet ----------
// peek shows everything down to this element; the rest sits below the screen
function peekEl() {
  const all = s => body.querySelectorAll(s);
  switch (body.dataset.vk.split(':')[0]) {
    case 'home': return body.querySelector('.pills');
    case 'train': return body.querySelector('.slider');
    case 'station': return all('.dep')[2] || [...all('.dep')].pop() || body.lastElementChild;
    case 'line': return all('.stn')[1];
    default: return body.querySelector('.vh, button, p');
  }
}
const sheetY = () => expanded ? 0 : Math.max(0, panel.offsetHeight - peekH);
function layout() {
  handle.setAttribute('aria-expanded', expanded);
  panel.classList.toggle('exp', expanded);
  if (!narrow()) { panel.style.transform = ''; return; }
  const el = peekEl(), was = peekH;
  if (el) {
    const h = el.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + body.scrollTop + (body.dataset.vk === 'home:' ? 0 : 8) + parseFloat(getComputedStyle(panel).paddingBottom);
    peekH = Math.round(Math.min(innerHeight * 0.5, h));
  }
  if (!sheet?.moved) panel.style.transform = `translateY(${sheetY()}px)`;
  if (peekH !== was) {
    document.documentElement.style.setProperty('--peek', peekH + 'px');
    if (S.follow && S.train) map.setPadding(pad4());
  }
}
function setExpanded(v) {
  expanded = v;
  if (!v) body.scrollTop = 0;
  panel.classList.add('anim');
  layout();
}
let sheet = null, dragged = false;
panel.addEventListener('pointerdown', e => {
  if (!narrow() || e.button || !e.target.closest('header, .vh') || e.target.closest('input, label, button:not(.handle)')) return;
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
handle.addEventListener('click', () => { if (!dragged) setExpanded(!expanded); });
// keyboard focus moving below the fold opens the sheet
panel.addEventListener('focusin', e => { if (narrow() && !expanded && e.target.matches(':focus-visible') && e.target.getBoundingClientRect().bottom > innerHeight) setExpanded(true); });
addEventListener('resize', render);

// ---------- URL ----------
// our own "s" parameter next to MapLibre's "c", which is left alone
function syncHash() {
  const v = S.view === 'about' ? S.under : S.view;
  const id = { line: S.line, station: S.station, train: S.train }[v];
  const parts = location.hash.slice(1).split('&').filter(x => x && !x.startsWith('s='));
  if (id) parts.push(`s=${v}:${id}`);
  const hash = parts.length ? '#' + parts.join('&') : '';
  if (hash !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
}
function runningTrain(key) {
  if (/^L\d+[ABCD]$/.test(key)) return isLive && LT.has(key) && !LT.get(key).gone;
  if (isLive) return false;
  if (!/^\d+:\d+:\d+$/.test(key)) return false;
  const [d, pi, t0] = key.split(':').map(Number), { day } = now();
  return Math.abs(d - day) <= 1 && M.trips[dayType(d)].some(([a, b]) => a === pi && b === t0) && !findTrain(key).done;
}
function restore() {
  const [kind, ...rest] = (new URLSearchParams(location.hash.slice(1)).get('s') || '').split(':'), id = rest.join(':');
  if (kind === 'line' && LINE_IDS.includes(id)) pickLine(id);
  else if (kind === 'station' && Object.hasOwn(ST, id)) openStation(id, true);
  else {
    render();
    // a train link needs to know which source is in use: give the first answer a moment
    if (kind === 'train') Promise.race([first, new Promise(r => setTimeout(r, 2500))]).then(() => { if (S.view === 'home' && runningTrain(id)) openTrain(id, true); });
  }
}

// ---------- actions ----------
function openStation(id, fly) {
  S.ret = S.view === 'line' ? S.line : S.view === 'train' ? S.ret : null;
  clearQ(); S.view = 'station'; S.station = id; S.follow = false; S.train = null;
  for (const [s, el] of dots) el.classList.toggle('sel', s.id === id);
  render();
  if (fly) { const s = ST[id]; map.flyTo(mo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 15.2), padding: pad4(), essential: true })); }
}
function openTrain(key, follow) {
  if (S.view !== 'train') { S.prev = S.view === 'station' ? S.station : null; S.pl = S.view === 'line'; }
  if (S.train !== key) S.more = false;
  clearQ(); S.view = 'train'; S.train = key; S.follow = !!follow;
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
function goHome() { S.view = 'home'; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; if (S.line) { S.line = null; applyLine(); } for (const [, el] of dots) el.classList.remove('sel'); render(); }
function goBack() {
  if (S.view === 'about') closeAbout();
  else if (S.view === 'train' && S.prev) openStation(S.prev, false);
  else if ((S.view === 'train' && S.pl) || (S.view === 'station' && S.ret)) pickLine(S.view === 'train' ? S.line : S.ret);
  else goHome();
}
function applyLine() {
  mapEl.classList.toggle('dimmed', !!S.line);
  for (const [s, el] of dots) el.classList.toggle('on', !!S.line && s.lines.includes(S.line));
  if (!map.getLayer('track')) return;
  const dim = (on, off) => S.line ? ['case', ['==', ['get', 'id'], S.line], on, off] : on;
  map.setPaintProperty('track', 'line-opacity', dim(1, 0.3));
  map.setPaintProperty('track-case', 'line-opacity', dim(1, 0.22));
  map.setPaintProperty('track-edge', 'line-opacity', dim(0.9, 0.2));
  for (const { id } of map.getStyle().layers) if (/^(ties|rail-?1)/.test(id)) map.setFilter(id, S.line ? ['==', ['get', 'id'], S.line] : null);
}
function fitLine(l) {
  const b = new maplibregl.LngLatBounds();
  for (const pt of M.lines[l].pts) b.extend(pt);
  const pad = pad4();
  map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); // fitBounds adds its own on top
  map.fitBounds(b, mo({ padding: narrow() ? { top: pad.top + 20, bottom: pad.bottom + 20, left: 30, right: 30 } : { top: 60, bottom: 100, left: 380, right: 60 }, pitch: 45, duration: 900 }));
}
function pickLine(l, stay) {
  if (!stay) clearQ();
  S.line = l; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null;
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
  else if ('fit' in b.dataset) { if (narrow()) setExpanded(false); fitLine(S.line); }
  else if ('save' in b.dataset) toggleSaved(S.station);
  else if ('more' in b.dataset) {
    S.more = true; render();
    if (!e.detail) body.querySelectorAll('.next button')[6]?.focus({ preventScroll: true }); // keyboard: the button is gone
  }
  else if ('back' in b.dataset) goBack();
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
    if (S.view === 'about') closeAbout();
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
  if (!navigator.geolocation) { S.msg = 'Location isn’t available in this browser.'; goHome(); return; }
  navigator.geolocation.getCurrentPosition(pos => {
    const u = [pos.coords.longitude, pos.coords.latitude];
    S.userPos = u;
    const best = M.stations.reduce((a, s) => distM(u, [s.lon, s.lat]) < distM(u, [a.lon, a.lat]) ? s : a);
    S.near = best.id; S.msg = '';
    openStation(best.id, true);
  }, () => { S.msg = 'Couldn’t get your location. Check the browser’s location permission.'; goHome(); }, { enableHighAccuracy: true, timeout: 10000 });
});
document.getElementById('sbtn').addEventListener('click', openSearch);
document.getElementById('sclose').addEventListener('click', closeSearch);
document.getElementById('compass').addEventListener('click', () => map.easeTo(mo({ bearing: 0, duration: 600 })));
document.getElementById('infoBtn').addEventListener('click', () => { if (S.view === 'about') closeAbout(); else openAbout(); });

// clock + feed note
const fmtD = s => `${+s.slice(6)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+s.slice(4, 6) - 1]} ${s.slice(0, 4)}`;
function tick() {
  const { day, sec } = now();
  document.getElementById('clock').textContent = hhmm(sec - 30);
  const d = new Date(day * 864e5);
  document.getElementById('date').textContent = '· ' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' · Lisbon';
}
tick(); setInterval(tick, 5000);
const first = poll();
restore();
}
