// Keeps the whole app on the phone. Change VERSION whenever any file changes.
const VERSION = 'climb-2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff2', 'vendor/three.module.min.js',
  'js/app.js', 'js/config.js', 'js/daily.js', 'js/html.js', 'js/rules.js', 'js/scene.js', 'js/store.js', 'js/timer.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('climb-') && k !== VERSION).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('message', e => { if (e.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
