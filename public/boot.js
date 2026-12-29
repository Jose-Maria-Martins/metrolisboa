// Runs before everything else, in old JavaScript on purpose: if the app can't start, the page says why instead of staying blank.
(function () {
  var pt = location.pathname === '/pt' || /^pt/i.test(navigator.language), step = 'page', done = false, before = null, note;
  try { before = localStorage.getItem('boot'); } catch (e) {}
  // light or dark, before anything is painted; app.js takes over from here
  var theme = null;
  try { theme = localStorage.getItem('theme'); } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') theme = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { if (/^(night|dusk)$/.test(localStorage.getItem('scene'))) theme = 'dark'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
  // our own files only: ad blockers stop the visit counter, and the map works without it
  function ours(t) { return t && t.tagName === 'SCRIPT' && t.src.indexOf(location.origin) === 0; }
  // how far the start got; left behind only if the page froze, since leaving it normally clears it
  function save(v) { try { if (v) localStorage.setItem('boot', v); else localStorage.removeItem('boot'); } catch (e) {} }
  window.boot = function (s) { step = s; done = s === 'done'; save(done ? '' : s); if (done && note) note.remove(); };
  function show(detail) {
    var p = document.createElement('div');
    p.className = 'fail';
    p.setAttribute('data-nosnippet', ''); // Google's crawler can't draw the map: keep this out of its results
    p.textContent = (pt ? 'O mapa não abriu. Experimenta outro navegador ou atualiza o telemóvel.' :
      "The map didn't open. Try another browser or update your phone.") + ' (' + detail + ')';
    document.body.appendChild(p);
    return p;
  }
  addEventListener('error', function (e) {
    var t = e.target, file = (e.filename || '').split('/').pop();
    if (done || document.querySelector('.fail:not(.froze)')) return;
    if (ours(t)) show('no ' + t.src.split('/').pop());
    else if (e.error || (e.filename || '').indexOf(location.origin) === 0) show(e.message + ' ' + file + ':' + e.lineno + ':' + e.colno + ', ' + step);
  }, true);
  document.addEventListener('load', function (e) { if (ours(e.target) && !done) window.boot(e.target.src.split('/').pop()); }, true);
  addEventListener('pagehide', function () { save(''); });
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { if (!/ready/.test(document.documentElement.className) && !document.querySelector('.fail:not(.froze)')) show('stopped after ' + step); }, 10000);
  });
  if (before) { note = show('froze after ' + before); note.className += ' froze'; }
  save(step);
})();
