const CACHE_NAME = 'balaji-milk-point-v23';
const APP_SHELL = ['/', '/manifest.webmanifest', '/icon-192.png'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;

  const url = new URL(event.request.url);
  if (event.request.mode === 'navigate' || url.pathname === '/index.html') {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match('/')));
    return;
  }

  // Files under /assets/ have a new name on every change, so the browser's own
  // cache can keep them (see vercel.json) and they are not downloaded again.

  if (url.pathname === '/manifest.webmanifest' || url.pathname === '/icon-192.png') {
    event.respondWith(fetch(event.request, { cache: 'no-store' }).catch(() => caches.match(event.request)));
  }
});
