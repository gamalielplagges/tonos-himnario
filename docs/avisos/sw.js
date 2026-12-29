// Guarda la app para abrirla sin internet. Siempre se pide primero a la red, para que los avisos nuevos se vean de inmediato.
const CAJA = 'avisos-icu-v1';
const ARCHIVOS = ['./', 'avisos.css', 'avisos.js', 'avisos.json', 'manifest.webmanifest', '../apps-icu.js', '../icono-192.png', '../material-biblico/img/logo.svg',
  '../material-biblico/fuentes/alegreya-sans-latin-400-normal.woff2', '../material-biblico/fuentes/alegreya-sans-latin-700-normal.woff2', '../material-biblico/fuentes/alegreya-sans-latin-800-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('avisos-icu-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, e.request.mode === 'navigate' ? undefined : { cache: 'no-cache' })
    .then(r => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
