// Runs before everything else, in old JavaScript on purpose: if the app can't start, the page says why instead of staying blank.
(function () {
  var pt = location.pathname === '/pt' || /^pt/i.test(navigator.language), step = 'page', done = false, running = false, before = null, note;
  try { before = localStorage.getItem('boot'); } catch (e) {}
  // has the sun set over Lisbon? The same sum as sun() in scene.js, which isn't here yet
  function down(d) {
    var R = Math.PI / 180, day = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, h = (d.getUTCHours() + d.getUTCMinutes() / 60 - 9.15 / 15 - 12) * 15 * R;
    var dec = -23.44 * R * Math.cos(2 * Math.PI / 365 * (day + 10)), lat = 38.74 * R;
    return Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h) < 0;
  }
  // light or dark, before anything is painted; app.js takes over from here
  var theme = null;
  try { theme = localStorage.getItem('theme'); } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') theme = down(new Date()) ? 'dark' : 'light';
  try { if (/^(night|dusk)$/.test(localStorage.getItem('scene'))) theme = 'dark'; } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
  // our own files only, and not /api/config, which only the Worker has: ad blockers stop the visit counter, and the map works without it
  function ours(t) { return t && t.tagName === 'SCRIPT' && t.src.indexOf(location.origin) === 0; }
  // how far the start got; left behind only if the page froze, since leaving it normally clears it
  function save(v) { try { if (v && !document.hidden) localStorage.setItem('boot', v); else localStorage.removeItem('boot'); } catch (e) {} }
  window.boot = function (s) { step = s; done = s === 'done'; running = done || s === 'trains'; save(done ? '' : s); if (running && note) note.remove(); };
  function box(detail) {
    var p = document.createElement('div');
    p.className = 'fail';
    p.setAttribute('data-nosnippet', ''); // Google's crawler can't draw the map: keep this out of its results
    p.textContent = (/^no WebGL/.test(detail) ? (pt ? 'O mapa não abriu. Este navegador não consegue desenhar em 3D. No computador, liga a aceleração por hardware nas definições do navegador.' :
      "The map didn't open. This browser can't draw in 3D. On a computer, turn on hardware acceleration in the browser's settings.") :
      pt ? 'O mapa não abriu. Experimenta outro navegador ou atualiza o telemóvel.' :
      "The map didn't open. Try another browser or update your phone.") + ' (' + detail + ')';
    document.body.appendChild(p);
    return p;
  }
  function report(detail) {
    new Image().src = '/stopped/' + encodeURIComponent(detail); // a 404, seen only in Cloudflare's request counts: tells us where old phones stop
  }
  function show(detail) { box(detail); report(detail); }
  addEventListener('error', function (e) {
    var t = e.target, name = (e.filename || '').split(/[?#]/)[0], file = name.split('/').pop();
    if (done || document.querySelector('.fail:not(.froze)')) return;
    if (ours(t) && t.src.indexOf('/api/') < 0) show('no ' + t.src.split('/').pop());
    // only errors in our files: browsers such as Brave run scripts of their own in the page, and theirs may fail
    else if (name.indexOf(location.origin) === 0 && /\.js$/.test(file)) show((/webgl/i.test(e.message) ? 'no WebGL' : e.message) + ' ' + file + ':' + e.lineno + ':' + e.colno + ', ' + step);
  }, true);
  document.addEventListener('load', function (e) { if (ours(e.target) && !done) window.boot(e.target.src.split('/').pop()); }, true);
  addEventListener('pagehide', function () { save(''); });
  // phones close pages in the background without a word: that is not a freeze
  document.addEventListener('visibilitychange', function () { save(document.hidden || done ? '' : step); });
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { if (!/ready/.test(document.documentElement.className) && !document.querySelector('.fail:not(.froze)')) show('stopped after ' + step); }, 10000);
  });
  // it froze last time, but it may well open now: tell us, and the person only if there are still no trains in 10 s
  if (before) {
    report('froze after ' + before);
    setTimeout(function () { if (!running && !document.hidden && !document.querySelector('.fail')) { note = box('froze after ' + before); note.className += ' froze'; } }, 10000);
  }
  save(step);
})();
