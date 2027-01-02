// Quiet music for the map, made up as it plays: no recordings, no files to load, nobody's song.
// Three tunes share one small band: plucked strings, a soft organ, bells, and an echo of a large room.
window.Music = (() => {
  const hz = n => 440 * 2 ** ((n - 69) / 12), pick = a => a[Math.random() * a.length | 0];

  function band(ctx, out) {
    const mix = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain(), squash = ctx.createDynamicsCompressor();
    const len = ctx.sampleRate * 2.6 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    room.buffer = ir; wet.gain.value = .32;
    mix.connect(squash); mix.connect(room).connect(wet).connect(squash); squash.connect(out);
    const cache = {};
    // Karplus-Strong: a burst of noise going round a loop as long as the string
    const string = n => cache[n] ||= (() => {
      const sr = ctx.sampleRate, N = Math.round(sr / hz(n)), b = ctx.createBuffer(1, sr * 2.6 | 0, sr), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < N; i++) d[i] = last = last * .45 + (Math.random() * 2 - 1) * .55;
      for (let i = N; i < d.length; i++) d[i] = .9965 * (.5 * d[i - N] + .5 * (d[i - N - 1] || 0));
      for (let i = 1; i <= 2000; i++) d[d.length - i] *= i / 2000;
      return b;
    })();
    const env = (g, t, a, peak, end) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, (end - a) / 4); };
    const side = p => { if (!ctx.createStereoPanner) return mix; const s = ctx.createStereoPanner(); s.pan.value = p; s.connect(mix); return s; };
    const osc = (type, f, t, long, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(t); o.stop(t + long); return o; };
    return {
      pluck(n, t, v = .3, p = 0) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(n); g.gain.value = v; s.connect(g).connect(side(p)); s.start(t); },
      pad(notes, t, long, v = .035) {
        const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(900, t + long / 2); f.frequency.linearRampToValueAtTime(420, t + long); f.connect(g).connect(mix);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + long * .35); g.gain.setValueAtTime(v, t + long * .7); g.gain.linearRampToValueAtTime(0, t + long * 1.25);
        for (const n of notes) for (const d of [-4, 4]) osc('sawtooth', hz(n), t, long * 1.3, f).detune.value = d;
      },
      keys(n, t, v = .12, p = 0) { const g = ctx.createGain(), h = ctx.createGain(), s = side(p); env(g, t, .006, v, 2.4); env(h, t, .003, v * .25, .5); g.connect(s); h.connect(s); osc('sine', hz(n), t, 2.6, g); osc('sine', hz(n) * 4, t, .7, h); },
      bell(n, t, v = .1, p = 0) { const s = side(p); for (const [k, a, d] of [[1, 1, 1.8], [2.76, .45, .9], [5.4, .2, .4]]) { const g = ctx.createGain(); env(g, t, .002, v * a, d); g.connect(s); osc('sine', hz(n) * k, t, d + .1, g); } },
      jingle(t, v = .03) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ir; f.type = 'highpass'; f.frequency.value = 7500; env(g, t, .002, v, .09); s.connect(f).connect(g).connect(mix); s.start(t, Math.random()); s.stop(t + .14); }
    };
  }

  // each tune writes one bar at a time: `n` counts bars, `t` is when it starts; returns nothing, `bar` says how long it is
  const TUNES = {
    calm: {
      bar: 5.2,
      play(b, n, t) {
        const [root, ch] = [[41, [57, 60, 64, 67]], [40, [55, 59, 62, 67]], [38, [57, 60, 65, 69]], [36, [55, 59, 64, 67]]][n % 4], s = this.bar / 8;
        b.pad(ch.slice(0, 3), t, this.bar); b.keys(root, t, .16); b.keys(root + 7, t + s * 3, .07);
        for (let i = 1; i < 8; i++) if (Math.random() < .42) b.keys(pick(ch) + 12, t + i * s + Math.random() * .03, .05 + Math.random() * .05, Math.random() - .5);
      }
    },
    guitar: { // slow and in a minor key, the way Lisbon likes it
      bar: 2.7,
      play(b, n, t) {
        const A = [45, [57, 60, 64]], E = [40, [56, 59, 62]], D = [50, [57, 62, 65]], F = [41, [57, 60, 65]], G = [43, [55, 59, 62]], C = [48, [55, 60, 64]];
        const [root, ch] = [A, A, E, E, E, E, A, A, D, G, C, F, D, A, E, A][n % 16], s = this.bar / 6;
        b.pluck(root, t, .4);
        [0, 1, 2, 1, 2].forEach((k, i) => b.pluck(ch[k], t + (i + 1) * s + Math.random() * .012, .17 + Math.random() * .04, -.25));
        if (n % 16 < 2 && n < 2) return;
        // the tune walks to the nearest note of the chord, with a turn on the way now and then
        const near = ch.map(x => x + 12).sort((x, y) => Math.abs(x - this.at) - Math.abs(y - this.at)), to = near[Math.random() < .7 ? 0 : 1]; this.at = to;
        b.pluck(to, t + .01, .3, .3);
        if (Math.random() < .6) b.pluck(near[1], t + s * 3, .22, .3);
        if (Math.random() < .35) { b.pluck(to + (n % 16 > 1 && n % 16 < 6 ? 2 : 3), t + s * 4, .16, .3); b.pluck(to, t + s * 4.5, .2, .3); }
      }, at: 72
    },
    jolly: {
      bar: 2.1,
      play(b, n, t) {
        const [root, ch] = [[48, [60, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]], [48, [60, 64, 67]], [41, [60, 65, 69]], [43, [59, 62, 65]], [48, [60, 64, 67]]][n % 8], s = this.bar / 8;
        for (let i = 0; i < 8; i++) b.jingle(t + i * s, i % 2 ? .022 : .045);
        b.pluck(root, t, .34); b.pluck(root + 7, t + 4 * s, .26);
        for (const i of [2, 6]) for (const k of ch) b.pluck(k, t + i * s, .09, -.3);
        const tune = [[2, 1, 2, , 3, , 2, ,], [1, , 1, 2, 1, , 0, ,], [2, 1, 2, , 4, , 3, ,], [2, , 1, , 0, , , ,]][n % 4], scale = [...ch, ch[0] + 12, ch[1] + 12];
        tune.forEach((k, i) => b.bell(scale[k] + 12, t + i * s, .075, .2));
      }
    }
  };

  let ctx, gain, playing = null, timer = 0, bar = 0, next = 0, listen = () => {};
  function stopNow(fade) { clearInterval(timer); if (gain) { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 4); const g = gain; setTimeout(() => g.disconnect(), fade * 1500 + 100); gain = null; } }
  return {
    ALL: Object.keys(TUNES),
    get on() { return playing; },
    onchange(f) { listen = f; },
    // needs a click or a key before it, as browsers ask
    play(tune) {
      const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx || playing === tune) return;
      ctx ||= new Ctx(); ctx.resume();
      stopNow(.8);
      gain = ctx.createGain(); gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(.7, ctx.currentTime + 1.2); gain.connect(ctx.destination);
      const b = band(ctx, gain), T = TUNES[tune]; bar = 0; next = ctx.currentTime + .15; playing = tune;
      const write = () => { while (next < ctx.currentTime + 1.6) { T.play(b, bar++, next); next += T.bar; } };
      write(); timer = setInterval(write, 400); listen();
    },
    stop() { if (!playing) return; playing = null; stopNow(.8); listen(); },
    hush(quiet) { if (ctx && playing) quiet ? ctx.suspend() : ctx.resume(); },
    // the same music written to memory, for tests
    draft(tune, seconds, rate = 22050) { const o = new OfflineAudioContext(2, seconds * rate, rate), b = band(o, o.destination), T = TUNES[tune]; for (let n = 0, t = .1; t < seconds; t += T.bar) T.play(b, n++, t); return o.startRendering(); }
  };
})();
