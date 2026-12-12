// Remplace le service worker de l'ancienne application : il vide ses caches, se retire et recharge les onglets,
// qui tombent alors sur la redirection. Les caches de libelcheck-pwa (même domaine) ne sont pas touchés.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.includes(self.registration.scope)) await caches.delete(k)
  await self.registration.unregister()
  for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url)
})()))
