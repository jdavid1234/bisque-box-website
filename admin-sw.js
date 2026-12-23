// BisqueBox admin: shows new-order notifications and opens the app when one is tapped.
// It does not store or serve any pages or data, so it can never show stale information.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'BisqueBox', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'BisqueBox', {
    body: d.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: d.tag || 'bisquebox',
    renotify: true,
    vibrate: [200, 100, 200],
    data: { url: d.url || '/admin.html', openOrder: d.openOrder || null }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  const target = new URL(data.url || '/admin.html', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname === '/admin.html') {
        await c.focus();
        c.postMessage({ type: 'open', url: target, openOrder: data.openOrder });
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
