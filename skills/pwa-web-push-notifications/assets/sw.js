/* sw.js: Service Worker for an Arabic RTL PHP app. Place at the site root (scope "/").
 * Rules: legacy paths are never touched; text/html is never cached; /assets/ is Network-First;
 * push shows an RTL notification; a click opens only a same-origin URL.
 * Raise CACHE_NAME on every deploy that changes CSS or JS. */
const CACHE_NAME = 'app-assets-v1';
const OFFLINE_ASSETS = ['/assets/img/logo-192.png'];
// Paths of existing systems this worker must never intercept (edit for your project).
const EXCLUDED = [/^\/legacy\//, /^\/admin\/push\.php/, /^\/api\//];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(OFFLINE_ASSETS)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (EXCLUDED.some((re) => re.test(url.pathname))) return; // first rule: legacy systems pass straight through
  if (!url.pathname.startsWith('/assets/')) return;        // pages (HTML) go to the network, uncached
  event.respondWith(
    fetch(req)
      .then((res) => {
        const type = res.headers.get('Content-Type') || '';
        if (res.ok && res.type === 'basic' && !type.startsWith('text/html')) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || Response.error()))
  );
});

self.addEventListener('push', (event) => {
  const data = { title: 'تنبيه جديد', body: 'لديك رسالة جديدة', url: '/notifications.php' };
  if (event.data) {
    try {
      const p = event.data.json();
      if (p && typeof p === 'object') {
        if (typeof p.title === 'string' && p.title) data.title = p.title;
        if (typeof p.body === 'string' && p.body) data.body = p.body;
        if (typeof p.url === 'string' && p.url) data.url = p.url;
      }
    } catch (e) {
      data.body = event.data.text() || data.body;
    }
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/assets/img/logo-192.png',
      badge: '/assets/img/badge-96.png',
      dir: 'rtl',
      lang: 'ar',
      data: { url: data.url }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let target;
  try {
    target = new URL((event.notification.data && event.notification.data.url) || '/notifications.php', self.location.origin);
  } catch (e) {
    target = new URL('/notifications.php', self.location.origin);
  }
  if (target.origin !== self.location.origin) target = new URL('/notifications.php', self.location.origin); // never open another site
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if (c.url === target.href && 'focus' in c) return c.focus();
      }
      return clients.openWindow ? clients.openWindow(target.href) : undefined;
    })
  );
});
