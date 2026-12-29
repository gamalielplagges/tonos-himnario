// Guarda la app (cifrada) para abrirla sin internet. Los audios y PDF quedan guardados después de abrirlos una vez.
const CAJA = 'futuros-himnos-230c942a';   // cambia en cada armado
const TODO = ["./", "app.css", "app.js", "manifest.webmanifest", "icono-192.png", "fuentes/alegreya-latin-400-italic.woff2", "fuentes/alegreya-latin-800-normal.woff2", "fuentes/alegreya-sans-latin-400-normal.woff2", "fuentes/alegreya-sans-latin-500-normal.woff2", "fuentes/alegreya-sans-latin-700-normal.woff2", "fuentes/alegreya-sans-latin-800-normal.woff2", "img/grano.png", "img/logo.svg", "c/cantos.json.bin", "c/letra.json.bin", "c/paginas-g01.webp.bin", "c/paginas-g02.webp.bin", "c/paginas-g03.webp.bin", "c/paginas-g04.webp.bin", "c/paginas-g05.webp.bin", "c/paginas-g06.webp.bin", "c/paginas-g07.webp.bin", "c/paginas-g08.webp.bin", "c/paginas-g09.webp.bin", "c/paginas-g10.webp.bin", "c/paginas-g11.webp.bin", "c/paginas-g12.webp.bin", "c/paginas-g13.webp.bin", "c/paginas-g14.webp.bin", "c/paginas-g15.webp.bin", "c/paginas-g16.webp.bin", "c/paginas-g17.webp.bin", "c/paginas-g18.webp.bin", "c/paginas-g19.webp.bin", "c/paginas-g20.webp.bin", "c/paginas-g21.webp.bin", "c/paginas-g22.webp.bin", "c/paginas-g23.webp.bin", "c/paginas-g24.webp.bin", "c/paginas-minis.webp.bin", "c/paginas-p01.webp.bin", "c/paginas-p02.webp.bin", "c/paginas-p03.webp.bin", "c/paginas-p04.webp.bin", "c/paginas-p05.webp.bin", "c/paginas-p06.webp.bin", "c/paginas-p07.webp.bin", "c/paginas-p08.webp.bin", "c/paginas-p09.webp.bin", "c/paginas-p10.webp.bin", "c/paginas-p11.webp.bin", "c/paginas-p12.webp.bin", "c/paginas-p13.webp.bin", "c/paginas-p14.webp.bin", "c/paginas-p15.webp.bin", "c/paginas-p16.webp.bin", "c/paginas-p17.webp.bin", "c/paginas-p18.webp.bin", "c/paginas-p19.webp.bin", "c/paginas-p20.webp.bin", "c/paginas-p21.webp.bin", "c/paginas-p22.webp.bin", "c/paginas-p23.webp.bin", "c/paginas-p24.webp.bin", "c/sincronia.json.bin", "c/textos.json.bin"];
const nuevo = f => new Request(f, {cache: 'no-cache'});
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(TODO.map(nuevo))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('futuros-himnos-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  // siempre primero la red: app.js y el contenido cifrado tienen que ser del mismo armado
  const red = () => fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, {cache: 'no-cache'})).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia)).catch(() => {})); }
    return r;
  });
  e.respondWith(red().catch(() => caches.open(CAJA).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || Response.error())));
});
