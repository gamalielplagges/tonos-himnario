// Guarda la app para abrirla sin internet. Lo escrito se pide siempre a la red primero, para que un cambio se vea de inmediato.
// Las páginas, dibujos y PDF se muestran desde lo guardado y se ponen al día por detrás.
const CAJA = 'material-biblico-v1';
const ARCHIVOS = ["./", "../apps-icu.js", "app.css", "app.js", "paginas.js", "juegos.js", "textos.js", "biblia.js", "manifest.webmanifest", "icono-192.png", "es.json", "pt.json", "mujeres_es.json", "mujeres_pt.json", "presentacion.json", "fuentes/alegreya-latin-400-italic.woff2", "fuentes/alegreya-latin-500-normal.woff2", "fuentes/alegreya-latin-800-normal.woff2", "fuentes/alegreya-sans-latin-400-normal.woff2", "fuentes/alegreya-sans-latin-500-normal.woff2", "fuentes/alegreya-sans-latin-700-normal.woff2", "fuentes/alegreya-sans-latin-800-normal.woff2", "fuentes/noto-serif-latin-400-normal.woff2", "img/bandera-ar.svg", "img/bandera-br.svg", "img/bandera-cl.svg", "img/contra-e.jpg", "img/contra-m.jpg", "img/fondo-c.jpg", "img/fondo-k.jpg", "img/fondo-m.jpg", "img/grano.png", "img/logo-claro.png", "img/logo.svg", "img/tapa-e-es.jpg", "img/tapa-e-pt.jpg", "img/tapa-k.jpg", "img/tapa-m-es.jpg", "img/tapa-m-pt.jpg"];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('material-biblico-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const red = fetch(e.request, e.request.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then(r => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(e.request, copia))); } return r; });
  const guardado = () => caches.match(e.request, { ignoreSearch: true });
  if (/\/(libros|hojas|laminas|pdf)\//.test(u.pathname) && !u.pathname.endsWith('.json')) { e.waitUntil(red.catch(() => {})); e.respondWith(guardado().then(r => r || red)); }
  else e.respondWith(red.catch(() => guardado().then(r => r || Response.error())));
});
