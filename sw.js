/* Dreidel Dash service worker - cache-first so single and same-screen play work offline. Bump CACHE on every release. */
'use strict';
const CACHE = 'dreidel-dash-v1';
const ASSETS = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/config.js', 'js/game.js', 'js/art.js', 'js/audio.js', 'js/net.js', 'js/main.js', 'js/supabase.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; })));
});
