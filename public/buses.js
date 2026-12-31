// Buses and trams up close, for around.js: one mesh of each, drawn instanced as a MapLibre custom layer, with the number of the line on a
// small plate above. The stations of Gira are drawn here too, with the pieces of docks.js, so that a bus can pass in front of one. Metres in the same frame as the trains (TrainLayer.frame). Nothing here knows where a bus is: around.js says.
window.BusLayer = (() => {
  const MAX = 260, MANY = 1400, BF = 13, FF = 12, PF = 11, SHEET = 1024, ROW = 40;
  const SIZE = { bus: [12, 1.275, 3.05], tram: [9, 1.2, 3.35] }; // length, half the width, height

  // [x right, y forward, z up, normal xyz, material]: 0 body, 1 ends, 2 wheels and what is under, 3 what is on the roof
  function mesh(kind) {
    const [len, w, h] = SIZE[kind], hl = len / 2, v = [], tri = (...p) => p.forEach(q => v.push(...q)), quad = (a, b, c, d) => tri(a, b, c, a, c, d);
    const side = kind === 'bus' ? [[w - .03, .3, 1, -.1], [w, .5, 1, 0], [w, 1.4, 1, 0], [w - .02, 2.5, 1, .05], [w - .1, 2.86, .85, .5], [w - .3, h - .03, .3, .95], [0, h, 0, 1]]
      : [[w - .12, .42, 1, -.1], [w - .04, .7, 1, 0], [w, 1.35, 1, 0], [w - .06, 2.62, 1, .05], [w + .04, 2.7, .6, .8], [w - .25, 2.98, .4, .9], [w - .62, 3.05, .5, .85], [w - .66, h - .06, .7, .7], [0, h, 0, 1]];
    const ring = [...side, ...side.slice(0, -1).reverse().map(([x, z, nx, nz]) => [-x, z, -nx, nz])], round = kind === 'bus' ? .35 : .7;
    // the corners at the front and the back are rounded: narrower over the last bit
    const ys = [-hl, -hl + round * .35, -hl + round, 0, hl - round, hl - round * .35, hl], slim = y => { const f = Math.max(0, (Math.abs(y) - hl + round) / round); return 1 - (kind === 'bus' ? .1 : .24) * f * f; };
    const pt = ([x, z, nx, nz], y) => { const f = Math.max(0, (Math.abs(y) - hl + round) / round) * .8, n = Math.hypot(nx, nz, f); return [x * slim(y), y, z, nx / n, Math.sign(y) * f / n, nz / n, 0]; };
    for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) quad(pt(ring[i], ys[j]), pt(ring[i], ys[j + 1]), pt(ring[i + 1], ys[j + 1]), pt(ring[i + 1], ys[j]));
    for (const s of [-1, 1]) for (let i = 0; i < side.length - 1; i++) {
      const k = slim(hl), e = (x, z) => [x * k, s * hl, z, 0, s, 0, 1], [x0, z0] = side[i], [x1, z1] = side[i + 1];
      quad(e(-x0, z0), e(x0, z0), e(x1, z1), e(-x1, z1));
    }
    const box = (x, y0, y1, z0, z1, m) => {
      const f = (n, ...c) => quad(...c.map(p => [...p, ...n, m]));
      f([1, 0, 0], [x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]); f([-1, 0, 0], [-x, y0, z0], [-x, y1, z0], [-x, y1, z1], [-x, y0, z1]);
      f([0, 0, 1], [-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]); f([0, 1, 0], [-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]); f([0, -1, 0], [-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1]);
    };
    const wheel = (y, r, x) => {
      for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
        const a = i / 7 * Math.PI, b = (i + 1) / 7 * Math.PI, c = (t, k) => [s * x, y + Math.sin(t) * r * k, r + Math.cos(t) * r * k, s, 0, 0, 2], rim = (t, z) => [s * z, y + Math.sin(t) * r, r + Math.cos(t) * r, 0, Math.sin(t), Math.cos(t), 2];
        tri(c(a, 0), c(a, 1), c(b, 1)); quad(rim(a, x - .3), rim(a, x), rim(b, x), rim(b, x - .3));
      }
    };
    if (kind === 'bus') { wheel(3.35, .5, w + .015); wheel(-3, .5, w + .015); box(.78, -3.6, .2, h - .03, h + .22, 3); box(.6, 2, 3.4, h - .03, h + .1, 3); }
    else { wheel(1.6, .38, w - .1); wheel(-1.6, .38, w - .1); box(w - .3, -2.6, 2.6, .2, .5, 2); box(.05, -3.4, .1, h, h + .5, 3); }
    return new Float32Array(v);
  }

  const BODY_VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float mat;
  layout(location=3) in vec2 iPos; layout(location=4) in vec2 iDir; layout(location=5) in vec4 iCol; layout(location=6) in vec2 iZ; layout(location=7) in vec3 iTop;
  uniform mat4 uM; uniform float uS, uL; out vec3 vL; out vec3 vN; out vec4 vC; out vec3 vT; flat out float vMat;
  void main(){ vL = p; vMat = mat; vC = iCol; vT = iTop; vec2 r = vec2(iDir.y, -iDir.x); vN = vec3(r * n.x + iDir * n.y, n.z);
    gl_Position = uM * vec4(iPos + (iDir * p.y + r * p.x) * uS, p.z * uS + mix(iZ.y, iZ.x, p.y / uL + .5), 1.); }`;
  const BODY_FS = `#version 300 es
  precision highp float; in vec3 vL; in vec3 vN; in vec4 vC; in vec3 vT; flat in float vMat; out vec4 o; uniform float uN, uTram, uFar;
  float rr(vec2 p, vec2 c, vec2 h, float r){ vec2 d = abs(p - c) - h + r; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; return clamp(.5 - s / max(fwidth(s), 1e-4), 0., 1.); }
  void main(){
    vec3 L = vL, c = vC.rgb, top = vT; float glow = 0., gloss = 0., ax = abs(L.x), ay = abs(L.y), g = 0.;
    vec3 glass = mix(vec3(.08,.10,.13), vec3(.30,.37,.45), smoothstep(1.2, 2.7, L.z) * .55);
    if (vMat > 2.5) c = uTram > .5 ? vec3(.2) : mix(top, vec3(.5), .25);
    else if (vMat > 1.5) { float d = uTram > .5 ? 9. : min(length(vec2(L.y - 3.35, L.z - .5)), length(vec2(L.y + 3., L.z - .5))); c = mix(vec3(.62), vec3(.07), smoothstep(.24, .27, d)); }
    else if (uTram > .5) {
      c = mix(vC.rgb, top, smoothstep(1.36, 1.40, L.z)); c = mix(c, vC.rgb * .72, smoothstep(2.68, 2.72, L.z)); // colour below, cream above, and its roof
      c = mix(c, top, rr(vec2(0., L.z), vec2(0., 1.30), vec2(9., .035), .01));
      if (vMat > .5) {
        g = rr(vec2(ax, L.z), vec2(.0, 2.0), vec2(.30, .46), .06) + rr(vec2(ax, L.z), vec2(.62, 2.0), vec2(.22, .46), .06);
        float h = rr(vec2(ax, L.z), vec2(0., 1.02), vec2(.15), .15); c = mix(c, L.y > 0. ? vec3(1.,.97,.86) : vec3(.75,.08,.06), h); glow = h;
        float s = rr(L.xz, vec2(0., 2.60), vec2(.5, .09), .03); c = mix(c, vec3(1.,.8,.4), s); glow = max(glow, s);
      } else { float y = mod(L.y + 3.4, .97) - .485; g = rr(vec2(y, L.z), vec2(0., 2.02), vec2(.40, .46), .07) * step(ay, 3.35); float d = rr(vec2(ay, L.z), vec2(3.72, 1.62), vec2(.27, .92), .05); c = mix(c, vC.rgb * .8, d); g += rr(vec2(ay, L.z), vec2(3.72, 2.02), vec2(.2, .44), .05); }
    } else {
      c = mix(c, top, smoothstep(2.60, 2.64, L.z)); c = mix(c, vec3(.12), smoothstep(.46, .43, L.z));
      if (vMat > .5) {
        if (L.y > 0.) {
          g = rr(L.xz, vec2(0., 1.72), vec2(1.06, .74), .12);
          float s = rr(L.xz, vec2(0., 2.68), vec2(.86, .15), .05); c = mix(c, vec3(.06), s); float q = rr(L.xz, vec2(0., 2.68), vec2(.7, .08), .02) * step(.3, fract(L.x * 5.3)); c = mix(c, vec3(1.,.72,.2), q); glow = q;
          float h = rr(vec2(ax, L.z), vec2(.88, .72), vec2(.17, .09), .06); c = mix(c, vec3(1.,.98,.9), h); glow = max(glow, h);
        } else {
          g = rr(L.xz, vec2(0., 2.12), vec2(.92, .36), .1); c = mix(c, vec3(.13), rr(L.xz, vec2(0., 1.0), vec2(.8, .32), .05));
          float h = rr(vec2(ax, L.z), vec2(1.0, 1.15), vec2(.07, .3), .05); c = mix(c, vec3(.95,.1,.08), h); glow = h;
        }
        c = mix(c, vec3(.14), rr(vec2(0., L.z), vec2(0., .42), vec2(9., .07), .02));
      } else {
        float y = mod(L.y + .1, 1.5) - .75, win = rr(vec2(L.y, L.z), vec2(0., 1.88), vec2(5.62, .52), .1);
        g = win * (1. - .55 * (1. - smoothstep(.03, .03 + fwidth(L.y) + .01, abs(y)))); // the posts between the windows
        // doors on the right, where people get on
        if (L.x > 0.) for (int i = 0; i < 3; i++) { float dy = L.y - (i == 0 ? 4.75 : i == 1 ? .55 : -4.6), d = rr(vec2(dy, L.z), vec2(0., 1.42), vec2(.62, 1.0), .06); c = mix(c, vec3(.13,.15,.18), d * .75); g = max(g, d * step(.045, abs(dy)) * rr(vec2(abs(dy), L.z), vec2(.31, 1.5), vec2(.23, .84), .06)); }
        c = mix(c, vec3(.1), rr(vec2(L.y - 3.35, L.z), vec2(0., .5), vec2(.6), .6) + rr(vec2(L.y + 3., L.z), vec2(0., .5), vec2(.6), .6));
      }
    }
    g = clamp(g, 0., 1.); c = mix(c, glass, g); gloss = g * .1 * (1. - uN);
    c = mix(c, vec3(1.,.95,.84), g * uN * .9); glow = max(glow, g * uN * .9); // the lights are on inside
    c = mix(c, vC.rgb, uFar * .8); glow *= 1. - uFar;                          // from afar the details would blur to grey
    float d = max(dot(normalize(vN), normalize(vec3(-.45, -.35, .82))), 0.);
    vec3 l = c * (.66 + .46 * d) * (1. - uN * .42 * (1. - uFar)) + gloss;
    o = vec4(mix(l, c * 1.12, glow), 1.) * vC.a; }`;

  // on the ground: 0 shadow, 1 headlights, 2 light from the windows, 3 the ring under the chosen one
  const FLAT_VS = `#version 300 es
  layout(location=0) in vec2 q; layout(location=3) in vec2 iPos; layout(location=4) in vec2 iDir; layout(location=5) in vec4 iCol; layout(location=6) in vec4 iS; uniform mat4 uM; out vec2 vq; out vec4 vC; flat out float vT;
  void main(){ vq = q; vC = iCol; vT = iS.w; gl_Position = uM * vec4(iPos + iDir * q.y * iS.x + vec2(iDir.y, -iDir.x) * q.x * iS.y, iS.z + .05, 1.); }`;
  const FLAT_FS = `#version 300 es
  precision highp float; in vec2 vq; in vec4 vC; flat in float vT; out vec4 o;
  void main(){ float a = vC.a, x = abs(vq.x);
    if (vT < .5) a *= (1. - smoothstep(.55, 1., x)) * (1. - smoothstep(.86, 1., abs(vq.y)));
    else if (vT < 1.5) { float t = vq.y * .5 + .5, w = mix(.35, 1., t); a *= (1. - smoothstep(w * .4, w, x)) * (1. - t) * (1. - t); }
    else if (vT < 2.5) a *= (1. - smoothstep(.1, 1., x)) * (1. - smoothstep(.6, 1., abs(vq.y)));
    else { float r = length(vq); a *= smoothstep(1., .97, r) * (.25 + .75 * smoothstep(.86, .9, r)); }
    o = vec4(vC.rgb, 1.) * a; }`;
  const PLATE_VS = `#version 300 es
  layout(location=0) in vec2 q; layout(location=3) in vec3 iAt; layout(location=4) in vec4 iBox; layout(location=5) in vec4 iUV; uniform mat4 uM; uniform vec2 uV; out vec2 vU; out float vA;
  void main(){ vU = iUV.xy + iUV.zw * vec2(q.x * .5 + .5, .5 - q.y * .5); vA = iBox.z; vec4 p = uM * vec4(iAt, 1.); p.xy += (vec2(0., (5. + iBox.y * .5) * iBox.w) + q * iBox.xy * .5) * 2. / uV * p.w; gl_Position = p; }`;
  const PLATE_FS = `#version 300 es
  precision highp float; in vec2 vU; in float vA; uniform sampler2D uT; out vec4 o; void main(){ o = texture(uT, vU) * vA; }`;

  function create({ id, fill }) {
    const { frame: { toXY } } = TrainLayer, O = maplibregl.MercatorCoordinate.fromLngLat([-9.15, 38.745]), UNIT = 1 / O.meterInMercatorCoordinateUnits();
    const kinds = { bus: { data: new Float32Array(MAX * BF), n: 0 }, tram: { data: new Float32Array(MAX * BF), n: 0 } }, parts = Object.fromEntries(Object.keys(Docks.meshes).map(k => [k, { data: new Float32Array(MANY * BF), n: 0 }])), flats = new Float32Array(MAX * 4 * FF), plates = [], plateData = new Float32Array(MAX * PF);
    const m = new Float64Array(16), m32 = new Float32Array(16);
    let map, gl, nf = 0, bodyP, partP, flatP, plateP, flatV, plateV, tex, spots = {}, at = [0, 0], W = 1, H = 1, scale = 1, dockScale = 1, pixel = 0;
    function program(vs, fs) {
      const p = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
      gl.linkProgram(p);
      return new Proxy({ p }, { get: (o, k) => o[k] ??= gl.getUniformLocation(p, k) });
    }
    function vao(data, sizes, bytes, isizes) {
      const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const put = (list, from, each) => { const st = list.reduce((x, y) => x + y) * 4; let off = 0; list.forEach((n, i) => { gl.enableVertexAttribArray(from + i); gl.vertexAttribPointer(from + i, n, gl.FLOAT, false, st, off); gl.vertexAttribDivisor(from + i, each); off += n * 4; }); };
      put(sizes, 0, 0);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); put(isizes, 3, 1); gl.bindVertexArray(null);
      return { a, b };
    }
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    // where on the sheet (a texture) a plate is; `make` gives its picture the first time
    function spot(name, make) {
      if (spots[name]) return spots[name];
      const pic = make(name), { width: w, height: h } = pic;
      if (at[0] + w + 2 > SHEET) at = [0, at[1] + ROW];
      if (at[1] + ROW > SHEET) { spots = {}; at = [0, 0]; } // full: start again with the ones on screen
      gl.texSubImage2D(gl.TEXTURE_2D, 0, at[0], at[1], gl.RGBA, gl.UNSIGNED_BYTE, pic);
      const s = spots[name] = [at[0], at[1], w, h]; at[0] += w + 2;
      return s;
    }
    return {
      SIZE, get works() { return !!bodyP; },
      forget() { spots = {}; at = [0, 0]; }, // the colours changed
      begin(s) { for (const k in kinds) kinds[k].n = 0; for (const k in parts) parts[k].n = 0; nf = 0; plates.length = 0; scale = s; },
      docks(s, px) { dockScale = s; pixel = px; }, // how big the stations are, and the metres of them in a pixel
      body(kind, x, y, dx, dy, rgb, alpha, zf, zb, top) { const k = kinds[kind]; if (k.n < MAX) k.data.set([x, y, dx, dy, ...rgb, alpha, zf, zb, ...top], BF * k.n++); },
      // a piece of a Gira station; says: [what the dock holds, is the station in use, its number]
      part(kind, x, y, dx, dy, rgb, alpha, z, says) { const k = parts[kind]; if (k.n < MANY) k.data.set([x, y, dx, dy, ...rgb, alpha, z, z, ...says], BF * k.n++); },
      flat(type, x, y, dx, dy, halfLen, halfWid, rgb, alpha, z) { if (nf < MAX * 4) flats.set([x, y, dx, dy, ...rgb, alpha, halfLen, halfWid, z, type], FF * nf++); },
      // lift: 1 stands above the point, 0 has it in its middle, as the ones on the map
      plate(name, make, x, y, z, alpha, big, lift = 1) { if (plates.length < MAX) plates.push({ name, make, x, y, z, alpha, big, lift, w: m[3] * x + m[7] * y + m[11] * z + m[15] }); },
      screen(x, y, z) { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w <= 0 ? null : [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * W, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * H]; },
      toXY,
      layer: {
        id, type: 'custom', renderingMode: '2d',
        onAdd(mp, g) {
          map = mp; gl = g; bodyP = null;
          if (!gl.createVertexArray) return; // WebGL 1: the numbers on the map stay
          const inst = [2, 2, 4, 2, 3];
          for (const k in kinds) { const ms = mesh(k); kinds[k].count = ms.length / 7; kinds[k].v = vao(ms, [3, 3, 1], kinds[k].data.byteLength, inst); }
          for (const k in parts) { const ms = Docks.meshes[k](); parts[k].count = ms.length / 7; parts[k].v = vao(ms, [3, 3, 1], parts[k].data.byteLength, inst); }
          flatV = vao(quad, [2], flats.byteLength, [2, 2, 4, 4]); plateV = vao(quad, [2], plateData.byteLength, [3, 4, 4]);
          flatP = program(FLAT_VS, FLAT_FS); plateP = program(PLATE_VS, PLATE_FS); partP = program(Docks.VS, Docks.FS); bodyP = program(BODY_VS, BODY_FS);
          spots = {}; at = [0, 0];
          tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SHEET, SHEET, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
        },
        onRemove() {
          if (!bodyP) return;
          for (const p of [bodyP, partP, flatP, plateP]) gl.deleteProgram(p.p);
          for (const v of [kinds.bus.v, kinds.tram.v, ...Object.values(parts).map(p => p.v), flatV, plateV]) { gl.deleteVertexArray(v.a); gl.deleteBuffer(v.b); }
          gl.deleteTexture(tex); bodyP = null;
        },
        render(_, mm) {
          if (!bodyP) return;
          const up = map.terrain ? map.transform.elevation : 0; // as in trains.js
          for (let r = 0; r < 4; r++) { m[r] = mm[r] / UNIT; m[4 + r] = -mm[4 + r] / UNIT; m[8 + r] = mm[8 + r] / UNIT; m[12 + r] = mm[r] * O.x + mm[4 + r] * O.y + mm[12 + r] - m[8 + r] * up; }
          m32.set(m); const cv = map.getCanvas(); W = cv.clientWidth; H = cv.clientHeight;
          const night = fill(); if (night === null) return;
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
          gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.depthRange(0, 1); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
          const load = (v, data, n) => { gl.bindVertexArray(v.a); gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n); };
          if (nf) { gl.depthMask(false); gl.useProgram(flatP.p); gl.uniformMatrix4fv(flatP.uM, false, m32); load(flatV, flats, nf * FF); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nf); gl.depthMask(true); }
          gl.useProgram(bodyP.p); gl.uniformMatrix4fv(bodyP.uM, false, m32); gl.uniform1f(bodyP.uS, scale); gl.uniform1f(bodyP.uN, night); gl.uniform1f(bodyP.uFar, Math.min(1, Math.max(0, (scale - 1.2) / .9)));
          for (const k in kinds) { const { n, data, v, count } = kinds[k]; if (!n) continue; gl.uniform1f(bodyP.uTram, k === 'tram' ? 1 : 0); gl.uniform1f(bodyP.uL, SIZE[k][0]); load(v, data, n * BF); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, n); }
          if (parts.dock.n) {
            gl.useProgram(partP.p); gl.uniformMatrix4fv(partP.uM, false, m32); gl.uniform1f(partP.uS, dockScale); gl.uniform1f(partP.uN, night); gl.uniform1f(partP.uPx, pixel); gl.uniform1f(partP.uFat, Math.min(.035, Math.max(0, pixel * .32 - .008)));
            for (const k in parts) { const { n, data, v, count } = parts[k]; if (!n) continue; load(v, data, n * BF); gl.drawArraysInstanced(gl.TRIANGLES, 0, count, n); }
          }
          if (plates.length) {
            plates.sort((a, b) => b.w - a.w); // the near ones go over the far ones
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
            for (const p of plates) spot(p.name, p.make);
            let n = 0;
            for (const p of plates) { const [x, y, w, h] = spot(p.name, p.make); plateData.set([p.x, p.y, p.z, w / 2 * p.big, h / 2 * p.big, p.alpha, p.lift, x / SHEET, y / SHEET, w / SHEET, h / SHEET], PF * n++); }
            gl.disable(gl.DEPTH_TEST);
            gl.useProgram(plateP.p); gl.uniformMatrix4fv(plateP.uM, false, m32); gl.uniform2f(plateP.uV, W, H); gl.uniform1i(plateP.uT, 0); load(plateV, plateData, n * PF); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
          }
          gl.bindVertexArray(null);
        }
      }
    };
  }
  return { create };
})();
