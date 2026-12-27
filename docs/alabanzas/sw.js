// Guarda la app para abrirla sin internet. Con conexión siempre se usa la versión nueva.
const CAJA = 'alabanzas-mendoza-v1';
const ARCHIVOS = ['./', 'alabanzas.css', 'alabanzas.js', 'alabanzas.json', 'estrofas.js', 'grano.png', 'icono-192.png', 'manifest.webmanifest', '../apps-icu.js',
  ...['papel.css', 'letra.js', 'retrato.js', 'hojeo.js', 'grano.png', 'paloma.svg', 'logo-blanco.png', 'bandera-ar.svg'].map(f => '../papel/' + f),
  ...['alegreya-latin-400-normal', 'alegreya-latin-800-normal', 'alegreya-latin-400-italic', 'alegreya-sans-latin-400-normal', 'alegreya-sans-latin-500-normal', 'alegreya-sans-latin-700-normal', 'montserrat-latin-700-normal'].map(f => `../papel/fuentes/${f}.woff2`)];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('alabanzas-mendoza-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())));
});
