const CACHE = 'tempest-encounters-v1';
const ASSETS = ['/', '/index.html', '/styles.css', '/src/ui/app.js', '/data/rules-pack.json', '/data/content-pack.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('fetch', (event) => {
  event.respondWith(caches.match(event.request).then((res) => res || fetch(event.request)));
});
