// Offline cache: everything in this folder is saved on first load.
const CACHE = 'sb-open-pdf-toolkit-v1.0.0';
const FILES = ['./', 'index.html', 'fill/', 'scan/', 'app.js', 'bytes.js', 'empty.js', 'example-form.js', 'example.js', 'fill/app.js', 'fill/index.html', 'fill/ink.js', 'fill/logic.js', 'fill/overlay.js', 'fill/sign.js', 'fill/stamp.js', 'fill/words.js', 'font.js', 'logic.js', 'manifest.webmanifest', 'open.css', 'paper.js', 'scan/app.js', 'scan/camera.js', 'scan/find.js', 'scan/flatten.js', 'scan/index.html', 'scan/logic.js', 'scan/store.js', 'scan/words.js', 'shrink.js', 'tools.js', 'vendor/noto-sans.js', 'vendor/pdf-lib.min.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js', 'words.js', 'zip.js'];
const LOGO = '/icons/solversboard-wordmark.webp'; // shared with the website, so it may be missing if this folder is hosted elsewhere
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await c.add(LOGO).catch(() => {}); }));
  self.skipWaiting();
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sb-open-pdf-toolkit-')).map(k => caches.delete(k))))); self.clients.claim(); });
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
