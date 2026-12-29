// La app anterior se retira sola: Futuros himnos vive ahora en ../coro/?futuros
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('futuros-himnos-')) await caches.delete(k);
  await self.registration.unregister();
})()));
