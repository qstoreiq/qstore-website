// Alerts for new orders, only for /admin: shows them and opens the order.
// It never stores pages, so there is no "fetch" in here.
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));

addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch { /* show something anyway: an iPhone stops alerts that show nothing */ }
  e.waitUntil(registration.showNotification(m.title || 'QStore', {
    body: m.text || '', tag: m.tag, lang: m.lang, dir: m.lang === 'en' ? 'ltr' : 'rtl', icon: '/assets/img/admin-192.png', data: m.tag,
    renotify: m.tag === 'wait' || m.tag === 'test', // an order that is already there never rings again, a reminder does
  }));
});

addEventListener('notificationclick', e => {
  e.notification.close();
  const tag = e.notification.data || '';
  e.waitUntil((async () => {
    const open = (await clients.matchAll({ type: 'window', includeUncontrolled: true })).find(c => new URL(c.url).pathname === '/admin');
    if (!open) return clients.openWindow(`/admin?alert=${encodeURIComponent(tag)}`);
    open.postMessage({ alert: tag });
    return open.focus();
  })());
});
