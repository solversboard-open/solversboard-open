// Keeps the photos and what was done to them in this browser (IndexedDB), so a closed tab does not lose the work. Works in memory only when the browser refuses.
const NAME = 'sb-open-photo-editor', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base = null;
async function db() { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('files', { keyPath: 'id' }); r.result.createObjectStore('photos', { keyPath: 'id' }); }; base = await ask(r); } return base; }
const run = async (stores, job) => { const tx = (await db()).transaction(stores, 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(...stores.map(s => tx.objectStore(s))); await end; };
export async function readPhotos() { try { return await ask((await db()).transaction('photos').objectStore('photos').getAll()); } catch { return []; } }
export async function readFile(id) { try { return (await ask((await db()).transaction('files').objectStore('files').get(id)))?.blob ?? null; } catch { return null; } }
export async function fileIds() { try { return await ask((await db()).transaction('files').objectStore('files').getAllKeys()); } catch { return []; } }
/** These return false when the browser could not save. */
export async function saveFile(id, blob) { try { await run(['files'], f => f.put({ id, blob })); return true; } catch { return false; } }
export async function savePhoto(p) { try { await run(['photos'], s => s.put(p)); return true; } catch { return false; } }
export async function drop(photos, files) { try { await run(['photos', 'files'], (s, f) => { for (const id of photos) s.delete(id); for (const id of files) f.delete(id); }); return true; } catch { return false; } }
