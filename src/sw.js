const cacheName = 'cmpr-pwa-1.3.1'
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
      // cache: 'reload' skips the browser's HTTP cache (GitHub Pages keeps
      // files for 10 minutes), so a new version never stores old files.
      return cache.addAll(filesToCache.map(url => new Request(url, { cache: 'reload' })))
    })
  )
})

// Removes the caches of earlier versions: they would otherwise keep
// answering requests with old files.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== cacheName).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', function (event) {
  if (event.data.action === 'skipWaiting') {
    self.skipWaiting()
  }
})

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.open(cacheName)
      // Links carry the meeting in the query string (?media=...): serve the
      // cached page for them too, so shared links open offline.
      .then(cache => cache.match(e.request, { ignoreSearch: e.request.mode === 'navigate' }))
      .then(response => response || fetch(e.request))
  )
})
