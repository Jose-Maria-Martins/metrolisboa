// Hype: the logo in a corner of the map: at the bottom left on computers, at the top left on phones. It grows into a small card where people say they like the project, once a day.
// The number is everyone's, from /api/hype (src/hype.js), and is only asked for when it opens.
window.Hype = (() => {
  const today = () => new Date().toLocaleDateString('sv'); // 2026-12-30
  let gave = ''; // for when nothing can be stored
  const given = () => { try { gave = localStorage.getItem('hype') || gave; } catch {} return gave === today(); };
  const mark = () => { gave = today(); try { localStorage.setItem('hype', gave); } catch {} };

  function create({ el, t, lang, esc, calm, icons }) {
    const card = el.firstElementChild, box = card.firstElementChild, btn = box.firstElementChild, $ = s => box.querySelector(s);
    btn.insertAdjacentHTML('afterend', `<h2></h2><button class="ibtn hx">${icons.x}</button><p class="what"></p><div class="do"><p class="many"><b></b><span></span></p><button class="btn give"></button></div><p class="note" role="status"></p>`);
    let n = null, asked = 0, busy = false, says = '';
    const open = () => el.classList.contains('open');

    function paint() {
      const w = t(), done = given(), give = $('.give'), note = says ? w[says] : '';
      btn.title = open() ? '' : w.open; btn.setAttribute('aria-label', w.open); btn.setAttribute('aria-expanded', open());
      $('.hx').setAttribute('aria-label', w.close);
      $('h2').textContent = w.title; $('.what').textContent = w.what;
      $('.many b').textContent = n ? n.toLocaleString(lang() === 'pt' ? 'pt-PT' : 'en-GB') : ''; $('.many span').textContent = n === null ? '' : n ? w.many : w.first;
      // not `disabled`: whoever is on it with the keyboard would lose their place
      give.setAttribute('aria-disabled', done || busy); give.classList.toggle('given', done);
      give.innerHTML = (done ? '' : icons.flame) + esc(done ? w.thanks : w.give);
      if ($('.note').textContent !== note) $('.note').textContent = note;
      $('.note').classList.toggle('bad', !!says);
      card.style.setProperty('--h', box.offsetHeight + 'px'); // what it grows to: a height of `auto` can't be animated
    }

    const call = async method => {
      const r = await fetch('/api/hype', { method, signal: AbortSignal.timeout?.(8000) });
      if (!r.ok) throw r.status;
      const { hype } = await r.json();
      if (!Number.isInteger(hype)) throw 0;
      n = Math.max(n ?? 0, hype); // an older answer may come last
    };

    function cheer() {
      if (calm()) return;
      btn.firstElementChild.animate({ translate: ['0', '0 -8px', '0', '0 -3px', '0'], scale: ['1', '.95 1.06', '1.07 .93', '1', '1'] }, { duration: 620, easing: 'ease-in-out' });
      $('.many b').animate({ translate: ['0 70%', '0 0'], opacity: [0, 1] }, { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' });
      // confetti in the colours of the lines, thrown up from the button and falling over the map. On `el`, so it can leave the card
      const r = $('.give').getBoundingClientRect(), o = el.getBoundingClientRect(), any = (a, b) => a + Math.random() * (b - a);
      const up = Math.min(1, Math.max(.3, r.top / 600)); // on phones the card is at the top: thrown as high, half of it would be gone
      for (let i = 0; i < 130; i++) {
        const bit = document.createElement('i'), w = any(7, 12), shape = i % 3; // round, square or a strip
        bit.style.cssText = `left:${r.left - o.left + r.width * any(.2, .8)}px;top:${r.top - o.top + 8}px;width:${w}px;height:${shape === 2 ? w * 1.7 : w}px;border-radius:${shape ? 2 : w}px;background:var(--${'ABCD'[i % 4]})`;
        const a = any(-Math.PI * .88, -Math.PI * .12), v = any(500, 1750), x = Math.cos(a) * v * .75, y = Math.sin(a) * v * up, secs = any(1.8, 2.7), turn = any(-900, 900), flip = any(2, 5), frames = [];
        for (let k = 0; k <= 16; k++) { // where it is all along: slowed down by the air, and pulled down
          const q = k / 16, s = q * secs, air = (1 - Math.exp(-2.2 * s)) / 2.2;
          frames.push({ transform: `translate(${x * air}px,${y * air + 210 * s * s}px) rotate(${turn * q}deg) scaleY(${shape ? Math.cos(flip * Math.PI * q) : 1})`, opacity: q < .7 ? 1 : (1 - q) / .3 });
        }
        el.append(bit);
        bit.animate(frames, { duration: secs * 1000 }).finished.finally(() => bit.remove()).catch(() => {});
      }
    }

    async function give() {
      if (busy || given()) return;
      busy = true; says = ''; paint();
      let ok = false;
      try { await call('POST'); mark(); ok = true; } catch (e) { says = e === 429 ? 'full' : 'failed'; }
      busy = false; paint();
      if (ok) cheer();
    }

    function show(on) {
      if (on === open()) return;
      el.classList.toggle('open', on); if (on) says = '';
      paint();
      if (on && Date.now() - asked > 30000) { asked = Date.now(); call('GET').then(paint, () => { asked = 0; }); } // without a number it just isn't shown
    }

    btn.addEventListener('click', () => show(!open()));
    box.addEventListener('click', e => { if (e.target.closest('.hx')) { show(false); btn.focus(); } else if (e.target.closest('.give')) give(); });
    document.addEventListener('pointerdown', e => { if (!el.contains(e.target)) show(false); }, true);
    el.addEventListener('focusout', e => { if (e.relatedTarget && !el.contains(e.relatedTarget)) show(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && open()) { e.stopPropagation(); show(false); btn.focus(); } }, true);
    paint();
    return { paint };
  }
  return { create };
})();
