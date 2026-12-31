// El editor se mudó a /editor-partituras/. Este archivo solo retira lo que la versión anterior guardó para usarse sin internet; no toca los cambios del director.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('editor-coro-')).map(k=>caches.delete(k)))).then(()=>self.registration.unregister())));
