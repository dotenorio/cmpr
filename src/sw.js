const cacheName = 'cmpr-pwa-1.3.0'
const filesToCache = [
  './',
  './index.html',
  './script.js',
  './cost.js',
  './style.css',
  './favicon/android-chrome-192x192.png',
  './favicon/android-chrome-512x512.png',
  './favicon/apple-touch-icon.png',
  './favicon/favicon-16x16.png',
  './favicon/favicon-32x32.png',
  './site.webmanifest'
]

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(cacheName).then(cache => {
      return cache.addAll(filesToCache)
    })
  )
})

self.addEventListener('message', function (event) {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', e => {
  e.respondWith(
    // Links carry the meeting in the query string (?media=...): serve the
    // cached page for them too, so shared links open offline.
    caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }).then(response => {
      return response || fetch(e.request)
    })
  )
})
