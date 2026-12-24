// Sheets of labels, lists, and the words that change on each label. Sizes in millimetres.
import { parseCsv } from './sheets.js';
export const MM = 72 / 25.4;
export const MOST = 5000;
export const PAPERS = { a4: [210, 297], letter: [215.9, 279.4] };
const inch = (...l) => l.map(v => v * 25.4);
/** Ready-made sheets of sticky labels: paper, label size, how many, first label, steps from one label to the next. `like` names common sheets with the same layout. */
export const SHEETS = {
  a65: ['a4', 38.1, 21.17, 5, 13, 4.67, 10.9, 40.64, 21.17, 'L7651'], a24: ['a4', 64, 33.86, 3, 8, 6.46, 13.06, 66.54, 33.86, 'L7159'], a21: ['a4', 63.5, 38.1, 3, 7, 7.2, 15.15, 66.04, 38.1, 'L7160'], a18: ['a4', 63.5, 46.6, 3, 6, 7.2, 8.7, 66.04, 46.6, 'L7161'], a16: ['a4', 99.06, 33.86, 2, 8, 4.67, 13.06, 101.6, 33.86, 'L7162'], a14: ['a4', 99.06, 38.1, 2, 7, 4.67, 15.15, 101.6, 38.1, 'L7163'], a12: ['a4', 63.5, 72, 3, 4, 7.2, 4.5, 66.04, 72, 'L7164'], a10: ['a4', 99.06, 57, 2, 5, 4.67, 6, 101.6, 57, 'L7173'], a8: ['a4', 99.06, 67.73, 2, 4, 4.67, 13.04, 101.6, 67.73, 'L7165'], a4x: ['a4', 99.06, 139, 2, 2, 4.67, 9.5, 101.6, 139, 'L7169'], a2: ['a4', 199.6, 143.5, 1, 2, 5.2, 5, 199.6, 143.5, 'L7168'],
  u80: ['letter', ...inch(1.75, 0.5), 4, 20, ...inch(0.28125, 0.5, 2.0625, 0.5), '5167'], u30: ['letter', ...inch(2.625, 1), 3, 10, ...inch(0.1875, 0.5, 2.75, 1), '5160'], u20: ['letter', ...inch(4, 1), 2, 10, ...inch(0.15625, 0.5, 4.1875, 1), '5161'], u10: ['letter', ...inch(4, 2), 2, 5, ...inch(0.15625, 0.5, 4.1875, 2), '5163'], u6: ['letter', ...inch(4, 10 / 3), 2, 3, ...inch(0.15625, 0.5, 4.1875, 10 / 3), '5164'],
};
/** Label printers: every label is a page of its own. */
export const ROLLS = { r62: [62, 29], r90: [89, 28], r57: [57, 32], r50: [50, 25], r40: [40, 30], r100: [100, 150], r4x6: [101.6, 152.4] };
/** Envelopes, width and height. */
export const ENVELOPES = { dl: [220, 110], c6: [162, 114], c5: [229, 162], c4: [324, 229], b5: [250, 176], n10: inch(9.5, 4.125), n6: inch(6.5, 3.625), a7: inch(7.25, 5.25) };
/** Where the labels are: { page: [w, h], w, h, cells: [[x, y]] } or { bad: true } when they don't fit on the paper. */
export function grid(d) {
  if (d.sheet === 'roll') { const [w, h] = d.roll === 'own' ? [d.own.w, d.own.h] : ROLLS[d.roll]; return w >= 10 && h >= 8 ? { page: [w, h], w, h, cells: [[0, 0]], across: 1, roll: true } : { bad: true }; }
  let p, w, h, across, down, left, top, sx, sy; if (SHEETS[d.sheet]) [p, w, h, across, down, left, top, sx, sy] = SHEETS[d.sheet]; else {
    p = d.paper; ({ w, h } = d.own); const [pw, ph] = PAPERS[p]; if (!(w >= 10 && h >= 8)) return { bad: true };
    if (d.sheet === 'cut') { across = Math.floor((pw - 16) / w + 1e-6); down = Math.floor((ph - 16) / h + 1e-6); if (!across || !down) return { bad: true }; left = (pw - across * w) / 2; top = (ph - down * h) / 2; sx = w; sy = h; } else { ({ across, down, left, top } = d.own); sx = w + d.own.gx; sy = h + d.own.gy; if (across < 1 || down < 1 || across * down > 400 || left < 0 || top < 0 || left + (across - 1) * sx + w > pw + 0.5 || top + (down - 1) * sy + h > ph + 0.5) return { bad: true }; }
  }
  const cells = []; for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) cells.push([left + i * sx, top + j * sy]); return { page: PAPERS[p], w, h, cells, across };
}

/* ---------- lists ---------- */
const flat = v => String(v ?? '').replace(/[\t\r\n]+/g, ' ').trim(), WORDS = /\b(name|product|item|price|address|street|city|town|phone|company|code|barcode|sku|size|qty|quantity|copies|postcode|zip|country|state|nom|nombre|precio|prix|adresse|title)\b/i;
export const rowsToText = rows => rows.map(r => r.map(flat).join('\t').trimEnd()).filter(l => l.trim()).join('\n');
/** How a list is written: 'table' (columns), 'blocks' (addresses with an empty line between them) or 'lines'. */
export function guess(text) { const lines = text.replace(/\r\n?/g, '\n').trim().split('\n'); if (lines.some(l => l.includes('\t'))) return 'table'; if (/\n[ ]*\n/.test(text.trim().replace(/\r\n?/g, '\n')) && text.trim().split(/\n\s*\n/).some(b => b.trim().includes('\n'))) return 'blocks'; const full = lines.filter(l => l.trim()), n = s => s.split(/[,;]/).length; return full.length > 1 && n(full[0]) > 1 && WORDS.test(full[0]) && !/\d/.test(full[0]) ? 'table' : 'lines'; }
/** Everything on the list: { columns, rows: [{ column: value }] }. */
export function readItems(d) {
  const text = d.list.replace(/\r\n?/g, '\n').trim(), as = d.as || guess(text); if (!text) return { as, columns: [], rows: [] }; if (as === 'blocks') { const rows = text.split(/\n[ \t]*\n+/).map(b => b.trim().split('\n').map(s => s.trim()).filter(Boolean)).filter(b => b.length).slice(0, MOST).map(b => ({ name: b[0], address: b.slice(1).join('\n') })); return { as, columns: ['name', 'address'], rows }; }
  if (as === 'lines') return { as, columns: ['text'], rows: text.split('\n').map(flat).filter(Boolean).slice(0, MOST).map(s => ({ text: s })) };
  const raw = (text.includes('\t') ? text.split('\n').map(l => l.split('\t')) : parseCsv(text)).map(r => r.map(flat)).filter(r => r.some(Boolean)), wide = Math.max(...raw.map(r => r.length)), used = new Set(), columns = Array.from({ length: wide }, (_, i) => { let c = ((d.head && raw[0][i]) || `column ${i + 1}`).toLowerCase().replace(/[{}]/g, '').slice(0, 50), n = c; for (let k = 2; used.has(n); k++) n = `${c} ${k}`; used.add(n); return n; });
  return { as, columns, rows: raw.slice(d.head ? 1 : 0, MOST + 1).slice(0, MOST).map(r => Object.fromEntries(columns.map((c, i) => [c, r[i] ?? '']))) };
}
/** Does the first row of a table look like headings? */
export const headed = text => { const l = text.trim().split(/\r?\n/), a = l[0] ?? ''; return l.length > 1 && (WORDS.test(a) || (!/\d/.test(a) && l.slice(1).every(x => /\d/.test(x)))); };
/** First texts for a list: which column goes where. */
export function firstTexts(items) {
  const { as, columns } = items; if (as === 'lines') return { title: '{text}', body: '', price: '', to: '{text}' }; if (as === 'blocks') return { title: '{name}', body: '{address}', price: '', to: '{name}\n{address}' };
  const find = re => columns.find(c => re.test(c)), price = find(/price|precio|prix|amount|cost/), copies = find(/^(copies|qty|quantity|how many)$/), code = find(/barcode|ean|upc|gtin|sku|^code$/), rest = columns.filter(c => ![price, copies, code].includes(c)), title = rest.find(c => /name|product|item|title|nom/.test(c)) ?? rest[0] ?? columns[0], w = c => `{${c}}`; return { title: w(title), body: rest.filter(c => c !== title).slice(0, 6).map(w).join('\n'), price: price ? w(price) : '', to: [title, ...rest.filter(c => c !== title)].slice(0, 7).map(w).join('\n'), copies, code: code && w(code) };
}
/** SN-009 -> SN-010: counts on in the last group of digits. */
export function countOn(first, by) { const m = /^([\s\S]*?)(\d+)(\D*)$/.exec(first); return m ? m[1] + String(BigInt(m[2]) + BigInt(by)).padStart(m[2].length, '0') + m[3] : first; }
/** Puts the values in place of {column}, {number}, {date} and {until}. Lines that end up empty are left out. */
export function fill(text, row, more) { return String(text).split('\n').map(l => { let had = false, any = false; const s = l.replace(/\{([^{}\n]{1,60})\}/g, (all, k) => { const key = k.trim().toLowerCase(), v = Object.hasOwn(row, key) ? row[key] : Object.hasOwn(more, key) ? more[key] : null; if (v === null) return all; had = true; if (v) any = true; return v; }); return had && !any && !s.replace(/[\s,.;:()\-–]/g, '') ? null : s.replace(/ +([,.;:])/g, '$1').trimEnd(); }).filter(l => l !== null).join('\n').trim(); }
export const unknown = (texts, columns) => [...new Set(texts.flatMap(s => [...String(s).matchAll(/\{([^{}\n]{1,60})\}/g)].map(m => m[1].trim().toLowerCase())))].filter(k => !columns.includes(k) && !['number', 'date', 'until'].includes(k));
export const TEXTS = ['top', 'title', 'body', 'price', 'small'];
const dayText = (s, add, locale) => { const [y, m, d] = s.split('-').map(Number); return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d + add))); };
/** Every label or envelope to print, copies included: [{ row, n }]. Each copy has its own number, so {number} never repeats. */
export function plan(d, items, today) {
  const env = d.mode === 'envelopes', out = []; let cut = false; const put = (row, times) => { for (let k = 0; k < times; k++) { if (out.length >= MOST) { cut = true; return; } out.push({ row, n: out.length }); } }; if (!d.many) put({}, env ? 1 : d.count); else for (const r of items.rows) { const c = d.copyCol && r[d.copyCol] !== undefined ? parseInt(String(r[d.copyCol]).replace(/\D/g, ''), 10) : NaN; put(r, env ? 1 : d.copyCol ? (Number.isFinite(c) ? c : 0) : d.each); if (cut) break; }
  return { list: out, cut, day: d.date || today };
}
export const moreFor = (d, item, day, locale) => ({ number: d.number ? countOn(d.number, item.n) : '', date: dayText(day, 0, locale), until: dayText(day, d.days, locale) });

/* ---------- documents ---------- */
export const KINDS = ['address', 'product', 'price', 'name', 'parcel'];
const START = { id: '', label: '', changed: 0, mode: 'labels', kind: 'address', texts: { top: '', title: '', body: '', price: '', small: '' }, align: 'left', look: 'plain', accent: '#5b21b6', size: 'normal', code: 'none', codeText: '', logo: '', many: false, list: '', as: '', head: true, auto: true, count: 21, each: 1, copyCol: '', number: '', date: '', days: 0, sheet: 'a21', roll: 'r62', paper: 'a4', own: { w: 60, h: 40, across: 3, down: 6, left: 10, top: 15, gx: 2, gy: 2 }, start: 1, dx: 0, dy: 0, env: { size: 'dl', w: 220, h: 110, from: '', to: '', x: 50, y: 50, big: 'auto' } };
const CHOICE = { mode: ['labels', 'envelopes'], kind: KINDS, align: ['left', 'center'], look: ['plain', 'line', 'frame', 'band'], size: ['small', 'normal', 'large', 'huge'], code: ['none', 'qr', 'ean', 'bars'], as: ['', 'lines', 'blocks', 'table'], sheet: [...Object.keys(SHEETS), 'cut', 'own', 'roll'], roll: [...Object.keys(ROLLS), 'own'], paper: ['a4', 'letter'], 'env.size': [...Object.keys(ENVELOPES), 'own'], 'env.big': ['auto', '10', '12', '14', '18', '24'] };
/** Limits for numbers: lowest, highest, whole numbers only. */
export const LIMIT = { count: [1, MOST, 1], each: [1, 500, 1], days: [0, 36500, 1], start: [1, 400, 1], dx: [-20, 20], dy: [-20, 20], 'own.w': [10, 400], 'own.h': [8, 400], 'own.across': [1, 20, 1], 'own.down': [1, 60, 1], 'own.left': [0, 200], 'own.top': [0, 200], 'own.gx': [0, 100], 'own.gy': [0, 100], 'env.w': [80, 420], 'env.h': [60, 300], 'env.x': [0, 100], 'env.y': [0, 100] };
export function fresh(id, us, more = {}) { return Object.assign(structuredClone(START), { id }, us ? { sheet: 'u30', count: 30, paper: 'letter', roll: 'r4x6' } : {}, more, us ? { env: { ...START.env, size: 'n10' } } : {}); }
/** Takes over what fits from a saved or opened file. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id || !d.texts || typeof d.texts !== 'object') return null; const walk = (base, from, at) => { const out = structuredClone(base); if (from && typeof from === 'object') for (const k of Object.keys(base)) { const p = at + k, v = Object.hasOwn(from, k) ? from[k] : undefined; if (base[k] && typeof base[k] === 'object') out[k] = walk(base[k], v, p + '.'); else if (typeof v !== typeof base[k]) continue; else if (CHOICE[p]) { if (CHOICE[p].includes(v)) out[k] = v; } else if (LIMIT[p]) { if (Number.isFinite(v)) out[k] = Math.min(LIMIT[p][1], Math.max(LIMIT[p][0], LIMIT[p][2] ? Math.round(v) : v)); } else if (typeof v !== 'number' || Number.isFinite(v)) out[k] = typeof v === 'string' ? v.slice(0, k === 'logo' ? 2e6 : k === 'list' ? 3e6 : 3000) : v; } return out; }, out = walk(START, d, '');
  if (!/^#[0-9a-f]{6}$/i.test(out.accent)) out.accent = START.accent; if (out.logo && !/^data:image\/(png|jpeg);base64,/.test(out.logo)) out.logo = ''; if (out.date && !/^\d{4}-\d\d-\d\d$/.test(out.date)) out.date = ''; return out;
}
export const readBackup = o => { if (o?.app !== 'label-maker' || !Array.isArray(o.docs)) return null; const l = o.docs.map(clean).filter(Boolean); return l.length ? l : null; };
