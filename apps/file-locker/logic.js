// Passwords, names and locked messages. No screen code here.
const COMMON = 'password passwort motdepasse contrasena qwerty qwertz azerty asdf zxcv iloveyou admin welcome letmein monkey dragon football baseball master sunshine princess secret login abc123 jesus blessed god love family money naira lagos nigeria london summer winter hello test user'.split(' ');
/** A rough, careful guess of how hard a password is to find, in bits: words count as words, not as letters. */
export function bits(password) {
  let s = password.trim().normalize('NFC'), n = 0; const low = s.toLowerCase(); let left = low; for (const w of COMMON) if (left.includes(w)) { left = left.split(w).join('\u0001'); n += 3; } if (s !== low) n += 1; const seen = new Set();
  for (const [run] of left.replace(/\u0001/g, ' ').matchAll(/\p{L}[\p{L}\p{M}]*|\d+|[^\p{L}\d]/gu)) { if (seen.has(run)) continue; seen.add(run); const c = [...run], odd = new Set(c.slice(1).map((x, i) => x.codePointAt(0) - c[i].codePointAt(0))); if (c.length > 2 && odd.size === 1) { n += 4; continue; } if (/^\d/.test(run)) n += /^(19|20)\d\d$/.test(run) ? 7 : c.length === 8 && /^(19|20)\d{6}$|(19|20)\d\d$/.test(run) ? 15 : c.length * 3.32; else if (/^\p{L}/u.test(run)) { const vowels = c.filter(x => /[aeiouy]/.test(x.normalize('NFD')[0])).length, latin = /^[a-z]/.test(run.normalize('NFD')); n += latin && c.length > 3 && vowels / c.length < 0.18 ? c.length * 4.7 : Math.min(c.length * 4.7, 15 + Math.max(0, c.length - 12)); } else n += run === ' ' || run === '-' ? 1 : 5; } return n;
}
/** 0 too short, 1 weak, 2 fair, 3 strong. */
export const strength = p => ([...p.trim()].length < 8 ? 0 : bits(p) < 40 ? 1 : bits(p) < 58 ? 2 : 3);
/** Ten random syllables, easy to read out: 63 bits. random(n): a whole number from 0 up to n - 1. */
export function easyPassword(random) { const C = 'bdfghjklmnprstvz', V = 'aeiou', two = () => C[random(16)] + V[random(5)]; return Array.from({ length: 5 }, () => two() + two()).join('-'); }
export const randomBelow = n => { const top = Math.floor(4294967296 / n) * n; let v; do v = crypto.getRandomValues(new Uint32Array(1))[0]; while (v >= top); return v % n; };

/** Names that are the same get a number: "a.pdf", "a (2).pdf". */
export function noTwins(names) { const seen = new Set(); return names.map(n => { let out = n, k = 2; const m = /^(.*?)(\.[^./]{1,10})?$/s.exec(n); while (seen.has(out.toLowerCase())) out = `${m[1]} (${k++})${m[2] ?? ''}`; seen.add(out.toLowerCase()); return out; }); }
export const safeName = s => s.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').replace(/^[ .]+/, '').slice(0, 120).trim();

/** Locked messages travel as text: SBLOCK1:....: with a full stop at the end, so chat apps may break the lines. */
export function toCode(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); return `SBLOCK1:${btoa(s).replace(/=+$/, '')}.`; }
export function fromCode(text) { const m = /SBLOCK1:([A-Za-z0-9+/\s\u200b\ufeff]+)/.exec(text); if (!m) return null; try { return Uint8Array.from(atob(m[1].replace(/[^A-Za-z0-9+/]/g, '')), c => c.charCodeAt(0)); } catch { return new Uint8Array(0); } }
