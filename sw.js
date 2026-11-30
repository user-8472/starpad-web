// Offline cache for Starpad (written by publish.sh). Version f49c89175b5d.
const CACHE = 'starpad-f49c89175b5d';
const FILES = [
  './',
  './658820f72b4617efb380.wasm',
  './a598ec37920722b1a1d2.wasm',
  './engine-worker.js',
  './icon-192.png',
  './icon-512.png',
  './index.html',
  './manifest.json',
  './starbattle.wasm',
  './starpad.js',
  './starpad.js.LICENSE.txt'
];
// cache: 'reload' so a new version never mixes in files from the browser's HTTP cache
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
