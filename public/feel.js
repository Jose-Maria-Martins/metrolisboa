// What a tap feels like: a light buzz in the hand, and a small movement of the icon that says what it does.
// It listens to the whole page, so a new button only needs an icon with a name (`data-i`, see ICON in app.js).
window.Feel = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)'), HOVER = matchMedia('(hover: hover)');

  // ---------- the buzz ----------
  // Android vibrates for so many milliseconds. iPhones don't let pages do that, but turning one of their own
  // switches gives a tick: a hidden one is turned instead (iOS 17.4 and later).
  const MS = { tap: 8, pick: 12, snap: 6, good: [10, 50, 16] };
  const IOS = !navigator.vibrate && 'switch' in HTMLInputElement.prototype;
  let on = true, busy = false;
  try { on = localStorage.getItem('buzz') !== 'off'; } catch {}
  function tick() {
    const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); l.style.display = 'none'; l.append(i);
    busy = true; document.head.append(l); l.click(); l.remove(); busy = false;
  }
  function buzz(kind = 'tap') {
    if (!on || !TOUCH.matches) return;
    try { if (navigator.vibrate) navigator.vibrate(MS[kind]); else if (IOS) tick(); } catch {}
  }

  // ---------- the icons ----------
  // [part of the drawing, or nothing for all of it, keyframes, ms]. Only translate, rotate, scale and the dashes are used,
  // so whatever `transform` the page gives an icon stays
  const SPRING = 'cubic-bezier(.3,1.5,.5,1)', OUT = 'cubic-bezier(.32,.72,0,1)';
  const draw = [{ strokeDasharray: '30', strokeDashoffset: 30 }, { strokeDasharray: '30', strokeDashoffset: 0 }];
  const MOVES = {
    back: [['', { translate: ['0', '-4px', '0'] }, 340]],
    share: [['path:first-child', { translate: ['0', '0 -4px', '0'] }, 420]],
    fit: [['', { scale: [1, 1.22, 1] }, 380]],
    gear: [['', { rotate: ['0deg', '45deg'] }, 420]],
    x: [['', { rotate: ['0deg', '90deg'] }, 320]],
    way: [['', { translate: ['0', '2.5px -2.5px', '0'] }, 380]],
    out: [['', { translate: ['0', '2.5px -2.5px', '0'] }, 380]],
    map: [['', { translate: ['0', '0 -5px', '0', '0 -1.5px', '0'], scale: ['1', '.94 1.06', '1.08 .92', '1', '1'] }, 560]],
    aim: [['', { rotate: ['0deg', '90deg'], scale: [1, .8, 1] }, 480]],
    line: [['circle:nth-of-type(1)', { translate: ['5px', '0'] }, 420], ['circle:nth-of-type(2)', { translate: ['-5px', '0'] }, 420], ['path', { scale: ['.2 1', '1 1'] }, 420]],
    flame: [['', { scale: ['1 1', '.9 1.2', '1.08 .92', '1 1'] }, 480]],
    star: [['', { rotate: ['0deg', '-14deg', '10deg', '0deg'], scale: [1, .72, 1.28, 1] }, 520]],
    tour: [['path', { rotate: ['0deg', '400deg', '360deg'] }, 900]],
    note: [['', { rotate: ['0deg', '-16deg', '12deg', '-6deg', '0deg'] }, 620]],
    sound: [['', { scale: [.8, 1.1, 1] }, 320]],
    mute: [['', { translate: ['0', '-2px', '2px', '-1px', '0'] }, 320]],
    calm: [['', { translate: ['0', '-2.5px', '2.5px', '0'] }, 800]],
    guitar: [['', { rotate: ['0deg', '-12deg', '8deg', '0deg'] }, 560]],
    jolly: [['', { rotate: ['0deg', '18deg', '-15deg', '9deg', '-4deg', '0deg'] }, 760]],
    tick: [['path', draw, 320]], ok: [['path', draw, 320]],
    near: [['', { translate: ['0', '5px -5px', '-3px 3px', '0'], opacity: [1, 0, 0, 1] }, 460]],
    bell: [['', { rotate: ['0deg', '-13deg', '10deg', '-5deg', '0deg'] }, 520]],
    ring: [['', { rotate: ['0deg', '-15deg', '12deg', '-7deg', '0deg'] }, 560]],
    drop: [['', { scale: ['1 1', '1 1.25', '1 1'] }, 320]],
    clock: [['', { rotate: ['0deg', '360deg'] }, 520]],
    bin: [['', { rotate: ['0deg', '-9deg', '7deg', '0deg'] }, 380]],
    plus: [['', { rotate: ['0deg', '90deg'] }, 320]],
    layers: [['path:nth-of-type(1)', { translate: ['0', '0 -3px', '0'] }, 460], ['path:nth-of-type(2)', { translate: ['0', '0 2.5px', '0'] }, 460]],
    north: [['', { scale: [1, .78, 1.12, 1] }, 420]]
  };
  const running = new WeakMap();
  const run = (el, frames, ms, easing = 'ease-in-out') => {
    if (!el?.animate || running.get(el)?.playState === 'running') return;
    running.set(el, el.animate(frames, { duration: ms, easing }));
  };
  function play(box) {
    if (RM.matches || !box?.isConnected) return;
    const icon = box.querySelector(':scope > svg[data-i], :scope > span > svg[data-i]');
    if (icon) for (const [part, frames, ms] of MOVES[icon.dataset.i] || []) run(part ? icon.querySelector(part) : icon, frames, ms, ms < 350 ? OUT : 'ease-in-out');
    return !!icon;
  }

  const PICK = '.sw,.seg button,.cards button,.picks button,.tunes button', PRESS = 'button,a[href]';
  document.addEventListener('click', e => {
    const b = !busy && e.target.closest?.(PRESS);
    if (!b || b.disabled) return;
    // a mouse on a computer with a touch screen has nothing to buzz
    if (e.pointerType !== 'mouse') buzz('save' in b.dataset || 'follow' in b.dataset ? 'good' : b.matches(PICK) ? 'pick' : 'tap');
    // after the page has answered, so an icon that changes moves as the new one
    setTimeout(() => {
      if (play(b) || RM.matches || !b.isConnected) return;
      const mark = b.querySelectorAll(':scope > .bdg, :scope > .mark > .bdg'), go = b.querySelector(':scope > .chev');
      for (const m of mark) run(m, { scale: [1, .84, 1.1, 1] }, 360);
      if (go && !b.hasAttribute('aria-expanded')) run(go, { translate: ['0', '3px', '0'] }, 320);
      if (b.classList.contains('st')) run(b.querySelector('i'), { scale: [1, 1.7, 1] }, 420, SPRING);
    });
  }, true);
  // with a mouse, once on the way in too
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || !HOVER.matches) return;
    const b = e.target.closest?.(PRESS);
    if (b && !b.disabled && !b.contains(e.relatedTarget)) play(b);
  });

  return {
    buzz,
    get can() { return TOUCH.matches && (!!navigator.vibrate || IOS); },
    get on() { return on; },
    set on(v) { on = v; try { v ? localStorage.removeItem('buzz') : localStorage.setItem('buzz', 'off'); } catch {} if (v) buzz('good'); }
  };
})();
