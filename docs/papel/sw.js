// Guarda la app para abrirla sin internet. Con conexión siempre se usa la versión nueva.
const CAJA = 'himnario-papel-v1';
const ARCHIVOS = ['./', 'papel.css', 'config.js', 'letra.js', 'papel.js', 'grano.png', 'logo.png', 'icono-192.png', 'manifest.webmanifest',
  ...['alegreya-latin-400-normal', 'alegreya-latin-700-normal', 'alegreya-latin-400-italic', 'alegreya-sans-latin-500-normal', 'alegreya-sans-latin-700-normal'].map(f => `fuentes/${f}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('himnario-papel-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())));
});
