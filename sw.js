// Offline copy of the whole game. Raise VERSION with every change to the files below.
const PREFIX = 'eight-cells-', VERSION = PREFIX + '1';
const FILES = ['./', 'index.html', 'core.js', 'manifest.webmanifest', 'fonts/pangolin.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'];

addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));

// The cache storage is shared by every site on this domain, so only this game's old copies go.
addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))).then(() => clients.claim())));

addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return;
  e.respondWith(caches.open(VERSION).then(async c =>
    await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./')) || fetch(e.request)));
});
