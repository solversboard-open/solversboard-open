// Keeps songs, programmes, looks and pictures in the browser (IndexedDB), each on its own, so thousands of songs fit and two open tabs don't undo each other.
const NAME = 'sb-open-song-presenter', memory = new Map(), channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(NAME) : null; let db = null;
const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), change = async (name, job) => { if (!db) throw new Error('not kept'); const x = db.transaction(name, 'readwrite'), end = new Promise((ok, no) => { x.oncomplete = ok; x.onabort = x.onerror = () => no(x.error ?? new Error('not saved')); }); job(x.objectStore(name)); await end; };
/** All records. onOther runs when another tab saved something. Throws when this browser keeps nothing. */
export async function load(onOther) { if (channel) channel.onmessage = () => onOther(); const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('records', { keyPath: 'id' }); r.result.createObjectStore('pictures', { keyPath: 'id' }); }; db = await wait(r); db.onversionchange = () => db.close(); return again(); }
export const again = () => wait(db.transaction('records').objectStore('records').getAll());
/** Saves and removes records, all or nothing. */
export async function save(put, drop = []) { await change('records', s => { for (const r of put) s.put(r); for (const id of drop) s.delete(id); }); channel?.postMessage(1); }
/** Pictures are Blobs. Returns false when it stays in memory only. */
export async function savePicture(id, data) { memory.set(id, data); try { await change('pictures', s => s.put({ id, data, at: Date.now() })); return true; } catch { return false; } }
export async function readPicture(id) { if (memory.has(id)) return memory.get(id); try { return (await wait(db.transaction('pictures').objectStore('pictures').get(id)))?.data ?? null; } catch { return null; } }
/** Forgets pictures no programme uses any more. New ones are left alone: a programme may still be open in another tab. */
export async function tidyPictures(used) { try { const old = Date.now() - 2 * 86400000, gone = [], s = db.transaction('pictures').objectStore('pictures').openCursor(); await new Promise((ok, no) => { s.onerror = no; s.onsuccess = () => { const c = s.result; if (!c) { ok(); return; } if (!used.has(c.value.id) && c.value.at < old) gone.push(c.value.id); c.continue(); }; }); if (gone.length) await change('pictures', x => { for (const id of gone) x.delete(id); }); } catch { /* nothing to tidy */ } }
