// Guarda la app para abrirla sin internet. El contenido se guarda como viene: cifrado.
// Los nombres de c/ cambian cuando cambia el archivo, así que lo guardado siempre sirve; app.js borra lo que sobra.
const CAJA = 'coro-icu-app-2', CONTENIDO = 'coro-contenido';
const BASE = ["./", "app.css", "app.js", "manifest.webmanifest", "icono-192.png", "c/llave.json", "c/indice", "fuentes/alegreya-latin-400-italic.woff2", "fuentes/alegreya-latin-800-normal.woff2", "fuentes/alegreya-sans-latin-400-normal.woff2", "fuentes/alegreya-sans-latin-500-normal.woff2", "fuentes/alegreya-sans-latin-700-normal.woff2", "fuentes/alegreya-sans-latin-800-normal.woff2", "img/grano.png", "img/logo.svg"];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(BASE.map(f => new Request(f, {cache: 'no-cache'})))).then(() => self.skipWaiting())));
// también borra las cajas de la versión sin contraseña
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('coro-icu-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope).pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(base)) return;
  const contenido = /^c\/[0-9a-f]{32}$/.test(u.pathname.slice(base.length));
  const clave = e.request.mode === 'navigate' ? self.registration.scope : u.origin + u.pathname;
  const red = caja => fetch(e.request.mode === 'navigate' || contenido ? e.request : new Request(e.request, {cache: 'no-cache'})).then(r => {
    if (r.status === 200) { const copia = r.clone(); e.waitUntil(caches.open(caja).then(c => c.put(clave, copia)).catch(() => {})); }
    return r;
  });
  const guardado = caja => caches.open(caja).then(c => c.match(clave));
  e.respondWith(contenido ? guardado(CONTENIDO).then(r => r || red(CONTENIDO)) : red(CAJA).catch(() => guardado(CAJA).then(r => r || Response.error())));
});
