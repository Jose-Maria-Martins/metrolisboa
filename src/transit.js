// Reads what Carris and Carris Metropolitana say about their buses, and keeps only what the map needs.
// A vehicle is [id, lon, lat, way, t, stop]: `way` says which line and direction it runs, for public/around/map.json, t is when it was there (unix seconds)
// and stop is the one it is at or going to, when they say.

export const BOX = [-9.25, 38.685, -9.075, 38.82]; // the city and the ends of the metro: west, south, east, north
export const inBox = (lon, lat) => lon > BOX[0] && lon < BOX[2] && lat > BOX[1] && lat < BOX[3];
export const OLD = 180; // seconds: a position older than this is not shown

const round = x => Math.round(x * 1e5) / 1e5; // about a metre
// clocks differ a little: a position can't be from the future
const vehicle = (id, lon, lat, way, t, stop, now) => id && way && inBox(lon, lat) && now - t < OLD && t - now < 60 ? [[id, round(lon), round(lat), way, Math.min(t, now), stop]] : [];

// protocol buffers, only as far as GTFS Realtime needs: { field number: [values] }
const text = b => new TextDecoder().decode(b);
function fields(b) {
  const out = {}, view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = 0;
  const varint = () => { let n = 0, by = 1, x; do { if (i >= b.length) throw new Error('cut short'); x = b[i++]; n += (x & 127) * by; by *= 128; } while (x & 128); return n; };
  while (i < b.length) {
    const tag = varint(), kind = tag & 7;
    let v;
    if (kind === 0) v = varint();
    else if (kind === 1) { v = view.getFloat64(i, true); i += 8; }
    else if (kind === 5) { v = view.getFloat32(i, true); i += 4; }
    else if (kind === 2) { const n = varint(); if (i + n > b.length) throw new Error('cut short'); v = b.subarray(i, i += n); }
    else throw new Error(`field of kind ${kind}`);
    (out[Math.floor(tag / 8)] ||= []).push(v);
  }
  return out;
}

// Carris: GTFS Realtime. It gives no direction to point at, only where each vehicle is
export function readCarris(bytes, now) {
  const feed = fields(bytes);
  if (!feed[1]) throw new Error('not a GTFS Realtime feed');
  return (feed[2] || []).flatMap(e => {
    const v = fields(e)[4]; if (!v) return [];
    const { 1: trip, 2: pos, 5: at, 7: stop, 8: who } = fields(v[0]);
    if (!trip || !pos || !at || !who) return [];
    const { 5: route, 6: dir } = fields(trip[0]), { 1: lat, 2: lon } = fields(pos[0]), id = fields(who[0])[1];
    return route && id && lat && lon ? vehicle(text(id[0]), lon[0], lat[0], `${text(route[0])}/${dir?.[0] ? 1 : 0}`, at[0], stop ? text(stop[0]) : '', now) : [];
  });
}

// "[0YAF4][LA77N]1242_0_2" -> "1242_0_2": what is in brackets changes with each timetable
export const bare = id => String(id ?? '').replace(/^(\[[^\]]*\])+/, '');

// Carris Metropolitana: JSON, with the time in milliseconds
export function readCM(list, now) {
  if (!Array.isArray(list)) throw new Error('not a list of vehicles');
  return list.flatMap(v => vehicle(bare(v.id), v.lon, v.lat, bare(v.pattern_id), Math.round(v.timestamp / 1000), bare(v.stop_id), now));
}

// Gira, from the app's own database (Firestore): { number: [bikes, free docks, electric ones (it doesn't say: null), when, out of use, name, lon, lat, docks] }.
// A station is "102 - Porta do Mar" there; what has no docks is the workshop
export const GIRA = { structuredQuery: {
  from: [{ collectionId: 'docking-stations' }],
  where: { fieldFilter: { field: { fieldPath: 'Tenant' }, op: 'EQUAL', value: { stringValue: 'P1/EML/EML/' } } },
  select: { fields: ['Name', 'Location', 'AvailableBikes', 'FreeDocks', 'DockLimit', 'ServiceStatus'].map(fieldPath => ({ fieldPath })) }
} };
export function readDocks(list, now) {
  if (!Array.isArray(list)) throw new Error('not a list of stations');
  const out = {}, whole = f => Math.max(0, Math.round(Number(f?.integerValue ?? f?.doubleValue) || 0));
  for (const { document } of list) {
    const f = document?.fields, [, id, name] = /^\s*(\d+)\s*-\s*(.+?)\s*$/.exec(f?.Name?.stringValue ?? '') || [], { latitude: lat, longitude: lon } = f?.Location?.geoPointValue ?? {}, docks = whole(f?.DockLimit);
    if (id && docks && lat && lon) out[id] = [whole(f.AvailableBikes), whole(f.FreeDocks), null, now, f.ServiceStatus?.stringValue === 'AVAILABLE' ? 0 : 1, name.replace(/\s*\/\s*/g, ' / '), round(lon), round(lat), docks];
  }
  if (!Object.keys(out).length) throw new Error('no stations');
  return out;
}

// Notices of Carris Metropolitana, for now and the next two days: [title, lines, what it does, from, to, text], the newest first.
// `near`: the lines that matter here. The title loses the town and the numbers of the lines, which are given apart
const DOES = { DETOUR: 'detour', SIGNIFICANT_DELAYS: 'delays', REDUCED_SERVICE: 'fewer', NO_SERVICE: 'none', MODIFIED_SERVICE: 'changed', ADDITIONAL_SERVICE: 'more', STOP_MOVED: 'stop' };
export function headline(text) {
  const parts = text.split('|').map(s => s.trim()).filter(Boolean);
  if (parts.length > 1 && !/\d{4}/.test(parts[0])) parts.shift();
  const s = parts.join(' | ').replace(/^(linhas?\s+)?\d{4}(\s*(,|e)\s*\d{4})*\s*[:|]\s*/i, '').replace(/\s*\|\s*/g, ' · ').replace(/\s+([,:])/g, '$1').replace(/\s+/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : text.trim();
}
export function readNotices(list, near, now) {
  if (!Array.isArray(list)) throw new Error('not a list of notices');
  const say = t => (t?.translation?.find(x => x.language === 'pt') ?? t?.translation?.[0])?.text?.trim() || '';
  return list.flatMap(a => {
    const p = (a.active_period?.length ? a.active_period : [{}]).find(p => (p.end || Infinity) > now && (p.start || 0) < now + 172800), title = say(a.header_text);
    const lines = [...new Set((a.informed_entity || []).map(e => bare(e.route_id).split('_')[0]).filter(Boolean))].sort();
    return p && title && lines.some(l => near.has(l)) ? [[headline(title), lines, DOES[a.effect] || '', p.start || 0, p.end || 0, say(a.description_text)]] : [];
  }).sort((a, b) => b[3] - a[3]);
}

// The next buses of Carris Metropolitana at a stop: [line, where to, when, live]. `ways`: the ones that go on from here.
// It lists the whole day; one that was seen passing is gone, and one without an estimate only has its timetable
export function readArrivals(list, ways, now, reach = 5400) {
  if (!Array.isArray(list)) throw new Error('not a list of arrivals');
  const seen = new Set(), out = [];
  for (const a of list) {
    const way = bare(a.pattern_id), live = !!a.estimated_arrival_unix, at = a.estimated_arrival_unix || a.scheduled_arrival_unix, key = way + a.scheduled_arrival_unix;
    if (!ways.includes(way) || a.observed_arrival_unix || !at || at < now - (live ? 20 : 0) || at > now + reach || seen.has(key)) continue;
    seen.add(key);
    out.push([bare(a.line_id), a.headsign, at, live]);
  }
  return out.sort((a, b) => a[2] - b[2]);
}
