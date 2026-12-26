// The bar with the tools of an app that has several pages: takes what is open along to the next tool. Shared: edit only packages/page/tools.js.
// The links themselves are written into each page by npm run sync-ui, from "tools" in app.json.
const SOON = 5 * 60000, ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** Opens the small store in which files travel, does one thing, and closes it. */
async function store(name, way, todo) { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); const db = await ask(r); try { return await ask(todo(db.transaction('files', way).objectStore('files'))); } finally { db.close(); } }

/**
 * app: the app's folder name. give(to): the files that go along to the tool `to` (its folder, '' for the first page), or nothing; may take a moment. false: stays here (give has said why).
 * take(files, from): opens files that came along from the tool `from`. here(hash): shows another part of this same page; returns nothing.
 */
export function tools({ app, give = null, take = null, here = null }) {
  const bar = document.querySelector('.sb-tools'), name = `sb-open-${app}-carry`, inside = location.hash === '#example', here_ = bar?.querySelector('a[href^="../"]') ? location.pathname.replace(/\/(index\.html)?$/, '').split('/').pop() : ''; if (!bar) return Promise.resolve(false);
  const folder = a => /([\w-]+)\/index\.html/.exec(a?.getAttribute('href'))?.[1] ?? '', mine = a => new URL(a.href).pathname === location.pathname.replace(/\/$/, '/index.html');
  bar.addEventListener('click', async e => {
    const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (mine(a)) { e.preventDefault(); const h = new URL(a.href).hash; if (here && !a.hasAttribute('aria-current')) here(h); return; }
    if (inside) { e.preventDefault(); location.href = a.href.split('#')[0] + '#example'; return; }
    if (!give) return; e.preventDefault(); bar.ariaBusy = 'true';
    try { const got = await give(folder(a)); if (got === false) { bar.ariaBusy = 'false'; return; } const l = [...(got ?? [])].filter(Boolean); if (l.length) await store(name, 'readwrite', s => s.put({ at: Date.now(), from: here_, files: l }, 'now')); } catch (x) { console.warn(x?.message); /* goes on without the file */ }
    location.href = a.href;
  });
  addEventListener('pageshow', () => { bar.ariaBusy = 'false'; }); if (inside) return Promise.resolve(false);
  return (async () => { try { if (indexedDB.databases && !(await indexedDB.databases()).some(d => d.name === name)) return false; const x = await store(name, 'readonly', s => s.get('now')); if (!x) return false; await store(name, 'readwrite', s => s.delete('now')); if (!take || Date.now() - x.at > SOON) return false; await take(x.files, x.from); return true; } catch (x) { console.warn(x?.message); return false; } })();
}
/** Marks the part of this page that is shown: '' or '#word'. */
export function mark(hash) { for (const a of document.querySelectorAll('.sb-tools a')) if (new URL(a.href).pathname === location.pathname.replace(/\/$/, '/index.html')) { if (new URL(a.href).hash === hash) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); } }
