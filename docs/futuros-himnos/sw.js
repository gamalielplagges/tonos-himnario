// La app se mudó a biblioteca-coral: este archivo retira el guardado sin internet de la dirección antigua y lleva las páginas abiertas a la nueva.
// No borra cajas: la app nueva retira las que ya no sirven, porque está en el mismo dominio.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  await self.clients.claim();
  for (const c of await self.clients.matchAll({type: 'window'})) if (c.url.startsWith(self.registration.scope)) c.navigate('https://gamalielplagges.github.io/biblioteca-coral/').catch(() => {});
  await self.registration.unregister();
})()));
