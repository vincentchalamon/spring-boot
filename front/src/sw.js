/*
 * Garde l'application sur l'appareil pour l'ouvrir hors-ligne. Pas les données : les favoris sont dans IndexedDB.
 * `VERSION` et `FILES` sont ajoutés au build (vite.config.ts). Une nouvelle version attend la fermeture
 * de tous les onglets : jamais de rechargement au milieu d'une recette.
 */
self.addEventListener('install', (event) => {
  const requests = FILES.map((url) => new Request(url, { cache: 'reload' }))
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(requests)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((versions) =>
        Promise.all(versions.filter((name) => name !== VERSION).map((name) => caches.delete(name))),
      ),
  )
})

self.addEventListener('fetch', (event) => {
  const { method, mode, url } = event.request
  // Toutes les pages sont le même document : le routeur fait le reste.
  const path = mode === 'navigate' ? '/' : new URL(url).pathname
  if (method !== 'GET' || new URL(url).origin !== location.origin || !FILES.includes(path)) return
  event.respondWith(
    caches
      .open(VERSION)
      .then((cache) => cache.match(path))
      .then((cached) => cached ?? fetch(event.request)),
  )
})
