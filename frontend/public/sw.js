const CACHE = 'semilla-offline-online-v3';
const OFFLINE = '/offline.html';
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(OFFLINE, { credentials: 'omit', cache: 'reload' }));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('semilla-offline-') && key !== CACHE) await caches.delete(key);
    }
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin !== self.location.origin || request.headers.has('Authorization') || /^\/api(?:\/|$)/.test(url.pathname)) return;
  event.respondWith(fetch(request).catch(async () =>
    (await (await caches.open(CACHE)).match(OFFLINE)) || Response.error()
  ));
});
