// Pictures in questions and pictures of marked sheets, kept in this browser (IndexedDB). They stay in memory only when the browser refuses.
const NAME = 'sb-open-exam-maker', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let base = null;
const memory = new Map(), db = async () => { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => r.result.createObjectStore('pictures', { keyPath: 'id' }); base = await ask(r); } return base; };
const write = async job => { const tx = (await db()).transaction('pictures', 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(tx.objectStore('pictures')); await end; };
/** Returns false when it could not be saved. data: a picture as text, or { blob, spots, w, h } for a marked sheet. */
export async function savePicture(id, data) { const plain = typeof data === 'string'; if (plain) memory.set(id, data); try { await write(s => s.put({ id, data, at: Date.now() })); return true; } catch { if (!plain) memory.set(id, data); return false; } }
export async function readPicture(id) { if (memory.has(id)) return memory.get(id); try { const p = await ask((await db()).transaction('pictures').objectStore('pictures').get(id)); if (!p) return null; if (typeof p.data === 'string') memory.set(id, p.data); return p.data; } catch { return null; } }
/** Forgets pictures that nothing uses any more. New ones are left alone: a question may still be open in another tab. */
export async function tidyPictures(used) { try { const old = Date.now() - 2 * 86400000, all = await ask((await db()).transaction('pictures').objectStore('pictures').getAllKeys()), maybe = all.filter(id => !used.has(id)); for (const id of maybe) { const p = await ask((await db()).transaction('pictures').objectStore('pictures').get(id)); if (p && p.at < old) await write(s => s.delete(id)); } } catch { /* nothing to tidy */ } }
