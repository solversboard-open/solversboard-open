// Offline cache: everything in this folder is saved on first load.
const CACHE = 'sb-open-report-writer-v0.2.0';
const FILES = ['./', 'index.html', 'app.js', 'bring.js', 'bytes.js', 'cite-list.js', 'cite-parts.js', 'cite-read.js', 'cite-style.js', 'desk.js', 'docs.js', 'edit.js', 'font.js', 'logic.js', 'pages.js', 'paper.js', 'records.js', 'sheets.js', 'starters.js', 'type.js', 'word.js', 'words.js', 'xml.js', 'zip.js', 'vendor/sans-fonts.js', 'vendor/serif-fonts.js', 'peek.js', 'open.css', 'manifest.webmanifest'];
const LOGO = '/icons/solversboard-wordmark.webp'; // shared with the website, so it may be missing if this folder is hosted elsewhere
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); await c.add(LOGO).catch(() => {}); }));
  self.skipWaiting();
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith('sb-open-report-writer-')).map(k => caches.delete(k))))); self.clients.claim(); });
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
