// Puts a CV or a letter on paper. Used for both the preview and the PDF.
import { Paper, A4, LETTER } from './paper.js';
import { shown, entriesOf, headingOf, linesOf, bullet, dates, contacts, greeting } from './logic.js';
import { t } from './words.js';

const INK = '#1c1530', SOFT = '#5b5470', has = s => !!s?.trim();
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (c, k) => '#' + rgb(c).map(v => Math.round(255 - (255 - v) * k).toString(16).padStart(2, '0')).join('');
/** White or dark text, whichever reads better on this colour. */
export const onColor = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), l = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 1.05 / (l + 0.05) >= 4 ? '#ffffff' : INK; };

/** A column that runs on to the next page when it is full. */
class Column {
  constructor(paper, { x, w, top, end, y = top, onPage }) { Object.assign(this, { paper, x, w, top, end, y, onPage, page: 0 }); }
  need(h) { if (this.y + h <= this.end || this.y <= this.top) return; this.page++; if (this.page >= this.paper.pages.length) { this.paper.page(); this.onPage?.(this.page); } this.y = this.top; }
  gap(h) { if (this.y > this.top) this.y += h; }
  text(s, { size = 10, lead = 1.42, indent = 0, room = this.w - indent, align = 'left', ...o } = {}) {
    const x = align === 'center' ? this.x + this.w / 2 : this.x + indent; for (const l of this.paper.wrap(s, room, size, o.bold)) { this.need(size * lead); this.y += size * lead; this.paper.text(l, x, this.y - size * 0.4, { color: INK, size, align, ...o, page: this.page }); }
  }
}

function build(d, fonts, photo, k) {
  const p = new Paper(fonts, d.paper === 'letter' ? LETTER : A4), side = d.design === 'side', modern = d.design === 'modern', M = side ? 34 : 50, end = p.h - 44, z = n => n * k, S = z(10);
  const strip = 178, tint = mix(d.color, 0.09); p.page(); const onPage = n => { if (side) p.box(0, 0, strip, p.h, tint, n); }; onPage(0);
  const main = new Column(p, { x: side ? strip + 26 : M, w: side ? p.w - strip - 26 - M : p.w - M * 2, top: 44, end, onPage }), left = side ? new Column(p, { x: 24, w: strip - 44, top: 44, end, onPage }) : main;
  const heading = (c, text) => {
    c.gap(z(c === left && side ? 14 : 15)); c.need(z(105)); const size = z(side && c === left ? 10.5 : 12); if (!side && !modern) { c.text(text.toLocaleUpperCase(), { size: z(10.5), bold: true, color: d.color }); p.box(c.x, c.y + 1, c.w, 0.8, d.color, c.page); c.y += z(6); return; }
    c.text(text, { size, bold: true, color: d.color }); if (side) c.y += z(2); else { p.box(c.x, c.y + 1, 28, 2, d.color, c.page); c.y += z(7); }
  };
  const point = (c, text) => { c.need(S * 1.42); const at = [c.page, c.y]; c.text(text, { size: S, indent: z(11) }); p.text('•', c.x + z(2), at[1] + S * 1.42 - S * 0.4, { size: S, color: d.color, page: at[0] }); };
  const list = (c, s) => { for (const l of linesOf(s.text)) { const text = bullet(l) ?? l, m = /^([^:]{1,40}):\s+(.+)$/.exec(text); if (!m) { if (side && c === left) c.text(text, { size: S }); else point(c, text); continue; } const w = p.width(m[1] + ': ', S, true); if (side && c === left) { c.text(m[1], { size: S, bold: true }); c.text(m[2], { size: S, color: SOFT }); c.y += z(2); continue; } if (w > c.w * 0.5) { c.text(text, { size: S }); continue; }
    c.need(S * 1.42); const at = c.y; const rows = p.wrap(m[2], c.w - w, S); p.text(m[1] + ':', c.x, at + S * 1.02, { size: S, bold: true, color: INK, page: c.page }); for (const r of rows) c.text(r, { size: S, indent: w, room: c.w }); } };
  const free = (c, text) => { for (const l of text.split(/\r?\n/)) { if (!has(l)) { c.gap(z(5)); continue; } const b = bullet(l); if (b === null) c.text(l.trim(), { size: S }); else point(c, b); } };
  const entry = (c, e, first) => {
    if (!first) c.gap(z(8)); const when = dates(e), w = when ? p.width(when, z(9.5)) + 12 : 0, wide = w < c.w * 0.45, sub = [e.org, e.where].map(x => x.trim()).filter(Boolean).join(', '), top = has(e.title) ? e.title.trim() : sub, room = c.w - (wide ? w : 0), rows = top ? p.wrap(top, room, z(10.8), true).length : 1; c.need(z(10.8) * 1.42 * rows + (sub && has(e.title) ? S * 1.42 : 0) + (has(e.text) ? S * 1.42 : 0));
    if (when && wide) p.text(when, c.x + c.w, c.y + z(10.8) * 1.02, { size: z(9.5), color: SOFT, align: 'right', page: c.page }); if (top) c.text(top, { size: z(10.8), bold: true, room }); else if (wide) c.y += z(14); if (has(e.title) && sub) c.text(sub, { size: S, color: d.color }); if (when && !wide) c.text(when, { size: z(9.5), color: SOFT }); if (has(e.text)) c.y += z(2); for (const l of linesOf(e.text)) point(c, bullet(l) ?? l);
  };
  return { p, main, left, side, modern, M, z, S, heading, list, free, entry, end, onPage, strip };
}
function contactLine(p, c, items, { size, color, center, linkColor = color }) {
  const sep = '   |   ', gap = p.width(sep, size), rows = [[]]; let w = 0; for (const i of items) { const own = Math.min(c.w, p.width(i.text, size)); if (rows.at(-1).length && w + gap + own > c.w) { rows.push([]); w = 0; } w += (rows.at(-1).length ? gap : 0) + own; rows.at(-1).push({ ...i, own }); }
  for (const r of rows) { if (!r.length) continue; if (r.length === 1 && p.width(r[0].text, size) > c.w) { c.text(r[0].text, { size, color }); continue; } c.need(size * 1.6); c.y += size * 1.6; let x = center ? c.x + (c.w - r.reduce((n, i) => n + i.own, 0) - gap * (r.length - 1)) / 2 : c.x; r.forEach((i, k) => { if (k) { p.text(sep, x, c.y - size * 0.5, { size, color, page: c.page }); x += gap; } p.text(i.text, x, c.y - size * 0.5, { size, color: i.url ? linkColor : color, page: c.page }); if (i.url) p.link(i.url, x, c.y - size * 1.4, i.own, size * 1.3, c.page); x += i.own; }); }
}
/** Name, headline, contact details and photo at the top. */
function head(b, d, photo) {
  const { p, main, left, side, modern, M, z, S } = b, info = contacts(d);
  if (side) {
    if (photo) { const s = 96; p.picture(photo, left.x + (left.w - s) / 2, left.y, s, s, 0); left.y += s + 6; } if (info.length) { b.heading(left, t('pContact')); for (const i of info) { const y = left.y, page = left.page; left.text(i.text, { size: z(9.3) }); if (i.url && left.page === page) p.link(i.url, left.x, y, left.w, left.y - y, page); left.y += z(2); } }
    if (has(d.name)) main.text(d.name.trim(), { size: z(25), bold: true, lead: 1.2, color: d.color }); if (has(d.headline)) main.text(d.headline.trim(), { size: z(12.5), color: SOFT }); return;
  }
  if (modern) {
    const at = p.pages[0].length, ink = onColor(d.color), s = 84, c = new Column(p, { x: M, w: p.w - M * 2 - (photo ? s + 20 : 0), top: 30, end: p.h, y: 30 }); if (has(d.name)) c.text(d.name.trim(), { size: z(25), bold: true, lead: 1.2, color: ink }); if (has(d.headline)) c.text(d.headline.trim(), { size: z(12.5), color: ink }); if (info.length) { c.y += 5; contactLine(p, c, info, { size: z(9.3), color: ink }); } if (c.y === 30 && !photo) return;
    if (photo) p.picture(photo, p.w - M - s, 26, s, s, 0); const h = Math.max(c.y + 20, photo ? s + 52 : 0); p.pages[0].splice(at, 0, { t: 'box', x: 0, y: 0, w: p.w, h, color: d.color }); main.y = h + 8; return;
  }
  if (photo) { const s = 78; p.picture(photo, main.x + (main.w - s) / 2, main.y, s, s, 0); main.y += s + 6; } if (has(d.name)) main.text(d.name.trim(), { size: z(24), bold: true, lead: 1.25, align: 'center' }); if (has(d.headline)) main.text(d.headline.trim(), { size: z(12), color: SOFT, align: 'center' }); if (info.length) contactLine(p, main, info, { size: z(9.5), color: SOFT, center: true, linkColor: d.color });
}
function cvPages(d, fonts, photo, k) {
  const b = build(d, fonts, photo, k); head(b, d, photo); if (has(d.summary)) { b.heading(b.main, t('pProfile')); b.free(b.main, d.summary); }
  for (const s of shown(d)) { const c = b.side && ['skills', 'languages', 'interests'].includes(s.type) ? b.left : b.main; b.heading(c, headingOf(s)); if (s.items) entriesOf(s).forEach((e, i) => b.entry(c, e, !i)); else if (s.type === 'references' || s.type === 'custom') b.free(c, s.text); else b.list(c, s); } return numbered(b.p, d, b);
}
function letterPages(d, fonts, photo, k, dateText) {
  const b = build({ ...d, design: d.design === 'side' ? 'modern' : d.design }, fonts, null, k), l = d.letter, c = b.main, S = b.z(10.8), put = (s, o) => c.text(s, { size: S, lead: 1.5, ...o }); head(b, d, null); c.gap(b.z(22)); if (dateText) { put(dateText, { color: SOFT }); c.y += b.z(12); }
  const to = [l.person, l.company, l.address].map(x => x.trim()).filter(Boolean).join('\n'); if (to) { put(to); c.y += b.z(14); } put(greeting(l)); c.y += b.z(8); if (has(l.role)) { put(t('pSubject', { n: l.role.trim() }), { bold: true, color: d.color }); c.y += b.z(8); } for (const para of l.body.split(/\n\s*\n/)) if (has(para)) { put(para.trim()); c.y += b.z(9); } c.need(b.z(60)); c.y += b.z(4); put(has(l.bye) ? l.bye.trim() : t('pBye')); if (has(d.name)) { c.y += b.z(20); put(d.name.trim(), { bold: true }); } return numbered(b.p, d, b);
}
function numbered(p, d, b) { if (p.pages.length > 1) p.pages.forEach((_, i) => { if (i) p.text(`${d.name.trim()}   ${i + 1} / ${p.pages.length}`.trim(), p.w - b.M, p.h - 22, { size: 8.5, color: SOFT, align: 'right', page: i }); }); return p; }

const SCALE = { small: 0.92, normal: 1, large: 1.1 }, SMALLEST = 0.84;
/** Returns { paper, fits }. The "fit" sizes try smaller text, never below about 8.5 points. */
export function lay(d, fonts, { photo = null, kind = 'cv', dateText = '' } = {}) {
  const make = k => (kind === 'letter' ? letterPages : cvPages)(d, fonts, photo, k), max = { fit1: 1, fit2: 2 }[d.size]; if (!max) return { paper: make(SCALE[d.size] ?? 1), fits: true };
  let paper; for (let k = 1.06; k >= SMALLEST - 0.001; k -= 0.02) { paper = make(k); if (paper.pages.length <= max) return { paper, fits: true }; } return { paper, fits: false };
}
