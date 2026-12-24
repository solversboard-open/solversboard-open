// Keeps the records in the browser (IndexedDB), each on its own, so years of sales fit and two open tabs don't undo each other.
let db = null; const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('sb-open-sales-register') : null;
const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** All records. onOther runs when another tab saved something. Throws when this browser keeps nothing. */
export async function load(onOther) { if (channel) channel.onmessage = () => onOther(); const r = indexedDB.open('sb-open-sales-register', 1); r.onupgradeneeded = () => r.result.createObjectStore('records', { keyPath: 'id' }); db = await wait(r); db.onversionchange = () => db.close(); return again(); }
export const again = () => wait(db.transaction('records').objectStore('records').getAll());
/** Saves and removes records, all or nothing. */
export async function save(put, drop = []) { if (!db) throw new Error('not kept'); const x = db.transaction('records', 'readwrite'), s = x.objectStore('records'); for (const r of put) s.put(r); for (const id of drop) s.delete(id); await new Promise((ok, no) => { x.oncomplete = ok; x.onabort = x.onerror = () => no(x.error ?? new Error('not saved')); }); channel?.postMessage(1); }
