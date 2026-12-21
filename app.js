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
const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [-9.1405, 38.7195], zoom: 14.4, pitch: 58, bearing: -28, maxPitch: 75,
  hash: 'c', attributionControl: { compact: true }
});

const S = { view: 'home', station: null, train: null, follow: false, line: null, prev: null, q: '', userPos: null, msg: '' };

map.on('load', () => {
  const layers = map.getStyle().layers;
  const firstSym = layers.find(l => l.type === 'symbol')?.id;
  const bsrc = layers.find(l => l['source-layer'] === 'building')?.source || 'openmaptiles';
  map.addLayer({
    id: 'b3d', type: 'fill-extrusion', source: bsrc, 'source-layer': 'building', minzoom: 13,
    paint: {
      'fill-extrusion-color': '#e4e6e9',
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, ['coalesce', ['get', 'render_height'], 8]],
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
  map.addLayer({ id: 'trains-3d', type: 'fill-extrusion', source: 'trains', minzoom: 13.5,
    paint: { 'fill-extrusion-color': ['get', 'color'], 'fill-extrusion-height': 9, 'fill-extrusion-base': 1, 'fill-extrusion-opacity': 0.95 } });
  map.addLayer({ id: 'noses', type: 'circle', source: 'noses',
    paint: {
      'circle-color': ['get', 'color'], 'circle-stroke-color': '#fff',
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 4, 14, 6, 17, 8],
      'circle-stroke-width': ['case', ['get', 'sel'], 3.5, 2],
      'circle-pitch-alignment': 'viewport'
    } });

  for (const id of ['trains-3d', 'noses']) {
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
const compass = document.querySelector('#compass svg');
map.on('rotate', () => { compass.style.transform = `rotate(${-map.getBearing()}deg)`; });
compass.style.transform = `rotate(${-map.getBearing()}deg)`;

// ---------- frame loop ----------
let live = activeTrains();
function frame() {
  live = activeTrains();
  const polys = [], noses = [];
  for (const t of live) {
    const { poly, nose } = trainShape(t.p.line, t.m, t.p.dir);
    const props = { key: t.key, color: COLOR[t.p.line], sel: t.key === S.train };
    polys.push({ type: 'Feature', properties: props, geometry: { type: 'Polygon', coordinates: poly } });
    noses.push({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: nose } });
    if (S.follow && t.key === S.train) map.setCenter(nose);
  }
  map.getSource('trains').setData({ type: 'FeatureCollection', features: polys });
  map.getSource('noses').setData({ type: 'FeatureCollection', features: noses });
  requestAnimationFrame(frame);
}

// ---------- panel ----------
const body = document.getElementById('body');
const q = document.getElementById('q');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const pill = (l, txt = '') => `<span class="pill ${l}">${esc(txt)}</span>`;
const pad4 = () => innerWidth <= 600 ? { top: 0, bottom: innerHeight * 0.45, left: 0, right: 0 } : { top: 0, bottom: 0, left: 360, right: 0 };
const minsTxt = s => s < 45 ? 'now' : Math.round(s / 60) + ' min';

function render() {
  const v = S.q ? 'search' : S.view;
  body.innerHTML = v === 'search' ? viewSearch() : v === 'station' ? viewStation() : v === 'train' ? viewTrain() : viewHome();
}
setInterval(() => { if (document.activeElement?.closest?.('#body')) return; render(); }, 1000);

function viewHome() {
  const n = live.length;
  const per = Object.fromEntries(LINE_IDS.map(l => [l, live.filter(t => t.p.line === l).length]));
  let first = '';
  if (!n) {
    const { day, sec } = now();
    const next = M.trips[dayType(day)].find(([, t0]) => t0 > sec);
    first = next ? `First trains from ${hhmm(next[1])}.` : 'Service resumes in the morning.';
  }
  return (S.msg ? `<p class="muted">${esc(S.msg)}</p>` : '') +
    `<div class="live"><span class="dot" ${n ? '' : 'style="background:#b0b5bb;box-shadow:none"'}></span><span><b>${n}</b> trains running now</span></div>` +
    (first ? `<p class="muted">${esc(first)}</p>` : '') +
    LINE_IDS.map(l => `<button class="row line-row" data-line="${l}" aria-pressed="${S.line === l}">
      <span class="sw ${l}"></span>
      <span class="grow"><span class="name">${esc(M.lines[l].name)}</span><br><span class="muted">${esc(ends[l][0])} – ${esc(ends[l][1])}</span></span>
      <span class="muted">${per[l]} trains</span></button>`).join('');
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

function viewTrain() {
  const t = findTrain(S.train);
  const p = t.p;
  const T = p.times;
  const back = S.prev ? `← ${esc(ST[S.prev].name)}` : '← All lines';
  let status;
  if (t.rel < 0) status = `Leaves ${esc(ST[p.st[0]].name)} at ${hhmm(t.t0 + (t.d - now().day) * 86400)}`;
  else if (t.done) status = `Arrived at ${esc(ST[p.st[p.st.length - 1]].name)}`;
  else if (t.dwell) status = `At ${esc(ST[p.st[t.i]].name)}`;
  else status = `Next: ${esc(ST[p.st[t.i]].name)} · ${minsTxt(T[2 * t.i] - t.rel)}`;
  const base = t.t0 + (t.d - now().day) * 86400;
  const from = t.done ? p.st.length - 1 : t.i;
  const stops = p.st.map((sid, i) => i < from ? '' : `<li class="${i === t.i && !t.done ? 'next' : ''}"><span>${esc(ST[sid].name)}</span><time>${hhmm(base + T[2 * i])}</time></li>`).join('');
  return `<button class="back" data-back>${back}</button>
    <div>${pill(p.line, M.lines[p.line].name)}</div>
    <h2>to ${esc(p.head)}</h2>
    <p class="muted" style="margin:0">${status}</p>
    <p style="margin:10px 0 0"><button class="row" style="border:0;padding:6px 0;min-height:36px;color:#1a5fb4;font-weight:600" data-follow>${S.follow ? 'Following this train' : 'Follow this train'}</button></p>
    <ul class="stops" style="--c:${COLOR[p.line]}">${stops}</ul>`;
}

// ---------- actions ----------
function openStation(id, fly) {
  S.q = ''; q.value = ''; S.view = 'station'; S.station = id; S.follow = false; S.train = null;
  for (const [k, el] of Object.entries(markers)) el.classList.toggle('sel', k === id);
  if (fly) { const s = ST[id]; map.flyTo({ center: [s.lon, s.lat], zoom: Math.max(map.getZoom(), 15.2), padding: pad4(), essential: true }); }
  render();
}
function openTrain(key, follow) {
  S.prev = S.view === 'station' ? S.station : null;
  S.q = ''; q.value = ''; S.view = 'train'; S.train = key; S.follow = !!follow;
  const t = findTrain(key);
  if (follow && !t.done && t.rel >= 0) {
    const { nose } = trainShape(t.p.line, t.m, t.p.dir);
    map.easeTo({ center: nose, zoom: Math.max(map.getZoom(), 15.5), padding: pad4(), duration: 700 });
  }
  render();
}
function goHome() { S.view = 'home'; S.station = null; S.train = null; S.follow = false; S.prev = null; for (const el of Object.values(markers)) el.classList.remove('sel'); render(); }
function applyLine() {
  mapEl.classList.toggle('dimmed', !!S.line);
  for (const s of M.stations) markers[s.id].classList.toggle('on', !!S.line && s.lines.includes(S.line));
  if (!map.getLayer('track')) return;
  const op = S.line ? ['case', ['==', ['get', 'id'], S.line], 1, 0.25] : 1;
  map.setPaintProperty('track', 'line-opacity', op);
  map.setPaintProperty('track-case', 'line-opacity', S.line ? ['case', ['==', ['get', 'id'], S.line], 0.9, 0.3] : 0.9);
}
function pickLine(l) {
  S.q = ''; q.value = '';
  S.line = S.line === l ? null : l;
  applyLine();
  if (S.line) {
    const b = new maplibregl.LngLatBounds();
    for (const pt of M.lines[l].pts) b.extend(pt);
    const narrow = innerWidth <= 600;
    map.fitBounds(b, { padding: narrow ? { top: 40, bottom: innerHeight * 0.5, left: 30, right: 30 } : { top: 60, bottom: 100, left: 380, right: 60 }, pitch: 45, duration: 900 });
  }
  S.view = 'home'; render();
}
function distM(a, b) { return Math.hypot((a[0] - b[0]) * KX, (a[1] - b[1]) * KY); }

body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.line) pickLine(b.dataset.line);
  else if (b.dataset.station) openStation(b.dataset.station, true);
  else if (b.dataset.train) openTrain(b.dataset.train, true);
  else if ('follow' in b.dataset) { S.follow = !S.follow; if (S.follow) openTrain(S.train, true); else render(); }
  else if ('back' in b.dataset) { if (S.view === 'train' && S.prev) openStation(S.prev, false); else goHome(); }
});
q.addEventListener('input', () => { S.q = q.value.trim(); render(); });
q.addEventListener('keydown', e => {
  if (e.key === 'Enter') { body.querySelector('.results button')?.click(); q.blur(); }
  if (e.key === 'Escape') { q.value = ''; S.q = ''; q.blur(); render(); }
});
addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement !== q) { e.preventDefault(); q.focus(); }
  else if (e.key === 'Escape' && document.activeElement !== q) { if (S.view !== 'home') goHome(); else if (S.line) pickLine(S.line); info.hidden = true; }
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
document.getElementById('compass').addEventListener('click', () => map.easeTo({ bearing: 0, duration: 600 }));
const info = document.getElementById('info'), infoBtn = document.getElementById('infoBtn');
infoBtn.addEventListener('click', () => { info.hidden = !info.hidden; infoBtn.setAttribute('aria-expanded', String(!info.hidden)); });

// clock + feed note
const fmtD = s => `${+s.slice(6)} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+s.slice(4, 6) - 1]} ${s.slice(0, 4)}`;
function tick() {
  const { day, sec } = now();
  document.getElementById('clock').textContent = hhmm(sec - 30);
  const d = new Date(day * 864e5);
  document.getElementById('date').textContent = '· ' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()] + ' · Lisbon';
  const expired = ymd(day) > M.feed.end;
  document.getElementById('feedInfo').textContent = `Timetable version ${M.feed.version}, valid ${fmtD(M.feed.start)} – ${fmtD(M.feed.end)}.` + (expired ? ' It has expired: trains still follow its weekday and weekend pattern, so refresh the data.' : '');
}
tick(); setInterval(tick, 5000);
render();
}
