// Records (records.js) that can be locked with a password. A random key encrypts every record and picture (AES-256-GCM);
// the password (PBKDF2-SHA-256) only encrypts that key, so it can be changed without writing everything anew. Never change the format.
// Shared: edit only packages/keep/safe.js.
import { Records } from './records.js';
const ROUNDS = 600000, wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keyFrom = async (password, salt, rounds) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, await crypto.subtle.importKey('raw', new TextEncoder().encode(password.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export const loadKey = bytes => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
/** The lock kept with the records: the key of everything, encrypted with the password. */
export async function makeLock(bytes, password, rounds = ROUNDS) { const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)); return { id: 'lock', type: 'lock', v: 1, rounds, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt, rounds), bytes))) }; }
/** The bytes of the key, or null when the password is wrong. */
export async function openLock(lock, password) { const rounds = Number(lock?.rounds); if (!(rounds >= 1000 && rounds <= 5e6)) return null; try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(lock.iv) }, await keyFrom(password, raw(lock.salt), rounds), raw(lock.data))); } catch { return null; } }
/** A record; place: the name it lies under, so that a day or a name can't be read from it. */
export async function sealRecord(r, key, place = r.id) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { id: place, sealed: 1, iv, data: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(place) }, key, new TextEncoder().encode(JSON.stringify(r)))) }; }
export async function openRecord(s, key) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: s.iv, additionalData: new TextEncoder().encode(s.id) }, key, s.data))); }
/** A picture: 12 bytes, then the kind (one length byte) and the picture, encrypted. */
export async function sealBlob(blob, key) { const kind = new TextEncoder().encode(blob.type.slice(0, 200)), iv = crypto.getRandomValues(new Uint8Array(12)), body = new Uint8Array(await blob.arrayBuffer()), all = new Uint8Array(1 + kind.length + body.length); all[0] = kind.length; all.set(kind, 1); all.set(body, 1 + kind.length); return new Blob([iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, all)], { type: 'application/octet-stream' }); }
export async function openBlob(blob, key) { const b = new Uint8Array(await blob.arrayBuffer()), all = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12))), n = all[0]; return new Blob([all.subarray(1 + n)], { type: new TextDecoder().decode(all.subarray(1, 1 + n)) }); }

export class Safe extends Records {
  constructor(name, clean, changed) { super(name, clean, changed); this.lock = null; this.key = null; this.bytes = null; this.lost = 0; }
  async place(id) { const b = new TextEncoder().encode(id), all = new Uint8Array(this.bytes.length + b.length); all.set(this.bytes); all.set(b, this.bytes.length); return 'x' + b64(new Uint8Array(await crypto.subtle.digest('SHA-256', all))).slice(0, 32); }
  /** Locked: there is a password, and it has not been given yet. */
  get shut() { return !!this.lock && !this.key; }
  async read() {
    if (!this.db) return; const l = await wait(this.db.transaction('records').objectStore('records').getAll()), lock = l.find(r => r.id === 'lock') ?? null; if (!lock || lock.data !== this.lock?.data) { if (!lock || lock.keyId !== this.lock?.keyId) this.key = this.bytes = null; } this.lock = lock; if (this.shut) { this.map = new Map(); this.memory = new Map(); return; }
    this.lost = 0; const out = []; for (const r of l) { if (r.id === 'lock') continue; if (!r.sealed) { out.push(r); continue; } try { out.push(await openRecord(r, this.key)); } catch { this.lost++; } } this.map = new Map(out.map(this.clean).filter(Boolean).map(r => [r.id, r]));
  }
  async write(store, job) {
    if (this.shut) throw new Error('locked'); if (!this.key) return super.write(store, job); const put = [], drop = []; job({ put: r => put.push(r), delete: id => drop.push(id) }); const key = this.key, pics = store === 'pictures', ready = [], gone = []; for (const r of put) ready.push(pics ? { ...r, data: await sealBlob(r.data, key), sealed: 1 } : await sealRecord(r, key, await this.place(r.id))); for (const id of drop) gone.push(pics ? id : await this.place(id));
    return super.write(store, s => { for (const r of ready) s.put(r); for (const id of gone) s.delete(id); });
  }
  async picture(id) { if (this.memory.has(id)) return this.memory.get(id); try { const r = await wait(this.db.transaction('pictures').objectStore('pictures').get(id)); return !r ? null : r.sealed ? await openBlob(r.data, this.key) : r.data; } catch { return null; } }
  /** Opens with the password. false: wrong. */
  async unlock(password) { const b = await openLock(this.lock, password); if (!b) return false; this.bytes = b; this.key = await loadKey(b); await this.read(); this.finish().catch(e => console.warn(e?.message)); return true; }
  /** Forgets the key and everything that was read. */
  forget() { this.key = this.bytes = null; this.map = new Map(); this.memory = new Map(); }
  /** Sets a password, or a new one. */
  async protect(password) {
    if (this.shut || !this.db) throw new Error('locked'); const fresh = !this.key, bytes = this.bytes ?? crypto.getRandomValues(new Uint8Array(32)), key = this.key ?? await loadKey(bytes), lock = { ...await makeLock(bytes, password), keyId: this.lock?.keyId ?? b64(crypto.getRandomValues(new Uint8Array(9))) }, list = [], old = fresh ? [...this.map.values()] : []; this.bytes = bytes; for (const r of old) list.push(await sealRecord(r, key, await this.place(r.id)));
    await super.write('records', s => { s.put(lock); for (const r of list) s.put(r); for (const r of old) s.delete(r.id); }); this.lock = lock; this.key = key; await this.finish(); this.channel?.postMessage(1);
  }
  /** Encrypts pictures that are not yet: also after an interruption. */
  async finish() { const ids = await wait(this.db.transaction('pictures').objectStore('pictures').getAllKeys()); for (const id of ids) { if (!this.key) return; const r = await wait(this.db.transaction('pictures').objectStore('pictures').get(id)); if (!r || r.sealed) continue; const data = await sealBlob(r.data, this.key); await super.write('pictures', s => s.put({ ...r, data, sealed: 1 })); } }
  /** Takes the password away: pictures first, then all records at once. */
  async release() {
    if (!this.key) return; const ids = await wait(this.db.transaction('pictures').objectStore('pictures').getAllKeys()); for (const id of ids) { const r = await wait(this.db.transaction('pictures').objectStore('pictures').get(id)); if (!r?.sealed) continue; const data = await openBlob(r.data, this.key); await super.write('pictures', s => s.put({ id: r.id, at: r.at, data })); }
    const list = [...this.map.values()]; await super.write('records', s => { s.clear(); for (const r of list) s.put(r); }); this.lock = this.key = this.bytes = null; this.channel?.postMessage(1);
  }
  /** Everything as it lies in the browser, for a backup: { lock, records, pictures: [{ id, data }] }. Works without the password too. */
  async raw() { const l = await wait(this.db.transaction('records').objectStore('records').getAll()); return { lock: this.lock, records: l.filter(r => r.id !== 'lock').map(r => (r.sealed ? { id: r.id, sealed: 1, iv: b64(r.iv), data: b64(r.data) } : r)), pictures: await wait(this.db.transaction('pictures').objectStore('pictures').getAll()) }; }
  /** Deletes everything, for somebody who forgot the password. */
  async wipe() { await super.write('records', s => s.clear()); await super.write('pictures', s => s.clear()); this.lock = null; this.forget(); this.channel?.postMessage(1); }
}
export const fromText = r => ({ ...r, iv: raw(r.iv), data: raw(r.data) });
