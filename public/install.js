// Putting the site on the home screen as an app: the button where the browser lets us offer it (Android, and Chrome and Edge on
// computers), and how it is done by hand on each device. Shows in Notifications while the site is open in a browser.
window.Install = (() => {
  const ua = navigator.userAgent, OS = ['ios', 'android', 'pc'];
  const mine = /iP(hone|ad|od)/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let offer = null, done = false, os = mine, open = mine === 'ios', changed = () => {}; // iPhones have no button to offer, and need this for notifications
  addEventListener('beforeinstallprompt', e => { if (!window.CONFIG?.push) return; e.preventDefault(); offer = e; changed(); });
  addEventListener('appinstalled', () => { offer = null; done = true; changed(); });
  const svg = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ADD = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.5 12h7"/>'), GO = svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m9 12.5 2.2 2.200L15.5 10"/>');
  const PICS = { // one for each step, in the order of the texts
    ios: [svg('<path d="M12 15V3.500M8.5 7 12 3.5 15.5 7"/><path d="M8 10.500H5.500v10h13v-10H16"/>'), ADD, GO],
    android: ['<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>', ADD, GO],
    pc: [svg('<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M12 7.500v5.500M9.5 10.7 12 13.200l2.5-2.500M8.5 20h7"/>'), GO, svg('<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 16h10"/>')]
  };
  return {
    app, // open as an app already
    start(onchange) { changed = onchange; },
    // what: 'now' to install, 'how' to open and close the steps, or whose steps to show
    async act(what) {
      if (what === 'how') open = !open;
      else if (OS.includes(what)) os = what;
      else if (offer) { const e = offer; offer = null; try { await e.prompt(); await e.userChoice; } catch (err) { console.error(err); } } // each offer can be used once
      changed();
    },
    // t: `get` in TXT
    view(t) {
      if (app) return '';
      if (done) return `<div class="get"><img src="/icon.png" width="44" height="44" alt=""><p><b>${t.done}</b><small>${t.doneSub}</small></p></div>`;
      return `<div class="get"><img src="/icon.png" width="44" height="44" alt=""><p><b>${t.title}</b><small>${mine === 'ios' ? t.need : t.why}</small></p>
      <div class="acts">${offer ? `<button class="btn main" data-install="now">${t.now}</button>` : ''}<button class="btn" data-install="how" aria-expanded="${open}">${open ? t.hide : t.how}</button></div>
      <div class="ar-rest${open ? ' on' : ''}"><div><div class="seg" role="group" aria-label="${t.how}" style="--n:3;--i:${OS.indexOf(os)}">${OS.map((k, i) => `<button data-install="${k}" aria-pressed="${k === os}">${t.os[i]}</button>`).join('')}</div>
        <ol>${t.steps[os].map((s, i) => `<li><i>${PICS[os][i]}</i><span>${s}</span></li>`).join('')}</ol></div></div></div>`;
    }
  };
})();
