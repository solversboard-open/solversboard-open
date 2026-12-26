// A presentation as plain data: slides with boxes. Cleaning, changing the layout of a slide, slides from typed text or Word, and back.
import { LAYS, LOOKS, COLORS, FORMS, places, theme } from './look.js';

export const MOST = 200;
export const LISTS = ['auto', 'none', 'dot', 'num'];
export const CHARTS = ['column', 'bar', 'line', 'pie'];
export const HUES = ['', 'ink', 'soft', 'main', 'white'];
export const FILLS = ['', 'main', 'pale', 'white', 'dark'];
export const GROUNDS = ['', 'white', 'pale', 'main', 'dark', 'pic'];
const text = (v, n) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').slice(0, n) : ''), pick = (v, l, d = l[0]) => (l.includes(v) ? v : d), hex = v => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v.toLowerCase() : null), whole = (v, a, b, d) => (Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v))) : d), key = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : '');
export const newId = () => Math.random().toString(36).slice(2, 9);
export const cells = l => (Array.isArray(l) ? l : []).slice(0, 60).map(r => (Array.isArray(r) ? r : []).slice(0, 14).map(c => text(String(c ?? ''), 400)));

function box(b) {
  if (!b || typeof b !== 'object') return null; const k = pick(b.k, ['text', 'pic', 'table', 'chart']), at = Array.isArray(b.at) && b.at.length === 4 && b.at.every(Number.isFinite) ? [whole(b.at[0], -900, 1900, 0), whole(b.at[1], -500, 1000, 0), whole(b.at[2], 16, 1920, 200), whole(b.at[3], 8, 1080, 100)] : null, out = { id: key(b.id) || newId(), r: /^[ts0-9]$/.test(b.r) ? b.r : '', k, at, ...(b.loose === true && !b.r && { loose: true }) }; if (!out.r && !at) out.at = [200, 180, 400, 160];
  if (k === 'text') return { ...out, text: text(b.text, 6000), list: pick(b.list, LISTS), size: whole(b.size, 0, 200, 0), align: pick(b.align, ['', 'left', 'center', 'right']), color: hex(b.color) ?? pick(b.color, HUES), fill: hex(b.fill) ?? pick(b.fill, FILLS), form: pick(b.form, FORMS) };
  if (k === 'pic') return { ...out, pic: key(b.pic), alt: text(b.alt, 300), fit: pick(b.fit, ['cover', 'contain']), focus: pick(b.focus, ['mid', 'start', 'end']), form: pick(b.form, ['box', 'round', 'oval']) };
  return { ...out, rows: cells(b.rows), ...(k === 'table' ? { head: b.head !== false } : { chart: pick(b.chart, CHARTS) }) };
}
const slide = s => (s && typeof s === 'object' ? { id: key(s.id) || newId(), lay: pick(s.lay, Object.keys(LAYS), 'text'), bg: pick(s.bg, GROUNDS), bgpic: key(s.bgpic), notes: text(s.notes, 8000), off: s.off === true, steps: s.steps === true, boxes: (Array.isArray(s.boxes) ? s.boxes : []).slice(0, 40).map(box).filter(Boolean) } : null);
export function clean(d) {
  if (!d || typeof d !== 'object' || !key(d.id)) return null; if (d.id === 'me') return { id: 'me', type: 'me', secs: whole(d.secs, 0, 600, 0), ...(d.changed && { changed: d.changed }) }; if (d.type !== 'deck') return null;
  return { id: d.id, type: 'deck', name: text(d.name, 120), look: pick(d.look, LOOKS), color: hex(d.color) ?? COLORS[0], shape: pick(d.shape, ['wide', 'old']), foot: text(d.foot, 120), num: d.num !== false, fade: d.fade !== false, made: Number(d.made) || 0, slides: (Array.isArray(d.slides) ? d.slides : []).slice(0, MOST).map(slide).filter(Boolean), ...(d.changed && { changed: d.changed }) };
}
export const pictures = d => [...new Set(d.slides.flatMap(s => [s.bg === 'pic' ? s.bgpic : '', ...s.boxes.map(b => b.pic ?? '')]).filter(Boolean))];
export const isEmpty = b => (b.k === 'text' ? !b.text.trim() && !b.fill : b.k === 'pic' ? !b.pic : !b.rows.some(r => r.some(c => c.trim())));
export const wordsOf = s => s.boxes.filter(b => b.k === 'text').reduce((n, b) => n + (b.text.match(/\S+/g)?.length ?? 0), 0);
/** The name of a slide for lists and for people who can't see it. */
export const titleOf = s => (s.boxes.find(b => b.r === 't' && !isEmpty(b)) ?? s.boxes.find(b => b.k === 'text' && b.text.trim()))?.text.replace(/\*\*/g, '').split('\n')[0].trim() ?? '';

/** The title is read first, but stands in front of a picture that fills the slide. */
const order = lay => (a, b) => (lay === 'big' ? 0 : (b.r === 't') - (a.r === 't'));
/** A new slide; words: { t, s, 0: … } fills its places, each a text or a part of a box. */
export function newSlide(lay, words = {}, more = {}) { return slide({ id: newId(), lay, ...more, boxes: Object.entries(LAYS[lay]).map(([r, kind]) => { const w = words[r]; return { r, k: kind === 'pic' ? 'pic' : 'text', ...(typeof w === 'string' ? { k: 'text', text: w } : w) }; }).sort(order(lay)) }); }
export const newDeck = (id, name, more = {}) => clean({ id, type: 'deck', name, made: Date.now(), slides: [newSlide('cover', { t: name })], ...more });

/** Changes the layout of a slide. What is on it stays: it moves to the places of the new layout, and what finds none keeps its spot. */
export function relay(d, s, lay) {
  const was = places(theme(d, s), s.lay), want = LAYS[lay], full = s.boxes.filter(b => !b.r || !isEmpty(b)), out = [], free = Object.keys(want).filter(r => r !== 't' && r !== 's'), left = [];
  for (const b of full) { if (!b.r && !b.loose) { out.push(b); continue; } if (want[b.r] && (b.r === 't' || b.r === 's')) { out.push(b); continue; } left.push(b); }
  const best = b => { const like = free.find(r => (want[r] === 'pic') === (b.k === 'pic')) ?? free[0]; if (like !== undefined) free.splice(free.indexOf(like), 1); return like; };
  for (const b of left) { const r = (b.r === 't' || b.r === 's') && 't' in want && !out.some(x => x.r === 't') ? 't' : best(b); out.push(r !== undefined ? { ...b, r, ...(b.loose && { at: null, loose: false }) } : { ...b, r: '', loose: true, at: b.at ?? was[b.r] ?? [200, 180, 400, 160] }); }
  for (const [r, kind] of Object.entries(want)) if (!out.some(b => b.r === r)) out.push(box({ r, k: kind === 'pic' ? 'pic' : 'text' })); return slide({ ...s, lay, boxes: out.sort(order(lay)) });
}

/* ---------- typed text ---------- */
const NOTE = /^\s*(notes?|say|speaker notes?)\s*:\s*/i, BULLET = /^(\s*)(?:[-*•·–▪]|\d{1,2}[.)])\s+/;
/** One slide from its lines; long lists go on over several slides. */
function build(part, first) {
  const notes = [], lines = []; let noting = false; for (const l of part.lines) { if (NOTE.test(l)) { noting = true; notes.push(l.replace(NOTE, '')); } else if (noting) notes.push(l.trim()); else if (l.trim()) lines.push(l.replace(/\s+$/, '')); }
  const say = notes.join('\n').trim(), t = part.title.replace(/^#+\s*/, '').trim(); if (part.rows) return [newSlide('text', { t, 0: { k: 'table', rows: part.rows } }, { notes: say })]; if (part.pic) return [lines.length ? newSlide('side', { t, 0: tidyLines(lines), 1: { k: 'pic', pic: part.pic } }, { notes: say }) : newSlide('text', { t, 0: { k: 'pic', pic: part.pic, fit: 'contain' } }, { notes: say })];
  if ((first && lines.length <= 3 && lines.every(l => !BULLET.test(l) && l.length < 120)) || part.section) return [newSlide(first ? 'cover' : 'section', { t, s: lines.join('\n') }, { notes: say })]; if (!lines.length) return [newSlide('title', { t }, { notes: say })];
  const out = []; let now = [], size = 0; for (const l of lines) { const deep = /^\s{2,}|^\t/.test(l), n = 1 + Math.floor(l.length / 62); if (now.length && !deep && size + n > 9) { out.push(now); now = []; size = 0; } now.push(l); size += n; } out.push(now);
  return out.map((l, i) => newSlide('text', { t: out.length > 1 ? `${t} (${i + 1})` : t, 0: tidyLines(l) }, { notes: i ? '' : say }));
}
/** Bullets as they are typed become plain lines; two spaces stand for one step in. */
export function tidyLines(l) { const some = l.filter(x => BULLET.test(x)).length, m = l.map(x => { const deep = Math.min(2, Math.floor((/^\s*/.exec(x)[0].replace(/\t/g, '  ').length) / 2)); return '  '.repeat(deep) + x.trim().replace(BULLET, ''); }); return { text: m.join('\n'), list: some || l.length > 1 ? 'auto' : 'none' }; }
/** Typed or pasted text: lines with # begin a slide; without any, each paragraph is one slide and its first line the title. */
export function fromText(s) {
  const lines = s.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n'), marked = lines.some(l => /^#{1,3}\s+\S/.test(l)), ruled = !marked && lines.some(l => /^\s*(---+|===+|\*\*\*+)\s*$/.test(l)), parts = []; let now = null;
  for (const l of lines) { if (marked ? /^#{1,3}\s+\S/.test(l) : ruled ? /^\s*(---+|===+|\*\*\*+)\s*$/.test(l) : !l.trim()) { now = null; if (!marked) continue; } if (!now) { if (!l.trim()) continue; if (!marked && NOTE.test(l) && parts.length) { now = parts.at(-1); now.lines.push(l); continue; } now = { title: l, lines: [] }; parts.push(now); } else now.lines.push(l); }
  return parts.slice(0, MOST).flatMap((p, i) => build(p, i === 0)).slice(0, MOST);
}
/** Slides from the blocks of a Word file (docs.js): headings begin slides. savePic(address) gives the id of a kept picture. */
export async function fromBlocks(blocks, savePic) {
  const say = c => c.map(x => (x.br ? ' ' : x.img ? '' : x.text)).join('').replace(/\s+/g, ' ').trim(), parts = []; let now = null; const begin = title => { now = { title, lines: [] }; parts.push(now); };
  for (const [i, b] of blocks.entries()) {
    if (b.t === 'h') { const next = blocks[i + 1]; begin(say(b.c)); if (parts.length > 1 && next?.t === 'h' && next.level > b.level) now.section = true; continue; } if (b.t === 'table') { const title = now?.title ?? ''; if (now?.lines.length || !now) begin(title); now.rows = cells(b.rows.map(r => r.map(c => (typeof c === 'string' ? c : say(c.c ?? c))))); begin(title); continue; }
    for (const x of b.c ?? []) if (x.img) { const id = await savePic(x.img); if (!id) continue; const title = now?.title ?? ''; if (!now || now.pic) begin(title); now.pic = id; } const s = b.c ? say(b.c) : ''; if (!s) continue; if (!now) { begin(s); continue; }
    if (b.t === 'li') now.lines.push('  '.repeat(Math.min(2, b.level ?? 0)) + '- ' + s); else for (const q of s.length > 170 ? s.match(/[^.!?]+[.!?]*(\s|$)/g) ?? [s] : [s]) now.lines.push(q.trim());
  }
  return parts.filter(p => p.title || p.lines.length || p.rows || p.pic).filter((p, i, l) => p.rows || p.pic || p.lines.length || p.section || i === 0 || l[i - 1].title !== p.title).flatMap((p, i) => build(p, i === 0)).slice(0, MOST);
}
/** The whole presentation as text that fromText understands again. */
export const toText = d => d.slides.map(s => { const t = titleOf(s), out = ['# ' + (t || '–')]; for (const b of s.boxes) { if (b.r === 't') { const rest = b.text.split('\n').slice(1).join(' ').trim(); if (rest) out.push(rest); continue; } if (b.k === 'text' && b.text.trim()) { const list = b.r !== 's' && b.list !== 'none'; out.push(...b.text.split('\n').filter(l => l.trim()).map(l => (list ? l.replace(/^(\s*)/, '$1- ') : l.trim()))); } if ((b.k === 'table' || b.k === 'chart') && !isEmpty(b)) out.push(...b.rows.map(r => r.join(' | '))); } if (s.notes.trim()) out.push('Notes: ' + s.notes.trim()); return out.join('\n'); }).join('\n\n') + '\n';

/** A table as lines to type in, and back. */
export const toLines = rows => rows.map(r => r.join(' | ').replace(/( \| )+$/, '')).join('\n');
export const fromLines = s => { const l = s.replace(/\r\n?/g, '\n').split('\n').filter(x => x.trim()), mark = l.some(x => x.includes('\t')) ? '\t' : l.some(x => x.includes('|')) ? '|' : l.length && l.every(x => x.includes(';')) ? ';' : null, r = l.map(x => (mark ? x.split(mark) : [x]).map(c => c.trim())), n = Math.max(0, ...r.map(x => x.length)); return cells(r.map(x => [...x, ...Array(n - x.length).fill('')])); };

/* ---------- moving things ---------- */
/** Pulls the edges or the middle of a box to a line close by. Returns [value, line or null]. */
export function snap(from, size, lines, near = 7) { let best = null; for (const l of lines) for (const p of [0, 0.5, 1]) { const off = Math.abs(from + size * p - l); if (off <= near && (!best || off < best[2])) best = [l - size * p, l, off]; } return best ? [best[0], best[1]] : [from, null]; }
export const moved = (list, i, by) => { const to = Math.max(0, Math.min(list.length - 1, i + by)), l = [...list], [x] = l.splice(i, 1); l.splice(to, 0, x); return l; };
/** A copy with new ids, for the same or another presentation. */
export const again = s => slide({ ...structuredClone(s), id: newId(), boxes: s.boxes.map(b => ({ ...b, id: newId() })) });
