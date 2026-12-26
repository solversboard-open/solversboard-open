// The backup file: a normal zip with one text file (.json) for each app, and its pictures and sounds as files beside it.
import { makeZip, pack as squeeze, crc32 } from './zip.js';
import { checkApp, nameOf, owner, unpack } from './logic.js';
import { readApp } from './hold.js';
const FORM = 'solversboard-open-backup', TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'video/mp4': 'mp4', 'video/webm': 'webm', 'application/pdf': 'pdf' };
export const LIMIT = 60000;
const kindOf = type => type.split(';')[0].trim().toLowerCase(), READ = `This file is a backup of your SolversBoard Open apps.\n\nOpen it with "Backup and Move" at https://open.solversboard.com/launch/backup-and-move/ to get everything back.\nPictures and sounds are normal files in the folders. The .json files hold the rest.\n`;
/** list: what look() found, only the wanted apps. Returns { blob, apps, files }. onStep(done, all). */
export async function makeBackup(list, { note = '', onStep = () => {}, media = true } = {}) {
  const parts = [{ name: 'README.txt', data: new TextEncoder().encode(READ) }], apps = []; let left = 0; for (const [i, a] of list.entries()) {
    onStep(i, list.length); const own = [], files = { add: b => { if (!media) { left++; return ''; } const name = `${a.slug}/${own.length + 1}.${TYPES[kindOf(b.type)] ?? 'bin'}`; own.push({ name, data: b }); return name; } }, data = await readApp(a.texts, a.bases, files); if (parts.length + own.length > LIMIT) throw new Error('many');
    parts.push(await squeeze({ name: `${a.slug}.json`, data: new TextEncoder().encode(JSON.stringify(data)) }), ...own); apps.push({ slug: a.slug, name: nameOf(a.slug), things: a.things, files: media ? a.files : 0, letters: a.letters, bytes: media ? a.bytes : 0, mark: a.mark });
  }
  parts.unshift({ name: 'backup.json', data: new TextEncoder().encode(JSON.stringify({ form: FORM, version: 1, made: Date.now(), note, media, apps })) }); onStep(list.length, list.length); return { blob: await makeZip(parts), apps, left };
}
/** Opens a zip without loading all of it: { names, bytes(name), file(name) }. Null when it is no zip. */
export async function openLarge(blob) {
  const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - 65558)).arrayBuffer()), v = new DataView(tail.buffer); let e = tail.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) return null;
  const n = v.getUint16(e + 10, true), size = v.getUint32(e + 12, true), from = v.getUint32(e + 16, true); if (from + size > blob.size) throw new Error('damaged'); const b = new Uint8Array(await blob.slice(from, from + size).arrayBuffer()), d = new DataView(b.buffer), files = new Map(); let p = 0;
  for (let i = 0; i < n; i++) { if (p + 46 > b.length || d.getUint32(p, true) !== 0x02014b50) throw new Error('damaged'); const len = d.getUint16(p + 28, true); files.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + len)), { method: d.getUint16(p + 10, true), crc: d.getUint32(p + 16, true), packed: d.getUint32(p + 20, true), size: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true) }); p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true); }
  const piece = async f => { const h = new DataView(await blob.slice(f.at, f.at + 30).arrayBuffer()); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error('damaged'); const at = f.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); if (at + f.packed > blob.size) throw new Error('damaged'); return blob.slice(at, at + f.packed); };
  const bytes = async name => { const f = files.get(name); if (!f) return null; let out = await piece(f); if (f.method === 8) out = new Response(out.stream().pipeThrough(new DecompressionStream('deflate-raw'))); else if (f.method) throw new Error('damaged'); let r; try { r = new Uint8Array(await out.arrayBuffer()); } catch { throw new Error('damaged'); } if (r.length !== f.size || crc32(r) !== f.crc) throw new Error('damaged'); return r; };
  return { names: [...files.keys()], bytes, file: async name => { const f = files.get(name); if (!f) throw new Error('damaged'); const b = await bytes(name); return f.method ? new Blob([b]) : piece(f); } };     // bytes() also checks the sum of a stored file
}
const json = b => { try { return JSON.parse(new TextDecoder().decode(b)); } catch { throw new Error('damaged'); } };
/** Reads the list of a backup: { zip, made, note, apps }. Throws 'not' when it is no backup of ours. */
export async function openBackup(blob) { let zip; try { zip = await openLarge(blob); } catch { throw new Error('damaged'); } const top = zip && await zip.bytes('backup.json'), head = top && json(top); if (head?.form !== FORM) throw new Error('not'); if (!(head.version <= 1)) throw new Error('later'); const apps = (Array.isArray(head.apps) ? head.apps : []).filter(a => /^[a-z0-9-]{1,80}$/.test(a?.slug) && zip.names.includes(a.slug + '.json')).map(a => ({ slug: a.slug, name: String(a.name ?? nameOf(a.slug)).slice(0, 80), things: Number(a.things) || 0, files: Number(a.files) || 0, letters: Number(a.letters) || 0, bytes: Number(a.bytes) || 0 })); return { zip, made: Number(head.made) || 0, note: String(head.note ?? '').slice(0, 100), media: head.media !== false, apps }; }
/** One app from a backup, ready to be written. */
export async function appFrom(b, slug) { const a = checkApp(json(await b.zip.bytes(slug + '.json')), slug); if (!a) throw new Error('damaged'); for (const base of a.bases) for (const s of base.stores) { const rows = []; for (const [k, v] of s.rows) { if (!b.media && lost(v)) { s.lost = true; continue; } rows.push([s.key === null ? await unpack(k, b.zip.file) : 0, await unpack(v, b.zip.file)]); } s.rows = rows; } return a; }
/** A record whose picture was left out of the backup on purpose. */
const lost = v => v !== null && typeof v === 'object' && ((v.$ === 'file' && v.v === '') || (v.$ === 'bytes' && v.v === '') || Object.values(v).some(lost));
/** Reads a finished backup again, every file of it, and throws when something is wrong. */
export async function testBackup(blob, onStep = () => {}) { const b = await openBackup(blob); let i = 0; for (const n of b.zip.names) { await b.zip.bytes(n); onStep(++i, b.zip.names.length); } for (const a of b.apps) if (owner('sb-open-' + a.slug, [a.slug]) === null || !checkApp(json(await b.zip.bytes(a.slug + '.json')), a.slug)) throw new Error('damaged'); return b; }
