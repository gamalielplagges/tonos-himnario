// Guarda la app para abrirla sin internet. Lo escrito se pide siempre a la red primero.
// Las hojas quedan guardadas al instalar; los audios y PDF, después de abrirlos una vez.
const CAJA = 'coro-icu-c7b18460';   // cambia cuando cambia una hoja, un audio o un PDF
const BASE = ["./", "app.css", "app.js", "cantos.json", "textos.json", "sincronia.json", "manifest.webmanifest", "icono-192.png", "../apps-icu.js", "fuentes/alegreya-latin-400-italic.woff2", "fuentes/alegreya-latin-800-normal.woff2", "fuentes/alegreya-sans-latin-400-normal.woff2", "fuentes/alegreya-sans-latin-500-normal.woff2", "fuentes/alegreya-sans-latin-700-normal.woff2", "fuentes/alegreya-sans-latin-800-normal.woff2", "img/grano.png", "img/logo.svg"];
const HOJAS = ["paginas/minis.webp", "paginas/p01.webp", "paginas/p02.webp", "paginas/p03.webp", "paginas/p04.webp", "paginas/p05.webp", "paginas/p06.webp", "paginas/p07.webp", "paginas/p08.webp", "paginas/p09.webp", "paginas/p10.webp", "paginas/p11.webp", "paginas/p12.webp", "paginas/p13.webp", "paginas/p14.webp", "paginas/p15.webp", "paginas/p16.webp", "paginas/p17.webp", "paginas/p18.webp", "paginas/p19.webp", "paginas/p20.webp", "paginas/p21.webp", "paginas/p22.webp", "paginas/p23.webp", "paginas/p24.webp", "paginas/p25.webp", "paginas/p26.webp", "paginas/p27.webp", "paginas/p28.webp", "paginas/p29.webp", "paginas/p30.webp", "paginas/p31.webp", "paginas/p32.webp", "paginas/p33.webp", "paginas/p34.webp", "paginas/p35.webp", "paginas/p36.webp", "paginas/p37.webp", "paginas/p38.webp", "paginas/p39.webp", "paginas/p40.webp", "paginas/p41.webp", "paginas/p42.webp", "paginas/p43.webp", "paginas/p44.webp", "paginas/p45.webp", "paginas/p46.webp", "paginas/p47.webp", "paginas/p48.webp", "paginas/p49.webp", "paginas/p50.webp"];
const nuevo = f => new Request(f, {cache: 'no-cache'});
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll([...BASE, ...HOJAS].map(nuevo))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('coro-icu-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  const pesado = /\/(paginas|audio|partituras)\//.test(u.pathname);
  const red = () => fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, {cache: 'no-cache'})).then(r => {
    if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia)).catch(() => {})); }
    return r;
  });
  const guardado = () => caches.open(CAJA).then(c => c.match(e.request, {ignoreSearch: true}));
  e.respondWith(pesado ? guardado().then(r => r || red()) : red().catch(() => guardado().then(r => r || Response.error())));
});
