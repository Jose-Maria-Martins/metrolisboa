// Notifications on this device: the permission, the browser's address for them, and telling the server what is wanted (/api/push).
// The favourite trips live here too: they are kept on the device, and only go to the server while notifications are on.
window.Notify = (() => {
  const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const LINES = ['A', 'B', 'C', 'D'], BEFORE = [0, 15, 30, 60, 120];
  const DOCK = ['nobikes', 'bikes', 'nodocks', 'docks', 'idle'], FULL = 20; // what can be told about a Gira station; stations or bus lines, as in src/push.js
  const DAYTIME = { from: 420, to: 1380, days: '0123456' }, WAYS = ['metro', 'buses', 'gira'], minute = m => Number.isInteger(m) && m >= 0 && m <= 1439;
  let want = { on: false, lines: LINES, good: true, hours: { metro: null, buses: DAYTIME, gira: DAYTIME }, trips: [], rides: [], checks: [], gira: { stations: [], tell: DOCK }, buses: null }, state = '', changed = () => {}, ask = () => ({}), wait = 0;
  try {
    const w = JSON.parse(localStorage.getItem('notify')) || {}, some = (x, like) => Array.isArray(x) ? x.filter(s => like.test(s)).slice(0, FULL) : [];
    want = { on: w.on === true, lines: LINES.filter(l => (w.lines || LINES).includes(l)), trips: Array.isArray(w.trips) ? w.trips.filter(t => t && t.from && t.to && Number.isInteger(t.at) && BEFORE.includes(t.before)) : [],
      // buses of Carris Metropolitana to remind of, Gira stations to watch, and the notices of the buses: null when off, no lines for all of them
      rides: Array.isArray(w.rides) ? w.rides.filter(t => t && t.from && /^\d{4}$/.test(t.line) && Number.isInteger(t.at)) : [],
      // from before there were hours, bikes and docks meant both ways: some again, and none left
      gira: { stations: some(w.gira?.stations, /^\d{1,4}$/), tell: DOCK.filter(k => (w.gira?.tell || DOCK).includes(w.hours ? k : k.replace('no', ''))) },
      // told of a metro line going back to normal; the hours for each kind, null for always; and Gira stations to hear about at a set time
      good: w.good !== false, hours: Object.fromEntries(WAYS.map(k => { const h = w.hours ? w.hours[k] : want.hours[k]; return [k, h && minute(h.from) && minute(h.to) && /^[0-6]+$/.test(h.days) ? { from: h.from, to: h.to, days: h.days } : null]; })),
      checks: Array.isArray(w.checks) ? w.checks.filter(t => t && /^\d{1,4}$/.test(t.station) && minute(t.at)) : [],
      buses: w.buses ? { lines: some(w.buses.lines, /^\d{4}$/) } : null };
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
  async function tell() { await call('POST', { sub: (await address()).toJSON(), lines: want.lines, good: want.good, hours: want.hours, gira: want.gira, buses: want.buses, ...ask(want) }); }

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

  const was = {}; // hours turned off, in case they are wanted back
  const flip = (list, x) => list.includes(x) ? list.filter(y => y !== x) : list.length < FULL ? [...list, x] : list;
  const put = (list, i, t) => { if (t && i >= 0) list[i] = t; else if (t) list.push(t); else list.splice(i, 1); save(); };
  return {
    can, BEFORE, DOCK, FULL, DAYTIME,
    get on() { return want.on; }, get lines() { return want.lines; }, get trips() { return want.trips; }, get rides() { return want.rides; }, get checks() { return want.checks; }, get hours() { return want.hours; }, get good() { return want.good; }, get gira() { return want.gira; }, get buses() { return want.buses; },
    // '' | 'busy' | 'denied' | 'failed' | 'unsaved' | 'install' (iPhones: only from the home screen) | 'none'
    get state() { return can ? state || (Notification.permission === 'denied' ? 'denied' : '') : apple ? 'install' : 'none'; },
    toggle: () => want.on ? stop() : on(),
    line(l) { want.lines = LINES.filter(x => want.lines.includes(x) !== (x === l)); save(); },
    trip(i, t) { put(want.trips, i, t); },
    ride(i, t) { put(want.rides, i, t); },
    check(i, t) { put(want.checks, i, t); },
    tellGood() { want.good = !want.good; save(); },
    // part of the hours of one kind, or none to turn them on and off
    hour(way, part) {
      const h = want.hours[way];
      want.hours[way] = part ? { ...h, ...part } : h ? null : (was[way] || DAYTIME); if (h) was[way] = h;
      save();
    },
    // a station watched with nothing to tell would say nothing
    dock(id) { want.gira.stations = flip(want.gira.stations, id); if (!want.gira.tell.length) want.gira.tell = DOCK; save(); },
    tellDock(k) { want.gira.tell = DOCK.filter(x => want.gira.tell.includes(x) !== (x === k)); save(); },
    tellBuses() { want.buses = want.buses ? null : { lines: [] }; save(); },
    busLine(l) { want.buses.lines = flip(want.buses.lines, l).sort(); save(); },
    // onchange: something to redraw. words(want): { lang, trips, rides, checks } as the server wants them. go: a notification was tapped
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
