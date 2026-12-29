// Reads Carris's vehicle positions (GTFS-realtime protobuf) into one row per bus and tram:
// [id, route short name, tram (1/0), lat, lon, time (unix s), route_id, direction, stop_id it is heading to]
const KEEP = 180, AHEAD = 120; // seconds
const text = new TextDecoder();

// one protobuf message as [field, value] pairs: a number for varints, bytes for the rest
function fields(b) {
  const out = [];
  let i = 0;
  const varint = () => {
    for (let v = 0, m = 1; ; m *= 128) { // not <<, which stops at 32 bits
      if (i >= b.length || m > 128 ** 9) throw new Error('bad protobuf');
      const x = b[i++];
      v += (x & 127) * m;
      if (x < 128) return v;
    }
  };
  while (i < b.length) {
    const key = varint(), type = key % 8;
    let v;
    if (type === 0) v = varint();
    else {
      const n = type === 2 ? varint() : type === 1 ? 8 : type === 5 ? 4 : -1;
      if (n < 0 || n > b.length - i) throw new Error('bad protobuf');
      v = b.subarray(i, i += n);
    }
    out.push([Math.floor(key / 8), v]);
  }
  return out;
}
const msg = b => b instanceof Uint8Array ? Object.fromEntries(fields(b)) : {};
const str = v => v instanceof Uint8Array ? text.decode(v) : '';
const float = v => v instanceof Uint8Array && v.length === 4 ? new DataView(v.buffer, v.byteOffset, 4).getFloat32(0, true) : NaN;
const round = x => Math.round(x * 1e5) / 1e5;

// memory: Map vehicle -> row, kept between reads: two Carris servers take turns, so an answer can be older than the one before
export function readVehicles(bytes, nowMs, memory) {
  const now = nowMs / 1000;
  for (const [n, e] of fields(bytes)) {
    if (n !== 2) continue;
    const entity = msg(e), v = msg(entity[4]), trip = msg(v[1]), pos = msg(v[2]);
    const name = str(entity[1]), cut = name.indexOf('_'), id = name.slice(0, cut), route = str(trip[5]);
    const lat = float(pos[1]), lon = float(pos[2]), at = v[5];
    if (cut < 1 || !route || !(lat >= 38.6 && lat <= 38.9 && lon >= -9.35 && lon <= -8.98) || !(at >= now - KEEP && at <= now + AHEAD)) continue;
    if (memory.get(id)?.[5] >= at) continue;
    // trams have no number plate
    memory.set(id, [id, name.slice(cut + 1), str(msg(v[8])[3]) ? 0 : 1, round(lat), round(lon), at, route, trip[6] === 1 ? 1 : 0, str(v[7])]);
  }
  for (const [id, row] of memory) if (row[5] < now - KEEP) memory.delete(id);
  return [...memory.values()];
}
