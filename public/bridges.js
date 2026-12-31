// Where two lines cross, one goes over the other on a viaduct, so their trains never run through each other.
// Distances are metres along a line, heights metres above the ground. app.js says where the ground is, trains.js draws.
(typeof window === 'undefined' ? globalThis : window).Bridges = (() => { // also read by the tests
  // who is on top. The red line is the deepest, so it is always the one below
  const OVER = { AB: 'A', AC: 'C', AD: 'A', BC: 'B', BD: 'B', CD: 'C' };

  // G: { A: { xs: [[x, y], ...], cum: [m, ...] }, ... }. Returns [{ line, under, m, sin, cos }, ...], m being on the line above
  function find(G) {
    const out = [];
    for (const [pair, line] of Object.entries(OVER)) {
      const under = pair.replace(line, ''), a = G[line], b = G[under];
      for (let i = 1; i < a.xs.length; i++) for (let j = 1; j < b.xs.length; j++) {
        const [x, y] = a.xs[i - 1], [u, v] = b.xs[j - 1], rx = a.xs[i][0] - x, ry = a.xs[i][1] - y, sx = b.xs[j][0] - u, sy = b.xs[j][1] - v;
        const d = rx * sy - ry * sx, t = ((u - x) * sy - (v - y) * sx) / d, w = ((u - x) * ry - (v - y) * rx) / d;
        if (!(t >= 0 && t < 1 && w >= 0 && w < 1)) continue;
        const sin = Math.abs(d) / Math.hypot(rx, ry) / Math.hypot(sx, sy);
        out.push({ line, under, m: a.cum[i - 1] + (a.cum[i] - a.cum[i - 1]) * t, sin, cos: Math.sqrt(Math.max(0, 1 - sin * sin)) });
      }
    }
    return out;
  }

  // sized for this zoom: s is how much bigger than life trains are drawn, half is half the width of the track bed, grow is 0 to 1
  function fit(b, s, half, grow) {
    b.half = half;
    b.open = half * (1 + b.cos) / b.sin + 0.5 * s; // half the gap the other line goes through
    b.flat = b.open + 2; b.ramp = 80 + 14 * s;
    b.high = 4.7 * s * grow; b.thick = Math.min(0.5 * s, b.high);
    b.end = b.flat + b.ramp;
  }
  function height(b, m) {
    const f = Math.min(1, Math.max(0, (b.end - Math.abs(m - b.m)) / b.ramp));
    return b.high * f * f * (3 - 2 * f);
  }

  // Triangles as [x, y, z, across, along, light, top]. at(m) gives a point, ground([x, y]) its height
  function mesh(b, at, ground) {
    const v = [], ds = new Set([-b.end, -b.open, b.open, b.end]);
    for (let k = 1; k < 24; k++) { const d = b.open + (b.end - b.open) * k / 24; ds.add(d); ds.add(-d); }
    for (let k = 1; k < 6; k++) ds.add(-b.open + b.open * 2 * k / 6);
    const cut = [...ds].sort((p, q) => p - q).map(d => {
      const m = b.m + d, p = at(m), a = at(m - 4), c = at(m + 4), n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, rx = (c[1] - a[1]) / n, ry = -(c[0] - a[0]) / n, g = ground(p);
      return { d, m, g, z: g + height(b, m), l: [p[0] - rx * b.half, p[1] - ry * b.half], r: [p[0] + rx * b.half, p[1] + ry * b.half], rx, ry };
    });
    const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
    const light = (x, y) => 0.7 - 0.16 * (0.79 * x + 0.61 * y); // the same sun as on the trains
    for (let i = 1; i < cut.length; i++) {
      const p = cut[i - 1], q = cut[i], gap = Math.abs((p.d + q.d) / 2) < b.open, foot = c => gap ? c.z - b.thick : c.g;
      quad([...p.l, p.z, -b.half, p.m, 1, 1], [...p.r, p.z, b.half, p.m, 1, 1], [...q.r, q.z, b.half, q.m, 1, 1], [...q.l, q.z, -b.half, q.m, 1, 1]);
      for (const [k, side] of [['l', -1], ['r', 1]]) {
        const L = light(p.rx * side, p.ry * side);
        quad([...p[k], p.z, 0, p.m, L, 0], [...p[k], foot(p), 0, p.m, L, 0], [...q[k], foot(q), 0, q.m, L, 0], [...q[k], q.z, 0, q.m, L, 0]);
      }
      if (gap) quad([...p.l, foot(p), 0, p.m, .45, 0], [...p.r, foot(p), 0, p.m, .45, 0], [...q.r, foot(q), 0, q.m, .45, 0], [...q.l, foot(q), 0, q.m, .45, 0]);
    }
    for (const c of cut) if (Math.abs(c.d) === b.open) quad([...c.l, c.z, 0, c.m, .55, 0], [...c.r, c.z, 0, c.m, .55, 0], [...c.r, c.g, 0, c.m, .55, 0], [...c.l, c.g, 0, c.m, .55, 0]);
    return v;
  }
  return { find, fit, height, mesh };
})();
