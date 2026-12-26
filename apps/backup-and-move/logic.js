// What belongs to which app, how two copies are joined, and how saved things become plain text and files.
import { APPS } from './names.js';
export const OWN = 'sb-open-backup-and-move';
/** Storage names that don't follow the rule "sb-open-" and the name of the app's folder. */
const ODD = { 'sb-practice-sheets': 'practice-sheets', 'sb-open-savings-group': 'savings-group-manager' };
/** Apps that hold one piece of work, or one book in a single text: two copies can't be joined, only one of them can stay. */
export const WHOLE = new Set(['notebook-journal', 'members-book', 'cycle-calendar', 'audio-cutter', 'document-scanner', 'photo-collage-maker', 'photo-editor', 'list-cleaner', 'pdf-form-filler', 'text-tools', 'practice-sheets', 'photo-privacy-cleaner']);
/** About how many letters the browser keeps in its small store for all apps together. Large records and pictures go to another, much larger one. */
export const ROOM = 5000000;
const SLUGS = APPS.map(a => a[0]).sort((a, b) => b.length - a.length), names = new Map(APPS);
export const nameOf = slug => names.get(slug) ?? slug.replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
/** The app a storage name belongs to, or null when it is none of ours. more: apps a backup names that this copy doesn't know yet. */
export function owner(key, more = []) {
  if (typeof key !== 'string' || key === OWN || key.startsWith(OWN + '-')) return null; for (const [k, s] of Object.entries(ODD)) if (key === k) return s;
  if (!key.startsWith('sb-open-')) return null; const rest = key.slice(8); return [...SLUGS, ...more].find(s => rest === s || rest.startsWith(s + '-')) ?? null;
}
export const baseNames = () => APPS.map(a => 'sb-open-' + a[0]).filter(n => n !== OWN);

/* ---------- fingerprints and sizes ---------- */
/** A short number for a text, to see whether something changed. Not for security. */
export function mark(s, h = 0x811c9dc5) { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; }
/** Counts documents in a saved text; 0 when it holds only settings. */
export function countIn(text) { try { const v = JSON.parse(text); return Array.isArray(v?.docs) ? v.docs.length : 0; } catch { return 0; } }

/** Names under which apps keep only small choices, such as what was open last. */
export const choice = key => /-(last|open|look|set|paper|draft|timer|test|gone|save)$/.test(key);

/* ---------- joining ---------- */
const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v), stampOf = r => Number(r?.changed ?? r?.at) || 0;
/** Two copies of one record: the newer one, and the one that is here when nothing says which is newer. */
export const newer = (here, there) => (stampOf(there) > stampOf(here) ? there : here);
/** Joins a saved text with the one from a backup. Documents with the same id: the newer one stays. Settings: those that are here stay. */
export function joinTexts(here, there) {
  if (here === null || here === undefined) return there; let a, b; try { a = JSON.parse(here); b = JSON.parse(there); } catch { return here; } if (!Array.isArray(a?.docs) || !Array.isArray(b?.docs)) return here;
  const at = new Map(a.docs.map((d, i) => [d?.id, i])), docs = [...a.docs]; for (const d of b.docs) { if (!d || d.id === undefined) continue; const i = at.get(d.id); if (i === undefined) { at.set(d.id, docs.length); docs.push(d); } else docs[i] = newer(docs[i], d); }
  const out = { ...b, ...a, docs }; for (const k of Object.keys(b)) if (k !== 'docs' && plain(a[k]) && plain(b[k])) out[k] = { ...b[k], ...a[k] }; return JSON.stringify(out);
}

/* ---------- anything a browser can keep, as plain data ---------- */
const VIEWS = { Uint8Array, Uint8ClampedArray, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array, Float32Array, Float64Array }, b64 = b => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, from64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/** Makes a value fit for JSON. Pictures, sounds and larger pieces of bytes go to files.add(blob), which returns their name. */
export function pack(v, files) {
  if (v === undefined) return { $: 'none' }; if (typeof v === 'number' && !Number.isFinite(v)) return { $: 'num', v: String(v) }; if (typeof v === 'bigint') return { $: 'big', v: String(v) }; if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) return Array.from(v, x => pack(x, files));
  if (v instanceof Date) return { $: 'date', v: v.getTime() }; if (v instanceof Blob) return { $: 'file', v: files.add(v), type: v.type, ...(typeof File !== 'undefined' && v instanceof File ? { name: v.name, at: v.lastModified } : {}) };
  const buffer = v instanceof ArrayBuffer, kind = buffer ? 'ArrayBuffer' : Object.keys(VIEWS).find(k => v instanceof VIEWS[k]); if (kind) { const b = buffer ? new Uint8Array(v) : new Uint8Array(v.buffer, v.byteOffset, v.byteLength); return b.length > 4096 ? { $: 'bytes', kind, v: files.add(new Blob([b])) } : { $: 'bytes', kind, b: b64(b) }; }
  if (v instanceof Map) return { $: 'map', v: [...v].map(x => pack(x, files)) }; if (v instanceof Set) return { $: 'set', v: [...v].map(x => pack(x, files)) }; const out = {}; for (const k of Object.keys(v)) out[k] = pack(v[k], files); return '$' in v ? { $: 'plain', v: Object.entries(out) } : out;
}
/** The way back. file(name) returns the Blob. */
export async function unpack(v, file) {
  if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) { const out = []; for (const x of v) out.push(x !== null && typeof x === 'object' ? await unpack(x, file) : x); return out; }
  switch (v.$) { case undefined: break; case 'none': return undefined; case 'num': return Number(v.v); case 'big': return BigInt(v.v); case 'date': return new Date(v.v); case 'file': { const b = await file(v.v); return v.name === undefined ? b.slice(0, b.size, v.type) : new File([b], v.name, { type: v.type, lastModified: v.at }); } case 'map': return new Map(await unpack(v.v, file)); case 'set': return new Set(await unpack(v.v, file)); case 'plain': return Object.fromEntries(await Promise.all(v.v.map(async ([k, x]) => [k, await unpack(x, file)]))); case 'bytes': { const b = v.b === undefined ? new Uint8Array(await (await file(v.v)).arrayBuffer()) : from64(v.b); return v.kind === 'ArrayBuffer' ? b.buffer : new VIEWS[v.kind](b.buffer); } default: throw new Error('damaged'); }
  const out = {}; for (const k of Object.keys(v)) { const x = v[k]; Object.defineProperty(out, k, { value: x !== null && typeof x === 'object' ? await unpack(x, file) : x, enumerable: true, writable: true, configurable: true }); } return out;
}

/* ---------- the plan for opening a backup ---------- */
/** What can be done with an app from a backup: 'put' when nothing but small choices is here, else 'join', 'replace', 'leave'. The first is the suggestion. */
export const ways = (slug, here) => (!here?.real ? ['put', 'leave'] : WHOLE.has(slug) ? ['leave', 'replace'] : ['join', 'replace', 'leave']);
/** Checks the list of apps in a backup and drops every name that is not from one of our apps. */
export function checkApp(a, slug) {
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !a || typeof a !== 'object') return null; const mine = k => owner(k, [slug]) === slug, texts = {}; for (const [k, v] of Object.entries(plain(a.texts) ? a.texts : {})) if (typeof v === 'string' && mine(k)) texts[k] = v;
  const bases = (Array.isArray(a.bases) ? a.bases : []).filter(b => mine(b?.name) && Number.isInteger(b.version) && b.version > 0 && Array.isArray(b.stores)).map(b => ({ name: b.name, version: b.version, stores: b.stores.filter(s => typeof s?.name === 'string' && Array.isArray(s.rows)).map(s => ({ name: s.name, key: typeof s.key === 'string' || Array.isArray(s.key) ? s.key : null, auto: s.auto === true, indexes: Array.isArray(s.indexes) ? s.indexes : [], rows: s.rows.filter(r => Array.isArray(r) && r.length === 2) })) })); return { texts, bases };
}
/** Days between two moments, by the calendar. */
export function daysAgo(then, now = Date.now()) { const d = ms => { const x = new Date(ms); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000; }; return Math.max(0, d(now) - d(then)); }
/** How full the small store is: 'fine', 'soon' or 'full'. */
export const fullness = letters => (letters > ROOM * 0.9 ? 'full' : letters > ROOM * 0.7 ? 'soon' : 'fine');
