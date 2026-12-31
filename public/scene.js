// What time and weather the map shows: lit windows, a sky, and snow or rain falling over it.
// The colours of each are in mapstyle.js. Nothing here says anything about the real weather.
window.Scene = (() => {
  const ALL = ['plain', 'auto', 'dusk', 'night', 'snow', 'rain'];
  const DARK = ['dusk', 'night'], FALLS = { snow: 1, rain: 2 };
  const RM = matchMedia('(prefers-reduced-motion: reduce)');

  // how high the sun stands over Lisbon, in degrees; good to a few minutes, which is plenty for a light
  function sun(d = new Date()) {
    const R = Math.PI / 180, day = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, h = (d.getUTCHours() + d.getUTCMinutes() / 60 - 9.15 / 15 - 12) * 15 * R;
    const dec = -23.44 * R * Math.cos(2 * Math.PI / 365 * (day + 10)), lat = 38.74 * R;
    return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h)) / R;
  }
  const now = s => { if (s !== 'auto') return s; const up = sun(); return up < -5 ? 'night' : up < 4 ? 'dusk' : 'plain'; };

  // ---------- windows ----------
  const MPP = 40075016.686 * Math.cos(38.745 * Math.PI / 180) / 512, px = (m, z) => m / (MPP / 2 ** z);
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  const image = g => g.getImageData(0, 0, g.canvas.width, g.canvas.height);
  // a wall of windows, some of them lit. One picture per zoom, so a window stays the size of a window
  const WIN = [[15, 32, 24], [16, 32, 24], [17, 20, 16], [18, 12, 10], [19, 8, 6]], STEP = [4.2, 3.4];
  function wall(z, nx, ny, colour, share) {
    const k = 2, w = Math.round(px(STEP[0], z) * nx * k), h = Math.round(px(STEP[1], z) * ny * k), g = canvas(w, h);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    g.fillStyle = colour; g.fillRect(0, 0, w, h);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const lit = rnd() < share, warm = rnd();
      g.fillStyle = lit ? `hsl(${32 + warm * 12} ${78 - warm * 25}% ${66 + warm * 16}%)` : 'rgba(0,0,0,.2)';
      g.fillRect((i + .24) * w / nx, (j + .22) * h / ny, w / nx * .5, h / ny * .52);
    }
    return image(g);
  }

  // `low`: houses a third as tall, so they don't stand in front of the train you are following
  const TALL = ['coalesce', ['get', 'render_height'], 8], height = low => low ? ['+', 2, ['*', TALL, .3]] : TALL;
  let squat = false;
  function lower(map, low) {
    if (low === squat) return;
    squat = low; const h = height(low);
    map.setPaintProperty('b3d', 'fill-extrusion-height', ['interpolate', ['linear'], ['zoom'], 14, 0, 15, h]);
    map.setPaintProperty('b3d', 'fill-extrusion-base', low ? 0 : ['coalesce', ['get', 'render_min_height'], 0]);
    map.setPaintProperty('roofs', 'fill-extrusion-base', h); map.setPaintProperty('roofs', 'fill-extrusion-height', ['+', h, .5]);
  }

  function add(map, source, before) {
    // roofs of their own, or the windows would go over the top; also where the snow lies
    map.addLayer({
      id: 'roofs', type: 'fill-extrusion', source, 'source-layer': 'building', minzoom: 15, layout: { visibility: 'none' },
      paint: { 'fill-extrusion-base': TALL, 'fill-extrusion-height': ['+', TALL, .5], 'fill-extrusion-vertical-gradient': false }
    }, before);
    // on the hills the tracks are part of the ground, and the buildings would hide them: forgetting how near the buildings
    // are lets the tracks, drawn next, go over them as on the flat map
    map.addLayer({ id: 'forget', type: 'custom', renderingMode: '2d', render(gl) { if (!map.terrain) return; gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); } }, before);
    map.addLayer(weather.layer);
    map.addLayer(heaven.layer, map.getStyle().layers[0].id); // behind everything
  }

  // `c`: the map's colours; `lit`: after dark
  function apply(map, scene, c, lit) {
    const show = (id, on) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'), on = scene !== 'plain';
    show('roofs', on);
    let pattern;
    if (on && lit) {
      const names = WIN.map(([z, nx, ny]) => {
        const id = `wall-${scene}-${z}`;
        if (!map.hasImage(id)) map.addImage(id, wall(z, nx, ny, c.building, scene === 'dusk' ? .2 : .3), { pixelRatio: 2 });
        return id;
      });
      pattern = ['step', ['zoom'], names[0], ...WIN.slice(1).flatMap(([z], i) => [z, names[i + 1]])];
    }
    map.setPaintProperty('b3d', 'fill-extrusion-pattern', pattern);
    heaven.set(c);
    // MapLibre's own sky is only seen where ours can't be drawn; its fog is what softens far hills on the terrain map
    map.setSky({ 'sky-color': c.sky, 'horizon-color': c.horizon, 'fog-color': c.horizon, 'sky-horizon-blend': .7, 'horizon-fog-blend': .6, 'fog-ground-blend': .8, 'atmosphere-blend': 0 });
    weather.set(RM.matches ? 0 : FALLS[scene] || 0, lit);
  }

  // ---------- the sky ----------
  // Seen when the map is tilted: a gradient, clouds and stars that turn with the map, and haze over the far edge of the land.
  const SKY_VS = `#version 300 es
  layout(location=0) in vec2 q; void main(){ gl_Position = vec4(q, 0., 1.); }`;
  const SKY_FS = `#version 300 es
  precision highp float; out vec4 o;
  uniform vec2 uR, uC; uniform float uD, uF, uP, uB, uH; uniform vec3 uSky, uHor, uCloud; uniform vec3 uK; // clouds, stars, sunset
  float h2(vec2 p){ vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float h3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
    return mix(mix(mix(h3(i), h3(i + e.yxx), f.x), mix(h3(i + e.xyx), h3(i + e.yyx), f.x), f.y),
               mix(mix(h3(i + e.xxy), h3(i + e.yxy), f.x), mix(h3(i + e.xyy), h3(i + e.yyy), f.x), f.y), f.z);
  }
  void main(){
    vec2 p = gl_FragCoord.xy / uD - uC; float up = (p.y - uH) / uR.y; // above the edge of the land, in screens
    if (up < 0.) { float a = smoothstep(-.13, 0., up); a *= a; o = vec4(uHor, 1.) * a; return; }
    // where this point of the screen looks: how far round, and how high
    float ahead = uF * sin(uP) + p.y * cos(uP), high = p.y * sin(uP) - uF * cos(uP);
    float round_ = uB + atan(p.x, ahead), el = atan(high, length(vec2(p.x, ahead)));
    vec3 c = mix(uHor, uSky, 1. - exp(-up * 5.5));
    if (uK.z > 0.) c += vec3(.32, .13, .02) * uK.z * exp(-up * 9.) * pow(max(0., cos(round_ - 4.25)), 6.); // the sun has just gone, in the west
    float n = 0.;
    if (uK.x > 0.) {
      vec3 v = vec3(sin(round_) * 5., cos(round_) * 5., el * 26.); float k = .5;
      for (int i = 0; i < 4; i++) { n += noise(v + 7.) * k; v *= 2.1; k *= .5; }
      n = smoothstep(.46, .78, n) * uK.x * smoothstep(.0, .06, up) * (1. - .5 * smoothstep(.15, .6, up));
      c = mix(c, uCloud, n);
    }
    if (uK.y > 0.) {
      vec2 g = vec2(round_, el) * 57.29578 / 1.5, id = floor(g); id.x = mod(id.x, 240.);
      float a = h2(id), b = h2(id + 71.7), m = h2(id + 13.1);
      vec2 d = (fract(g) - .15 - .7 * vec2(a, b)) * 1.5 / 57.29578 * uF;
      float r = mix(.55, 1.25, m * m), s = step(.62, h2(id + 5.3)) * (1. - smoothstep(r - .4, r + .6, length(d)));
      c += vec3(.82, .88, 1.) * s * mix(.25, .95, m) * uK.y * smoothstep(.02, .2, up) * (1. - min(1., n * 2.));
    }
    o = vec4(c + (h2(gl_FragCoord.xy) - .5) / 160., 1.); // a little noise, or dark gradients show bands
  }`;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const heaven = (() => {
    let map, gl, prog, vao, u = {}, c = null;
    return {
      set(colours) { c = colours; map?.triggerRepaint(); },
      layer: {
        id: 'heaven', type: 'custom', renderingMode: '2d',
        onAdd(m, g) {
          map = m; gl = g;
          if (!gl.createVertexArray) return;
          prog = gl.createProgram();
          for (const [t, src] of [[gl.VERTEX_SHADER, SKY_VS], [gl.FRAGMENT_SHADER, SKY_FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
          gl.linkProgram(prog);
          for (const k of ['uR', 'uC', 'uD', 'uF', 'uP', 'uB', 'uH', 'uSky', 'uHor', 'uCloud', 'uK']) u[k] = gl.getUniformLocation(prog, k);
          vao = gl.createVertexArray(); gl.bindVertexArray(vao);
          gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
        },
        render() {
          if (!c || !prog) return;
          const t = map.transform, W = t.width, H = t.height, at = t.centerPoint, pitch = t.pitch * Math.PI / 180;
          const edge = Math.tan(Math.PI / 2 - pitch) * t.cameraToCenterDistance * .85; // MapLibre draws no land above this
          if (at.y - edge < -.13 * H) return; // looking down: no sky in sight
          gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(prog); gl.uniform2f(u.uR, W, H); gl.uniform2f(u.uC, at.x, H - at.y); gl.uniform1f(u.uD, map.getCanvas().width / W); gl.uniform1f(u.uF, t.cameraToCenterDistance);
          gl.uniform1f(u.uP, pitch); gl.uniform1f(u.uB, t.bearing * Math.PI / 180); gl.uniform1f(u.uH, edge);
          gl.uniform3fv(u.uSky, rgb(c.sky)); gl.uniform3fv(u.uHor, rgb(c.horizon)); gl.uniform3fv(u.uCloud, rgb(c.cloud)); gl.uniform3f(u.uK, c.clouds || 0, c.stars || 0, c.sunset || 0);
          gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
        }
      }
    };
  })();

  // ---------- snow and rain ----------
  // Flakes live on the screen, not in the city: near ones are bigger and faster, and all of them slip past when the map moves.
  const VS = `#version 300 es
  layout(location=0) in vec2 q; layout(location=1) in vec4 s; uniform vec2 uR, uPan; uniform float uT, uK; out vec2 vq; out float vA;
  void main(){
    float d = s.z * s.z, rain = step(1.5, uK), t = uT;
    vec2 v = mix(vec2(.012 + .02 * s.w, .05 + .11 * d), vec2(.10, 1.0 + .7 * d), rain);
    vec2 p = s.xy + v * t + uPan * (.35 + .9 * d);
    p.x += (1. - rain) * sin(t * (.5 + s.w) + s.w * 40.) * .008;
    p = fract(p) * 1.12 - .06;
    vec2 size = mix(vec2(1.5 + 4.2 * d), vec2(.9 + .5 * d, 13. + 20. * d), rain);
    vec2 o = q * size; o.x -= rain * o.y * .1 * uR.x / uR.y / 1.2 * -1.;
    vec2 c = (p * uR + o) / uR * 2. - 1.;
    vq = q; vA = mix(.35 + .6 * s.w, .12 + .3 * d, rain);
    gl_Position = vec4(c.x, -c.y, 0., 1.);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 vq; in float vA; uniform float uK, uDay; out vec4 o;
  void main(){
    if (uK > 1.5) { float a = vA * (1. - abs(vq.x)) * smoothstep(1., -.6, -vq.y) * smoothstep(1., .8, vq.y); o = vec4(mix(vec3(.78,.86,.96), vec3(.36,.45,.55), uDay), 1.) * a; return; }
    float r = length(vq), a = vA * (1. - smoothstep(.25, 1., r));
    // on white streets a flake needs an edge to be seen
    vec3 c = mix(vec3(1.), mix(vec3(1.), vec3(.55,.64,.75), smoothstep(.1, .7, r)), uDay);
    o = vec4(c, 1.) * a;
  }`;
  const weather = (() => {
    const MAX = 460; let map, gl, prog, vao, u = {}, kind = 0, day = 0, pan = [0, 0], at = null, t0 = performance.now();
    return {
      get on() { return kind > 0; },
      set(k, lit) { kind = k; day = lit ? 0 : 1; at = null; map?.triggerRepaint(); },
      layer: {
        id: 'weather', type: 'custom', renderingMode: '2d',
        onAdd(m, g) {
          map = m; gl = g;
          if (!gl.createVertexArray) return; // WebGL 1: no weather, everything else works
          prog = gl.createProgram();
          for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
          gl.linkProgram(prog);
          for (const k of ['uR', 'uPan', 'uT', 'uK', 'uDay']) u[k] = gl.getUniformLocation(prog, k);
          vao = gl.createVertexArray(); gl.bindVertexArray(vao);
          const put = (data, i, n, each) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(i, each); };
          put(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), 0, 2, 0);
          put(Float32Array.from({ length: MAX * 4 }, Math.random), 1, 4, 1);
          gl.bindVertexArray(null);
        },
        render() {
          if (!kind || !prog) return;
          const cv = map.getCanvas(), W = cv.clientWidth, H = cv.clientHeight, c = map.getCenter();
          if (at) { // how far the ground has slid since the last frame, as a share of the screen; a jump doesn't count
            const a = map.project(at), b = map.project(c), dx = (a.x - b.x) / W, dy = (a.y - b.y) / H;
            if (Math.abs(dx) < .5 && Math.abs(dy) < .5) { pan[0] += dx; pan[1] += dy; }
          }
          at = c;
          gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(prog); gl.uniform2f(u.uR, W, H); gl.uniform2f(u.uPan, pan[0], pan[1]); gl.uniform1f(u.uT, (performance.now() - t0) / 1000); gl.uniform1f(u.uK, kind); gl.uniform1f(u.uDay, day);
          gl.bindVertexArray(vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(MAX, Math.round(W * H / (kind > 1 ? 3600 : 3000)))); gl.bindVertexArray(null);
        }
      }
    };
  })();

  return { ALL, now, dark: s => DARK.includes(s), add, apply, lower, sun, get falling() { return weather.on; } };
})();
