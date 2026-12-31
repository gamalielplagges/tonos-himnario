// La app se mudó a biblioteca-coral: este archivo solo retira el guardado sin internet de la dirección antigua.
// No borra cajas: la app nueva retira las que ya no sirven, porque está en el mismo dominio.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
