// Notifications on this device: the permission, the browser's address for them, and telling the server what is wanted (/api/push).
// The favourite trips live here too: they are kept on the device, and only go to the server while notifications are on.
window.Notify = (() => {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const LINES = ['A', 'B', 'C', 'D'], BEFORE = [0, 15, 30, 60, 120];
  let want = { on: false, lines: LINES, trips: [] }, state = '', changed = () => {}, ask = () => ({}), wait = 0;
  try {
    const w = JSON.parse(localStorage.getItem('notify')) || {};
    want = { on: w.on === true, lines: LINES.filter(l => (w.lines || LINES).includes(l)), trips: Array.isArray(w.trips) ? w.trips.filter(t => t && t.from && t.to && Number.isInteger(t.at) && BEFORE.includes(t.before)) : [] };
  } catch {}
  const keep = () => { try { localStorage.setItem('notify', JSON.stringify(want)); } catch {} };
  const set = s => { state = s; changed(); };

  const call = (method, body) => fetch('/api/push', { method, headers: body && { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }).then(async r => { if (!r.ok) throw new Error('push ' + r.status); return r.json(); });
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function address() {
    await navigator.serviceWorker.register('/sw.js');
    const reg = await navigator.serviceWorker.ready, key = bytes((await call('GET')).key);
    let sub = await reg.pushManager.getSubscription();
    // the server lost its key: messages signed with the new one would not get here
    const old = sub && sub.options && sub.options.applicationServerKey;
    if (old && String(new Uint8Array(old)) !== String(key)) { await sub.unsubscribe(); sub = null; }
    return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }
  async function tell() { await call('POST', { sub: (await address()).toJSON(), lines: want.lines, ...ask(want.trips) }); }

  async function on() {
    if (!can || state === 'busy') return;
    set('busy');
    try {
      if (await Notification.requestPermission() !== 'granted') { want.on = false; keep(); return set(Notification.permission === 'denied' ? 'denied' : ''); }
      await tell();
      want.on = true; keep(); set('');
    } catch (e) { console.error(e); want.on = false; keep(); set('failed'); }
  }
  async function stop() {
    want.on = false; keep(); set('');
    try {
      const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription();
      if (sub) { await sub.unsubscribe(); await call('DELETE', { endpoint: sub.endpoint }); }
    } catch (e) { console.error(e); } // the server finds out by itself when the next message comes back
  }
  // something else is wanted: said once the tapping stops
  function save() {
    keep(); changed();
    if (!want.on) return;
    clearTimeout(wait);
    wait = setTimeout(() => tell().then(() => state && set(''), e => { console.error(e); set('unsaved'); }), 700);
  }

  return {
    can, BEFORE,
    get on() { return want.on; }, get lines() { return want.lines; }, get trips() { return want.trips; },
    // '' | 'busy' | 'denied' | 'failed' | 'unsaved' | 'install' (iPhones: only from the home screen) | 'none'
    get state() { return can ? state || (Notification.permission === 'denied' ? 'denied' : '') : apple ? 'install' : 'none'; },
    toggle: () => want.on ? stop() : on(),
    line(l) { want.lines = LINES.filter(x => want.lines.includes(x) !== (x === l)); save(); },
    trip(i, t) { if (t && i >= 0) want.trips[i] = t; else if (t) want.trips.push(t); else want.trips.splice(i, 1); save(); },
    // onchange: something to redraw. words: { lang, trips } as the server wants them. go: a notification was tapped
    start(onchange, words, go) {
      changed = onchange; ask = words;
      if (!can) return;
      navigator.serviceWorker.addEventListener('message', e => { if (typeof e.data?.go === 'string') go(e.data.go); });
      if (!want.on) return;
      if (Notification.permission !== 'granted') { want.on = false; keep(); return changed(); }
      setTimeout(() => tell().catch(e => console.error(e)), 4000); // the browser's address changes now and then
    }
  };
})();
