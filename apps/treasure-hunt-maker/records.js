// Keeps an app's records and pictures in the browser (IndexedDB), each on its own, so many thousands fit and two open tabs don't undo each other.
// Shared: edit only packages/keep/records.js. (customer-order-book and song-presenter have older copies of their own.)
const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export class Records {
  /** name: the database, such as sb-open-my-app. clean(record) returns a checked record or null. changed runs when another tab saved something. */
  constructor(name, clean, changed) { this.name = name; this.clean = clean; this.map = new Map(); this.memory = new Map(); this.db = null; this.failed = ''; this.channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(name) : null; if (this.channel) this.channel.onmessage = async () => { await this.read(); changed(); }; }
  /** Opens the database and reads everything. When this browser keeps nothing, `failed` is 'noKeep' and all stays in memory. */
  async open() {
    try { const r = indexedDB.open(this.name, 1); r.onupgradeneeded = () => { r.result.createObjectStore('records', { keyPath: 'id' }); r.result.createObjectStore('pictures', { keyPath: 'id' }); }; this.db = await wait(r); this.db.onversionchange = () => this.db.close(); await this.read(); }
    catch (e) { console.warn(e?.message); this.failed = 'noKeep'; } return this;
  }
  async read() { if (!this.db) return; const l = await wait(this.db.transaction('records').objectStore('records').getAll()); this.map = new Map(l.map(this.clean).filter(Boolean).map(r => [r.id, r])); }
  get(id) { return this.map.get(id); }
  of(type) { return [...this.map.values()].filter(r => r.type === type); }
  async write(store, job) { if (!this.db) throw new Error('not kept'); const x = this.db.transaction(store, 'readwrite'), end = new Promise((ok, no) => { x.oncomplete = ok; x.onabort = x.onerror = () => no(x.error ?? new Error('not saved')); }); job(x.objectStore(store)); await end; }
  /** Saves and removes records, all or nothing. Returns what is needed to put everything back: pass it to undo. */
  async change(put, drop = [], { stamp = true } = {}) {
    const was = { put: [], drop: [] }, now = Date.now(); for (const id of drop) if (this.map.has(id)) was.put.push(this.map.get(id));
    for (const r of put) { const old = this.map.get(r.id); if (old) was.put.push(old); else was.drop.push(r.id); if (stamp) r.changed = Math.max(now, (old?.changed ?? 0) + 1); this.map.set(r.id, r); } for (const id of drop) this.map.delete(id);
    try { await this.write('records', s => { for (const r of put) s.put(r); for (const id of drop) s.delete(id); }); this.failed = ''; this.channel?.postMessage(1); } catch (e) { console.warn(e?.message); this.failed = this.db ? 'noRoom' : 'noKeep'; } return was;
  }
  undo(was) { return this.change(was.put.map(r => structuredClone(r)), was.drop); }
  /** Records from a backup; the newest version of each wins. Returns how many were added or updated. */
  async merge(list) { const put = list.map(this.clean).filter(r => r && (r.changed ?? 0) >= (this.map.get(r.id)?.changed ?? -1) && JSON.stringify(r) !== JSON.stringify(this.map.get(r.id) ?? null)); await this.change(put, [], { stamp: false }); return put.length; }
  /** Pictures are Blobs. Returns false when it stays in memory only. */
  async savePicture(id, data) { this.memory.set(id, data); try { await this.write('pictures', s => s.put({ id, data, at: Date.now() })); return true; } catch { return false; } }
  async picture(id) { if (this.memory.has(id)) return this.memory.get(id); try { return (await wait(this.db.transaction('pictures').objectStore('pictures').get(id)))?.data ?? null; } catch { return null; } }
  /** Forgets pictures nothing uses any more. New ones are left alone: a form may still be open in another tab. */
  async tidyPictures(used) { try { const old = Date.now() - 2 * 86400000, gone = [], s = this.db.transaction('pictures').objectStore('pictures').openCursor(); await new Promise((ok, no) => { s.onerror = no; s.onsuccess = () => { const c = s.result; if (!c) { ok(); return; } if (!used.has(c.value.id) && c.value.at < old) gone.push(c.value.id); c.continue(); }; }); if (gone.length) await this.write('pictures', x => { for (const id of gone) x.delete(id); }); } catch { /* nothing to tidy */ } }
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
