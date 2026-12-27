// Guarda la app de tonos para abrirla sin internet. Con conexión siempre usa la versión nueva.
// No toca el himnario de papel (/papel/), que tiene su propio guardado.
const CAJA = 'tonos-himnario-v1';
const ARCHIVOS = ['./', 'styles.css', 'tema.css', 'tema.js', 'app.js', 'catalog-manager.js', 'auth.js', 'apps-icu.js', 'sheet-sync-config.js',
  'logo-iglesia-cristiana-unida.png', 'logo-blanco.png', 'icono-192.png', 'apple-touch-icon.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('tonos-himnario-') && k !== CAJA).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/papel/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())));
});
