// Keeps the pages in this browser (IndexedDB), so a closed tab does not lose a scan. Works in memory only when the browser refuses.
const NAME = 'sb-open-document-scanner', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base = null;
async function db() { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pages', { keyPath: 'id' }); base = await ask(r); } return base; }
const run = async (mode, job) => { const tx = (await db()).transaction('pages', mode), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }), out = job(tx.objectStore('pages')); await end; return out; };
export async function readPages() { try { return (await ask((await db()).transaction('pages').objectStore('pages').getAll())).sort((a, b) => a.order - b.order); } catch { return []; } }
/** Returns false when the browser could not save. */
export async function savePages(list) { try { await run('readwrite', s => { for (const p of list) s.put(p); }); return true; } catch { return false; } }
export async function dropPages(ids) { try { await run('readwrite', s => { for (const id of ids) s.delete(id); }); } catch { /* nothing was saved */ } }
