// Keeps the opened files, a running recording and the edit list in this browser (IndexedDB), so that a closed page loses nothing. Only one page at a time saves.
const NAME = 'sb-open-audio-cutter', ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); let base = null, mine = null;
async function db() { if (!base) { const r = indexedDB.open(NAME, 1); r.onupgradeneeded = () => { r.result.createObjectStore('files', { keyPath: 'id' }); r.result.createObjectStore('work', { keyPath: 'id' }); r.result.createObjectStore('pieces', { autoIncrement: true }); }; base = await ask(r); } return base; }
async function write(kind, job) { if (!await first()) return false; try { const tx = (await db()).transaction(kind, 'readwrite'), end = new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); }); job(tx.objectStore(kind)); await end; return true; } catch (e) { console.warn('not kept:', e?.name); return false; } }
const all = async kind => { try { return await first() ? await ask((await db()).transaction(kind).objectStore(kind).getAll()) : []; } catch { return []; } };
/** Is this the page that saves? A second open page works too, but keeps nothing. */
export const first = () => (mine ??= navigator.locks ? new Promise(ok => { navigator.locks.request(NAME, { ifAvailable: true }, lock => { ok(!!lock); return lock ? new Promise(() => {}) : null; }).catch(() => ok(true)); }) : Promise.resolve(true));
export const putFile = (id, name, blob) => write('files', s => s.put({ id, name, blob }));
export const putWork = w => write('work', s => s.put({ ...w, id: 'now' }));
export const readFiles = () => all('files');
export const readWork = async () => (await all('work'))[0] ?? null;
export const keepOnly = async ids => { const old = (await all('files')).map(f => f.id).filter(id => !ids.has(id)); if (old.length) await write('files', s => { for (const id of old) s.delete(id); }); };
export const putPiece = blob => write('pieces', s => s.add(blob));
export const readPieces = () => all('pieces');
export const dropPieces = () => write('pieces', s => s.clear());
