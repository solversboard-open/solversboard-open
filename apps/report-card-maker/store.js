// Logos, signatures and photos, kept in this browser (IndexedDB). They stay in memory only when the browser refuses.
const NAME = 'sb-open-report-card-maker', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base = null;
const memory = new Map(), db = async () => { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' }); base = await ask(r); } return base; };
const write = async job => { const tx = (await db()).transaction('pictures', 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(tx.objectStore('pictures')); await end; };
/** Returns false when it could not be saved. */
export async function savePicture(id, data) { memory.set(id, data); try { await write(s => s.put({ id, data, at: Date.now() })); return true; } catch { return false; } }
export async function readPicture(id) { if (!memory.has(id)) { try { const p = await ask((await db()).transaction('pictures').objectStore('pictures').get(id)); if (!p) return null; memory.set(id, p.data); } catch { return null; } } return memory.get(id); }
/** Forgets pictures no class uses any more. New ones are left alone: a class may still be open in another tab. */
export async function tidyPictures(used) { try { const old = Date.now() - 2 * 86400000, all = await ask((await db()).transaction('pictures').objectStore('pictures').getAll()), gone = all.filter(p => !used.has(p.id) && p.at < old); if (gone.length) await write(s => { for (const p of gone) s.delete(p.id); }); } catch { /* nothing to tidy */ } }
