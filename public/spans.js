// The two bridges over the Tagus in 3D: Ponte 25 de Abril, red and hung from its cables, and Ponte Vasco da Gama, white and held by its stays.
// The map only has their towers, as plain boxes, and a road that lies on the water; here both give way to these. Metres in the same frame as the
// trains (TrainLayer.frame), heights above the river. app.js says how high the ground is and which colours the map has now.
(typeof window === 'undefined' ? globalThis : window).Spans = (() => { // also read by the tests
  // the middle of the road, from OpenStreetMap, from the side of Lisbon to the other; towers and the rest are metres along it
  const WAYS = [
    { id: 'abril', half: 10.7, towers: [1627, 2640], side: 483, thick: 1.3, down: [1144, 620],
      line: [[-9.177951, 38.708369], [-9.178013, 38.708015], [-9.178136, 38.707651], [-9.178239, 38.707421], [-9.179007, 38.705471], [-9.179282, 38.70483], [-9.179474, 38.704168], [-9.179641, 38.703513], [-9.179729, 38.702831], [-9.179742, 38.702142], [-9.179683, 38.701456], [-9.179564, 38.700787], [-9.179423, 38.700095], [-9.17901, 38.698304], [-9.178077, 38.693997], [-9.176148, 38.685251], [-9.17514, 38.680724], [-9.174842, 38.679472], [-9.17474, 38.67897], [-9.1745, 38.6773], [-9.1743, 38.6761], [-9.1741, 38.6751]],
      high: m => 76 + 6 * Math.max(0, 1 - ((m - 2133.5) / 990) ** 2) },
    { id: 'gama', half: 15.2, towers: [1246.6, 1666.3], side: 205, thick: 2.7, down: [1040, 500],
      line: [[-9.104729, 38.786073], [-9.100122, 38.786489], [-9.098783, 38.786625], [-9.097822, 38.786683], [-9.097224, 38.786699], [-9.096695, 38.786703], [-9.096044, 38.78669], [-9.09532, 38.786647], [-9.094602, 38.786594], [-9.083344, 38.785312], [-9.080702, 38.784993], [-9.07929, 38.784772], [-9.078161, 38.784554], [-9.07669, 38.784208], [-9.075221, 38.783801], [-9.073685, 38.783297], [-9.072516, 38.782855], [-9.071065, 38.782233], [-9.070529, 38.78198], [-9.069854, 38.781645], [-9.069234, 38.781317], [-9.068616, 38.780974], [-9.067907, 38.780555], [-9.067116, 38.780044], [-9.066548, 38.779664], [-9.065823, 38.779149], [-9.064733, 38.77835], [-9.026812, 38.750125], [-9.024809, 38.748617], [-9.023089, 38.747348], [-9.012307, 38.739313], [-9.009602, 38.737316], [-9.008475, 38.736521], [-9.007822, 38.736078], [-9.006835, 38.735446], [-9.006238, 38.735073], [-9.004946, 38.734296], [-9.004223, 38.733889], [-9.003258, 38.733364], [-9.001617, 38.732513], [-9.000125, 38.731795], [-8.998816, 38.731193], [-8.991206, 38.727876]],
      high: m => 17 + 33 * ease((3300 - m) / 1450) } // high for the ships, and low over the rest of the river
  ];
  const ease = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); };
  const FROM = 12.6, HIDE = 13, GROW = [13, 14.3]; // the zoom they are drawn from, the one the map's own road goes at, and while they rise
  const SUN = [-.45, -.35, .82];
  // what a surface is: plain, the road, the lattice of the deck; and what it is made of: the red steel, concrete, the dark parts, a light
  const PLAIN = 0, ROAD = 1, LATTICE = 2, SHADE = 3, STEEL = 0, STONE = 10, DARK = 20, LAMP = 30, BEACON = 40;

  // the line in metres: where it is so far along, and which way it goes
  function lay(way, toXY) {
    const xs = way.line.map(toXY), cum = [0];
    for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i][0] - xs[i - 1][0], xs[i][1] - xs[i - 1][1]));
    const len = cum.at(-1), at = m => {
      m = Math.min(len, Math.max(0, m)); let i = 1; while (i < cum.length - 1 && cum[i] < m) i++;
      const f = (m - cum[i - 1]) / (cum[i] - cum[i - 1]), a = xs[i - 1], b = xs[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    };
    const dir = m => { const a = at(m - 6), b = at(m + 6), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
    return { ...way, xs, cum, len, at, dir, box: [0, 1, 2, 3].map(i => (i < 2 ? Math.min(...xs.map(p => p[i])) - 30 : Math.max(...xs.map(p => p[i - 2])) + 30)) };
  }
  // the road above the river; it comes down to the ground at both ends. land: the height of the ground there
  function deck(w, m, land = 0) {
    const f = ease(m / w.down[0]) * ease((w.len - m) / w.down[1]);
    return Math.max(land + .4, land + (w.high(m) - land) * f);
  }

  // Everything of one bridge. body: triangles as [x, y, z, foot, normal xyz, across, along, what]; ropes: thin things, as two triangles each, wide
  // on the screen rather than in space: [x, y, z, foot, the other end x, y, z, foot, side, width, what]. foot: where it is before it rises
  // The lattice comes last, or what is seen through it would be missing at its edges
  function mesh(w, ground = () => 0, flat = true) {
    let body = []; const whole = body, veil = [], ropes = [], [T0, T1] = w.towers, red = w.id === 'abril', S = red ? STEEL : STONE;
    const vert = (p, n, u, v, what) => body.push(p[0], p[1], p[2], p[3] ?? 0, n[0], n[1], n[2], u, v, what);
    const quad = (a, b, c, d, n, what, uv = [[0, 0], [0, 0], [0, 0], [0, 0]]) => { for (const i of [0, 1, 2, 0, 2, 3]) vert([a, b, c, d][i], n, ...uv[i], what); };
    // a point beside the line: so far along, to the right and up
    const spot = (m, u, z) => { const [x, y] = w.at(m), [dx, dy] = w.dir(m); return [x + dy * u, y - dx * u, z]; };
    // a bar from p to q; its section is a along the bridge and b across it, and can change towards q
    function bar(p, q, m, a, b, what, a2 = a, b2 = b, foot = 0) {
      const [dx, dy] = w.dir(m), L = [dx, dy, 0], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(...d) || 1, t = d.map(x => x / n);
      let R = [L[1] * t[2], -L[0] * t[2], L[0] * t[1] - L[1] * t[0]]; const r = Math.hypot(...R) || 1; R = R.map(x => x / r);
      const at = (c, i, j, x, y) => [...c.map((v, k) => v + L[k] * i * x / 2 + R[k] * j * y / 2), foot], P = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let k = 0; k < 4; k++) { const [i, j] = P[k], [g, h] = P[(k + 1) % 4], N = i === g ? L.map(x => x * i) : R.map(x => x * j); quad(at(p, i, j, a, b), at(p, g, h, a, b), at(q, g, h, a2, b2), at(q, i, j, a2, b2), N, what); }
      quad(...P.map(([i, j]) => at(q, i, j, a2, b2)), t, what);
    }
    const rope = (p, q, wide, what) => { for (const [a, b, s] of [[p, q, -1], [p, q, 1], [q, p, -1], [p, q, -1], [q, p, -1], [q, p, 1]]) ropes.push(a[0], a[1], a[2], a[3] ?? 0, b[0], b[1], b[2], b[3] ?? 0, s, wide, what); };
    const top = m => deck(w, m, ground(w.at(m))), foot = m => ground(w.at(m));

    // ---------- the deck ----------
    const [from, to] = red ? [T0 - w.side, T1 + w.side] : [0, w.len], ms = new Set([0, w.len, ...w.cum]), step = red ? 23 : 40;
    for (let m = step; m < w.len; m += step) ms.add(m);
    if (red) { ms.add(from); ms.add(to); }
    const cuts = [...ms].filter(m => m >= 0 && m <= w.len).sort((a, b) => a - b).filter((m, i, l) => !i || m - l[i - 1] > .5);
    const tall = 9.3; // of the lattice under the road of Ponte 25 de Abril, with the railway inside
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i], za = top(a), zb = top(b), ga = foot(a), gb = foot(b), H = w.half, [dx, dy] = w.dir((a + b) / 2), hung = red && a >= from - 1 && b <= to + 1;
      const p = (m, u, z, g) => [...spot(m, u, Math.max(z, g)), g], thick = hung ? w.thick : red ? 2.6 : w.thick, skin = hung ? STEEL : STONE;
      quad(p(a, -H, za, ga), p(a, H, za, ga), p(b, H, zb, gb), p(b, -H, zb, gb), [0, 0, 1], ROAD + S, [[-H, a], [H, a], [H, b], [-H, b]]);
      for (const s of [-1, 1]) {
        quad(p(a, s * H, za + 1, ga), p(b, s * H, zb + 1, gb), p(b, s * H, zb - thick, gb), p(a, s * H, za - thick, ga), [dy * s, -dx * s, 0], skin); // the edge, with its low wall
        if (hung) { const u = s * (H - .9); body = veil; quad(p(a, u, za - thick, ga), p(b, u, zb - thick, gb), p(b, u, zb - thick - tall, gb), p(a, u, za - thick - tall, ga), [dy * s, -dx * s, 0], LATTICE, [[tall, a], [tall, b], [0, b], [0, a]]); body = whole; }
      }
      const low = hung ? thick + tall : thick, wide = hung ? H - 1.5 : H * (red ? .8 : .9);
      quad(p(a, -wide, za - low, ga), p(a, wide, za - low, ga), p(b, wide, zb - low, gb), p(b, -wide, zb - low, gb), [0, 0, -1], hung ? DARK : skin);
      // what holds the railway on the way to the river: a narrower red lattice under the road
      if (red && !hung && b <= from + 1 && za - ga > 14 && zb - gb > 14) for (const s of [-1, 1]) { body = veil; quad(p(a, s * 5, za - 2.6, ga), p(b, s * 5, zb - 2.6, gb), p(b, s * 5, zb - 8, gb), p(a, s * 5, za - 8, ga), [dy * s, -dx * s, 0], LATTICE, [[tall, a], [tall, b], [0, b], [0, a]]); body = whole; }
      if (flat) { // its shadow on the river, as far from it as it is high
        const n = z => [-SUN[0] / SUN[2] * z, -SUN[1] / SUN[2] * z, 0], q = (m, u, z) => vert([...spot(m, u, .1), .1], n(z), 0, z, SHADE);
        for (const [m, u, z] of [[a, -H, za], [a, H, za], [b, H, zb], [a, -H, za], [b, H, zb], [b, -H, zb]]) q(m, u, z);
      }
    }
    // lamps on both sides of the road
    for (let m = red ? 60 : 80, s = 1; m < w.len - 40; m += red ? 46 : 62, s = -s) { const z = top(m), g = foot(m), u = s * (w.half - .3), p = spot(m, u, z), q = spot(m, u - s * 1.6, z + 9.5); rope([...p, g], [...q, g], .22, DARK); rope([...spot(m, u - s * 1.2, z + 9.5), g], [...spot(m, u - s * 3, z + 9.6), g], .5, LAMP); }

    // ---------- the piers ----------
    const pier = (m, a, b, spread, what = STONE, under = red ? 8 : w.thick) => { const g = foot(m), z = top(m) - under; if (z - g < 3) return; for (const s of [-1, 1]) bar(spot(m, s * spread, g), spot(m, s * spread, z), m, a, b, what, a, b, g); if (red) bar(spot(m, -spread, z - 1.5), spot(m, spread, z - 1.5), m, a, 3, what, a, 3, g); };
    if (red) {
      for (let m = from - 70; m > 150; m -= 76) pier(m, 3.4, 3.2, 8);
      for (let m = to + 60; m < w.len - 150; m += 60) pier(m, 3, 3, 8);
    } else {
      const free = w.side + 4;
      for (let m = T0 - free; m > 120; m -= 45) pier(m, 2.4, 3.4, 8);
      for (let m = T1 + free; m < w.len - 100; m += m < 3300 ? 62 : 45) pier(m, 2.4, 3.4, 8);
      for (const m of [T0 - free / 2, T1 + free / 2]) pier(m, 3, 3.4, 9); // the two that steady each half
    }

    // ---------- towers and cables ----------
    for (const [i, m] of w.towers.entries()) {
      const g = foot(m), z0 = top(m), at = (u, z) => spot(m, u, z);
      if (red) {
        const U = 13.6, TOP = 190.5, wide = z => 1 - .3 * (z - 7) / (TOP - 7), leg = (u, a, b) => bar(at(u, a), at(u, b), m, 8 * wide(a), 4.6 * wide(a), STEEL, 8 * wide(b), 4.6 * wide(b), g);
        bar(at(0, g - 1), at(0, g + 7), m, 17, 40, STONE, 15.5, 38, g);
        for (const s of [-1, 1]) { leg(s * U, 7, TOP); bar(at(s * U, TOP), at(s * U, TOP + 2.6), m, 7, 4.4, DARK, 5, 3, g); rope([...at(s * U, TOP + 2.6), g], [...at(s * U, TOP + 4), g], 1.3, BEACON); }
        const beam = (z, h) => bar(at(-U, z), at(U, z), m, 4.4, h, STEEL, 4.4, h, g), under = z0 - 13, over = z0 + 9;
        beam(under - 1.4, 3); beam(over + 1, 3); beam(TOP - 2, 4); beam(8.6, 2.6);
        // crosses from the water to the top, but where the road goes through
        for (const [a, b, n] of [[10, under - 3, 2], [over + 2.6, TOP - 4, 4]]) for (let k = 0; k < n; k++) { const p = a + (b - a) * k / n, q = a + (b - a) * (k + 1) / n; for (const s of [-1, 1]) bar(at(-s * (U - 1.6), p), at(s * (U - 1.6), q), m, 2.6, 1.7, STEEL, 2.6, 1.7, g); if (k) beam(p, 1.5); }
      } else {
        const TOP = 148, J = 84, A = 22.5, B = 14.6, C = 12.2, lean = z => z < J ? A + (B - A) * (z - 5) / (J - 5) : B + (C - B) * (z - J) / (TOP - J);
        bar(at(0, g - 1), at(0, g + 5.5), m, 21, 66, STONE, 19, 63, g);
        for (const s of [-1, 1]) {
          bar(at(s * A, 5), at(s * B, J), m, 8.6, 5.4, STONE, 6.4, 4.4, g); bar(at(s * B, J), at(s * C, TOP), m, 6.4, 4.4, STONE, 5, 3.6, g);
          rope([...at(s * C, TOP), g], [...at(s * C, TOP + 1.6), g], 1.2, BEACON);
          for (const way of [-1, 1]) for (let k = 0; k < 24; k++) { const far = m + way * (15 + k * 8.15), z = 93 + 50 * (k / 23) ** .85; rope([...at(s * (lean(z) + .8), z), g], [...spot(far, s * (w.half - .6), top(far) + .8), g], .24, STONE); }
        }
        // the beam between the legs, lower in the middle than at its ends
        for (let k = 0; k < 6; k++) { const u = x => -B + 2 * B * x / 6, h = x => 2.6 * Math.abs(x / 3 - 1) ** 2; bar(at(u(k), J - 2.2 + h(k) * .5), at(u(k + 1), J - 2.2 + h(k + 1) * .5), m, 5.4, 4.6 + h(k), STONE, 5.4, 4.6 + h(k + 1), g); }
      }
      if (flat) { // the shadow of a tower
        const H = red ? 190 : 148, far = [-SUN[0] / SUN[2] * H, -SUN[1] / SUN[2] * H, 0], [dx, dy] = w.dir(m);
        for (const s of [-1, 1]) for (const [u, n, z] of [[-3, 0, 0], [3, 0, 0], [3, 1, H], [-3, 0, 0], [3, 1, H], [-3, 1, H]]) vert([...spot(m, s * 13.5 + u, .1), .1], n ? far : [0, 0, 0], 0, z, SHADE);
      }
      if (!red || i) continue;
      // the two pairs of cables: the ones of 1966, and above them those that came with the railway
      const U = 11.6, TOP = 189, mid = (T0 + T1) / 2;
      for (const [lift, wide] of [[0, .62], [6, .5]]) {
        const z = m => m < T0 || m > T1
          ? (f => { const end = top(m < T0 ? from : to) + 1.5 + lift; return end + (TOP - end) * f - (24 - lift) * 4 * f * (1 - f) * .5; })(1 - (m < T0 ? T0 - m : m - T1) / w.side)
          : (e => e + (TOP - e) * ((m - mid) / (T1 - mid)) ** 2)(top(mid) + 5 + lift);
        for (const s of [-1, 1]) {
          const u = m => s * (U + (13.6 - U) * Math.max(0, 1 - Math.min(Math.abs(m - T0), Math.abs(m - T1)) / 120));
          const n = 88, p = k => { const m = from + (to - from) * k / n; return [m, [...spot(m, u(m), z(m)), 0]]; };
          const pts = [...Array(n + 1).keys()].map(p); for (const t of w.towers) pts.push([t, [...spot(t, s * 13.6, TOP), 0]]); pts.sort((a, b) => a[0] - b[0]);
          for (let k = 1; k < pts.length; k++) rope(pts[k - 1][1], pts[k][1], wide, STEEL);
          if (!lift) for (let m = from + 23; m < to - 5; m += 23) if (Math.min(Math.abs(m - T0), Math.abs(m - T1)) > 9) rope([...spot(m, u(m), z(m) + 3), 0], [...spot(m, s * (w.half - .2), top(m)), 0], .16, STEEL);
        }
      }
      // where the cables come down: a block on the bank of Lisbon, and a red trestle on the other
      for (const m of [from, to]) { const g = foot(m); for (const s of [-1, 1]) bar(spot(m, s * 12.6, g), spot(m, s * 12.6, top(m) + 2.5), m, 8, 5, STONE, 6, 4, g); }
    }
    return { body: new Float32Array(whole.concat(veil)), ropes: new Float32Array(ropes) };
  }

  const VS = `#version 300 es
  layout(location=0) in vec4 p; layout(location=1) in vec3 n; layout(location=2) in vec3 a; uniform mat4 uM; uniform float uGrow; out vec3 vN; out vec3 vA; flat out int vWhat;
  void main(){ vWhat = int(a.z + .5); vN = n; vA = a; vec3 q = vec3(p.xy, mix(p.w, p.z, uGrow)); if (vWhat == ${SHADE}) q = vec3(p.xy + n.xy * uGrow, p.z); gl_Position = uM * vec4(q, 1.);
    if (uGrow < .04 && vWhat % 10 != ${ROAD}) gl_Position = vec4(2., 2., 2., 1.); }`; // lying down it is only a road: the rest would fight for the same place
  const FS = `#version 300 es
  precision highp float; in vec3 vN; in vec3 vA; flat in int vWhat; out vec4 o;
  uniform vec3 uSteel, uStone, uRoad, uEdge; uniform float uN, uHalf, uLong, uShade, uGrow, uSoft;
  float under(float d, float w, float f){ return clamp((w - d) / max(f, 1e-4) + .5, 0., 1.); }
  void main(){
    if (vWhat == ${SHADE}) { o = vec4(0., 0., 0., uShade * uGrow * (1. - .6 * smoothstep(40., 190., vA.y))); return; }
    int kind = vWhat % 10, made = vWhat / 10; vec3 c = made == 0 ? uSteel : made == 1 ? uStone : uSteel * .42; float a = 1., glow = 0.;
    float d = abs(dot(normalize(vN), normalize(vec3(${SUN})))) * .5 + max(dot(normalize(vN), normalize(vec3(${SUN}))), 0.) * .5;
    if (kind == ${ROAD}) {
      float x = abs(vA.x), f = fwidth(vA.x), g = fwidth(vA.y); c = uRoad;
      float lane = abs(fract(x / 3.5 + .5) - .5) * 3.5, near = 1. - smoothstep(.25, .8, max(f, g * .4));
      c = mix(c, uEdge, under(lane, .11, f) * step(1.8, x) * step(x, uHalf - 2.6) * step(fract(vA.y / 12.), .4) * near * .9); // lanes
      c = mix(c, uEdge, under(x, .35, f) * .9); c = mix(c, uEdge, under(uHalf - x, .7, f) * .8);
      if (uN > 0.) { float m = mod(vA.y, 46.) - 23., far = smoothstep(4., 16., g); glow = uN * mix(.16 + .3 * exp(-m * m / 260.), .3, far) * (1. - .4 * x / uHalf) * smoothstep(0., 400., min(vA.y, uLong - vA.y)); }
      d = .74;
    } else if (kind == ${LATTICE}) {
      // chords, posts and the zigzag between them; from afar it is an even veil
      float h = vA.x, H = 9.3, P = 11.5, v = mod(vA.y, P), f = fwidth(h), g = fwidth(vA.y), s = f + g;
      float zig = abs(h / H - abs(v / P * 2. - 1.)) * H * .53, m = max(under(min(h, H - h), .75, f), under(zig, .42, s)); m = max(m, under(abs(v - P * .5), .28, g)); m = max(m, under(min(v, P - v), .28, g));
      a = mix(m, .58, smoothstep(.7, 2.2, s)); if (a < .03) discard; c *= .92;
    }
    vec3 l = c * (.60 + .50 * d) * (kind == ${ROAD} ? 1.02 : 1.);
    l = mix(l, vec3(1., .80, .52), glow);
    o = vec4(l, 1.) * a * uSoft; }`;
  const ROPE_VS = `#version 300 es
  layout(location=0) in vec4 p; layout(location=1) in vec4 q; layout(location=2) in vec3 a; uniform mat4 uM; uniform float uGrow, uK; uniform vec2 uR; out float vA; flat out int vWhat;
  void main(){ vWhat = int(a.z + .5) / 10; vec4 A = uM * vec4(p.xy, mix(p.w, p.z, uGrow), 1.), B = uM * vec4(q.xy, mix(q.w, q.z, uGrow), 1.); const float N = 2.;
    if (A.w < N && B.w < N) { gl_Position = vec4(2., 2., 2., 1.); vA = 0.; return; }
    if (A.w < N) A = mix(A, B, (N - A.w) / (B.w - A.w)); if (B.w < N) B = mix(B, A, (N - B.w) / (A.w - B.w));
    vec2 d = (B.xy / B.w - A.xy / A.w) * uR; float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
    float real = a.y * uK / A.w, least = vWhat > 2 ? 1.7 : 1.05, wide = max(real, least); vA = clamp(real / least, vWhat > 2 ? .8 : .34, 1.);
    gl_Position = A; gl_Position.xy += vec2(-d.y, d.x) * a.x * wide / uR * A.w; }`;
  const ROPE_FS = `#version 300 es
  precision highp float; in float vA; flat in int vWhat; uniform vec3 uSteel, uStone; uniform float uN, uSoft; out vec4 o;
  void main(){ vec3 c = vWhat == 0 ? uSteel * .95 : vWhat == 1 ? uStone : vWhat == 2 ? uStone * .7 : vWhat == 3 ? mix(uStone * .8, vec3(1., .86, .62), uN) : mix(uSteel, vec3(1., .16, .12), uN);
    o = vec4(c, 1.) * vA * uSoft; }`;

  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  // the colours in the light the map has now: the red and the white of the bridges, as bright as the buildings around them
  function dye(c) {
    const b = hex(c.building), f = Math.min(1, .2 + 1.6 * (.3 * b[0] + .59 * b[1] + .11 * b[2])), mix = (x, y, t) => x.map((v, i) => v + (y[i] - v) * t);
    return { uSteel: mix([.80, .29, .20].map(v => v * f), b, .1), uStone: mix([.93, .92, .89].map(v => v * f), b, .45), uRoad: hex(c.road), uEdge: hex(c.roadEdge) };
  }

  // ground([x, y]): its height; colours(): those of the map; lit(): is it night; off(): are the 3D buildings switched off
  function create({ ground, colours, lit, off }) {
    const { toXY, toLL } = window.TrainLayer.frame, O = maplibregl.MercatorCoordinate.fromLngLat(toLL([0, 0])), UNIT = 1 / O.meterInMercatorCoordinateUnits(), ways = WAYS.map(w => lay(w, toXY)), RM = matchMedia('(prefers-reduced-motion: reduce)');
    let map, gl, bodyP, ropeP, made = null, key = '', up = null, clock = 0;
    const grown = z => ease((z - GROW[0]) / (GROW[1] - GROW[0])) * (up ?? 1);
    function program(vs, fs) {
      const p = gl.createProgram(), at = {};
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p);
      return { p, set(k, v) { const l = at[k] ??= gl.getUniformLocation(p, k); if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else if (v.length === 3) gl.uniform3fv(l, v); else if (v.length === 2) gl.uniform2fv(l, v); else gl.uniform1f(l, v); } };
    }
    function load(data, sizes) {
      const a = gl.createVertexArray(), b = gl.createBuffer(), all = sizes.reduce((x, y) => x + y); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, all * 4, o * 4); o += n; });
      gl.bindVertexArray(null); return { a, b, n: data.length / all };
    }
    // on the terrain map the hills rise, and come with their tiles: the ends of the bridges go with them
    function build() {
      const now = map.terrain ? ways.map(w => [0, .1, .2, .3, .9, .95, 1].map(f => Math.round(ground(w.at(w.len * f))))).join() : '';
      if (made && now === key) return;
      for (const m of made || []) for (const x of [m.body, m.ropes]) { gl.deleteVertexArray(x.a); gl.deleteBuffer(x.b); }
      key = now; made = ways.map(w => { const { body, ropes } = mesh(w, map.terrain ? ground : undefined, !map.terrain); return { w, body: load(body, [4, 3, 3]), ropes: load(ropes, [4, 4, 3]) }; });
    }
    const it = {
      works: false,
      layer: {
        id: 'spans', type: 'custom', renderingMode: '3d', // near and far together with the buildings
        onAdd(m, g) { map = m; gl = g; if (!gl.createVertexArray) return; bodyP = program(VS, FS); ropeP = program(ROPE_VS, ROPE_FS); made = null; it.works = true; },
        render(g, mm) {
          const z = map.getZoom(); if (!it.works || z < FROM) return;
          // with the 3D buildings off they lie down on the river
          const T = performance.now(), goal = off() ? 0 : 1; if (up === null || RM.matches) up = goal;
          if (up !== goal) { up += Math.sign(goal - up) * Math.min(Math.abs(goal - up), Math.min(50, T - clock) / 450); map.triggerRepaint(); } clock = T;
          build();
          const t = map.transform, m = new Float32Array(16), high = map.terrain ? t.elevation : 0, cv = map.getCanvas(), grow = grown(z), look = { ...dye(colours()), uM: m, uGrow: grow, uN: lit() ? 1 : 0, uSoft: 1 };
          for (let r = 0; r < 4; r++) { m[r] = mm[r] / UNIT; m[4 + r] = -mm[4 + r] / UNIT; m[8 + r] = mm[8 + r] / UNIT; m[12 + r] = mm[r] * O.x + mm[4 + r] * O.y + mm[12 + r] - mm[8 + r] / UNIT * high; } // metres, as for the trains
          const mpp = 40075016.686 * Math.cos(38.745 * Math.PI / 180) / 512 / 2 ** z;
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
          gl.useProgram(bodyP.p); for (const k in look) bodyP.set(k, look[k]); bodyP.set('uShade', lit() ? .3 : .15);
          for (const { w, body } of made) { bodyP.set('uHalf', w.half); bodyP.set('uLong', w.len); gl.bindVertexArray(body.a); gl.drawArrays(gl.TRIANGLES, 0, body.n); }
          if (grow > .04) {
            gl.depthMask(false); gl.useProgram(ropeP.p); for (const k of ['uSteel', 'uStone', 'uM', 'uGrow', 'uN', 'uSoft']) ropeP.set(k, look[k]);
            ropeP.set('uR', [cv.clientWidth, cv.clientHeight]); ropeP.set('uK', t.cameraToCenterDistance / mpp);
            for (const { ropes } of made) { gl.bindVertexArray(ropes.a); gl.drawArrays(gl.TRIANGLES, 0, ropes.n); }
            gl.depthMask(true);
          }
          gl.bindVertexArray(null);
        }
      },
      // Takes the road and the towers of the map away where these are. `road`: the layers of roads; `towers`: those of buildings
      clear(m, roads, towers) {
        const box = (w, a, b, r) => { const ms = [a, ...w.cum.filter(c => c > a && c < b), b], side = s => ms.map(m => { const [x, y] = w.at(m), [dx, dy] = w.dir(m); return toLL([x + dy * r * s, y - dx * r * s]); }), ring = [...side(1), ...side(-1).reverse()]; return [[...ring, ring[0]]]; };
        const within = polys => ['within', { type: 'MultiPolygon', coordinates: polys }], add = (id, rule) => { if (m.getLayer(id)) { const had = m.getFilter(id); m.setFilter(id, had ? ['all', had, rule] : rule); } };
        // a little past each end, or a piece that ends there would stay
        const road = within(ways.map(w => { const p = box(w, 0, w.len, 45)[0], n = p.length - 1, [a, b, c, d] = [p[0], p[n / 2 - 1], p[n / 2], p[n - 1]], out = (q, r) => [q[0] + (q[0] - r[0]) * .5, q[1] + (q[1] - r[1]) * .5]; p[0] = out(a, p[1]); p[n] = p[0]; p[n / 2 - 1] = out(b, p[n / 2 - 2]); p[n / 2] = out(c, p[n / 2 + 1]); p[n - 1] = out(d, p[n - 2]); return [p]; }));
        for (const id of roads) add(id, ['any', ['<', ['zoom'], HIDE], ['!=', ['get', 'brunnel'], 'bridge'], ['!', road]]);
        const tower = ['distance', { type: 'MultiPoint', coordinates: ways.flatMap(w => w.towers.map(t => toLL(w.at(t)))) }]; // 'within' only takes lines and points
        const tall = ['coalesce', ['get', 'render_height'], 0]; // measuring is slow, so only what is as high as a tower or as low as its foot
        for (const id of towers) add(id, ['any', ['all', ['<', tall, 140], ['!=', tall, 5]], ['>', tower, 60]]);
      },
      // how high the road is above the ground at [x, y], for something that goes along dir; 0 when it isn't on a bridge
      lift([x, y], [ux, uy]) {
        const z = it.works ? map.getZoom() : 0, f = z < FROM ? 0 : grown(z); if (!f) return 0;
        for (const w of ways) if (x > w.box[0] && x < w.box[2] && y > w.box[1] && y < w.box[3]) for (let i = 1; i < w.xs.length; i++) {
          const a = w.xs[i - 1], b = w.xs[i], dx = b[0] - a[0], dy = b[1] - a[1], l = w.cum[i] - w.cum[i - 1], t = ((x - a[0]) * dx + (y - a[1]) * dy) / (l * l);
          if (t < 0 || t > 1 || Math.abs((x - a[0]) * dy - (y - a[1]) * dx) / l > w.half + 5 || Math.abs(ux * dx + uy * dy) / l < .95) continue;
          const land = map.terrain ? ground([x, y]) : 0; return Math.max(0, deck(w, w.cum[i - 1] + t * l, land) - land) * f;
        }
        return 0;
      }
    };
    return it;
  }
  return { WAYS, lay, deck, mesh, create };
})();
