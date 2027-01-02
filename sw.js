// Offline cache for Starpad (written by publish.sh). Version 5a6ff1c230cb.
const CACHE = 'starpad-5a6ff1c230cb';
const FILES = [
  './',
  './658820f72b4617efb380.wasm',
  './cc25a3e16d30f8da8540.wasm',
  './engine-worker.js',
  './icon-192.png',
  './icon-512.png',
  './index.html',
  './manifest.json',
  './starbattle.wasm',
  './starpad.js',
  './starpad.js.LICENSE.txt',
  './whats_new.json'
];
// cache: 'reload' so a new version never mixes in files from the browser's HTTP cache
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
// only Starpad's own caches (every version has named them starpad-...): the browser shares cache
// storage between everything on this host. The shared picture's cache (below) outlives versions.
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('starpad-') && k !== CACHE && k !== SHARE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Share target (manifest.json share_target): "Share -> Starpad" posts the picture here. Keep it
// for the page and open ./?share=1, where index.html takes it and the app opens Import.
const SHARE = 'starpad-share';
async function takeShare(request) {
  try {
    const f = (await request.formData()).get('picture');
    const c = await caches.open(SHARE);
    if (f && typeof f !== 'string') await c.put('./shared-file', new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream' } }));
  } catch (err) { console.error('share:', err); }
  return Response.redirect('./?share=1', 303);
}
self.addEventListener('fetch', e => {
  if (e.request.method === 'POST' && new URL(e.request.url).pathname.endsWith('/share-target')) { e.respondWith(takeShare(e.request)); return; }
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
