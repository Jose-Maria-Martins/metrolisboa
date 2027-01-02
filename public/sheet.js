// The bottom sheet on phones. It moves like Vaul (vaul.emilkowal.ski), without React: four stops, flicks that
// carry their speed, a rubber band past the ends, and a sheet you can catch in mid-air.
//
// The panel always has its full height and slides down by what is hidden, so dragging never lays the page out again.
// Nothing inside changes size with the stop: iPhones would draw the content a pixel off. It only scrolls once fully open.
window.Sheet = (() => {
  const STOPS = ['low', 'peek', 'mid', 'full'], FLICK = 0.4, EASE_MS = 500, LIFT = 12; // px per ms; the same time as in app.css; px
  const band = v => 8 * (Math.log(v + 1)); // how far it gives when pulled v px past an end

  function create({ panel, body, handle, enabled, onStop, onSnap, onGrab }) {
    let at = 'peek', h = { low: 0, peek: 0, mid: 0, full: 0 }, drag = null, swallow = false, rest = 0, roll = 0, placed = false;
    const H = () => panel.offsetHeight, shown = () => h[at], isFull = () => h[at] >= h.full - 1;

    // on whole pixels of the screen, so text and symbols move as one
    function place(visible) {
      const px = devicePixelRatio || 1;
      panel.style.transform = `translate3d(0,${Math.round((H() - visible) * px) / px}px,0)`;
    }
    // on its way down the content goes back to its top, along with the sheet
    function rewind() {
      const from = body.scrollTop, since = performance.now();
      if (!from) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { body.scrollTop = 0; return; }
      const go = T => {
        const k = Math.min(1, Math.max(0, T - since) / (EASE_MS * 0.7));
        body.scrollTop = from * (1 - k) ** 3;
        if (k < 1) roll = requestAnimationFrame(go);
      };
      roll = requestAnimationFrame(go);
    }
    // moves to the current stop
    function settle(animate) {
      const v = shown();
      clearTimeout(rest); cancelAnimationFrame(roll);
      panel.classList.toggle('moving', !!animate);
      panel.classList.toggle('isfull', isFull());
      panel.dataset.stop = at;
      handle.setAttribute('aria-expanded', isFull());
      place(v);
      if (!animate) return;
      if (!isFull()) rewind();
      rest = setTimeout(() => { panel.classList.remove('moving'); if (!isFull()) body.scrollTop = 0; }, EASE_MS);
    }
    function to(stop, animate = true) {
      const was = at;
      at = stop; settle(animate);
      if (was !== at) onStop?.(at);
    }
    // new heights for the stops; `stop` goes there (a new view)
    function measure(next, stop) {
      const changed = STOPS.some(k => Math.abs(h[k] - next[k]) > 1), top = H();
      h = Object.fromEntries(STOPS.map(k => [k, Math.min(top, Math.round(next[k]))]));
      if (stop) at = stop;
      if (drag?.on) return;
      if (stop || changed) settle(placed); // it slides there, except the first time
      placed = true;
    }
    function off() { clearTimeout(rest); cancelAnimationFrame(roll); drag = null; placed = false; panel.classList.remove('moving', 'isfull'); panel.style.removeProperty('transform'); h = { low: 0, peek: 0, mid: 0, full: 0 }; }

    // ---------- dragging ----------
    function grab(y) {
      // where it is right now, even half way through a move
      const now = H() - new DOMMatrixReadOnly(getComputedStyle(panel).transform).m42;
      clearTimeout(rest); cancelAnimationFrame(roll);
      panel.classList.remove('moving'); panel.classList.add('dragging');
      onGrab?.();
      drag = { on: true, y, from: now, v: now, trail: [[performance.now(), y]] };
    }
    function pull(y) {
      const raw = drag.from + drag.y - y, lo = Math.min(h.low, drag.from);
      drag.v = raw > h.full ? h.full + band(raw - h.full) : raw < lo ? lo - band(lo - raw) : raw;
      const T = performance.now();
      drag.trail.push([T, y]);
      while (drag.trail.length > 2 && T - drag.trail[0][0] > 90) drag.trail.shift();
      place(drag.v);
    }
    function drop(cancelled) {
      const { v, trail } = drag, a = trail[0], b = trail[trail.length - 1];
      drag = null; panel.classList.remove('dragging');
      // a finger that stopped before letting go is not a flick
      const speed = performance.now() - b[0] > 80 ? 0 : (a[1] - b[1]) / Math.max(1, b[0] - a[0]);
      let stop = STOPS.reduce((x, y) => Math.abs(h[y] - v) < Math.abs(h[x] - v) ? y : x);
      // put away, it is mostly off the screen and the next stop is far: a short pull up is enough to open it. Even one the phone cuts
      // short, as an iPhone does with a finger that starts near the bar at the bottom of an installed page
      const next = at === 'low' && speed >= 0 && v > h.low + (cancelled ? 8 : LIFT) && STOPS.find(k => h[k] > h.low + 1);
      if (next && (cancelled || stop === 'low')) stop = next;
      else if (cancelled) stop = at;
      else if (Math.abs(speed) > FLICK) {
        const ahead = STOPS.filter(k => speed > 0 ? h[k] > v + 1 : h[k] < v - 1);
        if (ahead.length) stop = speed > 0 ? ahead[0] : ahead[ahead.length - 1];
      }
      if (stop !== at) onSnap?.(); // caught by another stop
      to(stop);
    }

    // fingers: until it is fully open any upward or downward swipe moves the sheet; then the content scrolls,
    // and pulling down from its top brings the sheet along
    let touch = null;
    panel.addEventListener('touchstart', e => {
      if (!enabled() || e.touches.length > 1) { if (drag?.on) drop(true); touch = null; return; }
      const t = e.touches[0];
      touch = { x: t.clientX, y: t.clientY, mode: '', top: !!e.target.closest('[data-grip]') };
    }, { passive: true });
    panel.addEventListener('touchmove', e => {
      if (!touch) return;
      const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
      if (!touch.mode) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 3) return;
        const down = dy > 0, scrolls = isFull() && !touch.top && !(down && body.scrollTop <= 0);
        touch.mode = Math.abs(dx) > Math.abs(dy) || scrolls ? 'native' : 'sheet';
        if (touch.mode === 'sheet') grab(t.clientY);
      }
      if (touch.mode !== 'sheet' || !drag) return;
      if (e.cancelable) e.preventDefault();
      pull(t.clientY);
    }, { passive: false });
    const lift = e => { if (touch?.mode === 'sheet' && drag) drop(e.type === 'touchcancel'); touch = null; };
    panel.addEventListener('touchend', lift); panel.addEventListener('touchcancel', lift);

    // a mouse on a narrow window: only the top part drags, the wheel scrolls the rest
    panel.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' || !enabled() || e.button || !e.target.closest('[data-grip]') || e.target.closest('input')) return;
      drag = { on: false, y: e.clientY };
    });
    addEventListener('pointermove', e => {
      if (!drag || touch || e.pointerType === 'touch') return;
      if (!drag.on) { if (Math.abs(e.clientY - drag.y) < 5) return; grab(e.clientY); }
      pull(e.clientY);
    });
    const up = e => {
      if (!drag || touch || e.pointerType === 'touch') return;
      if (!drag.on) { drag = null; return; }
      swallow = true; setTimeout(() => { swallow = false; }); // the click that ends a drag
      drop(e.type === 'pointercancel');
    };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    panel.addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);

    const step = d => {
      const list = STOPS.filter(k => d > 0 ? h[k] > shown() + 1 : h[k] < shown() - 1);
      if (list.length) to(d > 0 ? list[0] : list[list.length - 1]);
      return list.length;
    };
    // a wheel opens it before it scrolls the content, like a finger
    let wheeled = 0;
    panel.addEventListener('wheel', e => {
      if (!enabled() || isFull() || e.ctrlKey) return;
      e.preventDefault();
      if (e.deltaY > 0 && performance.now() - wheeled > EASE_MS) { wheeled = performance.now(); step(1); }
    }, { passive: false });
    handle.addEventListener('click', () => { if (!step(1)) to('peek'); });
    handle.addEventListener('keydown', e => {
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); step(d); }
    });

    return { measure, to, off, get stop() { return at; }, get visible() { return shown(); }, get dragging() { return !!drag?.on; } };
  }
  return { create };
})();
