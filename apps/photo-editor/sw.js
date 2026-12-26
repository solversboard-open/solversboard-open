// Offline cache: everything in this folder is saved on first load.
const CACHE = 'sb-open-photo-editor-v1.0.0';
const FILES = ['./', 'index.html', 'background/', 'clean/', 'resize/', 'app.js', 'background/app.js', 'background/cut.js', 'background/engine.js', 'background/index.html', 'background/logic.js', 'clean/app.js', 'clean/hide.js', 'clean/index.html', 'clean/meta.js', 'clean/words.js', 'colors.js', 'diff.js', 'empty.js', 'example.js', 'exif.js', 'heal.js', 'logic.js', 'manifest.webmanifest', 'open.css', 'paint.js', 'resize/app.js', 'resize/index.html', 'resize/logic.js', 'store.js', 'tone.js', 'tools.js', 'words.js', 'zip.js'];
const LOGO = '/icons/solversboard-wordmark.webp'; // shared with the website, so it may be missing if this folder is hosted elsewhere
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await c.add(LOGO).catch(() => {}); }));
  self.skipWaiting();
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sb-open-photo-editor-')).map(k => caches.delete(k))))); self.clients.claim(); });
// Online: always the latest version. Offline, or if the network takes over 3 seconds: the saved copy.
// Only this app's own cache is read; other caches on the site can hold older copies.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const key = url.origin + url.pathname;
  e.respondWith(caches.open(CACHE).then(async c => {
    const saved = await c.match(key);
    if (saved && url.pathname.includes('/vendor/')) return saved; // large libraries only change with a new version
    const live = fetch(e.request).then(r => { if (r.ok) c.put(key, r.clone()).catch(() => {}); return r; });
    if (!saved) return live;
    const slow = new Promise(done => setTimeout(done, 3000, saved));
    return Promise.race([live, slow]).then(r => (r.ok ? r : saved), () => saved);
  }));
});
