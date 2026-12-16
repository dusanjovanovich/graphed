// graphed's service worker: makes the app work offline. Generated into
// dist/sw.js by build/pwa-plugin.ts, which fills in the version and the
// files to precache. Everything the app needs is static and same-origin,
// so a precache with a cache-first lookup is all it takes. Pictures only the
// landing page shows are cached the first time they load instead.
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const ON_USE = new Set(__ON_USE__)
const CACHE = `graphed-${VERSION}`
const isAppRoute = __IS_APP_ROUTE__

self.addEventListener('install', (event) => {
  // a new version waits until the page asks for it (see src/pwa)
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('graphed-') && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  // the app is one page with client-side routes: a navigation to a route
  // gets the precached '/' (not '/index.html', which hosts may redirect to
  // '/', and a redirected response can't answer a navigation); one to a
  // file (robots.txt, security.txt) gets the file
  const route = request.mode === 'navigate' && isAppRoute(new URL(request.url).pathname)
  const lookup = route ? '/' : request
  const keep = ON_USE.has(new URL(request.url).pathname)
  event.respondWith(
    // ignoreVary: module scripts carry an Origin header the precache requests lacked
    caches.match(lookup, { cacheName: CACHE, ignoreVary: true }).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          if (keep && response.ok) {
            const copy = response.clone()
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)))
          }
          return response
        }),
    ),
  )
})
