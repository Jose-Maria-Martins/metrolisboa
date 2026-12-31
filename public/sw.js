// Only for notifications: shows what src/push.js sends and opens the page there. It keeps no files, so the page is always the latest.
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch {}
  // iPhones take the permission away from a page that gets a message and shows nothing
  e.waitUntil(registration.showNotification(m.title || 'Metropolitano', { body: m.body || '', tag: m.tag || 'metro', renotify: true, icon: '/icon-512.png', badge: '/badge.png', data: m.url || '' }));
});
addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async ([page]) => {
    if (!page) return clients.openWindow('/' + e.notification.data);
    page.postMessage({ go: e.notification.data });
    return page.focus();
  }));
});
