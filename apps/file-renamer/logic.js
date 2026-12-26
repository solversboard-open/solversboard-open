// Names: reading them, the steps that change them, and new names that never clash. No browser features.
export const KINDS = { pic: 'jpg jpeg jfif png gif webp heic heif avif bmp tif tiff svg dng cr2 cr3 nef arw raw', video: 'mp4 m4v mov webm mkv avi 3gp mts wmv mpg mpeg', sound: 'mp3 m4a wav ogg oga opus flac aac amr wma mid', doc: 'pdf doc docx odt rtf txt md xls xlsx ods csv ppt pptx odp epub' };
const WHICH = new Map(Object.entries(KINDS).flatMap(([k, l]) => l.split(' ').map(e => [e, k])));
export const DO = ['pattern', 'swap', 'add', 'letters', 'cut', 'tidy', 'pad', 'list', 'ending', 'folders'];
export const PIECES = ['name', 'n', 'date', 'time', 'year', 'month', 'day', 'folder', 'kind', 'artist', 'title', 'album', 'track'];
export const HOW = { letters: ['lower', 'upper', 'title', 'sentence'], cut: ['first', 'last', 'before', 'after', 'brackets', 'copies', 'digits'], ending: ['lower', 'upper', 'usual'], list: ['order', 'match'], pad: ['all', 'first', 'last'], swap: ['all', 'first', 'last'], tidy: ['space', 'under', 'hyphen', 'none', 'keep'] };
const str = (v, n) => String(v ?? '').slice(0, n), int = (v, lo, hi, or) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== '' && v !== null ? Math.min(hi, Math.max(lo, n)) : or; }, one = (v, l) => (l.includes(v) ? v : l[0]);
export function cleanStep(s) {
  if (!DO.includes(s?.do)) return null; const o = { do: s.do }; if (HOW[s.do]) o.how = one(s.how, HOW[s.do]);
  if (s.do === 'pattern' || s.do === 'folders') Object.assign(o, { text: str(s.text, 300), look: one(s.look, ['ymd', 'dmy', 'mdy', 'short']) }); if (s.do === 'pattern') Object.assign(o, { start: int(s.start, 0, 9999999, 1), digits: int(s.digits, 0, 9, 0), each: !!s.each });
  if (s.do === 'swap') Object.assign(o, { find: str(s.find, 200), by: str(s.by, 200), same: !!s.same }); if (s.do === 'add') Object.assign(o, { before: str(s.before, 200), after: str(s.after, 200) }); if (s.do === 'cut') Object.assign(o, { n: int(s.n, 0, 250, 1), text: str(s.text, 100) }); if (s.do === 'tidy') o.plain = !!s.plain; if (s.do === 'pad') o.n = int(s.n, 1, 9, 3); if (s.do === 'list') o.text = str(s.text, 2e6); return o;
}
export function clean(r) {
  const id = str(r.id, 60), steps = () => (Array.isArray(r.steps) ? r.steps : []).map(cleanStep).filter(Boolean).slice(0, 30); if (r.type === 'way') return { id, type: 'way', name: str(r.name, 60), steps: steps() };
  if (r.type === 'log') return { id, type: 'log', folder: str(r.folder, 200), at: Number(r.at) || 0, gone: !!r.gone, back: !!r.back, moves: (Array.isArray(r.moves) ? r.moves : []).map(m => ({ from: str(m?.from, 2000), to: str(m?.to, 2000) })), dirs: (Array.isArray(r.dirs) ? r.dirs : []).map(d => str(d, 2000)) };
  return { id, type: 'me', steps: steps(), sort: one(r.sort, ['name', 'taken', 'date', 'size', 'given']), down: !!r.down, deep: r.deep !== false };
}

/** "Photo 1.JPG" → ["Photo 1", "JPG"]; a name such as ".profile" or "v1.2 final" has no ending. */
export function split(name) { const m = /^(.+?)\.((?:tar\.)?[A-Za-z0-9]{1,8})$/.exec(name); if (!m || /\s/.test(m[2])) return [name, '']; const d = name.lastIndexOf('.'), e = /\.tar\.[a-z0-9]+$/i.exec(name); const at = e ? e.index : d; return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : [name, '']; }
export const kindOf = name => WHICH.get(split(name)[1].toLowerCase()) ?? 'other';
const sorter = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
export function sorted(files, by, down) { if (by === 'given') return down ? [...files].reverse() : [...files]; const of = { name: f => 0, size: f => f.size, date: f => f.date, taken: f => f.info?.taken || dayTime(f.date) }[by], l = [...files].sort((a, b) => { const x = of(a), y = of(b); return (x < y ? -1 : x > y ? 1 : 0) || sorter.compare(a.dir, b.dir) || sorter.compare(a.name, b.name); }); return down ? l.reverse() : l; }

/* ---------- days ---------- */
const two = n => String(n).padStart(2, '0');
export const dayTime = ms => { const d = new Date(ms); return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` : ''; };
/** A day that phones and messengers write into names: IMG-20240315-WA0001, VID_20240315_142530, Screenshot 2024-03-15 at 14.25.30. */
export function dateInName(s) {
  const m = /(?<!\d)((?:19|20)\d\d)([-_. ]?)(0[1-9]|1[0-2])\2(0[1-9]|[12]\d|3[01])(?!\d)(?:[-_. T]*(?:at|um|à|a las)?[-_. ]*([01]\d|2[0-3])[-_.:h]?([0-5]\d)(?:[-_.:m]?([0-5]\d))?)?/i.exec(s) ?? /(?<!\d)((?:19|20)\d\d)()(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([01]\d|2[0-3])([0-5]\d)([0-5]\d)/.exec(s); if (!m) return ''; const d = new Date(Date.UTC(+m[1], +m[3] - 1, +m[4])); if (d.getUTCDate() !== +m[4] || +m[1] > new Date().getFullYear() + 1) return ''; return `${m[1]}-${m[3]}-${m[4]}` + (m[5] ? `T${m[5]}:${m[6]}:${m[7] ?? '00'}` : '');
}
const showDay = (s, look) => { const [y, m, d] = s.slice(0, 10).split('-'); return { ymd: `${y}-${m}-${d}`, dmy: `${d}-${m}-${y}`, mdy: `${m}-${d}-${y}`, short: `${y}${m}${d}` }[look]; };

/* ---------- steps ---------- */
const same = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const needs = (steps, by) => { const s = steps.filter(x => ['pattern', 'folders'].includes(x.do)).map(x => x.text).join(' ') + steps.filter(x => x.do === 'add').map(x => x.before + x.after).join(' '); return { day: by === 'taken' || /\{(date|time|year|month|day)\}/.test(s), tags: /\{(artist|title|album|track)\}/.test(s) }; };
const OTHER = { ß: 'ss', æ: 'ae', Æ: 'Ae', œ: 'oe', Œ: 'Oe', ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', þ: 'th', Þ: 'Th', ı: 'i', ŋ: 'ng', '’': "'", '‘': "'", '“': '', '”': '', '–': '-', '—': '-', '…': '' };
export const plain = s => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\x00-\x7f]/g, c => OTHER[c] ?? c);
const SMALL = new Set('a an and as at by for from in of on or the to with de la le les et du des der die das und von da do e y'.split(' '));
const titled = s => s.toLowerCase().replace(/[\p{L}\p{M}\p{N}’']+/gu, (w, i) => (i && SMALL.has(w) ? w : w[0].toUpperCase() + w.slice(1)));
const COPY = /(?:\s*\((?:\d{1,3}|copy|kopie|copie|copia)\)|\s*[-–_]\s*(?:copy|kopie|copie|copia)(?:\s*\(?\d*\)?)?|\s+copy(?:\s*\d+)?)+$/i, FIRST = /^copy of\s+/i;
/** The words between { } filled for one file. x: { base, file, n, count, step } */
function fill(text, x) {
  const f = x.file, i = f.info ?? {}, when = i.taken || dayTime(f.date), g = i.tags ?? {}, wide = x.step.digits || String(Math.max(x.step.start ?? 1, (x.step.start ?? 1) + x.count - 1)).length;
  return text.replace(/\{(\w+)\}/g, (all, k) => { switch (k) { case 'name': return x.base; case 'n': return String((x.step.start ?? 1) + x.n).padStart(x.step.digits === undefined ? 1 : wide, '0'); case 'date': return showDay(when, x.step.look ?? 'ymd'); case 'time': return when.slice(11, 16).replace(':', '.'); case 'year': return when.slice(0, 4); case 'month': return when.slice(5, 7); case 'day': return when.slice(8, 10); case 'folder': return f.dir.split('/').at(-1) || f.top || ''; case 'kind': return x.kinds?.[kindOf(f.name)] ?? kindOf(f.name); case 'artist': case 'title': case 'album': return (g[k] ?? '').replace(/[\\/]/g, '-'); case 'track': return g.track ? two(g.track) : ''; default: return all; } });
}
/** Lines "new" or "old → new" (tab, ; or =>). */
export function readNames(text) { return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => { const p = l.split(/\t|;|\s*(?:=>|→)\s*/).map(s => s.trim().replace(/^"(.*)"$/, '$1')); return p.length > 1 && p[0] && p[1] ? { old: p[0], to: p[1] } : { old: '', to: p[0] || p[1] || '' }; }); }
const noEnd = (s, ext) => (ext && s.toLowerCase().endsWith('.' + ext.toLowerCase()) ? s.slice(0, -ext.length - 1) : s);
const pads = { all: /\d+/g, first: /\d+/, last: /\d+(?=\D*$)/ };
/** One step for one file. o: { base, ext, dir }, x: { file, n, inDir, count, names, kinds } */
function change(o, s, x) {
  const b = o.base; switch (s.do) {
    case 'pattern': return { ...o, base: fill(s.text, { ...x, base: b, step: s, n: s.each ? x.inDir : x.n, count: s.each ? x.dirCount : x.count }).replace(/\s+/g, ' ').trim() };
    case 'folders': return { ...o, dir: s.text.split(/[\\/]/).map(p => safe(fill(p, { ...x, base: b, step: s })).name).filter(Boolean).join('/') };
    case 'swap': { if (!s.find) return o; const r = new RegExp(same(s.find), s.same ? 'gu' : 'giu'), all = [...b.matchAll(r)]; if (!all.length) return o; const l = s.how === 'first' ? [all[0]] : s.how === 'last' ? [all.at(-1)] : all; let out = '', at = 0; for (const m of l) { out += b.slice(at, m.index) + s.by; at = m.index + m[0].length; } return { ...o, base: out + b.slice(at) }; }
    case 'add': { const y = { ...x, base: b, step: {} }; return { ...o, base: fill(s.before, y) + b + fill(s.after, y) }; }
    case 'letters': return { ...o, base: s.how === 'lower' ? b.toLowerCase() : s.how === 'upper' ? b.toUpperCase() : s.how === 'title' ? titled(b) : b.toLowerCase().replace(/\p{L}/u, c => c.toUpperCase()) };
    case 'cut': { const l = [...b]; if (s.how === 'first') return { ...o, base: l.slice(s.n).join('') }; if (s.how === 'last') return { ...o, base: l.slice(0, Math.max(0, l.length - s.n)).join('') }; if (s.how === 'before' || s.how === 'after') { const at = s.text ? b.toLowerCase().indexOf(s.text.toLowerCase()) : -1; return at < 0 ? o : { ...o, base: s.how === 'before' ? b.slice(at + s.text.length) : b.slice(0, at) }; } if (s.how === 'brackets') return { ...o, base: b.replace(/\s*(\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\})/g, '') }; if (s.how === 'copies') return { ...o, base: b.replace(COPY, '').replace(FIRST, '') || b }; return { ...o, base: b.replace(/\d+/g, '') }; }
    case 'tidy': { let q = s.plain ? plain(b) : b; if (s.how !== 'keep') q = q.replace(s.how === 'hyphen' ? /[\s_-]+/g : /[\s_]+/g, { space: ' ', under: '_', hyphen: '-', none: '' }[s.how]); q = q.replace(/\s+/g, ' ').replace(/^[\s_-]+|[\s_-]+$/g, ''); return { ...o, base: q || b }; }
    case 'pad': return { ...o, base: b.replace(pads[s.how], d => d.padStart(s.n, '0')) };
    case 'ending': { const e = o.ext, low = e.toLowerCase(); return { ...o, ext: s.how === 'upper' ? e.toUpperCase() : s.how === 'lower' ? low : { jpeg: 'jpg', jpe: 'jpg', jfif: 'jpg', tiff: 'tif', htm: 'html', mpeg: 'mpg' }[low] ?? low }; }
    case 'list': { const l = x.names; let to = ''; if (s.how === 'order') to = l[x.n]?.to ?? ''; else { const k = f => f.toLowerCase().normalize('NFC'), e = x.file.name; to = l.map.get(k(e)) ?? l.map.get(k(split(e)[0])) ?? l.map.get(k(b)) ?? ''; } return to ? { ...o, base: noEnd(to, o.ext) } : o; }
    default: return o; }
}
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i, bytes = new TextEncoder();
/** A name every computer accepts. */
export function safe(s) { let n = s.replace(/[\u0000-\u001f\u007f]/g, '').replace(/^[\s\\/:*?"<>|]+|[\s\\/:*?"<>|]+$/g, '').replace(/\s*[\\/:*?"<>|]+\s*/g, m => (/^\s.*\s$/.test(m) ? ' - ' : '-')).replace(/^\s+|[\s.]+$/g, ''); if (RESERVED.test(n)) n += '_'; while (bytes.encode(n).length > 200) n = [...n].slice(0, -1).join('').trimEnd(); return { name: n, other: n !== s.trim() }; }
export const key = path => path.normalize('NFC').toLowerCase();
export const pathOf = (dir, name) => (dir ? dir + '/' : '') + name;
/** New paths for the files, in order: [{ file, to, same, flags }]. there: paths of files that stay as they are. */
export function newNames(files, steps, there = [], kinds) {
  const inDir = new Map(), counts = new Map(); for (const f of files) counts.set(f.dir, (counts.get(f.dir) ?? 0) + 1); const lists = steps.map(s => { if (s.do !== 'list') return null; const l = readNames(s.text); l.map = new Map(l.filter(x => x.old).map(x => [x.old.toLowerCase().normalize('NFC'), x.to])); return l; });
  const out = files.map((file, n) => { const [base, ext] = split(file.name), k = inDir.get(file.dir) ?? 0; inDir.set(file.dir, k + 1); let o = { base, ext, dir: file.dir }; steps.forEach((s, i) => { o = change(o, s, { file, n, inDir: k, count: files.length, dirCount: counts.get(file.dir), names: lists[i], kinds }); }); const flags = [], q = o.base === base ? { name: base, other: false } : safe(o.base); if (!q.name) { flags.push('empty'); q.name = base; } else if (q.other) flags.push('signs'); if (steps.some(s => s.do === 'list') && o.base === base) flags.push('noList'); return { file, dir: o.dir, base: q.name, ext: o.ext, flags }; });
  const used = new Set(there.map(key)), next = new Map(), put = o => { let to = pathOf(o.dir, o.base + (o.ext ? '.' + o.ext : '')); const first = to; let n = next.get(key(first)) ?? 2; while (used.has(key(to))) to = pathOf(o.dir, `${o.base} (${n++})${o.ext ? '.' + o.ext : ''}`); if (to !== first) { o.flags.push('twice'); next.set(key(first), n); } used.add(key(to)); o.to = to; }, stays = o => pathOf(o.dir, o.base + (o.ext ? '.' + o.ext : '')) === pathOf(o.file.dir, o.file.name);
  for (const o of out) if (stays(o)) put(o); for (const o of out) if (o.to === undefined) put(o); return out.map(o => ({ file: o.file, to: o.to, same: o.to === pathOf(o.file.dir, o.file.name), flags: o.flags }));
}
/** What is new in a name: [[text, isNew]], by the common beginning and end. */
export function parts(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; let j = 0; while (j < a.length - i && j < b.length - i && a.at(-1 - j) === b.at(-1 - j)) j++; return [[b.slice(0, i), false], [b.slice(i, b.length - j), true], [b.slice(b.length - j), false]].filter(p => p[0]); }
