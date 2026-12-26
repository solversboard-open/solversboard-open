// A password for the whole book: AES-256-GCM, with a key made from the password by PBKDF2. Everything comes from the browser itself.
const ROUNDS = 600000, b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** { key, salt, rounds } from a password; slow on purpose, so that guessing takes long. */
export async function keyFor(password, salt = crypto.getRandomValues(new Uint8Array(16)), rounds = ROUNDS) { const p = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return { key: await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, p, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']), salt, rounds }; }
export async function seal(text, k) { const iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, new TextEncoder().encode(text)); return { salt: b64(k.salt), rounds: k.rounds, iv: b64(iv), data: b64(new Uint8Array(data)) }; }
/** Opens with a key that was made before. Throws when it does not fit. */
export async function unseal(lock, k) { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(lock.iv) }, k.key, raw(lock.data))); }
/** Opens with a password: { text, key }, or null when the password is wrong. */
export async function open(lock, password) { const rounds = Number(lock.rounds); if (!(rounds >= 1000 && rounds <= 5e6)) return null; const k = await keyFor(password, raw(lock.salt), rounds); try { return { text: await unseal(lock, k), key: k }; } catch { return null; } }
