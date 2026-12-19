/* SEMILLA: el compilador inserta únicamente los recursos públicos de esta versión. */
const BUILD = null; // __SEMILLA_BUILD__
const CACHE = 'semilla-offline-' + (BUILD?.version ?? 'v2-fallback');
const OFFLINE = '/offline.html';
const SHELL = '/index.html';
const ASSETS = new Set(BUILD?.assets ?? []);
const RUTAS = new Set(['/', '/inicio', '/login', '/superadministracion', '/comunidades', '/familias', '/proyectos', '/pagos', '/donantes', '/usuarios', '/auditoria']);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const urls = [OFFLINE, ...(BUILD ? [SHELL, ...ASSETS] : [])];
    // Instalar de forma íntegra. Si falla una descarga, conservar el worker anterior.
    await cache.addAll(urls.map(url => new Request(url, { credentials: 'omit', cache: 'reload', redirect: 'error' })));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('semilla-offline-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.tipo !== 'SEMILLA_PWA_ESTADO') return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const preparado = !!BUILD && !!await cache.match(SHELL) && (await Promise.all([...ASSETS].map(x => cache.match(x)))).every(Boolean);
    event.ports[0]?.postMessage({ preparado });
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      request.headers.has('Authorization') || /^\/api(?:\/|$)/.test(url.pathname)) return;
  if (request.mode === 'navigate') {
    const ruta = url.pathname.replace(/\/+$/, '') || '/';
    if (!RUTAS.has(ruta)) return;
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return (BUILD && await cache.match(SHELL)) || await cache.match(OFFLINE) || Response.error();
    }));
    return;
  }
  // Solo archivos de compilación enumerados; nunca respuestas de API, fotos privadas, ni datos en tiempo de ejecución.
  if (!ASSETS.has(url.pathname) || url.search) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(url.pathname) || fetch(request);
  })());
});
