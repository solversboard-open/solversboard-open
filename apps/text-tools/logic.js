// All text work, without browser features, so it can be tested in Node. Text uses \n between lines.
import { decode } from './xml.js';

const LETTER = /\p{L}/u, isUp = c => c !== c.toLowerCase(), isLow = c => c !== c.toUpperCase();
const firstUp = w => { const c = String.fromCodePoint(w.codePointAt(0)); return c.toUpperCase() + w.slice(c.length); };
const WORD = /\p{L}[\p{L}\p{M}\p{N}]*(?:['’][\p{L}\p{M}]+)*/gu;

/* ---------- capital letters ---------- */
const SMALL = new Set('a an and as at but by en for from if in into nor of off on onto or per so than the to up via vs with yet'.split(' '));
const SHORT = new Set('mr mrs ms dr prof rev st sr jr hon engr barr gen col capt lt sgt no nos vs etc e.g i.e eg ie cf approx dept est fig vol pp p ed eds inc ltd co corp ave rd'.split(' '));
/** True when a text is typed (nearly) all in capitals, so that capitals say nothing about names. */
const shouting = s => { let up = 0, all = 0; for (const [w] of s.matchAll(WORD)) if (w.length > 1) { all++; if (w === w.toUpperCase() && w !== w.toLowerCase()) up++; } return all > 0 && up / all > 0.6; };
/** True when most words start with a capital, as in a title. */
const titled = s => { let up = 0, all = 0; for (const [w] of s.matchAll(WORD)) if (w.length > 3) { all++; if (isUp(String.fromCodePoint(w.codePointAt(0)))) up++; } return all > 0 && up / all > 0.5; };
const TITLES = new Set('mr mrs ms dr prof rev engr barr'.split(' '));
/** Words the user wants written exactly so: 'Lagos, NASA, iPhone' -> Map(lower -> as written). */
export const keepList = s => new Map(s.split(/[,;\n]/).map(w => w.trim()).filter(Boolean).map(w => [w.toLowerCase(), w]));
const special = w => [...w].slice(1).some(isUp);                                         // NASA, iPhone, McDonald
function restore(s, keep) { for (const [low, w] of keep) if (/[^\p{L}\p{M}\p{N}'’]/u.test(low)) s = replaceAll(s, low, w, { whole: true }).text; return s; }
const base = (w, keep, loud) => keep.get(w.toLowerCase()) ?? (!loud && special(w) ? w : w.toLowerCase());
const fixed = (w, keep, loud) => keep.has(w.toLowerCase()) || (!loud && special(w));

/** Capital at the start of sentences only. In normal text, words with a capital are taken as names and stay. */
export function sentenceCase(s, keep = new Map()) {
  const loud = shouting(s), names = !loud && !titled(s), english = /\b(the|and|is|am|are|you|my|have|was|to)\b/i.test(s), lines = s.split('\n'); let start = true, prev = '';
  const out = lines.map(line => {
    if (!prev.trim() || prev.length <= 50 || /[.!?:…]["'”’)\]]*\s*$/.test(prev) || /^\s*([-*•–]|\d+[.)])\s/.test(line)) start = true; prev = line; let last = 0, r = '';
    for (const m of line.matchAll(WORD)) {
      const gap = line.slice(last, m.index), w = m[0], before = line.slice(Math.max(0, m.index - 12), m.index); if (last > 0 && /[.!?…]+["'”’)\]]*\s+["'“‘(\[¿¡]*$/.test(gap)) { const word = line.slice(Math.max(0, last - 12), last).match(/[\p{L}.]+$/u)?.[0].toLowerCase() ?? ''; start = !(/^\./.test(gap) && !/^\.\./.test(gap) && (SHORT.has(word) || word.includes('.') || (word.length === 1 && word !== 'i'))); }
      const inside = /[@\/\\_]$/.test(before) || /\w\.$/.test(before) || /^(@|:\/\/|\.\w)/.test(line.substr(m.index + w.length, 4)); r += gap; if (inside && !loud) r += w; else { let n = base(w, keep, loud); const title = TITLES.has(w.toLowerCase()) && line[m.index + w.length] === '.', after = /(?:^|[^\p{L}])(?:mr|mrs|ms|dr|prof|rev|engr|barr)\. *$/iu.test(before.slice(-8)); if ((start || title || after || (names && isUp(String.fromCodePoint(w.codePointAt(0))))) && !fixed(w, keep, loud)) n = firstUp(n); else if (english && /^i(['’](m|ve|ll|d|s|re))?$/.test(n) && line[m.index + w.length] !== '.') n = firstUp(n); r += n; } start = false; last = m.index + w.length;
    } return r + line.slice(last);
  }); return restore(out.join('\n'), keep);
}
/** small: leave little words such as "of" and "the" small, as in English titles. */
export function titleCase(s, small = true, keep = new Map()) {
  return restore(s.split('\n').map(line => { const loud = shouting(line) && line.trim().split(/\s+/).length > 1, list = [...line.matchAll(WORD)]; let r = '', last = 0; list.forEach((m, i) => { const gap = line.slice(last, m.index), w = m[0], low = w.toLowerCase(), edge = !i || i === list.length - 1 || /[:.!?–—]["'”’)\]]*\s*["'“‘(\[]*$/.test(gap); r += gap + (fixed(w, keep, loud) ? base(w, keep, loud) : small && !edge && SMALL.has(low) ? low : firstUp(low)); last = m.index + w.length; }); return r + line.slice(last); }).join('\n'), keep);
}
export const swapCase = s => [...s].map(c => (isUp(c) ? c.toLowerCase() : isLow(c) ? c.toUpperCase() : c)).join('');
/** kind: camel, pascal, snake, kebab, constant. Works on each line. */
export function codeCase(s, kind) {
  return s.split('\n').map(line => { const [, lead, body] = line.match(/^(\s*)([^]*)$/), w = accents(body).replace(/['’]/g, '').replace(/(\p{Ll}|\d)(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2').split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(x => x.toLowerCase()); if (!w.length) return line; const j = { snake: '_', kebab: '-', constant: '_' }[kind] ?? ''; return lead + (kind === 'constant' ? w.map(x => x.toUpperCase()) : kind === 'pascal' ? w.map(firstUp) : kind === 'camel' ? w.map((x, i) => (i ? firstUp(x) : x)) : w).join(j); }).join('\n');
}
const PLAIN = { ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th', ß: 'ss', æ: 'ae', Æ: 'Ae', œ: 'oe', Œ: 'Oe', ı: 'i', ɓ: 'b', Ɓ: 'B', ɗ: 'd', Ɗ: 'D', ƙ: 'k', Ƙ: 'K', ŋ: 'n', Ŋ: 'N', ɛ: 'e', Ɛ: 'E', ɔ: 'o', Ɔ: 'O' };
/** Takes marks off Latin letters only; in many other scripts the marks are needed. */
export const accents = s => s.normalize('NFD').replace(/(\p{Script=Latin})\p{Mn}+/gu, '$1').normalize('NFC').replace(/[øØłŁđĐðÐþÞßæÆœŒıɓƁɗƊƙƘŋŊɛƐɔƆ]/g, c => PLAIN[c]);

/* ---------- cleaning ---------- */
const swap = (s, re, to) => { let n = 0; const text = s.replace(re, (...a) => { const r = typeof to === 'string' ? to : to(...a); if (r !== a[0]) n++; return r; }); return [text, n]; };
const LINK = /\b(?:https?:\/\/|www\.)[^\s<>"“”]+/gi, MAIL = /[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,8}/gu, EMOJI = /(?:\p{Regional_Indicator}{2}|[0-9#*]\ufe0f?\u20e3|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f?)\p{Emoji_Modifier}?(?:\u200d(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f?)\p{Emoji_Modifier}?)*[\u{e0020}-\u{e007f}]*)/gu, BULLET = /^([ \t]*)(?:[-*•▪◦●○■□–‣·+]|\(?(?:\d{1,4}|[a-zA-Z]|[ivxIVX]{1,5})[.)])[ \t]+/;
const MORE = { nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', deg: '°', times: '×', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ntilde: 'ñ', ouml: 'ö', uuml: 'ü', auml: 'ä', szlig: 'ß', zwnj: '\u200c', zwj: '\u200d', shy: '' };
function bare(s) { let n = 0; const cut = (re, to) => { const [t, k] = swap(s, re, to); s = t; n += k; }; cut(/<!--[^]*?-->/g, ''); cut(/<(script|style|head|title)\b[^>]*>[^]*?<\/\1\s*>/gi, ''); cut(/<li\b[^<>]*>/gi, '\n- '); cut(/<(?:br|hr)\b[^<>]*>/gi, '\n'); cut(/<\/(?:p|h[1-6]|ul|ol|table|blockquote|pre)\s*>/gi, '\n\n'); cut(/<\/?(?:div|tr|section|article|header|footer|ul|ol)\b[^<>]*>/gi, '\n'); cut(/<\/t[dh]\s*>/gi, '\t'); cut(/<\/?[a-z][a-z0-9-]*(?:\s[^<>]*)?\/?>/gi, ''); cut(/&(#x[\da-f]{1,6}|#\d{1,7}|\w+);/gi, (all, e) => MORE[e] ?? decode(all)); if (n) s = s.replace(/[ \t]*\n[ \t]*(?:\n[ \t]*)+/g, '\n\n').replace(/^\s+|\s+$/g, ''); return [s, n]; }
/** Joins lines that were cut in the middle of a sentence, as in text copied from a PDF or an email. */
export function joinLines(s) {
  const lines = s.split('\n'), full = lines.map(l => l.trim().length).filter(Boolean).sort((a, b) => b - a), wide = full[Math.floor(full.length * 0.1)] ?? 0, out = []; let n = 0, open = false, size = 0, last = '';               // last: the line before, as it was
  for (const raw of lines) { const l = raw.trim(), was = last; if (open && l && was && !BULLET.test(raw) && !(size < wide * 0.8 && /[.!?:…]["'”’)\]]*$/.test(was)) && size >= wide * 0.45) { out.at(-1).push(...(/\p{Ll}[-\u2010\u00ad]$/u.test(was) && /^\p{Ll}/u.test(l) ? [out.at(-1).pop().slice(0, -1) + l] : [' ', l])); n++; } else out.push([raw.trimEnd()]); open = !!l; size = l.length; last = l; } return [out.map(x => x.join('')).join('\n'), n];
}
const curly = s => { let n = 0; const text = s.replace(/["']/g, (q, i) => { n++; const before = s[i - 1] ?? ' ', after = s[i + 1] ?? ' ', open = /[\s(\[{<“‘—–\/"']/.test(before) && !/\s/.test(after); if (q === '"') return open ? '“' : '”'; return open && !/^'(?:\d\ds?\b|(?:tis|twas|em|til|cause)\b)/i.test(s.slice(i, i + 7)) ? '‘' : '’'; }); return [text, n]; };
const cutKeep = re => s => { const [a, n] = swap(s, re, ''); return [n ? a.replace(/ {2,}/g, ' ').replace(/ +$/gm, '') : a, n]; };
/** In the order they run. Each gives [new text, number of changes]. */
export const STEPS = {
  tags: bare,
  hidden: s => { const rtl = /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(s), [a, n] = swap(s, /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b\u2028\u2029\u2060-\u2064\ufeff\ufffc]/g, c => (c === '\u2028' || c === '\u2029' || c === '\u000b' || c === '\u000c' || c === '\u0085' ? '\n' : '')), [b, k] = swap(a, /[\u200c\u200d]/g, (c, i, all) => (/^[\p{Script=Latin}\d\s\p{P}]?$/u.test(all[i - 1] ?? '') ? '' : c)), [d, m] = rtl ? [b, 0] : swap(b, /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ''); return [d.normalize('NFC'), n + k + m]; },
  join: joinLines,
  links: cutKeep(LINK), emails: cutKeep(MAIL), emoji: cutKeep(EMOJI),
  bullets: s => { let n = 0; return [s.split('\n').map(l => { const r = l.replace(BULLET, '$1'); if (r !== l) n++; return r; }).join('\n'), n]; },
  tabs: s => swap(s, /\t+/g, ' '),
  spaces: s => swap(s, /[ \u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]{2,}|[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, ' '),
  edges: s => { let n = 0; return [s.split('\n').map(l => { const r = l.trim(); if (r !== l) n++; return r; }).join('\n'), n]; },
  punct: s => { const [a, n] = swap(s, /(\S)[ \u00a0]+(,(?=\s|$|\p{L})|[;:](?=\s|$)|(?:[!?]|\.(?!\w))(?=\s|$|["”’)]))/gu, (all, x, p) => x + p), [b, k] = swap(a, /\S+/g, w => (/:\/\/|^www\.|@/.test(w) ? w : w.replace(/([\p{L}\p{M})"”’])([,;!?])(?=\p{L})/gu, '$1$2 '))); return [b, n + k]; },
  blank: s => { const [a, n] = swap(s, /\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n'), [b, k] = swap(a, /^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, ''); return [b, n + k]; },
  empty: s => { const l = s.split('\n'), r = l.filter(x => x.trim()); return [r.join('\n'), l.length - r.length]; },
  accents: s => { const r = accents(s), a = [...s.normalize('NFC')]; let n = 0; if (r !== s) for (const c of a) if (accents(c) !== c) n++; return [r, n]; },
  simple: s => swap(s, /[‘’‚‛′“”„‟″«»–—―‐‑−…]/g, c => ('‘’‚‛′'.includes(c) ? "'" : '“”„‟″«»'.includes(c) ? '"' : c === '…' ? '...' : '-')),
  curly,
};
export const FIRST = ['hidden', 'spaces', 'edges', 'blank'];
/** want: names of STEPS. Returns { text, done: [[name, changes]] }. */
export function cleanUp(s, want) { const done = []; for (const k of Object.keys(STEPS)) if (want.includes(k)) { const [t, n] = STEPS[k](s); s = t; if (n) done.push([k, n]); } return { text: s, done }; }

/* ---------- lines ---------- */
const trimEnd = l => l.length > 1 && l.at(-1) === '' ? [l.slice(0, -1), '\n'] : [l, ''];            // a last line break is not an empty line to sort
/** Cuts a text into lines, sentences or items between commas, and says how to put them back. */
export function pieces(s, unit) {
  if (unit === 'items') { const by = s.includes(',') ? ',' : s.includes(';') ? ';' : '\n'; return [s.split(by === '\n' ? '\n' : new RegExp(`[${by}\\n]`)).map(x => x.trim()).filter(Boolean), by === '\n' ? '\n' : by + ' ', '']; }
  if (unit === 'sentences') return [sentences(s), ' ', '']; const [l, end] = trimEnd(s.split('\n')); return [l, '\n', end];
}
/** mode: first, last (which copy stays), once (only what appears once), repeated (one of each repeated). */
export function dedupe(s, { unit = 'lines', mode = 'first', fold = true, trim = true } = {}) {
  const key = x => { let k = trim ? x.trim().replace(/\s+/g, ' ') : x; if (fold) k = k.toLowerCase(); return k.normalize('NFC'); }, done = (list, all) => all - list.length;
  const run = text => { const [list, glue, end] = pieces(text, unit), count = new Map(), seen = new Map(); for (const x of list) { const k = key(x); if (k) count.set(k, (count.get(k) ?? 0) + 1); } const out = list.filter(x => { const k = key(x); if (!k) return mode === 'first' || mode === 'last'; const n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return mode === 'once' ? count.get(k) === 1 : mode === 'repeated' ? count.get(k) > 1 && n === 1 : mode === 'last' ? n === count.get(k) : n === 1; }); return [out.join(glue) + (out.length ? end : ''), done(out, list.length)]; };
  if (unit !== 'sentences') { const [text, removed] = run(s); return { text, removed }; }
  const seen = new Map(), count = new Map(), paras = s.split('\n').map(p => sentences(p)); for (const p of paras) for (const x of p) count.set(key(x), (count.get(key(x)) ?? 0) + 1); let removed = 0;            // sentences keep their paragraphs
  const out = paras.map(p => { const kept = p.filter(x => { const k = key(x), n = (seen.get(k) ?? 0) + 1; seen.set(k, n); return mode === 'once' ? count.get(k) === 1 : mode === 'repeated' ? count.get(k) > 1 && n === 1 : mode === 'last' ? n === count.get(k) : n === 1; }); removed += p.length - kept.length; return { was: p.length, line: kept.join(' ') }; }).filter(p => !p.was || p.line).map(p => p.line); return { text: out.join('\n'), removed };
}
/** Each different line with how often it appears, most first. */
export function tally(s, { unit = 'lines', fold = true } = {}) { const m = new Map(); for (const x of unit === 'sentences' ? s.split('\n').flatMap(sentences) : pieces(s, unit)[0]) { const v = x.trim().replace(/\s+/g, ' '), k = fold ? v.toLowerCase() : v; if (k) { const o = m.get(k); if (o) o.n++; else m.set(k, { v, n: 1 }); } } return [...m.values()].sort((a, b) => b.n - a.n).map(o => `${o.n}\t${o.v}`).join('\n'); }
/** how: az, za, small, big (by the first number in the line), short, long, reverse, shuffle. */
export function sortLines(s, how, { head = false, random = Math.random } = {}) {
  let [list, end] = trimEnd(s.split('\n')); const top = head ? list.slice(0, 1) : []; list = list.slice(top.length);
  if (how === 'reverse') list.reverse(); else if (how === 'shuffle') { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } }
  else if (how === 'az' || how === 'za') { const c = new Intl.Collator(undefined, { numeric: true, sensitivity: 'variant' }), sign = how === 'az' ? 1 : -1; list = list.map(x => [x.trim(), x]).sort((a, b) => !a[0] - !b[0] || sign * c.compare(a[0], b[0])).map(x => x[1]); }
  else if (how === 'small' || how === 'big') { const num = x => { const m = x.replace(/(\d)[, \u00a0](?=\d{3}(?!\d))/g, '$1').match(/(?:^|[^\p{L}\p{N}.])(-?)(\d+(?:\.\d+)?)/u); return m ? +(m[1] + m[2]) : null; }, sign = how === 'small' ? 1 : -1; list = list.map(x => [num(x), x]).sort((a, b) => (a[0] === null) - (b[0] === null) || sign * ((a[0] ?? 0) - (b[0] ?? 0))).map(x => x[1]); }
  else { const sign = how === 'short' ? 1 : -1; list = list.map(x => [[...x].length, x]).sort((a, b) => sign * (a[0] - b[0])).map(x => x[1]); } return [...top, ...list].join('\n') + end;
}
/** before and after go around each line that is not empty; {n} is the line's number. */
export function wrapLines(s, before, after, from = 1) { let n = from - 1; return s.split('\n').map(l => { if (!l.trim()) return l; n++; const f = x => x.replaceAll('{n}', n); return f(before) + l + f(after); }).join('\n'); }
export const signs = s => s.replace(/\\([nt\\])/g, (_, c) => ({ n: '\n', t: '\t', '\\': '\\' })[c]);                      // \n and \t typed in a box
export const joinWith = (s, glue) => s.split('\n').map(l => l.trim()).filter(Boolean).join(glue);
export const splitAt = (s, at) => (at ? s.split('\n').flatMap(l => l.split(at)).map(x => x.trim()).filter(Boolean).join('\n') : s);
export function filterLines(s, word, keep, { exact = false } = {}) { if (!word) return { text: s, removed: 0 }; const f = x => (exact ? x : x.toLowerCase()).normalize('NFC'), w = f(word), [list, end] = trimEnd(s.split('\n')), out = list.filter(l => f(l).includes(w) === keep); return { text: out.join('\n') + (out.length ? end : ''), removed: list.length - out.length }; }

/* ---------- find ---------- */
const matcher = (what, exact) => new RegExp(what.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'), exact ? 'gu' : 'giu'), solid = c => !!c && /[\p{L}\p{M}\p{N}_]/u.test(c), alone = (s, i, n) => !(solid(charBefore(s, i)) && solid(charAt(s, i))) && !(solid(charAt(s, i + n)) && solid(charBefore(s, i + n)));
function charAt(s, i) { return i < s.length ? String.fromCodePoint(s.codePointAt(i)) : ''; } function charBefore(s, i) { if (i <= 0) return ''; const c = s.charCodeAt(i - 1); return c >= 0xdc00 && c <= 0xdfff && i > 1 ? s.slice(i - 2, i) : s[i - 1]; }
export function replaceAll(s, what, to, { exact = false, whole = false } = {}) { if (!what) return { text: s, n: 0 }; let n = 0; const text = s.replace(matcher(what, exact), (m, i) => { if (whole && !alone(s, i, m.length)) return m; n++; return to; }); return { text, n }; }
/** Places of all matches: [[start, end]]. */
export function findAll(s, what, { exact = false, whole = false } = {}) { const out = []; if (what) for (const m of s.matchAll(matcher(what, exact))) if (!whole || alone(s, m.index, m[0].length)) out.push([m.index, m.index + m[0].length]); return out; }

/* ---------- counting ---------- */
const NO_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+/gu; let cutter; const segments = (s, granularity) => new Intl.Segmenter(undefined, { granularity }).segment(s);
/** Words as Word counts them: anything between spaces that has a letter or number. Languages without spaces are cut with the browser's own dictionary. */
export function words(s) { const out = []; for (const m of s.matchAll(/[^\s—–/]+/g)) { let w = m[0]; if (!/[\p{L}\p{N}]/u.test(w)) continue; if (NO_SPACES.test(w)) { NO_SPACES.lastIndex = 0; if (typeof Intl.Segmenter === 'function') { cutter ??= new Intl.Segmenter(undefined, { granularity: 'word' }); for (const x of cutter.segment(w)) if (x.isWordLike) out.push(x.segment); continue; } } NO_SPACES.lastIndex = 0; w = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, ''); if (w) out.push(w); } return out; }
export function sentences(s) { const out = []; for (const para of s.split('\n')) { let from = 0; for (const m of para.matchAll(/[.!?…]+["'”’)\]]*(\s?)|[。！？]+[」』”’）]*/gu)) { if (m[1] === '') continue; const word = para.slice(Math.max(from, m.index - 12), m.index).match(/[\p{L}.]+$/u)?.[0].toLowerCase() ?? ''; if (m[0].trim() === '.' && (SHORT.has(word) || word.includes('.') || (word.length === 1 && word !== 'i') || (m.index - from < 8 && /^\s*\d+$/.test(para.slice(from, m.index))))) continue; const x = para.slice(from, m.index + m[0].length).trim(); if (x) out.push(x); from = m.index + m[0].length; } const rest = para.slice(from).trim(); if (rest) out.push(rest); } return out; }
const letters = s => { if (/^[\x00-\x7f]*$/.test(s)) return s.length; if (s.length < 3e5 && typeof Intl.Segmenter === 'function') { let n = 0; for (const _ of segments(s, 'grapheme')) n++; return n; } let n = 0; for (const _ of s) n++; return n; };
export function count(s) { const list = words(s), has = x => /[\p{L}\p{N}]/u.test(x); return { chars: letters(s), solid: letters(s.replace(/\s+/g, '')), words: list.length, sentences: sentences(s).filter(has).length, paragraphs: s.split(/\n\s*\n/).filter(x => x.trim()).length, lines: s ? s.split('\n').length : 0, different: new Set(list.map(w => w.toLowerCase())).size }; }
export const seconds = (n, perMinute) => Math.round(n / perMinute * 60);
const COMMON = new Set("a about after all also am an and any are as at be because been before but by can could did do does for from get had has have he her him his how i if in into is it its just like me more my no not of on one only or other our out over said she should so some such than that the their them then there these they this those to too up us very was we were what when where which who will with would you your it's don't i'm".split(' '));
/** The most used words: [[word, times]]. skip: leave out common English words. */
export function mostUsed(s, skip = true, top = 15) { const m = new Map(); for (const w of words(s)) { const k = w.toLowerCase().replace(/’/g, "'"); if (skip && (COMMON.has(k) || [...k].length < 2)) continue; m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, top); }

const GSM = new Set('@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'), TWO = new Set('^{}\\[~]|€\f');
/** How many SMS parts a text needs. Letters outside the basic set (₦, ẹ, emoji, curly quotes) make every part hold only 70. */
export function sms(s) { const odd = new Set(), size = [...s].map(c => { if (GSM.has(c)) return [1, c.length]; if (TWO.has(c)) return [2, c.length]; odd.add(c); return [c.length, c.length]; }), wide = odd.size > 0, sizes = size.map(x => x[wide ? 1 : 0]), used = sizes.reduce((a, b) => a + b, 0), one = wide ? 70 : 160, part = wide ? 67 : 153; if (used <= one) return { parts: used ? 1 : 0, used, room: one - used, odd: [...odd], per: one }; let parts = 1, now = 0; for (const n of sizes) { if (now + n > part) { parts++; now = 0; } now += n; } return { parts, used, room: part - now, odd: [...odd], per: part }; }
/** Length as X (Twitter) counts it: links are 23, emoji and most Asian letters 2. */
export function tweet(s) { let t = s.normalize('NFC'), n = 0; t = t.replace(LINK, () => { n += 23; return ''; }).replace(EMOJI, () => { n += 2; return ''; }); for (const c of t) { const p = c.codePointAt(0); n += p <= 4351 || (p >= 8192 && p <= 8205) || (p >= 8208 && p <= 8223) || (p >= 8242 && p <= 8247) ? 1 : 2; } return n; }

/** Reads a text file: UTF-8, UTF-16 or the old Windows letters. */
export function readBytes(b) { const kind = b[0] === 0xff && b[1] === 0xfe ? 'utf-16le' : b[0] === 0xfe && b[1] === 0xff ? 'utf-16be' : 'utf-8'; let s; try { s = new TextDecoder(kind, { fatal: kind === 'utf-8' }).decode(b); } catch { s = new TextDecoder('windows-1252').decode(b); } return s.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'); }
