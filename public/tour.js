// Explore: the page steps aside and the map shows the city by itself, one shot after another.
// It rides along with a train, circles a station, or looks over the whole network; a tap or Esc ends it.
window.Tour = {
  create({ map, el, trains, pose, stations, ofTrain, ofStation, ofCity, calm, start, end }) {
    const veil = el.querySelector('.veil'), cap = el.querySelector('.says'), LONG = 14000, FADE = 550;
    // where the camera looks from, in degrees off the train's own heading, at the start and at the end of a shot
    const RIDES = [[18.3, 72, -38, 14], [18.9, 73, 58, 104], [18.5, 68, 142, 204], [17, 64, -12, -58], [19.2, 71, -128, -72]];
    const wrap = d => ((d % 360) + 540) % 360 - 180, pick = a => a[Math.random() * a.length | 0];
    let on = false, leaving = false, shot = null, n = 0, back = null, was = '', lastRide = -1, lock = null, quiet = 0;

    function ride() {
      const ok = trains().filter(t => !t.gone && !t.held && t.i > 0 && t.i < t.p.st.length - 1), other = ok.filter(t => t.p.line !== was), t = pick(other.length ? other : ok);
      if (!t) return null;
      was = t.p.line;
      const k = lastRide < 0 ? Math.random() * RIDES.length | 0 : (lastRide + 1 + (Math.random() * (RIDES.length - 1) | 0)) % RIDES.length; lastRide = k;
      const [zoom, pitch, from, to] = RIDES[k]; let head = null; const near = Math.min(0, Math.log2(innerWidth / 1100)) * .8; // the whole train on a phone too
      return { cap: ofTrain(t), view(f, dt) {
        const now = trains().find(x => x.key === t.key); if (!now || now.gone) return null;
        const p = pose(now); head = head === null ? p.bearing : head + wrap(p.bearing - head) * (1 - Math.exp(-dt / 900));
        return { center: p.center, zoom: zoom + near - .25 * f, pitch, bearing: head + from + (to - from) * f };
      } };
    }
    function around() {
      const hubs = stations.filter(s => s.lines.length > 1), s = pick(Math.random() < .6 ? hubs : stations), b = Math.random() * 360, dir = Math.random() < .5 ? -1 : 1;
      return { cap: ofStation(s), view: f => ({ center: [s.lon, s.lat], zoom: 16.3 + .4 * f, pitch: 66, bearing: b + dir * 42 * f }) };
    }
    function above() {
      const s = pick(stations.filter(s => s.lines.length > 1)), b = pick([-20, 15, 160, 200]);
      return { cap: ofCity(), view: f => ({ center: [s.lon, s.lat + .004 * f], zoom: 14.2 - .35 * f, pitch: 64, bearing: b + 14 * f }) };
    }
    const next = () => { const k = n++ % 5; return (k === 2 ? around() : k === 4 ? above() : ride()) || (n % 3 ? around() : above()); };

    function step(T, dt) {
      if (leaving) { // the shot goes on while it fades
        const v = shot?.view(calm() || !shot.seen ? 0 : Math.min(1, (T - shot.seen) / LONG), dt);
        if (v) map.jumpTo(v);
        return;
      }
      if (!shot) { // behind the veil: go there, and wait a little for the streets to arrive
        shot = next(); shot.at = T; shot.seen = 0; cap.innerHTML = shot.cap;
      }
      const f = shot.seen ? Math.min(1, (T - shot.seen) / LONG) : 0, v = shot.view(calm() ? 0 : f, dt);
      if (v) map.jumpTo({ ...v, padding: { top: 0, right: 0, bottom: 0, left: 0 } });
      if (!shot.seen && T - shot.at > 250 && (map.areTilesLoaded() || T - shot.at > 6000)) { shot.seen = T; veil.classList.remove('on'); cap.classList.add('on'); }
      if (shot.seen && !shot.out && (!v || T - shot.seen > LONG - FADE)) { shot.out = T; veil.classList.add('on'); cap.classList.remove('on'); }
      if (shot.out && T - shot.out > FADE) shot = null;
      el.classList.toggle('idle', T > quiet);
    }
    const stir = () => { quiet = performance.now() + 3200; el.classList.remove('idle'); };
    for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) el.addEventListener(e, stir);

    return {
      get on() { return on; }, step,
      start() {
        if (on) return;
        const c = map.getCenter(); back = { center: [c.lng, c.lat], zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), padding: map.getPadding() };
        on = true; shot = null; n = 0; map.stop(); el.classList.add('out'); el.hidden = false; void el.offsetWidth; el.classList.remove('out'); veil.classList.add('on'); stir(); start();
        navigator.wakeLock?.request('screen').then(l => { if (on) lock = l; else l.release(); }).catch(() => {});
      },
      stop() {
        if (!on || leaving) return;
        leaving = true; el.classList.add('out'); veil.classList.add('on'); cap.classList.remove('on');
        lock?.release().catch(() => {}); lock = null;
        // the page and the camera go back once the veil hides it
        const fade = calm() ? 0 : FADE;
        setTimeout(() => {
          on = leaving = false;
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          map.jumpTo(back); end();
          setTimeout(() => { if (on) return; veil.classList.remove('on'); setTimeout(() => { if (!on) el.hidden = true; }, fade); }, 150);
        }, fade);
      }
    };
  }
};
