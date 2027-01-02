const CACHE_NAME = 'balaji-milk-point-v94';
const APP_SHELL = ['/', '/manifest.webmanifest', '/icon-192.png'];

// Keeps the page together with the code it needs, so the app opens at once and without internet.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL.map(url => new Request(url, { cache: 'reload' })));
    const html = await (await cache.match('/')).text();
    const files = [...new Set(html.match(/\/assets\/[\w.-]+\.(?:js|css)/g) || [])];
    await Promise.all(files.map(url => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname === '/index.html') {
    // The newest page first; the saved one only when there is no internet or it is very slow.
    event.respondWith((async () => {
      const saved = await caches.match('/');
      const live = fetch(request, { cache: 'no-store' });
      if (!saved) return live;
      live.catch(() => {});
      return Promise.race([live, new Promise(done => setTimeout(() => done(saved), 4000))]).catch(() => saved);
    })());
    return;
  }

  // Files under /assets/ get a new name on every change, so a saved copy is always right.
  if (url.pathname.startsWith('/assets/') && !url.pathname.endsWith('.mp4')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME), saved = await cache.match(request);
      if (saved) return saved;
      const res = await fetch(request);
      if (res.ok) event.waitUntil(cache.put(request, res.clone()));
      return res;
    })());
    return;
  }

  if (url.pathname === '/manifest.webmanifest' || url.pathname === '/icon-192.png') {
    event.respondWith(fetch(request, { cache: 'no-store' }).catch(() => caches.match(request)));
  }
});
