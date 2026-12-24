// What a menu or price list is made of, reading lists, and changing prices. No browser features, so it can be tested in Node.
import { readNumber, over, decimals, money, CURRENCIES } from './money.js';
import { readLine } from './goods.js';

/** Prices are whole ten-thousandths, so nothing is lost to rounding and the currency can change later. */
export const ONE = 10000;
export const LOOKS = ['classic', 'clean', 'band', 'dark'];
export const SHOW = ['words', 'small', 'cards', 'big'];
/** Page size in mm; `fold`: pages on each side of a sheet that is folded. Phone pictures are 1080 dots wide. */
export const PAPERS = { a4: { w: 210, h: 297 }, a5: { w: 148, h: 210 }, a3: { w: 297, h: 420 }, letter: { w: 215.9, h: 279.4 }, half: { w: 148.5, h: 210, fold: 2 }, three: { w: 99, h: 210, fold: 3 }, post: { w: 127, h: 158.75, phone: true }, status: { w: 127, h: 225.78, phone: true } };
export const MOST = 2000;
const TEXTS = { label: 80, name: 100, line: 160, phone: 60, whatsapp: 30, address: 200, hours: 200, link: 300, note: 400 };
const word = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), one = (v, l, d) => (l.includes(v) ? v : d), amount = v => (Number.isSafeInteger(v) && v >= 0 && v <= 1e15 ? v : null), share = v => (Number.isFinite(v) ? Math.min(100, Math.max(0, v)) : 50), flat = s => s.replace(/\s+/g, ' ').trim();
export const newItem = (id, more = {}) => ({ id, name: '', about: '', marks: '', prices: [null], was: null, pic: '', x: 50, y: 50, off: false, ...more });
export const newSection = (id, more = {}) => ({ id, name: '', note: '', sizes: [], items: [], ...more });
export const fresh = (id, more = {}) => ({ id, changed: 0, label: '', name: '', line: '', phone: '', whatsapp: '', address: '', hours: '', link: '', note: '', logo: '', currency: 'USD', sign: true, look: 'classic', accent: '#7c3aed', show: 'small', paper: 'a4', columns: 0, fit: 0, cover: false, qr: 'none', sections: [], ...more });
/** Makes a saved menu safe to use, whatever is in it. */
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id) return null; const o = fresh(d.id.slice(0, 60)); let left = MOST; for (const [k, n] of Object.entries(TEXTS)) o[k] = word(d[k], n); if (Number.isFinite(d.changed)) o.changed = d.changed;
  if (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d.logo ?? '')) o.logo = d.logo; o.currency = one(d.currency, CURRENCIES, 'USD'); o.sign = d.sign !== false; o.look = one(d.look, LOOKS, 'classic'); if (/^#[0-9a-f]{6}$/i.test(d.accent ?? '')) o.accent = d.accent; o.show = one(d.show, SHOW, 'small'); o.paper = Object.hasOwn(PAPERS, d.paper ?? '') ? d.paper : 'a4'; o.columns = one(d.columns, [0, 1, 2, 3], 0); o.fit = one(d.fit, [0, 1, 2, 3, 4], 0); o.cover = d.cover === true; o.qr = one(d.qr, ['none', 'whatsapp', 'link'], 'none');
  o.sections = (Array.isArray(d.sections) ? d.sections : []).slice(0, 200).filter(s => s && typeof s === 'object').map((s, i) => { const sizes = (Array.isArray(s.sizes) ? s.sizes : []).map(x => flat(word(x, 24))).filter(Boolean).slice(0, 4), items = (Array.isArray(s.items) ? s.items : []).filter(x => x && typeof x === 'object').slice(0, left); left -= items.length;
    return newSection(word(s.id, 60) || 's' + i, { name: word(s.name, 80), note: word(s.note, 300), sizes, items: items.map((x, j) => newItem(word(x.id, 60) || `i${i}-${j}`, { name: word(x.name, 120), about: word(x.about, 500), marks: word(x.marks, 100), prices: Array.from({ length: Math.max(1, sizes.length) }, (_, k) => amount(x.prices?.[k])), was: amount(x.was), pic: word(x.pic, 60), x: share(x.x), y: share(x.y), off: x.off === true })) }); }); return o;
}
/** { app, docs, pictures } from a backup file, or null. */
export function readBackup(b) { if (b?.app !== 'menu-maker' || !Array.isArray(b.docs)) return null; const docs = b.docs.map(clean).filter(Boolean), pictures = Object.fromEntries(Object.entries(b.pictures ?? {}).filter(([k, v]) => k.length <= 60 && typeof v === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))); return docs.length ? { docs, pictures } : null; }
export const allItems = d => d.sections.flatMap(s => s.items);
/** What customers see: hidden items and empty sections left out. */
export const shown = d => d.sections.map(s => ({ ...s, items: s.items.filter(i => !i.off && (i.name.trim() || i.pic)) })).filter(s => s.items.length);

/* ---------- prices ---------- */
/** Reads a typed price: a number, null for empty, or undefined when it can't be read. */
export function readPrice(s) { if (!String(s ?? '').trim()) return null; const n = readNumber(s); return n === null || n < 0n || n > 1000000000000000n ? undefined : Number(n); }
const small = (n, cur) => over(BigInt(n), 10n ** BigInt(4 - Math.min(4, decimals(cur))));
/** Prices as text. Without cents when no price in the menu has any. */
export function pricer(d, locale) {
  const D = decimals(d.currency), all = allItems(d).flatMap(i => [...i.prices, i.was]).filter(v => v !== null), whole = all.every(v => small(v, d.currency) % 10n ** BigInt(D) === 0n);
  return n => { let s = money(small(n, d.currency), d.currency, locale); if (whole && D) s = s.replace(new RegExp(`[.,٫]\\d{${D}}(?!\\d)`), ''); return d.sign ? s : s.replace(/^[^\d-]+|[^\d]+$/g, ''); };
}
/** Changes every price by a percentage and rounds to the nearest `step` (ten-thousandths). A price never becomes 0 by rounding. */
export function raise(d, percent, step) { const by = BigInt(Math.round(percent * 100)), st = BigInt(Math.max(1, step)); let n = 0; for (const i of allItems(d)) i.prices = i.prices.map(p => { if (p === null) return p; let v = over(BigInt(p) * (10000n + by), 10000n * st) * st; if (v < st && p > 0) v = st; if (v > 1000000000000000n) v = BigInt(p); if (Number(v) !== p) n++; return Number(v); }); return n; }

/* ---------- reading lists ---------- */
const HEADS = [['section', /section|categor|group|heading/i], ['was', /old price|was|before|regular/i], ['about', /descr|about|detail|ingredient/i], ['marks', /mark|tag|label|badge/i], ['shown', /shown|show|available|visible|hidden/i], ['price', /^\s*(?:sell\w* |unit )?(?:price|amount|rate)\b/i], ['name', /name|item|product|dish|title|goods/i], ['skip', /cost|stock|qty|quantity|code|sku|barcode|supplier|^(no\.?|#|s\/n)$/i]];
const num = s => (/\d/.test(s ?? '') && !/\p{L}{4}/u.test(s) ? readPrice(s) ?? null : null);
/** Without ids. sections: [{ name, sizes, items: [{ name, about, marks, prices, was, off }] }], bad: lines not understood. */
function fromTable(rows, kinds) {
  const head = rows[0], sizes = kinds.map((k, i) => [k, i]).filter(([k, i]) => k === 'size' || (k === '' && head[i] && rows.slice(1).some(r => num(r[i]) !== null) && rows.slice(1).every(r => !r[i] || num(r[i]) !== null))).map(([, i]) => i), at = k => kinds.indexOf(k), out = new Map(), bad = []; let nameAt = at('name'); if (nameAt < 0) nameAt = kinds.findIndex((k, i) => k === '' && !sizes.includes(i));
  rows.slice(1).forEach((r, n) => { if (!r.some(Boolean)) return; const cell = k => (at(k) < 0 ? '' : r[at(k)] ?? ''), name = r[nameAt] ?? ''; if (!name) { bad.push(n + 2); return; } const s = cell('section'), key = s.toLowerCase(); if (!out.has(key)) out.set(key, { name: s, items: [] }); const main = num(cell('price')); out.get(key).items.push({ name, about: cell('about'), marks: cell('marks'), main, more: sizes.map(i => num(r[i])), was: num(cell('was')), off: /^(no|false|0|hidden|n)$/i.test(cell('shown')) }); });
  return { sections: [...out.values()].map(s => { const used = sizes.map((c, i) => [head[c], i]).filter(([, i]) => s.items.some(x => x.more[i] !== null)).slice(0, 4), one = !used.length; return { name: s.name, sizes: one ? [] : used.map(u => flat(u[0]).slice(0, 24)), items: s.items.map(({ main, more, ...x }) => ({ ...x, prices: one ? [main] : used.map(([, i], k) => more[i] ?? (k ? null : main)) })) }; }), bad };
}
const tidy = s => flat(s.replace(/^\s*(?:[•●▪◦‣·–—*\-]|\d{1,3}[.)])\s+/, '').replace(/^[*_#\s]+|[*_\s]+$/g, '')), priced = s => { const r = readLine(tidy(s).replace(/(\d)\s*\/\s*(?=\D{0,4}\d)/g, '$1 '), v => readPrice(v) ?? null, 4); return { name: r.name.replace(/[\s.…]{3,}$/, '').replace(/[\s:–—\-|]+$/, ''), sums: r.sums.filter(x => x !== null) }; };
/** Lines such as "Jollof rice 2500". A line without a price is a heading, or a description of the item above it. */
function fromLines(lines) {
  const l = lines.map(s => ({ s: s.trim(), t: tidy(s), ...priced(s) })), spaced = l.some((x, i) => !x.s && i && l.slice(0, i).some(y => y.s) && l.slice(i).some(y => y.s)), any = l.some(x => x.sums.length), out = []; let sec = null, last = null; const open = name => { sec = { name: name.replace(/:$/, '').slice(0, 80), sizes: [], items: [] }; out.push(sec); last = null; };
  l.forEach((x, i) => { if (!x.s) return; const next = l.slice(i + 1).find(y => y.s), first = !i || !l[i - 1].s, colon = /:\W*$/.test(x.s), loud = x.t === x.t.toUpperCase() && /\p{Lu}{3}/u.test(x.t);
    if (x.sums.length) { if (!sec) open(''); last = { name: x.name, about: '', marks: '', prices: x.sums.slice(0, 4), was: null, off: false }; sec.items.push(last); return; }
    const short = !/[,.;!?]/.test(x.t) && x.t.split(' ').length <= 3 && /^\p{Lu}/u.test(x.t), heading = colon || (next && (any ? next.sums.length && (loud || (spaced ? first : !last || short)) : loud || (spaced && first && l[i + 1]?.s)));
    if (heading) open(x.t); else if (any && last) last.about = (last.about ? last.about + ' ' : '') + x.t; else { if (!sec) open(''); last = { name: x.t, about: '', marks: '', prices: [null], was: null, off: false }; sec.items.push(last); if (!any) last = null; } });
  for (const s of out) { const n = Math.max(1, ...s.items.map(i => i.prices.length)); if (n > 1) s.sizes = Array.from({ length: n }, (_, k) => ['Small', 'Medium', 'Large', 'Extra large'][n === 2 && k ? 2 : k]); for (const i of s.items) while (i.prices.length < n) i.prices.push(null); } return { sections: out.filter(s => s.items.length || s.name), bad: [] };
}
/** rows: a table from a file or pasted from Excel. */
export function readMenu(rows) {
  const t = rows.map(r => r.map(c => flat(String(c ?? '')))), wide = t.filter(r => r.filter(Boolean).length > 1); if (!wide.length) return trim(fromLines(rows.map(r => String(r.find(c => String(c ?? '').trim()) ?? '')))); const top = t.findIndex(r => r.some(Boolean)), first = t[top], seen = new Set(), kinds = first.map(h => { const k = /\d{3}/.test(h) ? '' : HEADS.find(x => x[1].test(h))?.[0] ?? ''; if (k && k !== 'skip' && seen.has(k)) return k === 'price' ? 'size' : 'skip'; seen.add(k); return k; });
  if (first.filter(Boolean).length > 1 && first.every(h => num(h) === null) && (seen.has('name') || seen.has('price') || seen.has('section'))) return trim(fromTable(t.slice(top), kinds));
  const out = []; let sec = null; for (const r of t) { const full = r.filter(Boolean); if (!full.length) continue; const text = full.filter(c => num(c) === null), sums = full.map(num).filter(v => v !== null); if (full.length === 1 && !sums.length) { const x = priced(full[0]); if (!x.sums.length) { sec = { name: tidy(full[0]).replace(/:$/, ''), sizes: [], items: [] }; out.push(sec); continue; } text[0] = x.name; sums.push(...x.sums); } if (!text.length) continue; if (!sec) { sec = { name: '', sizes: [], items: [] }; out.push(sec); } sec.items.push({ name: text[0], about: text.slice(1).join(' '), marks: '', prices: [sums[0] ?? null], was: null, off: false }); } return trim({ sections: out, bad: [] });
}
function trim(r) { let left = MOST; const sections = r.sections.slice(0, 200).map(s => { const items = s.items.slice(0, left).map(i => ({ ...i, name: i.name.slice(0, 120), about: i.about.slice(0, 500), marks: i.marks.slice(0, 100) })); left -= items.length; return { ...s, name: s.name.slice(0, 80), items }; }).filter(s => s.items.length); return { sections, bad: r.bad, n: MOST - left }; }
/** The menu as a table for Excel; readMenu reads it back. head: names of the columns. */
export function toRows(d, head) {
  const sizes = [...new Set(d.sections.flatMap(s => s.sizes))], plain = d.sections.some(s => !s.sizes.length && s.items.length) || !sizes.length, n = v => (v === null || v === undefined ? '' : v / ONE), was = allItems(d).some(i => i.was !== null);
  return [[head.section, head.name, head.about, ...(plain ? [head.price] : []), ...sizes, ...(was ? [head.was] : []), head.marks, head.shown], ...d.sections.flatMap(s => s.items.map(i => [s.name, i.name, i.about, ...(plain ? [s.sizes.length ? '' : n(i.prices[0])] : []), ...sizes.map(z => (s.sizes.includes(z) ? n(i.prices[s.sizes.indexOf(z)]) : '')), ...(was ? [n(i.was)] : []), i.marks, i.off ? head.no : head.yes]))];
}
/** The menu as a message. *Stars* make bold words in WhatsApp. */
export function toText(d, price) {
  const bold = s => (s.trim() ? `*${s.trim().replace(/\*/g, '')}*` : ''), items = shown(d).map(s => [bold(s.name), s.note, ...s.items.filter(i => i.name.trim()).map(i => { const p = s.sizes.length ? s.sizes.map((z, k) => (i.prices[k] === null ? '' : `${z} ${price(i.prices[k])}`)).filter(Boolean).join(', ') : i.prices[0] === null ? '' : price(i.prices[0]); return `• ${i.name}${p ? ': ' + p : ''}`; })].filter(Boolean).join('\n'));
  return [[bold(d.name), d.line].filter(Boolean).join('\n'), ...items, [d.address, d.hours, d.phone || d.whatsapp, d.link, d.note].filter(s => s.trim()).join('\n')].filter(Boolean).join('\n\n');
}

/* ---------- photos and links ---------- */
const plainKey = s => s.normalize('NFD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** The name in a photo's file name; empty for names a camera gives. */
export function nameOf(file) { const s = flat(file.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_\-+]+/g, ' ').replace(/\s*\(\d+\)$/, '')); return /^(img|dsc[nf]?|pxl|photo|image|picture|screenshot|wa|whatsapp|mvimg|snapchat|fb|received|signal|untitled|download)\b[\s\d]*|^[\d\s.]+$|^[0-9a-f]{12,}$/i.test(s) || /^(img|dsc|pxl|wa)\d/i.test(s) || !/\p{L}{2}/u.test(s) ? '' : s.charAt(0).toUpperCase() + s.slice(1, 120); }
/** The item a photo belongs to by its file name, or null. */
export function itemFor(d, file, taken = new Set()) { const k = plainKey(file.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/\s*\(\d+\)$/, '')); if (k.length < 2) return null; const l = allItems(d).filter(i => !taken.has(i.id) && plainKey(i.name).length > 1); return l.find(i => plainKey(i.name) === k) ?? l.filter(i => plainKey(i.name).length > 3 && k.startsWith(plainKey(i.name))).sort((a, b) => b.name.length - a.name.length)[0] ?? null; }
/** A phone number for wa.me, or '' when the country code is missing. */
export function waNumber(s) { const plus = /^\s*(\+|00)/.test(s), n = s.replace(/\D/g, '').replace(/^00/, ''); return n.length < 8 || n.length > 15 || (!plus && n.startsWith('0')) ? '' : n; }
export function linkOf(s) { const v = s.trim(); if (!v || /\s/.test(v)) return ''; const u = /^https?:\/\//i.test(v) ? v : /^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(v) ? 'https://' + v : ''; try { return new URL(u).href; } catch { return ''; } }
export const qrText = d => (d.qr === 'whatsapp' ? (waNumber(d.whatsapp) ? 'https://wa.me/' + waNumber(d.whatsapp) : '') : d.qr === 'link' ? linkOf(d.link) : '');
/** Where each page goes on a folded sheet: the pages from left to right, for every side. Page numbers count from 0. */
export function sides(pages, fold) {
  if (fold === 3) return Array.from({ length: Math.ceil(pages / 6) }, (_, k) => { const p = k * 6; return [[p + 4, p + 5, p], [p + 1, p + 2, p + 3]]; }).flat(); const n = Math.ceil(pages / 4) * 4, out = []; for (let a = 0, b = n - 1; a < b; a += 2, b -= 2) out.push([b, a], [a + 1, b - 1]); return out;
}
