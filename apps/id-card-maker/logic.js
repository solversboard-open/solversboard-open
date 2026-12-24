// The cards, matching photos to people, and the print sheet. No browser features, so it can be tested in Node.
import { gaps } from './people.js';

export const MM = 72 / 25.4;
export const DESIGNS = { id: ['band', 'curve', 'side', 'angle', 'clean'], business: ['clean', 'side', 'dark', 'corner', 'center'] };
/** ID cards: how the back looks. Business cards: what the back is for. */
export const BACKS = { id: ['plain', 'panel', 'split', 'full', 'frame'], business: ['brand', 'services', 'loyalty', 'appointment', 'notes'] };
export const SIZES = { id: [85.6, 54], eu: [85, 55], us: [88.9, 50.8] };                                                                                 // millimetres, lying down
export const MOST = 1000;
export const SHEETS = ['both', 'fold', 'single', 'shop'];
/** Width divided by height of the photo on the card. */
export const photoShape = d => (d.shape === 'round' ? 1 : d.type === 'id' ? 0.8 : 1 / 1.2);
export const newCard = (id, words, { type = 'id', paper = 'a4', size } = {}) => ({ id, changed: 0, label: '', type, size: size ?? (type === 'id' ? 'id' : 'eu'), tall: false, paper, design: DESIGNS[type][0], main: type === 'id' ? '#1d4ed8' : '#5b21b6', accent: '#f59e0b', tint: '#ffffff', logo: '', org: '', sub: '', kind: type === 'id' ? words.kind : '', name: '', role: '', lines: words.lines.map(([label, value]) => ({ label, value })), shape: 'square', photo: '', frames: {}, code: type === 'id' ? 'none' : 'qr', codeText: type === 'id' ? '{number}' : '{contact}', codeBack: type !== 'id', back: true, backLook: BACKS[type][0], backTitle: words.back.title, found: words.back.found, backText: words.back.text, backLines: words.back.lines.map(([label, value]) => ({ label, value })), owner: words.back.owner, backLogo: false, holder: false, stamps: 10, spare: {}, signature: '', signLabel: words.signLabel, showSign: type === 'id', list: '', head: true, nameCol: -1, tidy: false, serial: '', moves: {}, copies: type === 'id' ? 1 : 10, sheet: 'both' });
export const cardSize = d => { const s = SIZES[d.size].map(v => v * MM); return d.tall ? s.reverse() : s; };
/** {org} and {year} are the same on every card, unless the list has a column with that name. */
export const shared = (s, d, row = {}) => s.replace(/\{(org|year)\}/gi, (all, k) => (Object.hasOwn(row, k.toLowerCase()) ? all : k.toLowerCase() === 'org' ? d.org.trim() : String(new Date().getFullYear())));
/** The ownership line, or nothing while it would have a hole in it. */
export const ownerLine = (d, row) => (/\{org\}/i.test(d.owner) && !d.org.trim() && !row?.org ? '' : shared(d.owner, d, row));
export const single = d => ({ name: d.name.trim(), row: {}, number: d.serial });
export const problems = (d, people) => { const g = gaps([d.org, d.sub, d.kind, d.role, ...(d.back ? [d.backTitle, d.backText, d.owner, ...(d.type === 'id' ? [d.found, ...d.backLines.map(l => l.value)] : [])] : []), d.code === 'none' ? '' : d.codeText, ...d.lines.map(l => l.value)], people); g.unknown = g.unknown.filter(k => !['contact', 'org', 'year'].includes(k)); return g; };

/* ---------- lists ---------- */
const SKIP = /^(s\/?n|no\.?|#|sr\.? ?no\.?|serial|column 1)$/i, PHOTO = /photo|picture|image|passport/i, ROLE = /^(role|position|job title|title|designation|rank)$/i, IDS = /\b(id|matric|reg|registration|admission|staff|employee|member|card)\b.*|number|code/i, NAMES = /\bnames?\b|^surname$/i;
/** Uses the columns of a list as the lines on the card. */
export function linesFrom(columns) { const free = columns.filter(c => !SKIP.test(c.trim()) && !PHOTO.test(c) && !NAMES.test(c)), role = free.find(c => ROLE.test(c.trim())); return { role: role ? `{${role}}` : null, lines: free.filter(c => c !== role).slice(0, 5).map(c => ({ label: c, value: `{${c}}` })), id: free.find(c => IDS.test(c)) ?? '' }; }
const plain = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), sorted = s => plain(s).split(' ').sort().join(' ');
/** Which photo belongs to whom: by a photo column, then an ID, then the name in any order. Returns { photo: index per person or -1, unused: [indexes] }. */
export function matchPhotos(people, files) {
  const exact = new Map(), stem = f => f.replace(/^.*[\\/]/, '').replace(/\.[a-z\d]{2,5}$/i, ''), loose = new Map(), used = new Set(); files.forEach((f, i) => { exact.set(plain(stem(f)), i); loose.set(sorted(stem(f)), i); }); const count = new Map(); for (const p of people) count.set(sorted(p.name), (count.get(sorted(p.name)) ?? 0) + 1);
  const photo = people.map(p => { const cols = Object.entries(p.row).filter(([, v]) => v), pick = test => cols.filter(([k]) => test(k)).map(([, v]) => v), tries = [...pick(k => PHOTO.test(k)).map(stem), p.number, ...pick(k => IDS.test(k) && !SKIP.test(k))]; for (const s of tries) { const i = s ? exact.get(plain(s)) : undefined; if (i !== undefined) return i; } if (count.get(sorted(p.name)) === 1) { const i = loose.get(sorted(p.name)); if (i !== undefined) return i; } for (const s of pick(k => SKIP.test(k))) { const i = exact.get(plain(s)); if (i !== undefined) return i; } return -1; });
  photo.forEach(i => used.add(i)); return { photo, unused: files.map((_, i) => i).filter(i => !used.has(i)) };
}
export const keyOf = p => plain(`${p.name} ${p.number}`).slice(0, 80);

/* ---------- contact details for the QR code ---------- */
const esc = s => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([;,])/g, '\\$1');
/** Guesses what each line is: an email, a web address, a phone number or a street address. */
export const lineKind = s => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? 'EMAIL' : /^\+?[\d\s().\-/]{6,}$/.test(s) && s.replace(/\D/g, '').length >= 6 ? 'TEL' : /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(s) ? 'URL' : 'ADR');
export function contact({ name, role, org, lines }) { const out = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(name.split(' ').slice(-1)[0] ?? '')};${esc(name.split(' ').slice(0, -1).join(' '))};;;`, `FN:${esc(name || org)}`]; if (org) out.push('ORG:' + esc(org)); if (role) out.push('TITLE:' + esc(role)); for (const s of lines) { const k = lineKind(s); out.push(k === 'ADR' ? `ADR:;;${esc(s)};;;;` : k === 'TEL' ? 'TEL:' + s.replace(/[^\d+]/g, '') : k === 'URL' ? 'URL:' + (/^https?:/i.test(s) ? s : 'https://' + s) : 'EMAIL:' + s); } return [...out, 'END:VCARD'].join('\r\n'); }

/** Where to cut a photo so that it fills its box: { x, y, w, h } in the photo's own pixels. frame.z zooms, x and y go from -1 to 1. */
export function crop(w, h, shape, { z = 1, x = 0, y = -0.4 } = {}) { const cw = Math.min(w, h * shape) / z, ch = cw / shape; return { x: (w - cw) * (x + 1) / 2, y: (h - ch) * (y + 1) / 2, w: cw, h: ch }; }

/* ---------- the print sheet ---------- */
export const BLEED = 2 * MM;
/** Where cards go on an upright page. fold: front and back touch, to fold and glue. slots: [{ x, y, bx }], bx is where the back goes on the next page when the paper is turned over its long side (or beside the front when folding). */
export function plan([w, h], [W, H], fold = false) {
  const edge = 5 * MM, least = 1.5 * MM, one = fold ? w * 2 : w, many = (all, size) => Math.max(1, Math.floor((all - edge * 2 + least) / (size + least))), space = (all, size, n) => (n > 1 ? Math.min(BLEED * 2, (all - edge * 2 - n * size) / (n - 1)) : BLEED * 2), cols = many(W, one), rows = many(H, h), gx = space(W, one, cols), gy = space(H, h, rows), left = (W - cols * one - (cols - 1) * gx) / 2, top = (H - rows * h - (rows - 1) * gy) / 2, slots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = left + c * (one + gx); slots.push({ x, y: top + r * (h + gy), bx: fold ? x + w : W - x - w }); }
  return { cols, rows, slots, left, top, one, gx, gy, bleed: Math.min(gx, gy) / 2 };
}
/** Small lines outside the cards that show where to cut: [x, y, w, h]. */
export function cutMarks({ cols, rows, left, top, one, gx, gy, bleed }, h, [W, H]) { const out = [], t = 0.4, far = 1, near = bleed + 1; for (let c = 0; c < cols; c++) for (const x of [left + c * (one + gx), left + c * (one + gx) + one]) { const len = Math.max(3, top - near - far * MM); out.push([x - t / 2, top - near - len, t, len], [x - t / 2, H - top + near, t, len]); } for (let r = 0; r < rows; r++) for (const y of [top + r * (h + gy), top + r * (h + gy) + h]) { const len = Math.max(3, left - near - far * MM); out.push([left - near - len, y - t / 2, len, t], [W - left + near, y - t / 2, len, t]); } return out; }

/* ---------- saved cards ---------- */
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), hex = (v, or) => (/^#[\da-f]{6}$/i.test(v) ? v.toLowerCase() : or), pic = v => (typeof v === 'string' && /^data:image\/(png|jpeg);base64,[\w+/=]+$/.test(v) && v.length < 2e6 ? v : ''), one = (v, list) => (list.includes(v) ? v : list[0]), num = (v, a, b, or) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : or);
export function clean(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !(d.type === 'id' || d.type === 'business')) return null; const n = newCard(d.id.slice(0, 40), { kind: '', lines: [], back: { title: '', found: '', text: '', lines: [], owner: '' }, signLabel: '' }, { type: d.type }); for (const [k, m] of Object.entries({ label: 80, org: 200, sub: 200, kind: 60, name: 200, role: 200, codeText: 500, backText: 1000, backTitle: 120, found: 400, owner: 200, signLabel: 80, serial: 60, list: 2e6 })) n[k] = str(d[k], m); for (const k of ['main', 'accent', 'tint']) n[k] = hex(d[k], n[k]); for (const k of ['logo', 'photo', 'signature']) n[k] = pic(d[k]); for (const k of ['tall', 'tidy', 'backLogo', 'holder']) n[k] = d[k] === true; for (const k of ['back', 'head', 'showSign', 'codeBack']) n[k] = d[k] !== false;
  n.changed = Number(d.changed) || 0; n.size = one(d.size, Object.keys(SIZES)); n.paper = one(d.paper, ['a4', 'letter']); n.design = one(d.design, DESIGNS[n.type]); n.backLook = one(d.backLook, BACKS[n.type]); n.stamps = Math.round(num(d.stamps, 4, 12, 10)); n.shape = one(d.shape, ['square', 'round']); n.code = one(d.code, ['none', 'qr', 'bars']); n.sheet = one(d.sheet, SHEETS); n.nameCol = Number.isInteger(d.nameCol) ? d.nameCol : -1; n.copies = Math.round(num(d.copies, 1, 100, 1)); const rows = (v, most) => (Array.isArray(v) ? v : []).slice(0, most).map(l => ({ label: str(l?.label, 60), value: str(l?.value, 200) })); n.lines = rows(d.lines, 6); n.backLines = rows(d.backLines, 5); for (const k of ['found', ...BACKS.business]) { const s = d.spare && Object.hasOwn(d.spare, k) ? d.spare[k] : null; if (s) n.spare[k] = { title: str(s.title, 120), text: str(s.text, 1000) }; }
  for (const [k, m] of Object.entries(d.moves ?? {})) if (/^[a-z]{1,12}$/i.test(k) && [m?.x, m?.y, m?.s].every(Number.isFinite)) n.moves[k] = { x: m.x, y: m.y, s: num(m.s, 0.25, 4, 1) }; for (const [k, f] of Object.entries(d.frames ?? {}).slice(0, MOST)) if (f && k !== '__proto__') n.frames[k.slice(0, 80)] = { z: num(f.z, 1, 4, 1), x: num(f.x, -1, 1, 0), y: num(f.y, -1, 1, 0) }; return n;
}
export const readBackup = d => (d?.app === 'id-card-maker' && Array.isArray(d.cards) ? d.cards.map(clean).filter(Boolean) : null);
