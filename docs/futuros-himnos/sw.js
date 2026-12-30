// La app se mudó a coro-icu: este archivo solo retira el guardado sin internet de la dirección antigua.
// No borra cajas: la app nueva usa las mismas, porque está en el mismo dominio.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
