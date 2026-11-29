// Offline cache for Starpad (written by publish.sh). Version 4725f5fb6479.
const CACHE = 'starpad-4725f5fb6479';
const FILES = [
  './',
  './0883659a52d21935c5c9.wasm',
  './658820f72b4617efb380.wasm',
  './engine-worker.js',
  './icon-192.png',
  './icon-512.png',
  './index.html',
  './manifest.json',
  './starbattle.wasm',
  './starpad.js',
  './starpad.js.LICENSE.txt'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
