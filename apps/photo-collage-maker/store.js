// Keeps the photos in this browser (IndexedDB), so a closed tab does not lose the work. Works in memory only when the browser refuses.
const NAME = 'sb-open-photo-collage-maker', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base = null;
async function db() { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('files', { keyPath: 'id' }); r.result.createObjectStore('photos', { keyPath: 'id' }); }; base = await ask(r); } return base; }
const run = async (stores, job) => { const tx = (await db()).transaction(stores, 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(...stores.map(s => tx.objectStore(s))); await end; };
/** Settings of all photos, and their small previews. The files themselves are read only when needed. */
export async function readPhotos() { try { return await ask((await db()).transaction('photos').objectStore('photos').getAll()); } catch { return []; } }
export async function readFile(id) { try { return (await ask((await db()).transaction('files').objectStore('files').get(id)))?.blob ?? null; } catch { return null; } }
/** Both return false when the browser could not save. */
export async function saveFile(id, blob) { try { await run(['files'], f => f.put({ id, blob })); return true; } catch { return false; } }
export async function savePhotos(list) { try { await run(['photos'], s => { for (const p of list) s.put(p); }); return true; } catch { return false; } }
export async function dropPhotos(ids) { try { await run(['files', 'photos'], (f, s) => { for (const id of ids) { f.delete(id); s.delete(id); } }); } catch { /* nothing was saved */ } }
