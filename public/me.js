// Where you are: a blue dot on the map that follows you, with a circle as wide as the browser is unsure. The place never leaves the device.
// It asks for permission only when the button is clicked, and stops asking the phone for it while the page is hidden.
window.Me = (() => {
  // the dot has a little height: thin slices on top of each other, [pixels wide, colour], one pixel apart. A white disc and a blue one
  // just above it. The map tilts them, so from above it is only a dot
  const SLICES = [[22, '#dce2ec'], [22, '#fff'], [16, '#5c8afa'], [16, '#6b97ff']];
  const OPTIONS = { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 };

  function create({ map, mpp }) { // mpp: metres in a pixel at zoom 0
    let watch = null, on = false, spot = null, seen = 0, waiting = [], dot = null, ring = null, label = '';
    const make = cls => { // both lie on the ground, so they tilt and turn with the map
      const el = document.createElement('div'); el.className = cls;
      const m = new maplibregl.Marker({ element: el, anchor: 'center', subpixelPositioning: true, pitchAlignment: 'map', rotationAlignment: 'map' });
      m._updateOpacity = () => {}; // as for the stations, in app.js
      return m;
    };
    function size() {
      if (!ring || !spot) return;
      const r = spot.acc * 2 ** map.getZoom() / mpp, el = ring.getElement();
      el.hidden = r < 14 || r > 1500; // smaller than the dot, or wider than any screen
      if (!el.hidden) el.style.width = el.style.height = 2 * r + 'px';
    }
    function draw() {
      if (!dot) { ring = make('me-ring'); dot = make('me'); dot.getElement().innerHTML = SLICES.map(([w, c], z) => `<i style="width:${w}px;height:${w}px;background:${c};transform:translateZ(${z}px)"></i>`).join(''); dot.getElement().setAttribute('role', 'img'); map.on('zoom', size); }
      ring.setLngLat(spot.at); dot.setLngLat(spot.at); size(); paint(label);
      if (!dot.getElement().isConnected) { ring.addTo(map); dot.addTo(map); }
    }
    const paint = text => { label = text; dot?.getElement().setAttribute('aria-label', text); };
    const stop = () => { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; };
    function listen() {
      if (watch !== null) return;
      watch = navigator.geolocation.watchPosition(p => {
        if (!on) return;
        spot = { at: [p.coords.longitude, p.coords.latitude], acc: p.coords.accuracy || 0 }; seen = Date.now();
        draw(); for (const [ok] of waiting.splice(0)) ok(spot);
      }, e => {
        if (e.code !== 1 && !waiting.length) return; // it lost the signal for a moment: the dot stays where it was
        const asked = waiting.splice(0); if (e.code === 1 || !spot) hide(); for (const [, no] of asked) no(e);
      }, OPTIONS);
    }
    // where you are, from now on on the map: { at: [lon, lat], acc: metres }
    function find() {
      on = true;
      if (spot && watch !== null && Date.now() - seen < 15000) return Promise.resolve(spot);
      stop(); // a new one answers at once, also when nothing moved
      return new Promise((ok, no) => { waiting.push([ok, no]); listen(); });
    }
    function hide() { on = false; stop(); spot = null; dot?.remove(); ring?.remove(); for (const [, no] of waiting.splice(0)) no({ code: 0 }); }
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!waiting.length) stop(); } else if (on) listen(); });
    return { find, hide, paint };
  }
  return { create };
})();
