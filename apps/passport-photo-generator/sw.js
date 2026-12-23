// Offline cache: everything in this folder is cached on first load.
const CACHE = 'sb-open-passport-photo-generator-v0.1.2';
const FILES = ['./', 'index.html', 'app.js', 'logic.js', 'open.css', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sb-open-passport-photo-generator-')).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request).then(r => r || fetch(e.request))); });
