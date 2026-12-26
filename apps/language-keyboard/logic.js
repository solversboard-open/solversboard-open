// Letters with their marks, changing the letter before the cursor, and remembering words. No browser features.
import { LANGS, MARKS } from './langs.js';
export const langOf = id => LANGS.find(l => l.id === id) ?? LANGS[0];
const str = (v, n) => String(v ?? '').slice(0, n), one = (v, l) => (l.includes(v) ? v : l[0]);
export const CHANGERS = ['`', '\\', '#', '~', ''], MOST = 6000;
export function clean(r) {
  const id = str(r.id, 60); if (r.type === 'text') return { id, type: 'text', text: str(r.text, 200000), lang: langOf(r.lang).id, at: Number(r.at) || 0 };
  if (r.type === 'words') return { id: 'w-' + langOf(r.lang).id, type: 'words', lang: langOf(r.lang).id, list: (Array.isArray(r.list) ? r.list : []).filter(x => Array.isArray(x) && x[0]).map(x => [str(x[0], 60).normalize('NFC'), Math.max(1, Math.round(Number(x[1])) || 1)]).slice(0, MOST) };
  if (r.type === 'clip') return { id, type: 'clip', lang: langOf(r.lang).id, word: str(r.word, 80).normalize('NFC'), sound: str(r.sound, 60) };
  return { id, type: 'me', lang: langOf(r.lang).id, last: (Array.isArray(r.last) ? r.last : []).filter(x => LANGS.some(l => l.id === x)).slice(0, 5), text: str(r.text, 200000), changer: r.changer === undefined ? '`' : one(r.changer, CHANGERS), keys: r.keys !== false, learn: r.learn !== false, large: one(r.large, ['m', 's', 'l', 'x']), own: (Array.isArray(r.own) ? r.own : []).map(x => str(x, 80)).filter(Boolean).slice(0, 60) };
}
const list = s => (s ? s.split(' ') : []);
/** Capital of a key. */
export const upper = (c, l) => l?.up?.[c] ?? (/\p{Script=Georgian}/u.test(c) ? c : c.toUpperCase().normalize('NFC'));     // Georgian capitals are missing in most fonts
/** The keys of a language: { extra, rows, first, signs, digits, families, marks }, each key as [small, capital]. */
export function board(l) {
  const both = s => list(s).map(c => [c.normalize('NFC'), upper(c, l)]), rows = l.rows ? l.rows.map(both) : l.grid ? [both(l.grid)] : []; return { extra: both(l.keys), rows, first: both(l.first ?? ''), signs: list(l.signs), digits: [...(l.digits ?? '')], families: list(l.families), marks: list(l.marks).map(m => [m, MARKS[m]]), joiner: !!l.joiner, caps: [...both(l.keys), ...rows.flat()].some(([a, b]) => a !== b) };
}
/** The seven forms of an Ethiopic letter. */
export const forms = c => Array.from({ length: 7 }, (_, i) => String.fromCodePoint(c.codePointAt(0) + i));
const CODES = [['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'], ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'], ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash']];
/** What a key of the real keyboard writes when it stands for a script with rows: by its place, whatever is printed on it. */
export function keyAt(l, code, shift) { if (!l.rows) return ''; if (code === 'Backquote' && l.first) return shift ? upper(l.first, l) : l.first; for (let r = 0; r < 3; r++) { const i = CODES[r].indexOf(code); if (i >= 0) { const c = l.rows[r].split(' ')[i]; return c ? (shift ? upper(c, l) : c) : ''; } } return ''; }

/** The letter before a place, with all its marks: [begin, letter]. */
export function before(text, at) { const m = /(?:\p{Extended_Pictographic}|\P{M})\p{M}*$/u.exec(text.slice(0, at)); return m ? [m.index, m[0]] : [at, '']; }
/** Puts a mark on a letter, or takes it off when it is there. Of the marks in `group` only one stays. */
export function withMark(letter, mark, group = []) {
  if (!/\p{L}/u.test(letter)) return letter; let d = letter.normalize('NFD'); const had = d.includes(mark); for (const g of [...group, mark]) d = d.replaceAll(g, ''); return (had ? d : d + mark).normalize('NFC');
}
/** A mark pressed in a language: one tone takes the place of another, a dot below stays. */
export function stampOn(letter, sign, l) { const own = list(l.marks).length ? list(l.marks) : ['acute', 'grave', 'circumflex', 'caron', 'macron']; return withMark(letter, sign, sign === MARKS.dot ? [] : own.filter(k => k !== 'dot').map(k => MARKS[k])); }
const HOOKS = { ɓ: 'b', ɗ: 'd', ɖ: 'd', đ: 'd', ð: 'd', ƙ: 'k', ƴ: 'y', ɛ: 'e', ə: 'e', ɔ: 'o', ø: 'o', œ: 'o', ŋ: 'n', ɲ: 'n', ŉ: 'n', ɣ: 'g', ʋ: 'v', ƒ: 'f', ʒ: 'z', ł: 'l', ß: 's', ẞ: 'S', þ: 't', æ: 'a', ı: 'i', ɩ: 'i', ʉ: 'u', ħ: 'h', ɍ: 'r', Ɛ: 'E', Ɔ: 'O', Ŋ: 'N', Ɓ: 'B', Ɗ: 'D', Ɖ: 'D', Đ: 'D', Ð: 'D', Ƙ: 'K', Ƴ: 'Y', Ə: 'E', Ø: 'O', Œ: 'O', Ɲ: 'N', Ɣ: 'G', Ʋ: 'V', Ƒ: 'F', Ʒ: 'Z', Ł: 'L', Þ: 'T', Æ: 'A', Ɩ: 'I', Ʉ: 'U', Ħ: 'H', Ɍ: 'R', İ: 'I' };
/** The letter an ordinary keyboard would have. */
export const bare = s => s.normalize('NFC').replace(/./gsu, c => HOOKS[c] ?? c).normalize('NFD').replace(/\p{M}/gu, '').replace(/[ʼʻ’]/g, "'").normalize('NFC');
/** All letters that begin with the same ordinary letter, that one first: e, ẹ, é, è … */
export function family(letter, l) { const b = bare(letter); if (!/^\p{L}$/u.test(b)) return []; const low = b.toLowerCase(), cap = b !== low, all = list(l.keys).filter(c => bare(c) === low && c !== low).map(c => (cap ? upper(c, l) : c)); return all.length ? [b, ...all.map(c => c.normalize('NFC'))] : []; }
/** What the letter before the cursor can become: the other letters of its family, or the seven forms of an Ethiopic letter. */
export function turns(letter, l) { const n = letter.codePointAt(0) ?? 0; if (n >= 0x1200 && n < 0x1358 && [...letter].length === 1) { const f = forms(String.fromCodePoint(n - (n % 8))); return f.includes(letter) ? f : []; } return family(letter, l); }
/** Replaces the letter before the cursor by the next one of its family: { from, letter } or null. */
export function nextLetter(text, at, l) { const [from, c] = before(text, at), f = c ? family(c, l) : []; if (!f.length) return null; const i = f.indexOf(c.normalize('NFC')); return { from, letter: f[(i + 1) % f.length] }; }

/** One way of writing for letters that look the same; the little line under Yoruba letters becomes a dot. */
export const uniform = (s, l) => (['yo', 'ig', 'edo', 'efi'].includes(l?.id) ? s.normalize('NFD').replace(/(?<=[eosiunEOSIUN]\p{M}*)[\u0329\u0331](?=\p{M}*)/gu, '\u0323') : s).normalize('NFC');
/** Without any marks and special letters, for places that don't take them. */
export const simple = s => s.replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/œ/g, 'oe').replace(/Æ/g, 'Ae').replace(/Œ/g, 'Oe').replace(/þ/g, 'th').replace(/Þ/g, 'Th').replace(/\p{Script=Latin}\p{M}*|[ʼʻ]/gu, bare);

/* ---------- words ---------- */
const WORD = /\p{L}[\p{L}\p{M}]*(?:['’ʼ-]\p{L}[\p{L}\p{M}]*)*/gu;
/** Words with special letters in a text, and how often. */
export function wordsIn(text) { const m = new Map(); for (const [w] of text.normalize('NFC').matchAll(WORD)) { if (!/\p{Script=Latin}/u.test(w) || w.length < 2 || w.length > 40 || bare(w) === w) continue; const k = w === w.toUpperCase() ? w.toLowerCase() : w; m.set(k, (m.get(k) ?? 0) + 1); } return m; }
/** Adds words to a list [[word, times]], the ones used most stay. */
export function learned(old, text) { const m = new Map(old); let fresh = 0; for (const [w, n] of wordsIn(text)) { const low = w.toLowerCase(), k = m.has(low) ? low : w; if (!m.has(k)) fresh++; m.set(k, (m.get(k) ?? 0) + n); } return { list: [...m].sort((a, b) => b[1] - a[1]).slice(0, MOST), fresh }; }
/** The word being typed before the cursor: [begin, word]. */
export function wordAt(text, at) { const m = /[\p{L}\p{M}'’ʼ-]*$/u.exec(text.slice(0, at)), s = m[0].replace(/^['’ʼ-]+/, ''); return [at - s.length, s]; }
/** Known words that fit what was typed without marks, whole words first. */
export function suggest(known, typed, most = 6) { if (typed.length < 2) return []; const t = bare(typed).toLowerCase(), cap = typed[0] !== typed[0].toLowerCase(), all = typed.length > 1 && typed === typed.toUpperCase(), out = []; for (const [w, n] of known) { const b = bare(w).toLowerCase(); if (!b.startsWith(t) || w.normalize('NFC') === typed.normalize('NFC')) continue; out.push([b === t ? 0 : 1, -n, b.length, w]); } out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); return [...new Set(out.map(x => (all ? x[3].toUpperCase() : cap ? x[3][0].toUpperCase() + x[3].slice(1) : x[3]).normalize('NFC')))].slice(0, most); }
/** The same word for looking up recordings: small letters, one way of writing. */
export const sameWord = (s, l) => uniform(s.trim(), l).toLowerCase().replace(/[ʼʻ’]/g, "'");
/** Cuts a text for reading aloud: words with a recording on their own, the rest sentence by sentence. known(word) gives the recording. */
export function toSay(text, known) {
  const whole = known(text); if (whole) return [{ clip: whole }]; const out = []; let from = 0; const rest = s => { for (const x of s.match(/[^.!?…\n]+[.!?…\n]*/gu) ?? []) if (/[\p{L}\p{N}]/u.test(x)) for (let i = 0; i < x.length; i += 300) out.push({ text: x.slice(i, i + 300).trim() }); };
  for (const m of text.matchAll(WORD)) { const clip = known(m[0]); if (!clip) continue; rest(text.slice(from, m.index)); out.push({ clip }); from = m.index + m[0].length; } rest(text.slice(from)); return out;
}
export const count = s => ({ signs: [...s.normalize('NFC').matchAll(/\P{M}\p{M}*/gu)].length, words: (s.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’ʼ-]*/gu) ?? []).length });
