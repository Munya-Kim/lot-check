// Offline cache for the app shell + scanner library. VIN decoding (NHTSA) always goes to the network.
const CACHE = 'lotcheck-v12';
const SHELL = ['./', 'index.html', 'app.js', 'manifest.json', 'icon.svg',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = e.request.url;
  if (e.request.method !== 'GET' || url.includes('vpic.nhtsa.dot.gov') || url.includes('api.apify.com')) return;
  // network first, fall back to cache (so updates arrive, but it still opens with no signal)
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
