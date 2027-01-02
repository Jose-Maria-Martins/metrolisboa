// GPU train renderer: one car mesh, drawn instanced for every car, as a MapLibre custom layer.
// The car is modelled on Metro de Lisboa stock: ribbed steel sides, blue doors, red cab, roof in the line colour.
// Positions are metres (x east, y north) in a local Mercator frame, see `frame`.
window.TrainLayer = (() => {
  const LEN = 16.5, HL = LEN / 2, MAX = 720, CF = 12, FF = 14;

  const O = maplibregl.MercatorCoordinate.fromLngLat([-9.15, 38.745]), UNIT = 1 / O.meterInMercatorCoordinateUnits();
  const frame = {
    toXY([lo, la]) { const m = maplibregl.MercatorCoordinate.fromLngLat([lo, la]); return [(m.x - O.x) * UNIT, (O.y - m.y) * UNIT]; },
    toLL([x, y]) { const l = new maplibregl.MercatorCoordinate(O.x + x / UNIT, O.y - y / UNIT).toLngLat(); return [l.lng, l.lat]; }
  };

  // ---------- car mesh: [x right, y forward, z up, normal xyz, material] ----------
  // materials: 0 shell, 1 end face, 2 underframe, 3 gangway
  function mesh() {
    const v = [], tri = (...p) => p.forEach(q => v.push(...q));
    const quad = (a, b, c, d) => tri(a, b, c, a, c, d);
    const prof = [[1.33, .55, 1, -.15], [1.4, .8, 1, 0], [1.4, 1.5, 1, 0], [1.4, 2.4, 1, 0], [1.39, 3, .97, .2], [1.27, 3.28, .7, .7], [.98, 3.47, .3, .95], [.5, 3.56, .1, 1], [0, 3.58, 0, 1]];
    const right = prof, left = prof.slice(0, -1).reverse().map(([x, z, nx, nz]) => [-x, z, -nx, nz]);
    const ring = [...right, ...left], ys = [-HL, -HL + .5, -HL + 1.2, 0, HL - 1.2, HL - .5, HL];
    const pt = ([x, z, nx, nz], y) => { const n = Math.hypot(nx, nz); return [x, y, z, nx / n, 0, nz / n, 0]; };
    for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < ys.length - 1; j++)
      quad(pt(ring[i], ys[j]), pt(ring[i], ys[j + 1]), pt(ring[i + 1], ys[j + 1]), pt(ring[i + 1], ys[j]));
    for (const s of [-1, 1]) for (let i = 0; i < prof.length - 1; i++) {
      const [x0, z0] = prof[i], [x1, z1] = prof[i + 1], e = (x, z) => [x, s * HL, z, 0, s, 0, 1];
      quad(e(-x0, z0), e(x0, z0), e(x1, z1), e(-x1, z1));
    }
    const box = (x, y0, y1, z0, z1, m) => {
      const f = (n, ...c) => quad(...c.map(p => [...p, ...n, m]));
      f([1, 0, 0], [x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]);
      f([-1, 0, 0], [-x, y0, z0], [-x, y1, z0], [-x, y1, z1], [-x, y0, z1]);
      f([0, 0, 1], [-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]);
      f([0, 1, 0], [-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]);
      f([0, -1, 0], [-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1]);
    };
    box(1.12, -7, -3.9, .1, .62, 2); box(1.12, 3.9, 7, .1, .62, 2); box(1.2, -3, 3, .32, .6, 2);
    box(1.02, HL, HL + .47, .75, 3.1, 3); box(1.02, -HL - .47, -HL, .75, 3.1, 3);
    return new Float32Array(v);
  }

  const CAR_VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float mat;
  layout(location=3) in vec2 iPos; layout(location=4) in vec2 iDir; layout(location=5) in vec4 iCol; layout(location=6) in vec2 iCab; layout(location=7) in vec2 iZ;
  uniform mat4 uM; uniform highp float uS;
  out vec3 vL; out vec3 vN; out vec4 vC; flat out float vMat; flat out float vCab;
  void main(){
    float cab = p.y > 0. ? iCab.x : iCab.y;
    vL = p; vMat = mat; vCab = cab; vC = iCol;
    vec3 q = p, m = n;
    if (mat > 2.5 && cab > .5) q = vec3(0.);
    else if (cab > .5 && mat < 1.5) {
      float k = smoothstep(${(HL - 1.2).toFixed(2)}, ${HL.toFixed(2)}, abs(p.y));
      q.x *= 1. - .09 * k; q.z -= .16 * k * smoothstep(2.9, 3.5, p.z);
      q.y -= sign(p.y) * k * .7 * smoothstep(1.2, 3.6, p.z);
      if (mat > .5) m = normalize(vec3(0., n.y, .3));
    }
    vec2 r = vec2(iDir.y, -iDir.x);
    vN = vec3(r * m.x + iDir * m.y, m.z);
    gl_Position = uM * vec4(iPos + iDir * q.y + r * q.x * uS, q.z * uS + mix(iZ.y, iZ.x, p.y / ${LEN.toFixed(1)} + .5), 1.);
  }`;
  const CAR_FS = `#version 300 es
  precision highp float;
  in vec3 vL; in vec3 vN; in vec4 vC; flat in float vMat; flat in float vCab; out vec4 o; uniform float uS, uN;
  // antialiased rounded rectangle, 1 inside
  float rr(vec2 p, vec2 c, vec2 h, float r){ vec2 d = abs(p - c) - h + r; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; return clamp(.5 - s / max(fwidth(s), 1e-4), 0., 1.); }
  void main(){
    vec3 L = vL, line = vC.rgb, c; float glow = 0., gloss = 0., lamp0 = 0.;
    const vec3 steel = vec3(.76,.78,.80), glass = vec3(.09,.11,.14), red = vec3(.82,.14,.12);
    float ay = abs(L.y), ax = abs(L.x);
    if (vMat > 2.5) c = vec3(.16,.17,.19);
    else if (vMat > 1.5) c = vec3(.13,.14,.15);
    else if (vMat > .5) {
      vec2 f = vec2(ax, L.z);
      if (vCab < .5) c = steel * .62;
      else {
        c = red;
        float w = rr(L.xz, vec2(0., 2.28), vec2(1.17, .78), .2);
        c = mix(c, mix(glass, vec3(.30,.37,.44), smoothstep(1.6, 3.1, L.z) * .55), w); gloss = w * .15;
        float sg = rr(L.xz, vec2(0., 2.83), vec2(.62, .11), .04);
        c = mix(c, vec3(1.,.72,.2), sg); glow = sg;
        float hl = rr(f, vec2(.93, 1.16), vec2(.2, .11), .06);
        vec3 lamp = vCab < 1.5 ? vec3(1.,.98,.9) : vCab < 2.5 ? vec3(1.,.1,.08) : vec3(.5);
        c = mix(c, lamp, hl); glow = max(glow, vCab < 2.5 ? hl : 0.);
        c = mix(c, vec3(.17), rr(L.xz, vec2(0., .62), vec2(.5, .2), .05));
      }
    } else if (L.z > 3.02) {
      c = line;
      float h = mod(L.y + 1.65, 3.3) - 1.65;
      c = mix(c, line * .72, rr(vec2(L.x, h), vec2(0.), vec2(.36, .55), .08) * step(ay, 7.6));
      gloss = .22 * smoothstep(.45, .7, vN.z) * (1. - smoothstep(.8, .98, vN.z));
    } else {
      vec2 s = vec2(L.y, L.z);
      float fw = fwidth(L.z), rib = .5 + .5 * sin(L.z * 62.8);
      float ribZone = 1. - step(1.36, L.z) * step(L.z, 2.62);
      c = steel * (1. - .22 * rib * ribZone * clamp(1.4 - fw * 22., 0., 1.));
      float dy = L.y - clamp(floor(L.y / 5.3 + .5), -1., 1.) * 5.3;             // three doors a side
      float win = rr(vec2(abs(L.y), L.z), vec2(2.65, 1.98), vec2(1.22, .5), .14) + rr(vec2(abs(L.y), L.z), vec2(7.2, 1.98), vec2(.6, .5), .14);
      float door = rr(vec2(dy, L.z), vec2(0., 1.68), vec2(.72, 1.08), .06);
      c = mix(c, vec3(.24,.45,.70), door);
      float pane = rr(vec2(abs(dy), L.z), vec2(.35, 2.02), vec2(.23, .46), .08);
      c = mix(c, vec3(.08,.13,.2), door * (1. - smoothstep(.012, .02 + fwidth(dy), abs(dy))) * .8);
      vec3 g = mix(glass, vec3(.34,.41,.48), smoothstep(1.5, 2.6, L.z) * .5);
      c = mix(c, g, clamp(win + pane, 0., 1.)); gloss = clamp(win + pane, 0., 1.) * .1;
      lamp0 = clamp(win + pane, 0., 1.) * uN; // the lights are on inside
      c = mix(c, vec3(1.,.95,.84), lamp0); glow = lamp0; gloss *= 1. - uN;
      c = mix(c, line, smoothstep(2.8 - fw, 2.8 + fw, L.z));
      if (vCab > .5) c = mix(c, red, smoothstep(${(HL - .62).toFixed(2)}, ${(HL - .58).toFixed(2)}, ay));
    }
    // from afar the details would blur to grey: fade to a solid, readable line colour
    float far = smoothstep(1.25, 2.4, uS); c = mix(c, line, far); gloss *= 1. - far; glow *= 1. - far;
    vec3 N = normalize(vN);
    float d = max(dot(N, normalize(vec3(-.45, -.35, .82))), 0.);
    vec3 lit = c * (.68 + .46 * d) * (1. - uN * (L.z > 2.95 || vMat < .5 && far > .5 ? .12 : .5) * (1. - far)) + gloss;
    o = vec4(mix(lit, c * 1.15, glow), 1.) * vC.a;
  }`;

  // viaducts (bridges.js): the same bed, ties, rails and line as the tracks on the map
  const DECK_VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 a; uniform mat4 uM; out vec4 vA;
  void main(){ vA = a; gl_Position = uM * vec4(p, 1.); }`;
  const DECK_FS = `#version 300 es
  precision highp float; in vec4 vA; out vec4 o;
  uniform vec3 uBed, uEdge, uTie, uRail, uLine; uniform float uHalf, uPx, uAlpha, uInk; uniform vec2 uFar; // uFar: how much of the ties and the rails shows
  float under(float d, float w){ return clamp((w - d) / max(fwidth(d), 1e-4) + .5, 0., 1.); }
  void main(){
    float x = abs(vA.x), t = abs(x - 1.75); vec3 c = uBed;
    if (vA.w > .5) {
      c = mix(c, uTie, under(t, 1.15) * step(mod(vA.y, .736), .276) * uFar.x);
      c = mix(c, uRail, under(abs(t - .72), max(.055, .35 * uPx)) * uFar.y);
      c = mix(c, uLine, under(x, max(.25, 1.45 * uPx)) * uInk);
      c = mix(c, uEdge, under(uHalf - x, 1.5 * uPx) * .9);
    }
    o = vec4(c * vA.z, 1.) * uAlpha;
  }`;

  // flat decals on the ground: 0 shadow, 1 headlight beam, 2 trail, 3 light from the windows
  const FLAT_VS = `#version 300 es
  layout(location=0) in vec2 q; layout(location=3) in vec2 iPos; layout(location=4) in vec2 iDir; layout(location=5) in vec4 iCol; layout(location=6) in vec4 iS; layout(location=7) in vec2 iZ;
  uniform mat4 uM; uniform highp float uS; out vec2 vq; out vec4 vC; out float vA;
  void main(){ vq = q; vC = iCol; vA = mix(iS.z, iS.w, q.y * .5 + .5);
    vec4 p = vec4(iPos + iDir * q.y * iS.x + vec2(iDir.y, -iDir.x) * q.x * iS.y, mix(iZ.y, iZ.x, q.y * .5 + .5), 1.), up = uM * (p + vec4(0., 0., uS, 0.));
    gl_Position = uM * p; gl_Position.z = up.z / up.w * gl_Position.w; }`; // as near as something a little higher: the curve of a viaduct doesn't cut into it
  const FLAT_FS = `#version 300 es
  precision highp float; in vec2 vq; in vec4 vC; in float vA; out vec4 o;
  void main(){ float a = vA, x = abs(vq.x);
    if (vC.a < .5) a *= (1. - smoothstep(.45, 1., x)) * (1. - smoothstep(.93, 1., abs(vq.y)));
    else if (vC.a > 2.5) { a *= (1. - smoothstep(.1, 1., x)) * (1. - smoothstep(.6, 1., abs(vq.y))); }
    else if (vC.a < 1.5) { float t = vq.y * .5 + .5, w = mix(.35, 1., t); a *= (1. - smoothstep(w * .4, w, x)) * (1. - t) * (1. - t); }
    else a *= 1. - smoothstep(.75, 1., x);
    o = vec4(vC.rgb, 1.) * a; }`;

  return {
    LEN, frame,
    create() {
      const cars = new Float32Array(MAX * CF), flats = new Float32Array(MAX * FF);
      let nc = 0, nf = 0, decks = [], deckP, deckVAO, deckBuf, scale = 1, dark = 0, map, gl, carP, flatP, carVAO, flatVAO, carBuf, flatBuf, count = 0, W = 1, H = 1;
      const m = new Float64Array(16), m32 = new Float32Array(16);
      function program(vs, fs) {
        const p = gl.createProgram();
        for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
          const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
          if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
          gl.attachShader(p, s);
        }
        gl.linkProgram(p);
        return { p, uM: gl.getUniformLocation(p, 'uM'), uS: gl.getUniformLocation(p, 'uS'), uN: gl.getUniformLocation(p, 'uN') };
      }
      function vao(data, sizes, inst, isizes, stride) {
        const a = gl.createVertexArray(); gl.bindVertexArray(a);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const st = sizes.reduce((x, y) => x + y) * 4; let off = 0;
        sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, off); off += n * 4; });
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
        off = 0;
        isizes.forEach((n, i) => { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, n, gl.FLOAT, false, stride * 4, off); gl.vertexAttribDivisor(3 + i, 1); off += n * 4; });
        gl.bindVertexArray(null);
        return [a, b];
      }
      return {
        night(v) { dark = v; },
        get dark() { return dark; },
        begin(s) { nc = nf = 0; decks = []; scale = s; },
        // mesh: from Bridges.mesh; look: the uniforms of DECK_FS
        deck(mesh, look) { decks.push([new Float32Array(mesh), look]); },
        // cab ends: 0 none, 1 front (white lights), 2 tail (red lights), 3 coupled (off); zf, zb: ground height at the front and back
        car(x, y, dx, dy, rgb, alpha, front, back, zf, zb) { if (nc < MAX) cars.set([x, y, dx, dy, rgb[0], rgb[1], rgb[2], alpha, front, back, zf, zb], CF * nc++); },
        flat(type, x, y, dx, dy, halfLen, halfWid, rgb, a0, a1, zf, zb) { if (nf < MAX) flats.set([x, y, dx, dy, rgb[0], rgb[1], rgb[2], type, halfLen, halfWid, a0, a1, zf, zb], FF * nf++); },
        // CSS pixel position of a point, or null behind the camera
        screen(x, y, z) {
          const w = m[3] * x + m[7] * y + m[11] * z + m[15];
          if (w <= 0) return null;
          return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5) * W, (.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5) * H];
        },
        layer: {
          id: 'trains-gl', type: 'custom', renderingMode: '2d',
          onAdd(mp, g) {
            map = mp; gl = g;
            if (!gl.createVertexArray) return; // WebGL 1 (iOS 14 and older): the map and the train pins still work
            const ms = mesh(); count = ms.length / 7;
            carP = program(CAR_VS, CAR_FS); flatP = program(FLAT_VS, FLAT_FS);
            [carVAO, carBuf] = vao(ms, [3, 3, 1], cars, [2, 2, 4, 2, 2], CF);
            deckP = program(DECK_VS, DECK_FS);
            deckVAO = gl.createVertexArray(); gl.bindVertexArray(deckVAO); gl.bindBuffer(gl.ARRAY_BUFFER, deckBuf = gl.createBuffer());
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
            gl.bindVertexArray(null);
            [flatVAO, flatBuf] = vao(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [2], flats, [2, 2, 4, 4, 2], FF);
          },
          render(g, mm) {
            // Mercator matrix * translate(origin) * scale(metres), in doubles; on the terrain map heights count from the centre's
            const up = map.terrain ? map.transform.elevation : 0;
            for (let r = 0; r < 4; r++) {
              m[r] = mm[r] / UNIT; m[4 + r] = -mm[4 + r] / UNIT; m[8 + r] = mm[8 + r] / UNIT;
              m[12 + r] = mm[r] * O.x + mm[4 + r] * O.y + mm[12 + r] - m[8 + r] * up;
            }
            m32.set(m); const cv = map.getCanvas(); W = cv.clientWidth; H = cv.clientHeight;
            if (!carP) return;
            gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST);
            // own depth, so trains and viaducts always show, like the tracks do, even behind buildings
            gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.depthRange(0, 1); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
            if (decks.length) {
              gl.useProgram(deckP.p); gl.uniformMatrix4fv(deckP.uM, false, m32); gl.bindVertexArray(deckVAO); gl.bindBuffer(gl.ARRAY_BUFFER, deckBuf);
              for (const [mesh, look] of decks) {
                for (const k in look) { const at = gl.getUniformLocation(deckP.p, k), v = look[k]; if (v.length === 3) gl.uniform3fv(at, v); else if (v.length) gl.uniform2fv(at, v); else gl.uniform1f(at, v); }
                gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 7);
              }
            }
            if (nf) {
              gl.depthMask(false);
              gl.useProgram(flatP.p); gl.uniformMatrix4fv(flatP.uM, false, m32); gl.uniform1f(flatP.uS, scale);
              gl.bindVertexArray(flatVAO); gl.bindBuffer(gl.ARRAY_BUFFER, flatBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, flats, 0, nf * FF);
              gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nf);
            }
            if (nc) {
              gl.depthMask(true);
              gl.useProgram(carP.p); gl.uniformMatrix4fv(carP.uM, false, m32); gl.uniform1f(carP.uS, scale); gl.uniform1f(carP.uN, dark);
              gl.bindVertexArray(carVAO); gl.bindBuffer(gl.ARRAY_BUFFER, carBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, cars, 0, nc * CF);
              gl.drawArraysInstanced(gl.TRIANGLES, 0, count, nc);
            }
            gl.bindVertexArray(null);
          }
        }
      };
    }
  };
})();
