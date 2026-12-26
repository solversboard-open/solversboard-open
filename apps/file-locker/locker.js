// The lock itself: AES-256-GCM with a key made from the password by PBKDF2-SHA-256, from the browser's own WebCrypto. The format is described in apps/file-locker/README.md: never change it.
// Shared: edit only packages/lock/locker.js.
export const ROUNDS = 600000;
const PIECE = 1048576, b64 = b => btoa(String.fromCharCode(...b));
/** files: [{ name, blob }]. kind: 'files' or 'text'. onStep(0..1) may throw to stop. Returns a Blob. */
export async function seal({ files, password, hint = '', kind = 'files', rounds = ROUNDS, onStep }) {
  const enc = new TextEncoder(), salt = crypto.getRandomValues(new Uint8Array(16)), once = crypto.getRandomValues(new Uint8Array(7)), about = enc.encode(JSON.stringify({ kind, files: files.map(f => ({ name: f.name, size: f.blob.size })) })), size = new Uint8Array(4); new DataView(size.buffer).setUint32(0, about.length);
  const head = enc.encode(JSON.stringify({ r: rounds, s: b64(salt), n: b64(once), p: PIECE, h: hint })), top = new Uint8Array(12 + head.length); top.set(enc.encode('SBLOCK1\n')); new DataView(top.buffer).setUint32(8, head.length); top.set(head, 12);
  const base = await crypto.subtle.importKey('raw', enc.encode(password.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']), key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const all = new Blob([size, about, ...files.map(f => f.blob)]), count = Math.ceil(all.size / PIECE), done = []; let some = [top];
  for (let i = 0; i < count; i++) { const iv = new Uint8Array(12); iv.set(once); new DataView(iv.buffer).setUint32(7, i); iv[11] = i === count - 1 ? 1 : 0; some.push(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: top }, key, await all.slice(i * PIECE, (i + 1) * PIECE).arrayBuffer())); if (some.length >= 32) { done.push(new Blob(some)); some = []; } onStep?.((i + 1) / count); }
  return new Blob([...done, ...some], { type: 'application/octet-stream' });
}
/** Reads the open part at the top: { hint } or null when this is not a locked file. */
export async function peek(blob) { const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer()); if (b.length < 12 || String.fromCharCode(...b.subarray(0, 8)) !== 'SBLOCK1\n') return null; const n = new DataView(b.buffer).getUint32(8); if (n > 65536) return null; try { return { hint: String(JSON.parse(await blob.slice(12, 12 + n).text()).h ?? '').slice(0, 200) }; } catch { return null; } }
/**
 * Opens a locked file: { kind, files: [{ name, blob }] }. Throws an Error with the message 'not', 'damaged' or 'password'. check: only tests it, and returns no files.
 * This function is also written into the pages that open themselves, so it uses nothing from outside itself.
 */
export async function openLocked(blob, password, onStep, check) {
  const enc = new TextEncoder(), dec = new TextDecoder(), fail = m => { throw new Error(m); }, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), first = new Uint8Array(await blob.slice(0, 12).arrayBuffer()); if (first.length < 12 || dec.decode(first.subarray(0, 8)) !== 'SBLOCK1\n') fail('not');
  const n = new DataView(first.buffer).getUint32(8); if (n > 65536) fail('damaged'); const top = new Uint8Array(await blob.slice(0, 12 + n).arrayBuffer()); let head, salt, once; try { head = JSON.parse(dec.decode(top.subarray(12))); salt = bytes(head.s); once = bytes(head.n); } catch { fail('damaged'); }
  if (!(Number.isInteger(head.r) && head.r > 0 && head.r <= 1e7 && Number.isInteger(head.p) && head.p >= 1024 && head.p <= 16777216 && salt.length === 16 && once.length === 7)) fail('damaged');
  const base = await crypto.subtle.importKey('raw', enc.encode(password.trim().normalize('NFC')), 'PBKDF2', false, ['deriveKey']), key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: head.r }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']), step = head.p + 16, count = Math.ceil((blob.size - top.length) / step), done = []; let some = [], total = 0; if (!count) fail('damaged');
  for (let i = 0; i < count; i++) { const iv = new Uint8Array(12); iv.set(once); new DataView(iv.buffer).setUint32(7, i); iv[11] = i === count - 1 ? 1 : 0; const from = top.length + i * step; let piece; const data = await blob.slice(from, from + step).arrayBuffer(); try { piece = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: top }, key, data); } catch { fail(i ? 'damaged' : 'password'); } total += piece.byteLength; if (!check) some.push(piece); if (some.length >= 32) { done.push(new Blob(some)); some = []; } if (onStep) onStep((i + 1) / count); }
  if (check) return { total }; const all = new Blob([...done, ...some]); let about, at; try { at = 4 + new DataView(await all.slice(0, 4).arrayBuffer()).getUint32(0); about = JSON.parse(await all.slice(4, at).text()); } catch { fail('damaged'); }
  const clean = s => String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069<>:"|?*]/g, '_').split(/[\\/]/).map(x => x.trim()).filter(x => x && !/^\.+$/.test(x)).join('/').slice(-400) || 'file', files = []; for (const f of about.files) { if (!(f.size >= 0) || at + f.size > all.size) fail('damaged'); files.push({ name: clean(f.name), blob: all.slice(at, at + f.size) }); at += f.size; } return { kind: about.kind, files };
}
