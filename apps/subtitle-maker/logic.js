// Subtitles as plain data: reading and writing files, times, checks and repairs. Nothing here touches the page. Times are whole milliseconds.
export const MOST = 6000;
export const LONGEST = 600;
const HOURS = 24 * 3600000;
export const RATES = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
export const RULES = { cps: 20, max: 42, rows: 2, least: 800, most: 7000, gap: 80 };
/** A line: { from, to, text, two (second language), top (shown at the top) }. Lines are never changed in place, so undo can keep old lists. */
export const cue = (from, to, text, more = {}) => ({ from: Math.max(0, Math.round(from)), to: Math.max(0, Math.round(to)), text, two: '', top: false, ...more });
export const inOrder = l => l.map((c, i) => [c, i]).sort((a, b) => a[0].from - b[0].from || a[0].to - b[0].to || a[1] - b[1]).map(x => x[0]);

/* ---------- times ---------- */
/** "1:02:03,450", "1:02.5", "62.5" as milliseconds, or null. */
export function readTime(s) {
  const m = /^(?:(?:(\d{1,3}):)?(\d{1,3}):)?(\d{1,6})(?:[.,](\d{1,3})\d*)?$/.exec(String(s).trim().replace(/\s+/g, '')); if (!m) return null;
  const ms = ((+(m[1] ?? 0) * 60 + +(m[2] ?? 0)) * 60 + +m[3]) * 1000 + +(m[4] ?? '0').padEnd(3, '0'); return ms <= HOURS ? ms : null;
}
const two = n => String(n).padStart(2, '0');
export const stamp = (ms, mark = ',') => { ms = Math.max(0, Math.round(ms)); return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)}${mark}${String(ms % 1000).padStart(3, '0')}`; };
/** Short, for people: 1:02.35 or 1:00:02.35. digits: how many after the point. */
export function clock(ms, digits = 2) { const u = 10 ** (3 - digits), v = Math.max(0, Math.floor(ms / u) * u), h = Math.floor(v / 3600000), m = Math.floor(v / 60000) % 60, s = Math.floor(v / 1000) % 60; return `${h ? `${h}:${two(m)}` : m}:${two(s)}${digits ? '.' + String(v % 1000).padStart(3, '0').slice(0, digits) : ''}`; }

/* ---------- letters ---------- */
export const CODES = ['utf-8', 'windows-1252', 'windows-1250', 'windows-1251', 'windows-1253', 'windows-1254', 'windows-1255', 'windows-1256', 'windows-1258', 'windows-874', 'shift_jis', 'euc-jp', 'gb18030', 'big5', 'euc-kr', 'utf-16le', 'utf-16be'];
const COMMON = { 'windows-1251': 'оеаинтслвр', 'windows-1253': 'αοιετσνηυρ', 'windows-1255': 'יוהלאתברמש', 'windows-1256': 'اليومنتربدع', 'windows-874': 'านรอกเงมยล', shift_jis: 'のいにたはをしがとてでなかっもるりすあ', 'euc-jp': 'のいにたはをしがとてでなかっもるりすあ', gb18030: '的一是不了在我有他这你们说要来就', big5: '的一是不了在我有他這你們說要來就', 'euc-kr': '이다는을가에하고지의은나사아기도' };
export const decodeAs = (bytes, code) => { try { return new TextDecoder(code).decode(bytes).replace(/^\ufeff/, ''); } catch { return new TextDecoder().decode(bytes); } };
const strict = (bytes, code) => { try { return new TextDecoder(code, { fatal: true }).decode(bytes); } catch { return null; } };
const CP = (() => { const m = new Map(); try { const d = new TextDecoder('windows-1252'); for (let i = 128; i < 256; i++) m.set(d.decode(Uint8Array.of(i)), i); } catch { /* not known here */ } return m; })();
/** Repairs letters that were saved twice ("cafÃ©" to "café"), line by line. */
export const mend = s => s.split('\n').map(l => { if (!/[ÃÂâÐÑØÙÄÅ]/.test(l)) return l; const b = []; for (const ch of l) { const c = ch.charCodeAt(0), v = c < 128 ? c : CP.get(ch) ?? (c < 256 ? c : -1); if (v < 0 || ch.length > 1) return l; b.push(v); } return strict(Uint8Array.from(b), 'utf-8') ?? l; }).join('\n');
/** Finds out how the letters of a file were saved: { text, code, mended }. */
export function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return { text: decodeAs(bytes, 'utf-16le'), code: 'utf-16le', mended: false };
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return { text: decodeAs(bytes, 'utf-16be'), code: 'utf-16be', mended: false };
  const head = bytes.subarray(0, 4000); let even = 0, odd = 0; head.forEach((v, i) => { if (!v) i % 2 ? odd++ : even++; });
  if (odd > head.length / 6) return { text: decodeAs(bytes, 'utf-16le'), code: 'utf-16le', mended: false }; if (even > head.length / 6) return { text: decodeAs(bytes, 'utf-16be'), code: 'utf-16be', mended: false };
  const good = strict(bytes, 'utf-8'); if (good !== null) { const text = good.replace(/^\ufeff/, ''), m = mend(text); return { text: m, code: 'utf-8', mended: m !== text }; }
  // Some letters only stand at the end of a word (Hebrew, Greek, Arabic): in the middle they show that the guess is wrong.
  // Old files: letters above 127 stand among plain letters in European languages, and on their own in other scripts.
  let high = 0, mixed = 0; const plain = v => (v >= 65 && v <= 90) || (v >= 97 && v <= 122); for (let i = 0; i < bytes.length; i++) if (bytes[i] > 127) { high++; if (plain(bytes[i - 1]) || plain(bytes[i + 1])) mixed++; }
  if (mixed < high * 0.35) {
    let best = null; for (const [code, set] of Object.entries(COMMON)) { const double = /jis|jp|gb|big|kr/.test(code), s = double ? strict(bytes, code) : decodeAs(bytes, code); if (s === null) continue; let all = 0, hit = 0; for (const c of s) if (c > '\x7f' && /\p{L}|\p{M}/u.test(c)) { all++; if (set.includes(c)) hit++; else if (/\p{Lu}/u.test(c)) hit -= 0.5; } for (const _ of s.matchAll(/[ךםןףץ](?=[א-ת])|[ςةى](?=\p{L})/gu)) hit -= 1.5; const score = all ? hit / all * Math.min(1, all / (double ? high / 2 : high) * 1.1) : 0; if (!best || score > best.score) best = { code, score, s }; }
    if (best?.score > 0.12) return { text: best.s, code: best.code, mended: false };
  }
  const s = decodeAs(bytes, 'windows-1252'), n = re => (s.match(re) ?? []).length, code = n(/\p{L}[³¹œ¿¶]|[³¹œ¿¶]\p{Ll}|\p{L}[êñæ][³¿œ]/gu) > high * 0.12 ? 'windows-1250' : n(/[ðýþÝÞÐ]/g) > high * 0.2 ? 'windows-1254' : 'windows-1252'; return { text: decodeAs(bytes, code), code, mended: false };
}

/* ---------- reading ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'", lrm: '\u200e', rlm: '\u200f' }, unent = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, k) => (k[0] === '#' ? (v => (v > 0 && v < 0x110000 ? String.fromCodePoint(v) : ''))(k[1].toLowerCase() === 'x' ? parseInt(k.slice(2), 16) : +k.slice(1)) : ENT[k.toLowerCase()] ?? m));
/** Only slanted, bold and underlined words are kept from what a file says about looks. */
const tags = (s, note) => s.replace(/<\s*(\/?)\s*([a-z]+|\d[\d:.]*)((?:[\s.][^>]*)?)>/gi, (m, end, k, rest) => { k = k.toLowerCase(); if (/^[ibu]$/.test(k)) return `<${end}${k}>`; if (k === 'v') return end || !rest.trim() ? '' : `${rest.replace(/^\.\S+/, '').trim()}: `; if (/^(font|c|ruby|rt|lang|span)$/.test(k) || /^\d/.test(k)) { if (k === 'font') note.lost = true; return ''; } return m; });
const tidy = s => s.split('\n').map(l => l.replace(/[ \t\u00a0]+/g, ' ').trim()).filter(Boolean).join('\n').replace(/<([ibu])>\s*<\/\1>/g, '').slice(0, LONGEST);
const braces = (s, note) => { let top = false; const text = s.replace(/\{\\([^}]*)\}/g, (m, k) => { if (/(^|\\)(an[789]|a[567])(?!\d)/.test(k)) top = true; else if (/(^|\\)(pos|c&|1c|fn|fs\d|move)/.test(k)) note.lost = true; return [...k.matchAll(/(?:^|\\)([ibu])([01])(?!\d)/g)].map(x => `<${x[2] === '1' ? '' : '/'}${x[1]}>`).join(''); }); return { text, top }; };
/** Closes what was left open, so a slanted word cannot slant the rest of the film. */
export const closed = s => { let out = s; for (const k of 'ibu') { const a = (s.match(new RegExp(`<${k}>`, 'g')) ?? []).length, b = (s.match(new RegExp(`</${k}>`, 'g')) ?? []).length; if (a > b) out += `</${k}>`.repeat(a - b); else if (b > a) out = `<${k}>`.repeat(b - a) + out; } return out; };
const T = String.raw`(\d{1,3}\s*:\s*\d{1,2}\s*:\s*\d{1,2}(?:\s*[.,:]\s*\d{1,3})?|\d{1,3}\s*:\s*\d{1,2}\s*[.,]\s*\d{1,3})`, ARROW = new RegExp(String.raw`^\s*${T}\s*(?:-{1,3}|[–—])\s*>\s*${T}(.*)$`), COMMA = /^\s*(\d+:\d{2}:\d{2}\.\d{1,3})\s*,\s*(\d+:\d{2}:\d{2}\.\d{1,3})\s*$/;
const when = s => { const x = s.replace(/\s+/g, '').replace(/^(\d+:\d+:\d+):(\d+)$/, '$1.$2'); return readTime(x) ?? 0; };

function arrows(rows, note, vtt, sbv) {
  const out = [], at = []; rows.forEach((r, i) => { const m = (sbv ? COMMA : ARROW).exec(r); if (m) at.push([i, m]); }); let number = null;
  at.forEach(([i, m], k) => {
    const stop = at[k + 1]?.[0] ?? rows.length; let l = rows.slice(i + 1, stop); const above = i ? rows[i - 1].trim() : ''; if (/^\d+$/.test(above)) number = +above;
    if (vtt) { const gap = l.findIndex(x => !x.trim()); if (gap >= 0) l = l.slice(0, gap); }                                                  // names and notes stand after an empty row
    else if (!sbv && k < at.length - 1) { const last = l.at(-1)?.trim() ?? ''; if (/^\d+$/.test(last) && (!l.at(-2)?.trim() || (number !== null && +last === number + 1))) l.pop(); }
    let raw = l.join('\n'), top = false; if (/\{\\/.test(raw)) { const b = braces(raw, note); raw = b.text; top = b.top; } const line = /\bline:\s*(-?\d+(?:\.\d+)?)(%?)/.exec(m[3] ?? ''); if (line && (line[2] ? +line[1] < 40 : +line[1] >= 0 && +line[1] < 6)) top = true;
    let text = tags(raw, note); if (vtt || /&(amp|lt|gt|nbsp|#\d+);/.test(text)) text = unent(text); out.push(cue(when(m[1]), when(m[2]), closed(tidy(text)), { top }));
  }); return out;
}
function ass(rows, note) {
  let order = ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'], events = false; const out = [];
  for (const r of rows) {
    if (/^\s*\[/.test(r)) { events = /\[events\]/i.test(r); continue; } if (!events) continue; const f = /^\s*format\s*:\s*(.*)$/i.exec(r); if (f) { order = f[1].toLowerCase().split(',').map(s => s.trim()); continue; }
    const d = /^\s*dialogue\s*:\s*(.*)$/i.exec(r); if (!d) continue; const parts = d[1].split(','), get = k => parts[order.indexOf(k)] ?? '', last = parts.slice(order.length - 1).join(','); if (/\\p[1-9]/.test(last)) { note.lost = true; continue; }
    const b = braces(last, note), text = closed(tidy(b.text.replace(/\{[^}]*\}/g, '').replace(/\\N/g, '\n').replace(/\\n|\\h/g, ' '))); if (text) out.push(cue(readTime(get('start')) ?? 0, readTime(get('end')) ?? 0, text, { top: b.top }));
  } return inOrder(out);
}
function lrc(rows) {
  const l = []; let shift = 0; for (const r of rows) { const o = /^\s*\[offset:\s*([+-]?\d+)\s*\]/i.exec(r); if (o) { shift = +o[1]; continue; } const m = /^((?:\s*\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\])+)(.*)$/.exec(r); if (!m) continue; for (const x of m[1].matchAll(/\[(\d+):(\d+)(?:[.:](\d+))?\]/g)) l.push({ at: (+x[1] * 60 + +x[2]) * 1000 + +(x[3] ?? '0').padEnd(3, '0'), text: tidy(m[2].replace(/<\d+:\d+[.:]\d+>/g, '')) }); }
  l.sort((a, b) => a.at - b.at); return l.flatMap((x, i) => (x.text ? [cue(x.at - shift, Math.min((l[i + 1]?.at ?? x.at + 5000), x.at + 10000) - shift, x.text)] : []));
}
function frames(rows, note) {
  let fps = 23.976; const out = []; for (const r of rows) { const m = /^\s*\{(\d+)\}\{(\d*)\}(.*)$/.exec(r); if (!m) continue; if (!out.length && +m[1] <= 1 && /^\s*\d+(\.\d+)?\s*$/.test(m[3])) { fps = +m[3]; note.told = true; continue; } let s = m[3], slant = false; s = s.replace(/\{([^}]*)\}/g, (_, k) => { if (/^y:.*i/i.test(k)) slant = true; else note.lost = true; return ''; }).replace(/\|/g, '\n').replace(/^\/|\n\//g, x => { slant = true; return x.length > 1 ? '\n' : ''; }); s = tidy(s); if (s) out.push([+m[1], +m[2] || 0, slant ? `<i>${s}</i>` : s]); }
  note.fps = fps; return out.map(([a, b, s], i) => cue(a / fps * 1000, (b || Math.min(out[i + 1]?.[0] ?? Infinity, a + fps * 4)) / fps * 1000, s));
}
/** Understands .srt, .vtt, .sbv, .ass/.ssa, .lrc and .sub (with picture numbers). { kind, cues, lost, fps }, or null when it is ordinary text. */
export function readSubs(text) {
  const rows = text.replace(/\r\n?/g, '\n').split('\n'), note = { lost: false }, some = re => rows.filter(r => re.test(r)).length; let kind = null, cues = [];
  if (/^\s*WEBVTT/.test(text)) { kind = 'vtt'; if (/^STYLE\b|::cue/m.test(text)) note.lost = true; cues = arrows(rows, note, true); }
  else if (some(ARROW)) { kind = 'srt'; cues = arrows(rows, note); }
  else if (/^\s*dialogue\s*:/im.test(text) && /\[events\]/i.test(text)) { kind = 'ass'; cues = ass(rows, note); }
  else if (some(COMMA)) { kind = 'sbv'; cues = arrows(rows, note, false, true); }
  else if (some(/^\s*\{\d+\}\{\d*\}/) > rows.length / 4) { kind = 'sub'; cues = frames(rows, note); }
  else if (some(/^\s*\[\d{1,3}:\d{1,2}([.:]\d{1,3})?\]/) > rows.length / 4) { kind = 'lrc'; cues = lrc(rows); }
  return kind ? { kind, cues: cues.slice(0, MOST), more: Math.max(0, cues.length - MOST), ...note } : null;
}

/* ---------- words and rows ---------- */
export const plain = s => s.replace(/<\/?[ibu]>/g, '');
const WIDE = /[\u1100-\u115f\u2e80-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\u{20000}-\u{3ffff}]/u, GLUED = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u2e80-\u9fff\uff00-\uffef]/, MARK = /\p{M}|\p{Cf}/u;
/** How wide words are: Chinese, Japanese and Korean signs count twice, marks above letters not at all. */
export const width = s => { let n = 0; for (const c of plain(s)) n += c === '\n' || MARK.test(c) ? 0 : WIDE.test(c) ? 2 : 1; return n; };
/** Words with { w, gap (a space stood before it) }. Scripts without spaces are cut between their words. */
function words(text) {
  const out = []; for (const [k, w] of text.split(/\s+/).filter(Boolean).entries()) { if (!GLUED.test(w) || width(w) < 8) { out.push({ w, gap: k > 0 }); continue; } let l = [...w]; try { l = [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(w)].map(x => x.segment); } catch { /* sign by sign */ }
    l.forEach((x, i) => { if (i && /^[\p{P}\p{M}ー]/u.test(x) && !/^[(（「『《]/.test(x)) out.at(-1).w += x; else out.push({ w: x, gap: !i && k > 0 }); }); } return out;
}
const glue = l => l.map((x, i) => (i && x.gap ? ' ' : '') + x.w).join(''), ends = w => (/[.!?…。！？؟۔।]["'”’»)\]]*(<\/[ibu]>)*$/.test(w) ? 3 : /[,;:،、，；–—-]["'”’»)\]]*(<\/[ibu]>)*$/.test(w) ? 2 : 0);
/** Cuts a list of words into n parts of similar width, none wider than `cap` when that is possible, best after a comma or full stop. */
function share(l, n, cap) {
  const at = [0]; for (const x of l) at.push(at.at(-1) + width(x.w) + (x.gap ? 1 : 0)); const total = at.at(-1), want = total / n, N = l.length, size = (a, b) => at[b] - at[a] - (l[a].gap ? 1 : 0); let best = Array(N + 1).fill(Infinity); best[0] = 0; const from = [];
  for (let k = 1; k <= n; k++) { const next = Array(N + 1).fill(Infinity), back = []; for (let j = k; j <= N; j++) for (let i = j - 1; i >= k - 1; i--) { if (best[i] === Infinity) continue; const w = size(i, j), over = Math.max(0, w - cap); if (over && i < j - 1) break; const c = best[i] + ((w - want) / want) ** 2 + over * 9 - (j < N ? ends(l[j - 1].w) * 0.06 : 0) + (j < N && l[j - 1].w.length < 3 ? 0.03 : 0) - (k === n && w >= want ? 0.02 : 0); if (c < next[j]) { next[j] = c; back[j] = i; } } from.push(back); best = next; }
  if (best[N] === Infinity) return null; const cuts = [N]; for (let k = n - 1; k >= 0; k--) cuts.unshift(from[k][cuts[0]]); return cuts.slice(1).map((c, i) => l.slice(cuts[i], c));
}
const talk = s => /^(<[ibu]>)*[-–—‐]/.test(s.trim()), dialogue = s => { const r = s.split('\n'); return r.length > 1 && r.filter(talk).length > 1; };
/** Puts words on as few even rows as fit. Two people talking ("- Yes. - No.") keep a row each. */
export function wrap(text, max = RULES.max) { if (dialogue(text) && text.split('\n').every(r => width(r) <= max)) return text; const one = tidy(text).replace(/\n/g, ' ').replace(/([\u3000-\u9fff\uff00-\uffef]) (?=[\u3000-\u9fff\uff00-\uffef])/g, '$1'); if (width(one) <= max) return one; const l = words(one); for (let n = Math.max(2, Math.ceil(width(one) / max)); n <= l.length; n++) { const p = share(l, n, max); if (p?.every(x => width(glue(x)) <= max)) return p.map(glue).join('\n'); } return one; }
/** Cuts longer words into parts that each fit in one subtitle. */
export function cut(text, max = RULES.max, rows = RULES.rows) { const cap = Math.floor(max * rows * 0.94), one = tidy(text).replace(/\n/g, ' '); if (width(one) <= cap) return [wrap(one, max)]; const l = words(one); for (let n = Math.ceil(width(one) / cap); n <= l.length; n++) { const p = share(l, n, cap); if (p?.every(x => width(glue(x)) <= cap)) return p.map(x => wrap(glue(x), max)); } return [one]; }
/** A pasted text as single subtitles. byRow: every row is one; otherwise sentences are kept together or cut. */
export function pieces(text, { max = RULES.max, byRow = false } = {}) {
  const rows = text.replace(/\r\n?/g, '\n').split('\n').map(r => r.replace(/\s+/g, ' ').trim()).filter(Boolean); if (byRow) return rows.map(r => r.slice(0, LONGEST)).flatMap(r => (width(r) > max * RULES.rows ? cut(r, max) : [wrap(r, max)]));
  return rows.flatMap(r => { const s = r.split(/(?<=[.!?…؟۔।]["'”’»)\]]*)\s+(?=[\p{Lu}\p{Lo}\p{N}"'“‘«¿¡(\[-])|(?<=[。！？])/u).filter(x => x.trim()), out = []; for (const x of s) { const last = out.at(-1); if (last !== undefined && width(last) + width(x) < max && (width(last) < 18 || width(x) < 18)) out[out.length - 1] = `${last} ${x}`; else out.push(x); } return out.flatMap(x => cut(x, max)); });
}

/* ---------- writing ---------- */
const say = (c, which) => (which === 'two' ? c.two : which === 'both' ? [c.text, c.two].filter(s => s.trim()).join('\n') : c.text).split('\n').map(s => s.trim()).filter(Boolean).join('\n');
const filled = (l, which) => inOrder(l).map(c => ({ ...c, say: say(c, which) })).filter(c => plain(c.say).trim() && c.to > c.from);
export const toSrt = (l, which = 'one') => filled(l, which).map((c, i) => `${i + 1}\r\n${stamp(c.from)} --> ${stamp(c.to)}\r\n${c.top ? '{\\an8}' : ''}${c.say.replace(/\n/g, '\r\n')}\r\n`).join('\r\n');
export const toVtt = (l, which = 'one') => 'WEBVTT\n\n' + filled(l, which).map(c => `${stamp(c.from, '.')} --> ${stamp(c.to, '.')}${c.top ? ' line:8%' : ''}\n${c.say.replace(/&/g, '&amp;').replace(/<(?!\/?[ibu]>)/g, '&lt;').replace(/-->/g, '--&gt;')}\n`).join('\n');
export function toLrc(l, which = 'one') { const s = ms => { const v = Math.round(ms / 10); return `[${two(Math.floor(v / 6000))}:${two(Math.floor(v / 100) % 60)}.${two(v % 100)}]`; }, f = filled(l, which); return f.map((c, i) => `${s(c.from)}${plain(c.say).replace(/\n/g, ' ')}\r\n${i === f.length - 1 || f[i + 1].from - c.to > 600 ? s(c.to) + '\r\n' : ''}`).join(''); }
/** Only the words, as paragraphs: a longer pause starts a new one. times: one row for each subtitle with its time. */
export function toText(l, which = 'one', times = false) { const f = filled(l, which); if (times) return f.map(c => `${clock(c.from, 0)}  ${plain(c.say).replace(/\n/g, ' ')}`).join('\r\n') + '\r\n'; let out = '', last = null; for (const c of f) { const s = plain(c.say).replace(/\n/g, which === 'both' ? '\r\n' : ' '); out += last === null ? s : (which === 'both' ? '\r\n\r\n' : c.from - last > 2500 || talk(s) ? '\r\n\r\n' : ' ') + s; last = c.to; } return out + '\r\n'; }
export const FILES = { srt: toSrt, vtt: toVtt, lrc: toLrc, txt: toText, times: (l, w) => toText(l, w, true) };
/** Stretches of time in which the same words stay on the picture: [{ from, to, text }]. For tracks that show one text at a time. */
export function stretches(l, which = 'one') { const f = filled(l, which), at = [...new Set(f.flatMap(c => [c.from, c.to]))].sort((a, b) => a - b), out = []; let k = 0, on = []; for (let i = 0; i < at.length - 1; i++) { on = on.filter(c => c.to > at[i]); while (k < f.length && f[k].from <= at[i]) on.push(f[k++]); const text = on.map(c => c.say).join('\n'); if (text) { const last = out.at(-1); if (last?.to === at[i] && last.text === text) last.to = at[i + 1]; else out.push({ from: at[i], to: at[i + 1], text }); } } return out; }

/* ---------- moving times ---------- */
/** Changes the times of the lines for which pick(line, place) is true. Lines pushed before the start keep at least a moment. */
export const retime = (l, f, pick = () => true) => l.map((c, i) => { if (!pick(c, i)) return c; const from = Math.max(0, Math.round(f(c.from))), to = Math.max(from + 1, Math.round(f(c.to))); return from === c.from && to === c.to ? c : { ...c, from, to: Math.min(HOURS, to) }; });
export const move = (l, ms, pick) => retime(l, v => v + ms, pick);
/** Moves and stretches so that time a.is becomes a.should and b.is becomes b.should. Null when the two points cannot be right. */
export function stretch(l, a, b) { const k = (b.should - a.should) / (b.is - a.is); if (!Number.isFinite(k) || k < 0.5 || k > 2) return null; return { cues: retime(l, v => a.should + (v - a.is) * k), k }; }
/** The same pictures shown at another speed: a film of 25 pictures a second lasts longer at 23.976. */
export const respeed = (l, from, to) => retime(l, v => v * from / to);
export const at = (l, ms) => l.filter(c => c.from <= ms && ms < c.to);
/** The place of the line that is spoken at a moment, or of the last one before it (-1: none yet). */
export function near(l, ms) { let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (l[m].from <= ms) a = m + 1; else b = m; } return a - 1; }

/* ---------- lines ---------- */
export const put = (l, i, more) => l.map((c, k) => (k === i ? { ...c, ...more } : c));
/** Cuts a line in two at a place in its words (or in the middle), sharing its time by the length of the words. */
export function split(l, i, place = -1) {
  const c = l[i], flat = c.text; let a, b; if (place > 0 && place < flat.length && flat.slice(0, place).trim() && flat.slice(place).trim()) { a = flat.slice(0, place); b = flat.slice(place); } else { const p = share(words(flat.replace(/\n/g, ' ')), 2, Infinity); if (!p) return null; a = glue(p[0]); b = glue(p[1]); }
  a = tidy(a); b = tidy(b); for (const k of 'ibu') if ((a.match(new RegExp(`<${k}>`, 'g')) ?? []).length > (a.match(new RegExp(`</${k}>`, 'g')) ?? []).length) { a += `</${k}>`; b = `<${k}>${b}`; } if (!plain(a).trim() || !plain(b).trim()) return null;
  const mid = c.from + Math.round((c.to - c.from) * (width(a) + 3) / (width(a) + width(b) + 6)); let ta = c.two, tb = ''; if (c.two.trim()) { const p = share(words(c.two.replace(/\n/g, ' ')), 2, Infinity); if (p) { ta = glue(p[0]); tb = glue(p[1]); } } return [...l.slice(0, i), { ...c, text: a, two: ta, to: mid }, { ...c, text: b, two: tb, from: mid }, ...l.slice(i + 1)];
}
const both = (a, b) => [a, b].filter(s => s.trim()).join(' ');
export const join = (l, i, max) => (l[i + 1] ? [...l.slice(0, i), { ...l[i], to: Math.max(l[i].to, l[i + 1].to), text: wrap(both(l[i].text, l[i + 1].text), max), two: both(l[i].two, l[i + 1].two) && wrap(both(l[i].two, l[i + 1].two), max) }, ...l.slice(i + 2)] : l);
/** Puts a new line in its place by time. { cues, i }. */
export function add(l, c) { let i = l.findIndex(x => x.from > c.from); if (i < 0) i = l.length; return { cues: [...l.slice(0, i), c, ...l.slice(i)], i }; }
/** How long words need: never too short to read, never longer than needed. */
export const needs = (text, r = RULES) => Math.min(r.most, Math.max(r.least + 200, Math.ceil(width(text) / Math.min(r.cps, 15) * 1000)));
/** Gives each line the words of another list that are shown at the same time, as its second language. { cues, left } (left: how many found no line). */
export function pair(l, others) { const put2 = l.map(() => []); let left = 0; for (const o of others) { let best = -1, most = 0; for (let i = 0; i < l.length; i++) { const v = Math.min(l[i].to, o.to) - Math.max(l[i].from, o.from); if (v > most) { most = v; best = i; } } if (best < 0) left++; else put2[best].push(o.text); } return { cues: l.map((c, i) => ({ ...c, two: put2[i].join('\n') })), left }; }

/* ---------- checking and repairing ---------- */
export const KINDS = ['empty', 'back', 'again', 'over', 'short', 'fast', 'wide', 'rows', 'long'];
const same = (a, b) => plain(a).trim().toLowerCase() === plain(b).trim().toLowerCase(), first = s => s.split('\n')[0], last = s => s.split('\n').at(-1);
/** Everything worth a look: [{ i, kind }]. The list is in order of time. */
export function problems(l, r = RULES) {
  const out = []; l.forEach((c, i) => {
    const text = plain(c.text), ms = c.to - c.from, w = width(text), bad = kind => out.push({ i, kind }), n = l[i + 1], p = l[i - 1]; if (!text.trim()) { bad('empty'); return; } if (ms <= 0) { bad('back'); return; }
    if (p && c.from - p.to < 400 && c.from >= p.from && (same(p.text, c.text) || (first(c.text) !== c.text && same(last(p.text), first(c.text)) && width(first(c.text)) > 8))) bad('again');
    if (n && n.from < c.to - 1) bad('over'); if (ms < r.least && w > 2) bad('short'); else if (w / ms * 1000 > r.cps + 0.5) bad('fast'); if (ms > r.most + 500 && w / ms * 1000 < 6) bad('long'); const rows = c.text.split('\n'); if (rows.some(x => width(x) > r.max)) bad('wide'); if (rows.length > r.rows) bad('rows');
  }); return out;
}
/** Subtitles from automatic captions repeat the row above in every line. This keeps each row once. */
export function unroll(l) { const out = []; for (const c of l) { const p = out.at(-1); if (p && c.from - p.to < 400) { let rows = c.text.split('\n'), old = p.text.split('\n'); if (same(p.text, c.text)) { out[out.length - 1] = { ...p, to: Math.max(p.to, c.to) }; continue; } let k = 0; for (let n = Math.min(rows.length, old.length); n > 0; n--) if (rows.slice(0, n).every((x, i) => same(x, old[old.length - n + i])) && width(rows.slice(0, n).join('')) > 8) { k = n; break; } if (k) { rows = rows.slice(k); if (!rows.some(x => plain(x).trim())) { out[out.length - 1] = { ...p, to: Math.max(p.to, c.to) }; continue; } out.push({ ...c, text: rows.join('\n') }); continue; } } out.push(c); } return out; }
/** Repairs the given kinds of problem without ever changing a word. */
export function fix(l, kinds = KINDS, r = RULES) {
  const on = k => kinds.includes(k); let out = inOrder(l); if (on('empty')) out = out.filter(c => plain(c.text).trim() || c.two.trim()); if (on('back')) out = out.map(c => (c.to > c.from ? c : { ...c, to: c.from + needs(c.text, r) })); if (on('again')) out = unroll(out);
  if (on('wide') || on('rows')) out = out.flatMap(c => {
    const rows = c.text.split('\n'); if (!((on('wide') && rows.some(x => width(x) > r.max)) || (on('rows') && rows.length > r.rows))) return [c]; const w = wrap(c.text, r.max); if (w.split('\n').length <= r.rows) return [{ ...c, text: w }];
    const p = cut(c.text, r.max, r.rows), total = p.reduce((n, x) => n + width(x) + 3, 0); if (p.length < 2 || c.to - c.from < p.length * 500) return [{ ...c, text: w }]; let a = 0; const other = c.two.trim() ? (share(words(c.two.replace(/\n/g, ' ')), p.length, Infinity) ?? [words(c.two)]).map(glue) : []; return p.map((text, i) => { const from = c.from + (c.to - c.from) * a / total; a += width(text) + 3; return cue(from, c.from + (c.to - c.from) * a / total, closed(text), { top: c.top, two: other[i] ?? '' }); });
  });
  if (on('long')) out = out.map(c => (c.to - c.from > r.most + 500 && width(c.text) / (c.to - c.from) * 1000 < 6 ? { ...c, to: c.from + Math.max(3000, needs(c.text, r)) } : c));
  if (on('over')) out = out.reduce((a, c) => { const p = a.at(-1); if (p && p.to > c.from) { if (c.from - p.from >= Math.min(r.least, p.to - p.from)) a[a.length - 1] = { ...p, to: Math.max(p.from + 1, c.from - Math.min(r.gap, (c.from - p.from) / 4)) }; else { a[a.length - 1] = { ...p, to: Math.max(p.to, c.to), text: [p.text, c.text].join('\n'), two: [p.two, c.two].filter(s => s.trim()).join('\n') }; return a; } a[a.length - 1].to = Math.round(a.at(-1).to); } a.push(c); return a; }, []);
  if (on('short') || on('fast')) out = out.map((c, i, all) => { const w = width(c.text), ms = c.to - c.from, want = Math.max(on('short') ? r.least : 0, on('fast') ? Math.ceil(w / r.cps * 1000) : 0); if (ms >= want || w <= 0) return c; const room = Math.max(c.to, (all[i + 1]?.from ?? Infinity) - r.gap), to = Math.min(c.from + want, room), before = Math.max((all[i - 1]?.to ?? 0) + r.gap, c.from - 500), from = to - c.from >= want ? c.from : Math.min(c.from, Math.max(before, to - want)); return { ...c, from: Math.round(from), to: Math.round(to) }; }).reduce((a, c) => { const p = a.at(-1); a.push(p && p.to > c.from && p.from < c.from - 200 && on('over') ? { ...c, from: Math.min(p.to, c.to - 1) } : c); return a; }, []);
  return out;
}

/* ---------- cleaning and replacing ---------- */
const empty = l => l.filter(c => plain(c.text).trim() || c.two.trim());
export const CLEAN = {
  sounds: l => empty(l.map(c => { const text = tidy(c.text.replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）|♪+[^♪]*♪+|[♪♫#]{1,3}(?=\s|$)/g, '').replace(/^(\s*<[ibu]>)?\s*[-–—]?\s*:?\s*$/gm, '')); return text === c.text ? c : { ...c, text }; })),
  names: l => l.map(c => { const text = c.text.replace(/^((?:<[ibu]>)*[-–—]?\s*)(?:[\p{Lu}\p{N}][\p{Lu}\p{N} .'’-]{1,28}|\p{Lu}\p{Ll}{1,14}(?: \p{Lu}\p{Ll}{1,14}){0,2}):\s+(?=\S)/gmu, '$1'); return text === c.text ? c : { ...c, text }; }),
  looks: l => l.map(c => (plain(c.text) === c.text && plain(c.two) === c.two && !c.top ? c : { ...c, text: plain(c.text), two: plain(c.two), top: false })),
  ends: l => l.map(c => { const text = c.text.replace(/\.{3}/g, '…').replace(/ +([,.!?])/g, '$1').replace(/([,!?])(?=\p{L})/gu, '$1 ').replace(/''|``/g, '"'); return text === c.text ? c : { ...c, text }; }),
};
const safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Finds words in both languages. { cues, n (how often) }. whole: only complete words. */
export function replace(l, find, by, { exact = false, whole = false } = {}) { let n = 0; if (!find) return { cues: l, n }; const re = new RegExp((whole ? '(?<![\\p{L}\\p{N}])' : '') + safe(find) + (whole ? '(?![\\p{L}\\p{N}])' : ''), exact ? 'gu' : 'giu'), swap = s => s.replace(re, () => { n++; return by; }); return { cues: l.map(c => { const text = swap(c.text), t2 = swap(c.two); return text === c.text && t2 === c.two ? c : { ...c, text: text.slice(0, LONGEST), two: t2.slice(0, LONGEST) }; }), n }; }

/* ---------- a kept piece of work ---------- */
export const LOOK = { size: 'm', colour: '#ffffff', back: 'edge', place: 'bottom', bold: true };
export const newWork = (id, more = {}) => ({ id, changed: 0, name: '', file: null, cues: [], cps: RULES.cps, max: RULES.max, second: false, look: { ...LOOK }, ...more });
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), time = v => (Number.isFinite(v) ? Math.min(HOURS, Math.max(0, Math.round(v))) : 0), one = (v, l, d) => (l.includes(v) ? v : d);
/** Anything that was saved or comes from a backup file, made safe. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id || !Array.isArray(d.cues)) return null; const k = d.look && typeof d.look === 'object' ? d.look : {};
  return newWork(d.id.slice(0, 40), { changed: Number.isFinite(d.changed) ? d.changed : 0, name: str(d.name, 120), file: d.file && typeof d.file === 'object' ? { name: str(d.file.name, 200), size: Number.isFinite(d.file.size) ? d.file.size : 0 } : null, second: d.second === true, cps: Math.min(40, Math.max(8, Math.round(+d.cps) || RULES.cps)), max: Math.min(100, Math.max(10, Math.round(+d.max) || RULES.max)),
    cues: inOrder(d.cues.filter(c => c && typeof c === 'object').slice(0, MOST).map(c => cue(time(c.from), time(c.to), str(c.text, LONGEST), { two: str(c.two, LONGEST), top: c.top === true }))),
    look: { size: one(k.size, ['s', 'm', 'l', 'xl'], 'm'), colour: /^#[\da-f]{6}$/i.test(k.colour) ? k.colour : LOOK.colour, back: one(k.back, ['edge', 'box', 'soft'], 'edge'), place: one(k.place, ['bottom', 'middle', 'top'], 'bottom'), bold: k.bold !== false } });
}
export function readBackup(text) { let j; try { j = JSON.parse(text); } catch { return null; } return j?.app === 'subtitle-maker' && Array.isArray(j.docs) ? j.docs.map(clean).filter(Boolean) : null; }
export const baseName = s => s.replace(/\.[a-z\d]{1,5}$/i, '').trim() || 'subtitles';
export const fileName = s => baseName(s + '.x').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'subtitles';
