// A Gira station up close, for buses.js: a dock (its piece of the platform, the leaning post and the box that holds the bike), a bike, and
// the column at the end of the row. Metres; x to the right, y the way the bike points, z up, and the middle of the dock at 0,0.
// Nothing here knows about stations: around.js says where each piece goes and what is free.
window.Docks = (() => {
  const PITCH = .78, DEEP = 2.3; // metres from one dock to the next, and from the back wheel to the front of the platform
  const REAR = -.86, FORE = .26, R = .33, BASE = .11; // the wheels: where, and their radius; and the height of the platform
  // what each piece is made of, for the shader
  const RUBBER = 0, METAL = 1, FRONT = 2, SIDE = 3, BLACK = 4, FRAME = 5, GREEN = 6, TYRE = 7, SPOKES = 8, RED = 9, COLUMN = 10, WIRE = 11;

  // Which docks have a bike: 1 has one, 2 is free, 0 can't be used or isn't known. The count is what Gira says; which dock each bike
  // is in it doesn't say, so they are spread, always the same way for a station: when one leaves, the others stay where they are
  function stalls(id, docks, bikes, free) {
    const n = Math.max(docks, bikes + free), mix = i => { let h = (+id * 7919 + i * 104729) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; return (h ^ (h >>> 16)) >>> 0; };
    const out = new Array(n).fill(0);
    out.map((_, i) => i).sort((a, b) => mix(a) - mix(b) || a - b).forEach((i, k) => { out[i] = k < bikes ? 1 : k < bikes + free ? 2 : 0; });
    return out;
  }

  // Room for a row on the map, where the metro's tracks are much wider than under the street: how far it has to go to be clear of them.
  // at: its middle, dir: the way the bikes point, half: half its length, s: its scale, rails: lines of [x, y], room: from the middle of a track.
  // Returns the metres for each way it can go: to the side of the column, to the other side, forwards and backwards
  function aside(at, [dx, dy], half, s, rails, room) {
    const box = [[-half - .3 * s, half + 1.2 * s], [-1.4 * s, 1.4 * s]], axes = [[dy, -dx], [dx, dy]]; // the column stands past one end
    const lines = rails.map(l => l.map(p => axes.map(a => (p[0] - at[0]) * a[0] + (p[1] - at[1]) * a[1])));
    return [0, 1].flatMap(k => {
      const [lo, hi] = box[1 - k], shut = []; // the moves that would leave a track under it: [from, to]
      for (const l of lines) for (let i = 1; i < l.length; i++) {
        let a = l[i - 1], b = l[i]; const u = a[1 - k], v = b[1 - k], from = lo - room, to = hi + room;
        if (Math.max(u, v) <= from || Math.min(u, v) >= to) continue;
        const cut = w => a[k] + (b[k] - a[k]) * (w - u) / (v - u), ends = [u, v].map((w, j) => w < from ? cut(from) : w > to ? cut(to) : (j ? b : a)[k]);
        shut.push([Math.min(...ends) - room - box[k][1], Math.max(...ends) + room - box[k][0]]);
      }
      return [1, -1].map(way => { let t = 0; for (let again = true; again;) { again = false; for (const [p, q] of shut) if (t * way > p + 1e-6 && t * way < q - 1e-6) { t = way > 0 ? q : -p; again = true; } } return t; });
    });
  }

  // [x, y, z, normal xyz, material], in triangles
  function build(draw) {
    const v = [], P = Math.PI * 2;
    const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) v.push(...p); };
    const sub = (a, b) => a.map((x, i) => x - b[i]), unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const pen = {
      // four corners, flat
      flat(m, a, b, c, d) { const n = unit(cross(sub(b, a), sub(d, a))); quad(...[a, b, c, d].map(p => [...p, ...n, m])); },
      box([x0, x1], [y0, y1], [z0, z1], m, front = m, side = m) {
        pen.flat(side, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]); pen.flat(side, [x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]);
        pen.flat(front, [x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]); pen.flat(m, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); pen.flat(m, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
      },
      // a bar from a to b, thicker at one end if asked
      tube(m, a, b, r, r2 = r, sides = 6) {
        const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[0]) > .9 ? [0, 0, 1] : [1, 0, 0])), w = cross(d, u), at = (c, k, t) => { const n = u.map((x, i) => x * Math.cos(t) + w[i] * Math.sin(t)); return [...c.map((x, i) => x + n[i] * k), ...n, m]; };
        for (let i = 0; i < sides; i++) { const t = i / sides * P, s = (i + 1) / sides * P; quad(at(a, r, t), at(a, r, s), at(b, r2, s), at(b, r2, t)); }
      },
      // a tyre in the plane of the bike
      ring(m, y, z, r, thick, steps, sides = 5, from = 0, to = P) {
        const at = (t, s) => { const n = [Math.sin(s), Math.cos(s) * Math.sin(t), Math.cos(s) * Math.cos(t)]; return [n[0] * thick, y + Math.sin(t) * r + n[1] * thick, z + Math.cos(t) * r + n[2] * thick, ...n, m]; };
        for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) { const a = from + (to - from) * i / steps, b = from + (to - from) * (i + 1) / steps, c = j / sides * P, d = (j + 1) / sides * P; quad(at(a, c), at(b, c), at(b, d), at(a, d)); }
      },
      // part of a disc on each side of the wheel, from the inner radius to the outer one
      fan(m, y, z, r0, r1, x, from, to, steps) {
        for (const s of [-1, 1]) for (let i = 0; i < steps; i++) { const c = (t, r) => [s * x, y + Math.sin(t) * r(t), z + Math.cos(t) * r(t), s, 0, 0, m], a = from + (to - from) * i / steps, b = from + (to - from) * (i + 1) / steps; quad(c(a, r0), c(b, r0), c(b, r1), c(a, r1)); }
      }
    };
    draw(pen);
    return new Float32Array(v);
  }

  const dock = () => build(({ flat, box, tube }) => {
    const w = PITCH / 2, y0 = -.42, y1 = 1.28, h = BASE; // the platform slopes down at the back and at the front
    flat(RUBBER, [-w, y0 + .16, h], [w, y0 + .16, h], [w, y1 - .22, h], [-w, y1 - .22, h]);
    flat(RUBBER, [-w, y0, 0], [w, y0, 0], [w, y0 + .16, h], [-w, y0 + .16, h]); flat(RUBBER, [w, y1, 0], [-w, y1, 0], [-w, y1 - .22, h], [w, y1 - .22, h]);
    for (const s of [-1, 1]) { const q = [[s * w, y0, 0], [s * w, y0 + .16, h], [s * w, y1 - .22, h], [s * w, y1, 0]]; flat(RUBBER, ...(s > 0 ? [q[0], q[3], q[2], q[1]] : q)); }
    tube(METAL, [.24, .5, .1], [.24, .86, .84], .055, .05, 8); tube(METAL, [.24, .5, .1], [.24, .5, .125], .13, .13, 10);
    box([.12, .38], [.34, 1.14], [.82, 1.09], METAL, FRONT, SIDE);
  });
  const bike = () => build(({ box, tube, ring, fan }) => {
    for (const y of [REAR, FORE]) { ring(TYRE, y, R, R - .022, .024, 20); fan(SPOKES, y, R, () => .02, () => R - .03, .004, 0, P2, 12); tube(METAL, [-.05, y, R], [.05, y, R], .035, .035, 6); }
    const crank = [0, -.38, .3], head = [0, .1, .72];
    tube(FRAME, crank, [0, .06, .8], .05, .055, 8);               // the thick bar one steps over
    tube(FRAME, crank, [0, -.56, .84], .026); tube(BLACK, [0, -.56, .8], [0, -.6, .93], .018); // the seat's
    for (const s of [-1, 1]) { tube(FRAME, [s * .03, -.4, .3], [s * .055, REAR, R], .016); tube(FRAME, [s * .03, -.55, .74], [s * .055, REAR, R], .013); tube(FRAME, [s * .045, .13, .68], [s * .05, FORE, R], .018); }
    tube(BLACK, head, [0, -.02, 1.06], .05, .042, 8); box([-.05, .05], [-.12, .1], [1.02, 1.09], BLACK); // the lock and the screen
    tube(BLACK, [-.3, -.08, 1.08], [.3, -.08, 1.08], .017); for (const s of [-1, 1]) tube(BLACK, [s * .18, -.08, 1.08], [s * .31, -.13, 1.075], .023);
    box([-.075, .075], [-.76, -.6], [.92, .98], BLACK); box([-.035, .035], [-.6, -.46], [.93, .975], BLACK); // the saddle
    // over the back wheel: the black mudguard, and its green side
    const a = -1.75, b = .95; ring(BLACK, REAR, R, R + .035, .034, 12, 4, a, b);
    fan(GREEN, REAR, R, t => R * (.98 - .5 * Math.max(0, 1 - Math.abs(t - .15) / .9)), () => R + .03, .052, -1.15, b, 10);
    ring(BLACK, FORE, R, R + .03, .026, 7, 4, -1.25, .55);
    box([-.035, .035], [REAR - R - .1, REAR - R - .055], [.4, .5], RED);
    tube(BLACK, [-.03, -.38, .3], [.06, -.38, .3], .095, .095, 10); tube(BLACK, [.06, -.4, .2], [.13, -.4, .2], .022); tube(BLACK, [-.13, -.36, .4], [-.06, -.36, .4], .022);
    // the basket
    const z0 = 1.1, z1 = 1.27, c = [[-.16, .12], [.16, .12], [.19, .42], [-.19, .42]];
    c.forEach(([x, y], i) => { const [u, w] = c[(i + 1) % 4]; tube(WIRE, [x, y, z1], [u, w, z1], .011, .011, 4); tube(WIRE, [x * .8, y, z0], [u * .8, w, z0], .009, .009, 4); tube(WIRE, [x * .8, y, z0], [x, y, z1], .009, .009, 4); });
  });
  const P2 = Math.PI * 2;
  // the column with the name, at the end of the row
  const column = () => build(({ tube, flat }) => {
    tube(COLUMN, [0, 0, 0], [0, 0, 2.5], .3, .3, 16);
    for (let i = 0; i < 16; i++) { const t = i / 16 * P2, s = (i + 1) / 16 * P2; flat(COLUMN, [0, 0, 2.5], [Math.cos(t) * .3, Math.sin(t) * .3, 2.5], [Math.cos(s) * .3, Math.sin(s) * .3, 2.5], [0, 0, 2.5]); }
  });

  // The platform is as high as BASE, and the front wheel stands on it with the back one on the ground: the bike leans back over its back wheel
  const LEAN = Math.asin(BASE / (FORE - REAR));
  // iCol: the green, and how much it is seen. iTop: what the dock holds (as in stalls), is the station in use, and a number of its own
  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float mat;
  layout(location=3) in vec2 iPos; layout(location=4) in vec2 iDir; layout(location=5) in vec4 iCol; layout(location=6) in vec2 iZ; layout(location=7) in vec3 iTop;
  uniform mat4 uM; uniform float uS, uFat; out vec3 vL; out vec3 vN; out vec4 vC; flat out vec3 vT; flat out float vMat;
  void main(){ vL = p; vMat = mat; vC = iCol; vT = iTop; vec2 r = vec2(iDir.y, -iDir.x); vN = vec3(r * n.x + iDir * n.y, n.z);
    bool bike = mat > 3.5 && mat < 9.5 || mat > 10.5;
    vec3 q = p + n * (bike ? uFat : 0.); // thin bars get a little thicker from afar, or they would flicker
    if (bike) { vec2 c = vec2(${REAR}, ${R}), l = vec2(${Math.cos(LEAN).toFixed(5)}, ${Math.sin(LEAN).toFixed(5)}); q.yz = c + vec2((q.y - c.x) * l.x - (q.z - c.y) * l.y, (q.y - c.x) * l.y + (q.z - c.y) * l.x); }
    gl_Position = uM * vec4(iPos + (iDir * q.y + r * q.x) * uS, q.z * uS + iZ.x, 1.); }`;
  const FS = `#version 300 es
  precision highp float; in vec3 vL; in vec3 vN; in vec4 vC; flat in vec3 vT; flat in float vMat; out vec4 o; uniform float uN, uPx;
  float disc(vec2 p, float r){ float d = length(p) - r; return clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.); }
  float ringed(vec2 p, float r, float w){ return disc(p, r + w) - disc(p, r - w); }
  void main(){
    vec3 L = vL, c = vec3(.5), green = vC.rgb; float glow = 0., a = 1.; int m = int(vMat + .5); float used = vT.y, night = uN;
    if (m == 0) { float s = abs(fract(L.y * 7.) - .5); c = vec3(.27,.28,.30) * mix(1., .82, smoothstep(.40, .46, s) * step(.1, L.z) * (1. - smoothstep(.02, .07, uPx))); }
    else if (m == 1) c = vec3(.66,.69,.71);
    else if (m == 2) { c = vec3(.93,.94,.92); vec2 q = vec2(L.x - .25, L.z - .955); c = mix(c, green, ringed(q, .082, .011)); }
    else if (m == 3) { c = mix(vec3(.64,.67,.69), vec3(.93,.94,.92), smoothstep(.985, .99, L.y)); c = mix(c, vec3(.10,.11,.12), step(abs(L.y - .44), .055) * step(abs(L.z - .955), .06));
      vec2 q = vec2(L.y - .74, L.z - .955); float k = disc(q, .075), w = ringed(q, .06, .014);
      vec3 lamp = vT.x < .5 ? vec3(.55) : vT.x < 1.5 ? vec3(1.,.42,.38) : vec3(.62,1.,.80); // red while it holds a bike, as on the real ones
      c = mix(c, mix(vec3(.94), lamp, .35 + .65 * w), k); glow = k * used * step(.5, vT.x) * (.35 + .65 * w); }
    else if (m == 4) c = vec3(.10,.105,.115);
    else if (m == 5) c = vec3(.74,.76,.78);
    else if (m == 6) { c = green; vec2 q = vec2(L.y + .86, L.z - .33); float r = length(q); vec2 e = vec2(L.y + .90, L.z - .60);
      float fine = 1. - smoothstep(.012, .05, uPx);
      c = mix(c, vec3(1.), (ringed(e, .042, .006) + ringed(e, .022, .005)) * fine);
      float s = L.y + .5 * L.z; c = mix(c, vec3(1.), (step(abs(s + .37), .008) + step(abs(s + .335), .008)) * fine); }
    else if (m == 7) c = vec3(.085,.088,.095);
    else if (m == 8) { vec2 q = vec2(L.y < -.3 ? L.y + .86 : L.y - .26, L.z - .33); float t = atan(q.x, q.y) * 14. / 6.28318, r = length(q), w = .004 + uPx * .5, d = abs(fract(t) - .5) * 6.28318 * r / 14.;
      a = clamp((1. - smoothstep(w * .5, w, d)) * min(1., .008 / w), 0., 1.) * .9; a = max(a, smoothstep(.285, .295, r) * .9); if (a < .04) discard; c = vec3(.62,.64,.66); }
    else if (m == 9) { c = vec3(.88,.10,.09); glow = .5 * night; }
    else if (m == 10) { c = mix(vec3(.95,.955,.94), green, max(smoothstep(2.12, 2.14, L.z), 1. - smoothstep(.16, .18, L.z))); float w = step(abs(L.z - 1.86), .09) * step(.0, sin(atan(L.y, L.x) * 6.)); c = mix(c, green, w * .8); glow = .28 * night * used; }
    else c = vec3(.60,.62,.64);
    float d = max(dot(normalize(vN), normalize(vec3(-.45, -.35, .82))), 0.);
    vec3 l = c * (.66 + .46 * d) * (1. - night * .42);
    o = vec4(mix(l, c * 1.12, glow), 1.) * (a * vC.a); }`;
  return { PITCH, DEEP, stalls, aside, meshes: { dock, bike, column }, VS, FS };
})();
