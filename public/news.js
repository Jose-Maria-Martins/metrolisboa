// What's new: a window with everything a version brought, laid out as a metro line. Each part is a stop, and a train
// goes down the line as you scroll. The texts are `news` in TXT (app.js), the pictures are in public/news/.
// For the next version: change V and DAY, the drawing at the top, those texts and the pictures.
window.News = (() => {
  const V = '2', DAY = '2026-12-30'; // the day it goes live
  // the parts, in the order of `parts` in the texts: [name, its colour in the CSS, its pictures: 0 none, 1 for both themes, 2 one for
  // each, 4 one for each and in each language]
  const PARTS = [['ui', 'A', 4], ['bus', 'B', 2], ['gira', 'ar-gira', 2], ['metro', 'D', 2], ['map', 'A', 1], ['push', 'B', 0], ['phone', 'C', 0]];
  // "V2" in the four lines side by side, [line, path]: they come in from the top and leave by the side
  const VEE = [
    ['A', 'M71.6 -35.5L140.8 161.5A5.5 5.5 0 0 0 151.2 161.5L200.2 22'],
    ['B', 'M61.2 -31.8L130.4 165.1A16.5 16.5 0 0 0 161.6 165.1L211.9 22'],
    ['C', 'M50.8 -28.2L120.1 168.8A27.5 27.5 0 0 0 171.9 168.8L223.5 22'],
    ['D', 'M40.4 -24.5L109.7 172.4A38.5 38.5 0 0 0 182.3 172.4L235.2 22']
  ], TWO = [
    ['A', 'M273.5 84L273.5 72A48.5 48.5 0 0 1 322 23.5L348 23.5A56.5 56.5 0 0 1 404.5 80L404.5 86.4A46.5 46.5 0 0 1 388.6 121.4L349.1 155.9A5.5 5.5 0 0 0 352.7 165.5L680 165.5'],
    ['B', 'M284.5 84L284.5 72A37.5 37.5 0 0 1 322 34.5L348 34.5A45.5 45.5 0 0 1 393.5 80L393.5 86.4A35.5 35.5 0 0 1 381.3 113.1L341.8 147.6A16.5 16.5 0 0 0 352.7 176.5L680 176.5'],
    ['C', 'M295.5 84L295.5 72A26.5 26.5 0 0 1 322 45.5L348 45.5A34.5 34.5 0 0 1 382.5 80L382.5 86.4A24.5 24.5 0 0 1 374.1 104.8L334.6 139.3A27.5 27.5 0 0 0 352.7 187.5L680 187.5'],
    ['D', 'M306.5 84L306.5 72A15.5 15.5 0 0 1 322 56.5L348 56.5A23.5 23.5 0 0 1 371.5 80L371.5 86.4A13.5 13.5 0 0 1 366.9 96.5L327.4 131A38.5 38.5 0 0 0 352.7 198.5L680 198.5']
  ];
  // trains that come in, wait at the last stop and leave again: [path, seconds, where it waits, from 0 to 1]
  const RUNS = [[TWO[0][1], 11, 0, 1.2], [TWO[3][1], 14, 0, 5], [VEE[1][1], 9, 1, 2.4]];
  const THANKS = ['João Chung', 'Rodaviva29', 'https://chung.pt']; // name, GitHub user, whose picture is in people/, and own site
  const seen = () => { try { return localStorage.getItem('news'); } catch { return V; } }; // without storage it would open every time
  const mark = () => { try { localStorage.setItem('news', V); } catch {} };

  function create({ t, lang, esc, calm, dark, icons, act, has }) {
    let box = null;
    const date = () => new Date(DAY).toLocaleDateString(lang() === 'pt' ? 'pt-PT' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const art = () => `<svg class="nw-v" viewBox="0 0 600 220" preserveAspectRatio="xMinYMid slice" role="img" aria-label="${esc(t().version)}">${[VEE, TWO].map((g, i) => g.map(([c, d], j) => `<path class="${c}" pathLength="1" style="--w:${i * 350 + j * 70}ms" d="${d}"/>`).join('')).join('')}${calm() ? '' : RUNS.map(([d, s, end, wait]) => {
      const way = end ? '0;1;1;0;0' : '1;0;0;1;1';
      return `<g opacity="0"><rect x="-17" y="-4.5" width="34" height="9" rx="4.5"/><path d="M-6 -4.5v9M6 -4.5v9"/><animateMotion path="${d}" dur="${s}s" begin="${wait}s" repeatCount="indefinite" rotate="auto" calcMode="spline" keyPoints="${way}" keyTimes="0;.36;.5;.86;1" keySplines=".2 0 .2 1;0 0 1 1;.6 0 .8 1;0 0 1 1"/><set attributeName="opacity" to="1" begin="${wait}s"/></g>`;
    }).join('')}</svg>`;
    const thanks = () => {
      const w = t(), [name, who, site] = THANKS, link = (url, icon, text, says) => `<a class="btn" href="${url}" target="_blank" rel="noopener" aria-label="${esc(says)}">${icon}${text}</a>`;
      return `<div class="nw-who"><img src="/people/${who.toLowerCase()}.jpg" width="48" height="48" alt=""><p><small>${w.thanks}</small><b>${esc(name)}</b><span>${w.role}</span></p><div>${link('https://github.com/' + who, icons.github, 'GitHub', `${name}, GitHub`)}${link(site, icons.globe, new URL(site).host, `${w.site}, ${new URL(site).host}`)}</div></div>`;
    };
    // the four lines side by side again, as a heart
    const everyone = () => { const [title, text] = t().all, d = 'M60 101C22 74 9 55 9 36.5 9 20 21 9 35 9c11 0 20 6 25 16C65 15 74 9 85 9c14 0 26 11 26 27.500C111 55 98 74 60 101z'; return `<section class="nw-all"><svg viewBox="0 0 120 110" aria-hidden="true"><clipPath id="nw-heart"><path d="${d}"/></clipPath><g clip-path="url(#nw-heart)">${['D', 'C', 'B', 'A'].map((c, i) => `<path class="l" pathLength="1" style="--w:${i * 130}ms" d="${d}" stroke="var(--${c})" stroke-width="${58 - i * 15}"/>${i < 3 ? `<path d="${d}" stroke="var(--card)" stroke-width="${48 - i * 15}"/>` : ''}`).join('')}</g></svg><h3>${title}</h3><p>${text}</p></section>`; };
    const part = ([k, c, pics], i) => {
      const [title, first, rest, button] = t().parts[i], src = pics ? `news/${k}${pics > 2 ? '-' + lang() : ''}${pics > 1 ? (dark() ? '-dark' : '-light') : ''}.webp` : '';
      return `<section class="nw-part" style="--c:var(--${c})" data-c="${c}"><h3>${title}</h3>
        ${src ? `<img src="${src}" width="1040" height="${pics > 2 ? 580 : 520}" alt="" decoding="async"${i ? ' loading="lazy"' : ''}>` : ''}${k === 'push' ? `<div class="nw-push" aria-hidden="true">${t().says.map(([a, b]) => `<div><img src="icon.png" width="34" height="34" alt=""><p><b>${a}</b><span>${b}</span></p></div>`).join('')}</div>` : ''}
        <p class="first">${first}</p><p>${rest}</p>${button ? `<button class="btn" data-try="${k}">${button}</button>` : ''}</section>`;
    };
    // the train takes the colour of the line it is on
    function follow(way) {
      const train = way.querySelector('.nw-train'), parts = [...way.querySelectorAll('.nw-part')];
      let asked = 0;
      const look = () => {
        asked = 0;
        const r = train.getBoundingClientRect(), y = r.top + r.height / 2;
        const on = parts.filter(p => p.getBoundingClientRect().top <= y).at(-1) || parts[0];
        train.style.setProperty('--c', `var(--${on.dataset.c})`); train.classList.toggle('dark', on.dataset.c === 'B');
      };
      box.querySelector('.nw-in').addEventListener('scroll', () => { asked ||= requestAnimationFrame(look); }, { passive: true });
      look();
    }
    // on phones the drawing at the top is also what pulls the window down
    function pull(top) {
      let from = null, dy = 0, at = 0;
      top.addEventListener('touchstart', e => { from = innerWidth <= 600 && e.touches.length === 1 ? e.touches[0].clientY : null; dy = 0; at = e.timeStamp; }, { passive: true });
      top.addEventListener('touchmove', e => { if (from === null || !box) return; dy = Math.max(0, e.touches[0].clientY - from); box.style.translate = `0 ${dy}px`; }, { passive: true });
      for (const end of ['touchend', 'touchcancel']) top.addEventListener(end, e => {
        if (from === null || !box) return;
        from = null;
        if (end === 'touchend' && (dy > 110 || dy > 30 && dy / (e.timeStamp - at) > .5)) return close();
        if (dy && !calm()) box.animate({ translate: [`0 ${dy}px`, '0 0'] }, { duration: 260, easing: 'cubic-bezier(.32,.72,0,1)' });
        box.style.translate = '';
      });
    }
    function close(then) {
      const b = box; if (!b) return;
      box = null; b.classList.add('out');
      setTimeout(() => { b.close?.(); b.remove(); }, calm() ? 0 : 220);
      then?.();
    }
    function open() {
      if (box) return;
      mark();
      const w = t(); box = document.createElement('dialog'); box.className = 'nw'; box.setAttribute('aria-labelledby', 'nw-h');
      box.innerHTML = `<div class="nw-in" tabindex="-1"><header>${art()}<button class="nw-x" data-shut aria-label="${esc(w.close)}">${icons.x}</button></header><div class="nw-top"><h2 id="nw-h">${w.title}</h2><time datetime="${DAY}">${esc(w.version)} · ${date()}</time><p>${w.lead}</p>${thanks()}</div>
        <div class="nw-way"><div class="nw-rail"><i class="nw-train"></i></div>${PARTS.map((p, i) => has(p[0]) ? part(p, i) : '').join('')}</div>${everyone()}</div>
        <footer><button class="btn main" data-shut>${w.done}</button></footer>`;
      box.addEventListener('click', e => {
        const go = e.target.closest('[data-try]')?.dataset.try;
        if (go) close(() => act[go]());
        else if (e.target === box || e.target.closest('[data-shut]')) close();
      });
      box.addEventListener('cancel', e => { e.preventDefault(); close(); });
      // the page has keys of its own
      box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } });
      document.body.append(box);
      if (box.showModal) box.showModal(); else box.setAttribute('open', ''); // iPhones before iOS 15.4
      box.querySelector('.nw-in').focus({ preventScroll: true });
      // the heart draws itself when it comes into view, and only beats while it is there
      const heart = box.querySelector('.nw-all');
      if (window.IntersectionObserver) new IntersectionObserver(([e]) => heart.classList.toggle('on', e.isIntersecting), { root: box.querySelector('.nw-in'), threshold: .5 }).observe(heart); else heart.classList.add('on');
      follow(box.querySelector('.nw-way')); pull(box.querySelector('header'));
    }
    return { open, close: () => close(), get on() { return !!box; } };
  }
  return { V, DAY, PARTS, create, seen, mark };
})();
