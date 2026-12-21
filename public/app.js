{
const M = window.METRO;
const COLOR = { A: '#4E84C4', B: '#F4BC18', C: '#00AAA6', D: '#DF096F' };
const LINE_IDS = ['A', 'B', 'C', 'D'];

// ---------- geometry (local metres) ----------
const LAT0 = 38.73, KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110540;
const TRAIN_LEN = 105, OFF = 7, HALF = 4.5;
const toLL = ([x, y]) => [x / KX, y / KY];

const G = {};
for (const id of LINE_IDS) {
  const xs = M.lines[id].pts.map(([lo, la]) => [lo * KX, la * KY]);
  const cum = [0];
  for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i][0] - xs[i - 1][0], xs[i][1] - xs[i - 1][1]));
  G[id] = { xs, cum, len: cum[cum.length - 1] };
}
function at(g, m) {
  m = Math.max(0, Math.min(g.len, m));
  let lo = 0, hi = g.cum.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (g.cum[mid] <= m) lo = mid; else hi = mid; }
  const t = (m - g.cum[lo]) / ((g.cum[hi] - g.cum[lo]) || 1);
  const a = g.xs[lo], b = g.xs[hi];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
function sample(g, m0, m1) {
  const out = [at(g, m0)];
  const lo = Math.min(m0, m1), hi = Math.max(m0, m1);
  const idx = [];
  for (let i = 0; i < g.cum.length; i++) if (g.cum[i] > lo && g.cum[i] < hi) idx.push(i);
  if (m1 < m0) idx.reverse();
  for (const i of idx) out.push(g.xs[i]);
  out.push(at(g, m1));
  return out.filter((p, k) => k === 0 || Math.hypot(p[0] - out[k - 1][0], p[1] - out[k - 1][1]) > 0.05);
}
function trainShape(line, head, dir) {
  const g = G[line];
  head = dir > 0 ? Math.max(head, TRAIN_LEN) : Math.min(head, g.len - TRAIN_LEN);
  const c = sample(g, head - dir * TRAIN_LEN, head);
  const L = [], R = [];
  let nose = null;
  for (let k = 0; k < c.length; k++) {
    const a = c[Math.max(0, k - 1)], b = c[Math.min(c.length - 1, k + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const rx = dy, ry = -dx; // right of travel
    L.push(toLL([c[k][0] + rx * (OFF - HALF), c[k][1] + ry * (OFF - HALF)]));
    R.push(toLL([c[k][0] + rx * (OFF + HALF), c[k][1] + ry * (OFF + HALF)]));
    if (k === c.length - 1) nose = toLL([c[k][0] + rx * OFF, c[k][1] + ry * OFF]);
  }
  return { poly: [[...L, ...R.reverse(), L[0]]], nose };
}

// detailed model: 6 cars following the track, each as body / window band / roof
const CAR = 16.5, GAP = 0.9, NCARS = 6;
const PARTS = [[1.4, 0.4, 2.7, null], [1.36, 2.7, 3.5, '#2b3440'], [1.2, 3.5, 3.9, '#e9ecef']];
function ribbon(c, half) {
  const L = [], R = [];
  for (let k = 0; k < c.length; k++) {
    const a = c[Math.max(0, k - 1)], b = c[Math.min(c.length - 1, k + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const rx = dy, ry = -dx;
    L.push(toLL([c[k][0] + rx * (OFF - half), c[k][1] + ry * (OFF - half)]));
    R.push(toLL([c[k][0] + rx * (OFF + half), c[k][1] + ry * (OFF + half)]));
  }
  return [[...L, ...R.reverse(), L[0]]];
}
function clampHead(line, head, dir) { const g = G[line]; return dir > 0 ? Math.max(head, TRAIN_LEN) : Math.min(head, g.len - TRAIN_LEN); }
function carFeatures(t, color) {
  const g = G[t.p.line], dir = t.p.dir, head = clampHead(t.p.line, t.m, dir), out = [];
  for (let k = 0; k < NCARS; k++) {
    const s0 = k * (CAR + GAP), c = sample(g, head - dir * (s0 + CAR), head - dir * s0);
    if (c.length < 2) continue;
    for (const [half, b, h, col] of PARTS)
      out.push({ type: 'Feature', properties: { key: t.key, c: col || color, b, h }, geometry: { type: 'Polygon', coordinates: ribbon(c, half) } });
  }
  return out;
}
// centre and direction of travel (degrees clockwise from north) of a train
function trainPose(t) {
  const g = G[t.p.line], dir = t.p.dir, mid = clampHead(t.p.line, t.m, dir) - dir * TRAIN_LEN / 2;
  const a = at(g, mid - 5), b = at(g, mid + 5), c = at(g, mid);
  return { center: toLL(c), bearing: Math.atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir) * 180 / Math.PI };
}

// ---------- stations & patterns ----------
const ST = Object.fromEntries(M.stations.map(s => [s.id, s]));
const P = M.patterns.map(([line, st, times]) => {
  const head = ST[st[st.length - 1]].name;
  const ms = st.map(s => M.lines[line].m[s]);
  const idx = Object.fromEntries(st.map((s, i) => [s, i]));
  return { line, st, times, head, ms, idx, dur: times[times.length - 1], dir: Math.sign(ms[ms.length - 1] - ms[0]) };
});
const ends = {};
for (const id of LINE_IDS) {
  const e = Object.entries(M.lines[id].m).sort((a, b) => a[1] - b[1]);
  ends[id] = [ST[e[0][0]].name, ST[e[e.length - 1][0]].name];
}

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
function findTrain(key) {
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
const hasCam = /[#&]c=/.test(location.hash);
const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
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

const S = { view: 'home', under: 'home', station: null, train: null, follow: false, settle: 0, tz: null, tp: null, line: null, prev: null, pl: false, ret: null, q: '', userPos: null, msg: '' };

map.on('load', () => {
  const layers = map.getStyle().layers;
  const firstSym = layers.find(l => l.type === 'symbol')?.id;
  const bsrc = layers.find(l => l['source-layer'] === 'building')?.source || 'openmaptiles';
  map.addLayer({
    id: 'b3d', type: 'fill-extrusion', source: bsrc, 'source-layer': 'building', minzoom: 14,
    paint: {
      'fill-extrusion-color': '#e4e6e9',
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', 'render_height'], 8]],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': 0.8
    }
  }, firstSym);

  map.addSource('tracks', { type: 'geojson', data: { type: 'FeatureCollection', features: LINE_IDS.map(id => ({ type: 'Feature', properties: { id, color: COLOR[id] }, geometry: { type: 'LineString', coordinates: M.lines[id].pts } })) } });
  const wz = (...s) => ['interpolate', ['exponential', 2], ['zoom'], ...s];
  map.addLayer({ id: 'track-case', type: 'line', source: 'tracks', layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#4d535a', 'line-width': wz(10, 3.5, 13, 5, 15, 9, 18, 64, 20, 256), 'line-opacity': 0.9 } });
  map.addLayer({ id: 'track', type: 'line', source: 'tracks', layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': wz(10, 1.6, 13, 2.2, 15, 3, 18, 9, 20, 34) } });

  map.addSource('trains', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('noses', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('cars', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'trains-3d', type: 'fill-extrusion', source: 'trains', minzoom: 13.5, maxzoom: 16,
    paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': 9, 'fill-extrusion-base': 1, 'fill-extrusion-opacity': 0.95 } });
  map.addLayer({ id: 'cars-3d', type: 'fill-extrusion', source: 'cars', minzoom: 16,
    paint: { 'fill-extrusion-color': ['get', 'c'], 'fill-extrusion-base': ['get', 'b'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 1, 'fill-extrusion-vertical-gradient': false } });
  map.addLayer({ id: 'noses', type: 'circle', source: 'noses', maxzoom: 16,
    paint: {
      'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff',
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4, 14, 6, 17, 8],
      'circle-stroke-width': ['case', ['get', 'sel'], 3.5, 2],
      'circle-pitch-alignment': 'viewport'
    } });

  for (const id of ['trains-3d', 'cars-3d', 'noses']) {
    map.on('click', id, e => { const k = e.features[0]?.properties.key; if (k) openTrain(k, true); });
    map.on('mouseenter', id, () => map.getCanvas().style.cursor = 'pointer');
    map.on('mouseleave', id, () => map.getCanvas().style.cursor = '');
  }
  applyLine();
  requestAnimationFrame(frame);
});

// station markers
const markers = {};
for (const s of M.stations) {
  const el = document.createElement('button');
  el.className = 'st';
  el.setAttribute('aria-label', s.name + ' station');
  el.innerHTML = '<i></i><div><b></b><span class="chip">' + s.lines.sort().map(l => `<span class="pill ${l}"></span>`).join('') + '</span></div>';
  el.querySelector('b').textContent = s.name;
  el.addEventListener('click', e => { e.stopPropagation(); openStation(s.id, true); });
  markers[s.id] = el;
  new maplibregl.Marker({ element: el, anchor: 'top-left', offset: [-6, -9] }).setLngLat([s.lon, s.lat]).addTo(map);
}
const zoomCls = () => mapEl.classList.toggle('zoomed-out', map.getZoom() < 13.2);
map.on('zoom', zoomCls); zoomCls();
map.on('dragstart', () => { S.follow = false; });
map.on('rotatestart', e => { if (e.originalEvent) S.follow = false; });
const compass = document.querySelector('#compass svg');
map.on('rotate', () => { compass.style.transform = `rotate(${-map.getBearing()}deg)`; });
compass.style.transform = `rotate(${-map.getBearing()}deg)`;

// ---------- frame loop ----------
let live = activeTrains();
let lastT = performance.now(), lastUp = 0, polysOn = false, carsOn = false;
const EMPTY = { type: 'FeatureCollection', features: [] };
function frame() {
  requestAnimationFrame(frame);
  const nowT = performance.now();
  if (document.hidden) { lastT = nowT; return; }
  const z = map.getZoom(), following = S.follow && S.train;
  // throttle: ~30 fps while following, ~10 fps at overview zooms where motion is sub-pixel
  if (nowT - lastUp < (following ? 30 : z < 14.5 ? 90 : 45)) return;
  lastUp = nowT;
  const dt = Math.min(nowT - lastT, 250); lastT = nowT;
  const ex = tau => 1 - Math.exp(-dt / tau);
  live = activeTrains();
  const polys = [], noses = [], cars = [], detail = z >= 15.9, shapes = z < 16.05;
  const bb = detail ? map.getBounds() : null;
  const cl = (a, b, k) => a + (b - a) * k;
  for (const t of live) {
    const color = COLOR[t.p.line];
    if (shapes) {
      const { poly, nose } = trainShape(t.p.line, t.m, t.p.dir);
      const props = { key: t.key, color, sel: t.key === S.train };
      polys.push({ type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: poly } });
      noses.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: nose } });
    }
    if (detail) {
      const c = toLL(at(G[t.p.line], t.m));
      if (t.key === S.train || (c[0] > bb.getWest() - .003 && c[0] < bb.getEast() + .003 && c[1] > bb.getSouth() - .003 && c[1] < bb.getNorth() + .003)) cars.push(...carFeatures(t, color));
    }
    if (following && t.key === S.train) {
      const { center, bearing } = trainPose(t), c = map.getCenter();
      const k = S.settle > 0 && !RM.matches ? ex(160) : 1, b = map.getBearing();
      const o = { center: [cl(c.lng, center[0], k), cl(c.lat, center[1], k)], bearing: b + (((bearing - b + 540) % 360) - 180) * ex(280) };
      if (S.settle > 0) {
        S.settle -= dt;
        const kz = RM.matches ? 1 : ex(300);
        if (S.tz != null) o.zoom = cl(map.getZoom(), S.tz, kz);
        if (S.tp != null) o.pitch = cl(map.getPitch(), S.tp, kz);
      }
      map.jumpTo(o);
    }
  }
  if (detail || carsOn) { map.getSource('cars').setData(detail ? { type: 'FeatureCollection', features: cars } : EMPTY); carsOn = detail; }
  if (shapes || polysOn) {
    map.getSource('trains').setData(shapes ? { type: 'FeatureCollection', features: polys } : EMPTY);
    map.getSource('noses').setData(shapes ? { type: 'FeatureCollection', features: noses } : EMPTY);
    polysOn = shapes;
  }
}

// ---------- panel ----------
const body = document.getElementById('body');
const q = document.getElementById('q');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const pill = (l, txt = '') => `<span class="pill ${l}">${esc(txt)}</span>`;
const pad4 = () => innerWidth <= 600 ? { top: 0, bottom: innerHeight * 0.45, left: 0, right: 0 } : { top: 0, bottom: 0, left: 360, right: 0 };
const minsTxt = s => s < 45 ? 'now' : Math.round(s / 60) + ' min';

const panel = document.getElementById('panel');
const cnt = document.getElementById('cnt');
const clearQ = () => { S.q = ''; q.value = ''; panel.classList.remove('sopen'); };
function openSearch() { panel.classList.add('sopen'); q.focus(); }
let lastHtml = '';
function render() {
  const n = live.length, ct = n + (n === 1 ? ' train' : ' trains');
  if (cnt.textContent !== ct) cnt.textContent = ct;
  const v = S.q ? 'search' : S.view;
  if (v === 'train') return renderTrain();
  if (v === 'line') return renderLine();
  const h = v === 'search' ? viewSearch() : v === 'station' ? viewStation() : v === 'about' ? viewAbout() : viewHome();
  if (h !== lastHtml) body.innerHTML = lastHtml = h; // skip identical rewrites (keeps focus, scroll, taps)
}
setInterval(() => { if (document.activeElement?.closest?.('#body') && S.view !== 'train' && S.view !== 'line') return; render(); }, 1000);

function viewHome() {
  const n = live.length;
  const per = Object.fromEntries(LINE_IDS.map(l => [l, live.filter(t => t.p.line === l).length]));
  let first = '';
  if (!n) {
    const { day, sec } = now();
    const next = M.trips[dayType(day)].find(([, t0]) => t0 > sec);
    first = next ? `First trains from ${hhmm(next[1])}.` : 'Service resumes in the morning.';
  }
  return '<div class="home">' + (S.msg ? `<p class="muted">${esc(S.msg)}</p>` : '') +
    `<div class="live"><span class="dot" ${n ? '' : 'style="background:#b0b5bb;box-shadow:none"'}></span><span><b>${n}</b> trains running now</span></div>` +
    (first ? `<p class="muted">${esc(first)}</p>` : '') +
    LINE_IDS.map(l => `<button class="row line-row" data-line="${l}" aria-pressed="${S.line === l}">
      <span class="sw ${l}"></span>
      <span class="grow"><span class="name">${esc(M.lines[l].name)}</span><br><span class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</span></span>
      <span class="muted">${per[l]} trains</span></button>`).join('') +
    `<div class="pills">${LINE_IDS.map(l => `<button class="lp ${l}" data-line="${l}" aria-label="${esc(M.lines[l].name)} line, ${per[l]} trains">${esc(M.lines[l].name)} ${per[l]}</button>`).join('')}</div></div>`;
}

function viewSearch() {
  const k = norm(S.q);
  const lines = LINE_IDS.filter(l => norm(M.lines[l].name).includes(k) || norm('linha ' + M.lines[l].name).includes(k));
  const sts = M.stations.filter(s => norm(s.name).includes(k)).sort((a, b) => norm(a.name).indexOf(k) - norm(b.name).indexOf(k));
  if (!lines.length && !sts.length) return '<p class="muted" style="padding:12px 0">No station or line matches that.</p>';
  return '<div class="results">' +
    lines.map(l => `<button data-line="${l}"><span class="sw ${l}"></span>${esc(M.lines[l].name)} line</button>`).join('') +
    sts.map(s => `<button data-station="${esc(s.id)}"><span class="grow">${esc(s.name)}</span><span class="chip">${s.lines.map(l => pill(l)).join('')}</span></button>`).join('') +
    '</div>';
}

function departures(sid) {
  const { day, sec } = now();
  const out = [];
  for (const [d, off] of serviceDays(day)) {
    for (const [pi, t0] of M.trips[dayType(d)]) {
      const p = P[pi], i = p.idx[sid];
      if (i === undefined || i === p.st.length - 1) continue;
      const dep = t0 + p.times[2 * i + 1] + off;
      if (dep >= sec - 20 && dep < sec + 3 * 3600) out.push({ line: p.line, head: p.head, dep, key: d + ':' + pi + ':' + t0, wait: dep - sec, startsHere: i === 0 });
    }
  }
  return out.sort((a, b) => a.dep - b.dep);
}

function viewStation() {
  const s = ST[S.station];
  const deps = departures(s.id);
  const groups = {};
  for (const d of deps) (groups[d.line + '|' + d.head] ||= []).push(d);
  const dist = S.userPos ? Math.round(distM(S.userPos, [s.lon, s.lat])) : null;
  let html = `<button class="back" data-back>← All lines</button>
    <h2>${esc(s.name)}</h2>
    <div class="chip">${s.lines.map(l => pill(l, M.lines[l].name)).join(' ')}</div>` +
    (dist != null && S.near === s.id ? `<p class="muted">${dist < 1000 ? dist + ' m' : (dist / 1000).toFixed(1) + ' km'} from you</p>` : '');
  for (const l of s.lines) {
    const gs = Object.entries(groups).filter(([k]) => k.startsWith(l + '|'));
    if (!gs.length) { html += `<h3>${esc(M.lines[l].name)}</h3><p class="muted">No more trains tonight.</p>`; continue; }
    html += `<h3>${esc(M.lines[l].name)}</h3>`;
    for (const [k, list] of gs) {
      const head = k.split('|')[1];
      html += `<button class="dep" style="width:100%;text-align:left" data-train="${esc(list[0].key)}">${pill(l)}<span class="to">${esc(head)}</span>
        <span class="t">${list.slice(0, 3).map(d => minsTxt(d.wait)).join(', ')}<span>${hhmm(list[0].dep)}</span></span></button>`;
    }
  }
  return html;
}

function renderTrain() {
  const t = findTrain(S.train), p = t.p, T = p.times;
  const back = S.prev ? `← ${ST[S.prev].name}` : S.pl ? `← ${M.lines[S.line].name}` : '← All lines';
  let status;
  if (t.rel < 0) status = `Leaves ${ST[p.st[0]].name} at ${hhmm(t.t0 + (t.d - now().day) * 86400)}`;
  else if (t.done) status = `Arrived at ${ST[p.st[p.st.length - 1]].name}`;
  else if (t.dwell) status = `Stopped at ${ST[p.st[t.i]].name}`;
  else status = `Next: ${ST[p.st[t.i]].name} · ${minsTxt(T[2 * t.i] - t.rel)}`;
  const from = t.done ? p.st.length - 1 : t.i, stopped = t.dwell && !t.done;
  const fol = S.follow ? 'Following this train' : 'Follow this train';
  const sig = [S.train, from, stopped ? 1 : 0, t.done ? 1 : 0, t.rel < 0 ? 1 : 0, back].join('|');
  const root = body.firstElementChild;
  if (root?.dataset.sig === sig) { // same stop list: update labels in place, so the slider keeps its scroll
    const set = (el, v) => { if (el && el.textContent !== v) el.textContent = v; };
    set(root.querySelector('[data-status]'), status);
    set(root.querySelector('[data-follow]'), fol);
    for (const el of root.querySelectorAll('[data-m]')) set(el, minsTxt(T[2 * el.dataset.m] - t.rel));
    return;
  }
  const keep = root?.dataset.key === S.train ? { left: body.querySelector('.slider')?.scrollLeft || 0, from: +root.dataset.from } : null;
  const items = p.st.map((sid, i) => i < from ? '' : `<li${i === from ? ' class="cur"' : ''}><b>${esc(ST[sid].name)}</b><span data-m="${i}">${minsTxt(T[2 * i] - t.rel)}</span></li>`).join('');
  body.innerHTML = `<div data-sig="${esc(sig)}" data-key="${esc(S.train)}" data-from="${from}"><button class="back" data-back>${esc(back)}</button>
    <div class="tline">${pill(p.line, M.lines[p.line].name)}<h2>to ${esc(p.head)}</h2></div>
    <p class="muted" style="margin:6px 0 0" data-status>${esc(status)}</p>
    <div class="slider${stopped ? ' stopped' : ''}" style="--c:${COLOR[p.line]}"><ol>${items}</ol></div>
    <p style="margin:10px 0 0"><button class="row" style="border:0;padding:6px 0;min-height:36px;color:#14509e;font-weight:600" data-follow>${fol}</button></p></div>`;
  lastHtml = '';
  if (keep) { const sl = body.querySelector('.slider'), li = sl.querySelector('li'); if (li) sl.scrollLeft = Math.max(0, keep.left - (from - keep.from) * li.offsetWidth); }
}

const LO = {};
for (const l of LINE_IDS) LO[l] = Object.entries(M.lines[l].m).sort((a, b) => a[1] - b[1]);
function renderLine() {
  const l = S.line, ord = LO[l], trains = live.filter(t => t.p.line === l), n = trains.length;
  let root = body.firstElementChild;
  if (root?.dataset.lv !== l) {
    body.innerHTML = `<div data-lv="${l}"><button class="back" data-back>← All lines</button>
      <div class="lhead"><span class="sw ${l}"></span><div><h2>${esc(M.lines[l].name)}</h2><p class="muted" style="margin:0">${esc(ends[l][0])} – ${esc(ends[l][1])} · <span data-n></span></p></div></div>
      <div class="diag" style="--c:${COLOR[l]}"><ol>${ord.map(([id]) => `<li><button class="stn" data-station="${esc(id)}"><b>${esc(ST[id].name)}</b>${ST[id].lines.filter(x => x !== l).map(x => pill(x, M.lines[x].name)).join('')}</button></li>`).join('')}</ol><div data-mk></div></div></div>`;
    lastHtml = ''; root = body.firstElementChild;
  }
  const nEl = root.querySelector('[data-n]'), nt = `${n} train${n === 1 ? '' : 's'} running`;
  if (nEl.textContent !== nt) nEl.textContent = nt;
  const mk = root.querySelector('[data-mk]'), have = new Map([...mk.children].map(e => [e.dataset.train, e]));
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

const KEYS = [['N', 'Nearest station'], ['F', 'Follow selected train'], ['/', 'Search'], ['Esc', 'Back'], ['← → ↑ ↓', 'Move'], ['+ −', 'Zoom'], ['?', 'About']];
function viewAbout() {
  const day = now().day, expired = ymd(day) > M.feed.end;
  const feed = `Timetable version ${M.feed.version}, valid ${fmtD(M.feed.start)} – ${fmtD(M.feed.end)}.` + (expired ? ' It has expired: trains still follow its weekday and weekend pattern, so the data needs a refresh.' : '');
  const link = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
  return `<div class="about"><button class="back" data-back>← Back</button>
    <h2>About</h2><p class="muted sub">Subterrâneo</p>
    <p class="tag">Every Lisbon metro train, on a 3D map.</p>
    <h3>How it works</h3>
    <p>Train positions currently come from Metro de Lisboa’s published timetable, not live tracking. Between stations, trains move along the real track on their scheduled times, so delays and disruptions don’t show. Live data is being worked on.</p>
    <p class="muted">${esc(feed)}</p>
    <h3>Privacy</h3>
    <p>Your location is only used on this device, to find the nearest station. No cookies, no analytics, no accounts.</p>
    <h3>Data</h3>
    <p>Metropolitano de Lisboa timetable (GTFS, via Mobility Database). © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap')} contributors for track geometry and the map. Tiles by ${link('https://openfreemap.org', 'OpenFreeMap')}. Not affiliated with Metropolitano de Lisboa.</p>
    <h3>Author</h3>
    <p>Made by ${link('https://github.com/Jose-Maria-Martins', 'José Maria Martins')}. ${link('https://github.com/Jose-Maria-Martins/metrolisboa', 'Source code')}</p>
    <h3>Keys</h3>
    <div class="keys">${KEYS.map(([k, l]) => `<div><span>${k.split(' ').map(x => `<kbd class="k">${esc(x)}</kbd>`).join(' ')}</span>${l}</div>`).join('')}</div></div>`;
}

// ---------- actions ----------
function openStation(id, fly) {
  S.ret = S.view === 'line' ? S.line : S.view === 'train' ? S.ret : null;
  clearQ(); S.view = 'station'; S.station = id; S.follow = false; S.train = null;
  for (const [k, el] of Object.entries(markers)) el.classList.toggle('sel', k === id);
  if (fly) { const s = ST[id]; map.flyTo(mo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 15.2), padding: pad4(), essential: true })); }
  render();
}
function openTrain(key, follow) {
  if (S.view !== 'train') { S.prev = S.view === 'station' ? S.station : null; S.pl = S.view === 'line'; }
  clearQ(); S.view = 'train'; S.train = key; S.follow = !!follow;
  if (follow) { map.setPadding(pad4()); S.settle = 1800; S.tz = 17.6; S.tp = 62; }
  render();
}
function openAbout() { if (S.view !== 'about') S.under = S.view; clearQ(); S.view = 'about'; render(); }
function closeAbout() { S.view = S.under === 'about' ? 'home' : S.under; render(); }
function goHome() { S.view = 'home'; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null; if (S.line) { S.line = null; applyLine(); } for (const el of Object.values(markers)) el.classList.remove('sel'); render(); }
function applyLine() {
  mapEl.classList.toggle('dimmed', !!S.line);
  for (const s of M.stations) markers[s.id].classList.toggle('on', !!S.line && s.lines.includes(S.line));
  if (!map.getLayer('track')) return;
  const op = S.line ? ['case', ['==', ['get', 'id'], S.line], 1, 0.25] : 1;
  map.setPaintProperty('track', 'line-opacity', op);
  map.setPaintProperty('track-case', 'line-opacity', S.line ? ['case', ['==', ['get', 'id'], S.line], 0.9, 0.3] : 0.9);
}
function pickLine(l) {
  clearQ();
  S.line = l; S.station = null; S.train = null; S.follow = false; S.prev = null; S.pl = false; S.ret = null;
  for (const el of Object.values(markers)) el.classList.remove('sel');
  applyLine();
  const b = new maplibregl.LngLatBounds();
  for (const pt of M.lines[l].pts) b.extend(pt);
  const narrow = innerWidth <= 600;
  map.fitBounds(b, mo({ padding: narrow ? { top: 40, bottom: innerHeight * 0.5, left: 30, right: 30 } : { top: 60, bottom: 100, left: 380, right: 60 }, pitch: 45, duration: 900 }));
  S.view = 'line'; body.scrollTop = 0; render();
}
function distM(a, b) { return Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY); }

body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.line) pickLine(b.dataset.line);
  else if (b.dataset.station) openStation(b.dataset.station, true);
  else if (b.dataset.train) openTrain(b.dataset.train, true);
  else if ('follow' in b.dataset) { S.follow = !S.follow; if (S.follow) openTrain(S.train, true); else render(); }
  else if ('back' in b.dataset) {
    if (S.view === 'about') closeAbout();
    else if (S.view === 'train' && S.prev) openStation(S.prev, false);
    else if ((S.view === 'train' && S.pl) || (S.view === 'station' && S.ret)) pickLine(S.view === 'train' ? S.line : S.ret);
    else goHome();
  }
});
// mouse drag-to-scroll for the stops slider (touch and trackpad scroll natively)
let drag = null;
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
  if (e.key === 'Escape') { clearQ(); q.blur(); render(); }
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key, pan = { ArrowLeft: [-120, 0], ArrowRight: [120, 0], ArrowUp: [0, -120], ArrowDown: [0, 120] }[k];
  if (k === '/') { e.preventDefault(); openSearch(); }
  else if (k === 'Escape') { if (S.view === 'about') closeAbout(); else if (S.view !== 'home') goHome(); }
  else if (k === 'n' || k === 'N') document.getElementById('near').click();
  else if (k === 'f' || k === 'F') { if (S.train) { S.follow = !S.follow; if (S.follow) S.settle = 1000; render(); } }
  else if (pan) { e.preventDefault(); S.follow = false; map.panBy(pan, mo({ duration: 300 })); }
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
document.getElementById('sclose').addEventListener('click', () => { clearQ(); render(); });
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
render();
}
