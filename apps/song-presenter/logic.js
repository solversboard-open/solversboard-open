// Songs as plain text, programmes and their slides. Nothing here draws or touches the page.
export const KINDS = ['song', 'reading', 'notice', 'pics', 'timer', 'blank'];
export const SECS = ['v', 'c', 'p', 'b', 'i', 'e'];
export const FEET = ['last', 'first', 'all', 'none'];
export const SONGS = 5000;
export const ITEMS = 100;
export const PICS = 150;
export const plain = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f\u2019']/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const text = (v, n) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n) : ''), isId = v => typeof v === 'string' && /^[\w-]{1,80}$/.test(v), one = (v, l) => (l.includes(v) ? v : l[0]), num = (v, a, z, or) => (typeof v === 'number' && v >= a && v <= z ? v : or), colour = (v, or) => (/^#[\da-f]{6}$/i.test(v) ? v : or), dayOk = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '');

/* ---------- reading the words of a song ---------- */
const HEADS = { v: 'verse|verso|vers|stanza|strophe|strofe|couplet|estrofa|estrofe|ubeti|beti|zwrotka|ese|aya|v', c: 'chorus|refrain|refrein|ref|coro|ch[oœ]e?ur|korasi|kiitikio|kibwagizo|pambio|estribillo|estribilho|refr[aã]o|refren|egbe|kwoo', p: 'pre-?chorus|pre-?refrain|prechorus|pre-?coro|pre-?refr[aã]o', b: 'bridge|pont|puente|ponte|br[uü]cke|daraja', e: 'ending|end|outro|coda|tag|final|fin|fim|schluss|vamp', i: 'intro|introduction|interlude|instrumental|solo|introducci[oó]n|introdu[cç][aã]o' };
const HEAD = new RegExp(`^[\\[({<]?\\s*(?:(${HEADS.p})|(${HEADS.v})|(${HEADS.c})|(${HEADS.b})|(${HEADS.e})|(${HEADS.i}))[\\s.#]*(?:(\\d{1,2})\\s*([a-d])?)?\\s*(?:[(\\[]?\\s*(?:x\\s*(\\d)|(\\d)\\s*x)\\s*[)\\]]?)?\\s*[\\])}>]?\\s*[:.]?\\s*[\\])}>]?$`, 'i');
const CODE = /^\[([VCPBEI])(\d{0,2})\]$/, NUMBER = /^[(\[]?(\d{1,2})\s*[.):\]]*(?:\s+(\S.*))?$/, CHORD = /^\(?(?:N\.?C\.?|[A-G][#b♯♭]?(?:maj|min|dim|aug|sus|add|m|M|\+|°|ø)?\d{0,2}(?:(?:sus|add|maj|b|#|no)\d{1,2})*(?:\/[A-G][#b♯♭]?)?)\)?[*]?$/;
/** What a line on its own says: { k, n, times } for "Chorus x2", or null. */
export function headOf(line) {
  const s = line.trim().replace(/^[*_#]+\s*|\s*[*_]+$/g, '').normalize('NFC'); let m = CODE.exec(s); if (m) return { k: m[1].toLowerCase(), n: +m[2] || 0, times: 1 };
  m = HEAD.exec(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) ?? HEAD.exec(s); if (!m) return /^\[[^\[\]]{2,40}\]$/.test(s) && !isChords(s.slice(1, -1)) ? { k: 'x', n: 0, times: 1, name: s.slice(1, -1).trim() } : null;
  const k = m[1] ? 'p' : m[2] ? 'v' : m[3] ? 'c' : m[4] ? 'b' : m[5] ? 'e' : 'i'; if (k === 'v' && s.length < 2) return null; return { k, n: +m[7] || 0, times: Math.min(9, +(m[9] ?? m[10]) || 1) };
}
const isChords = s => { const l = s.replace(/[|\-–:%]+/g, ' ').trim().split(/\s+/).filter(Boolean); return l.length > 0 && l.every(x => CHORD.test(x)) && !(l.length === 1 && l[0] === 'A'); };
/** Takes chords out: whole lines of them, and [G] inside the words. */
export function noChords(lines) { return lines.filter(l => !(l.trim() && isChords(l))).map(l => { const had = /\[[^\]]*\]/.test(l), s = l.replace(/\[([^\[\]]{1,12})\]/g, (all, c) => (isChords(c) ? '' : all)); return had && s !== l ? s.replace(/(\S) - (?=\S)/g, '$1').replace(/ {2,}/g, ' ').trim() : l; }); }
const CREDIT = /^(?:©|\(c\)\s|copyright\b|ccli\b|public domain\b|all rights reserved|for use solely|used by permission|international copyright|words\s*(?:and|&)\s*music\b|(?:words|music|lyrics|author|text|written|composed|artist|composer|translat\w+)\s*(?:by\b|:)|by\s*:)/i;
/** © in front, unless it is public domain. */
export const rightsOf = s => { const x = s.trim().replace(/^(?:©|\(c\)|copyright)\s*/i, '').replace(/^(?:©|\(c\))\s*/i, ''); return !x ? '' : /^public domain/i.test(x) || !/^(?:©|\(c\)|copyright)/i.test(s.trim()) ? x : '© ' + x; };
/** Text to a song: { title, author, rights, ccli, key, secs: [{ k, n, name, code, lines }], order: [index], auto }. A line --- starts a new slide. */
export function readSong(input) {
  const out = { title: '', author: '', rights: '', ccli: '' }, secs = [], seq = []; let lines = String(input ?? '').replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/[\u00a0\t]/g, ' ').replace(/[\u200b\u200e\u200f]/g, '').split('\n').map(l => l.trimEnd());
  const credit = l => { const s = l.trim(); let m; if ((m = /^ccli(?:\s+song)?(?:\s+(?:number|no\.?|#))?\s*[:#]?\s*(\d{3,9})/i.exec(s)) && !/licen[cs]e/i.test(s)) out.ccli = m[1]; else if (/licen[cs]e|for use solely|all rights reserved|international copyright/i.test(s) && !/©/.test(s)) { /* not needed on the slide */ } else if ((m = /^(?:words(?:\s*(?:and|&)\s*music)?|lyrics|author|text|written|composed|artist|composer|music)\s*(?:by\b|:)\s*:?\s*(.+)$/i.exec(s))) { if (!out.author.includes(m[1])) out.author = [out.author, m[1]].filter(Boolean).join(', '); } else out.rights = [out.rights, rightsOf(s)].filter(Boolean).join(' · '); };
  const got = []; let kind = null; for (const l of lines) { const m = /^\s*\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}\s*$/i.exec(l); if (!m) { got.push(l); continue; } const k = m[1].toLowerCase(), v = m[2] ?? ''; if (k === 't' || k === 'title') out.title = v; else if (['artist', 'composer', 'lyricist', 'st', 'subtitle'].includes(k)) out.author = [out.author, v].filter(Boolean).join(', '); else if (k === 'copyright') out.rights = rightsOf('© ' + v); else if (k === 'ccli') out.ccli = v; else if ((kind = /^(?:so([vcb])|start_of_(verse|chorus|bridge))$/.exec(k))) got.push('', headOf(v) ? v : { v: 'Verse', c: 'Chorus', b: 'Bridge' }[kind[1] ?? kind[2][0]]); else if (/^(?:eo[vcb]|end_of_\w+)$/.test(k)) got.push(''); else if (k === 'chorus') got.push('', 'Chorus', ''); else if (['c', 'comment', 'ci', 'cb', 'comment_italic'].includes(k) && headOf(v)) got.push('', v); }
  lines = noChords(got.some(l => /^\s*\[V\d{0,2}\]\s*$/.test(l)) ? got.map(l => { const m = CODE.exec(l.trim()); return m ? `[${{ V: 'Verse', C: 'Chorus', P: 'Pre-chorus', B: 'Bridge', E: 'Ending', I: 'Intro' }[m[1]]}${m[2] && ' ' + m[2]}]` : l; }) : got); const blocks = []; let cur = []; for (const l of [...lines, '']) { const h = l.trim() && cur.length ? headOf(l) : null; if (h && h.k !== 'x' && (/[[\]():\d]/.test(l) || 'vcpb'.includes(h.k))) { blocks.push(cur); cur = []; } if (l.trim()) cur.push(l.trim()); else if (cur.length) { blocks.push(cur); cur = []; } }
  // The first lines may give the title, the last ones the author and rights.
  const label = b => /^(?:title|titre|t[ií]tulo|titel)\s*:\s*(.+)$/i.exec(b[0]); if (blocks[0] && label(blocks[0])) { out.title ||= label(blocks[0])[1]; blocks[0].shift(); if (!blocks[0].length) blocks.shift(); } if (blocks.length > 1 && blocks[0].length <= 2 && !headOf(blocks[0][0]) && !(/^\d+[.)]?\s/.test(blocks[0][0]) && blocks.slice(1).some(b => NUMBER.test(b[0]))) && !/^---+$/.test(blocks[0][0]) && blocks[0][0].length < 90 && (blocks[0].length === 1 || CREDIT.test(blocks[0][1]) || /^by\s/i.test(blocks[0][1])) && blocks.slice(1).some(b => b.length > 1)) { const b = blocks.shift(); out.title ||= b[0].replace(/^["“#\s]+|["”\s]+$/g, ''); if (b[1]) { const m = /^by\s*:?\s*(.+)$/i.exec(b[1]); if (m) out.author ||= m[1]; else credit(b[1]); } }
  for (let i = 0; i < blocks.length; i++) { const b = blocks[i], at = b.findIndex(l => CREDIT.test(l)); if (at < 0) continue; if (at === 1 && b.length <= 6 && i === blocks.length - 1 && !headOf(b[0]) && !out.author) out.author = b[0]; else if (at > 0 && !(at === 1 && i === blocks.length - 1)) { for (const l of b.splice(at)) credit(l); continue; } for (const l of b.slice(at)) { if (at === 0 && !CREDIT.test(l) && !out.author && l.length < 120 && !/©/.test(l)) out.author = l; else credit(l); } blocks.splice(i--, 1); }
  const named = blocks.some(b => { const h = headOf(b[0]); return (h?.k === 'v' && b.length + 1 > 1) || (!h && NUMBER.test(b[0])); }); let open = null;
  const add = (k, n, name, l) => { const same = secs.findIndex(s => plain(s.lines.join(' ')) === plain(l.join(' ')) && plain(l.join(' '))); if (same >= 0) { if (k === 'c' && secs[same].k !== 'c' && !secs[same].given) Object.assign(secs[same], { k: 'c', n: 0 }); return same; } secs.push({ k, n, name, lines: l, given: !!name || k !== 'v' || n > 0 }); return secs.length - 1; };
  for (const b of blocks) {
    let h = headOf(b[0]), body = b; if (h) body = b.slice(1); else { const m = NUMBER.exec(b[0]); if (m && (m[2] ? b.length > 1 || named : b.length > 1)) { h = { k: 'v', n: +m[1], times: 1 }; body = m[2] ? [m[2], ...b.slice(1)] : b.slice(1); } }
    if (h && !body.length) { seq.push(...Array(h.times).fill({ k: h.k, n: h.n, name: h.name })); open = h; continue; }
    if (!h && open && !open.done && (seq.at(-1)?.k === open.k)) { const o = open; seq.splice(-o.times, o.times); h = o; }                 // the heading stood alone above an empty line
    if (!h && open?.done && named && open.sec !== undefined && blocks.length > 1) { secs[open.sec].lines.push('---', ...body); } else { const i = add(h?.k ?? 'v', h?.n ?? 0, h?.name ?? '', body); seq.push(...Array(h?.times ?? 1).fill(i)); open = h ? { ...h, done: true, sec: i } : null; }
  }
  const count = new Map(); for (const i of seq) if (typeof i === 'number') count.set(i, (count.get(i) ?? 0) + 1); if (!secs.some(s => s.k === 'c')) { const best = [...count].filter(([i, n]) => n > 1 && !secs[i].given).sort((a, b) => b[1] - a[1])[0]; if (best) Object.assign(secs[best[0]], { k: 'c', n: 0 }); }
  const used = {}; for (const s of secs) { const l = used[s.k] ??= new Set(); if (!s.n || l.has(s.n)) { let n = 1; while (l.has(n) || (s.n !== n && secs.some(x => x !== s && x.k === s.k && x.n === n && x.given))) n++; s.n = n; } l.add(s.n); s.code = s.k.toUpperCase() + (s.k === 'v' || s.n > 1 ? s.n : ''); delete s.given; }
  let order = seq.map(i => (typeof i === 'number' ? i : secs.findIndex(s => s.k === i.k && (i.name ? plain(s.name) === plain(i.name) : !i.n || s.n === i.n)))).filter(i => i >= 0);
  const c = secs.map((s, i) => [s, i]).filter(x => x[0].k === 'c'), p = secs.map((s, i) => [s, i]).filter(x => x[0].k === 'p'), verses = secs.filter(s => s.k === 'v').length; let auto = false;
  if (c.length === 1 && verses > 1 && order.filter(i => i === c[0][1]).length === 1 && new Set(order).size === secs.length) { const rest = order.filter(i => i !== c[0][1] && i !== p[0]?.[1]), first = order[0] === c[0][1], next = []; if (first) next.push(c[0][1]); rest.forEach((i, at) => { next.push(i); if (rest[at + 1] === i) return; if (secs[i].k === 'v' && p.length === 1) next.push(p[0][1]); if (secs[i].k === 'v' || secs[i].k === 'b') next.push(c[0][1]); }); order = next; auto = true; }
  return { ...out, secs, order, auto };
}
/** The order somebody typed, such as "V1 C V2 C x2". Returns { order: [index], bad: [codes] }, or null when nothing was typed. */
export function readOrder(s, secs) { const words = String(s ?? '').toUpperCase().split(/[\s,;>\-–]+/).filter(Boolean); if (!words.length) return null; const order = [], bad = []; for (const w of words) { const x = /^X?(\d)X?$/.exec(w); if (x && w.includes('X') && order.length) { for (let i = 1; i < +x[1]; i++) order.push(order.at(-1)); continue; } const i = secs.findIndex(q => q.code === w || q.code === w.replace(/1$/, '') || q.code === w + '1'); if (i < 0) bad.push(w); else order.push(i); } return { order, bad }; }
export const orderText = (order, secs) => order.map(i => secs[i].code).join(' ');
/** Lines into slides: at most n lines each, pairs of lines stay together, --- always starts a new one. n = 0: never split. */
export function split(lines, n) {
  const out = []; let l = []; const end = () => { if (!l.length) return; if (!n || l.length <= n) out.push(l); else { const step = l.length % 2 === 0 && n % 2 === 0 ? 2 : 1, units = l.length / step, slides = Math.ceil(l.length / n), base = Math.floor(units / slides); let over = units - base * slides, at = 0; for (let i = 0; i < slides; i++) { const k = (base + (over-- > 0 ? 1 : 0)) * step; out.push(l.slice(at, at + k)); at += k; } } l = []; };
  for (const x of lines) if (/^-{2,}$/.test(x.trim())) end(); else l.push(x); end(); return out;
}
/** Shares lines of a second language over the slides of the first. */
function pairUp(parts, other) { if (!other) return parts.map(() => []); const flat = other.filter(x => !/^-{2,}$/.test(x.trim())), total = parts.reduce((n, p) => n + p.length, 0); let at = 0, done = 0; return parts.map(p => { done += p.length; const to = Math.round(flat.length * done / total), l = flat.slice(at, to); at = to; return l; }); }
/** Credits under the words. */
export const credits = (song, set) => [[song.title && `“${song.title}”`, song.author].filter(Boolean).join(', '), [song.rights, song.ccli && `CCLI ${song.ccli}`, set.licence && song.ccli && `${set.licenceWord ?? 'Licence'} ${set.licence}`].filter(Boolean).join(' · ')].filter(Boolean);
/** The slides of a song: [{ kind: 'words', code, sec, part, lines, more, foot }]. */
export function songSlides(song, set, own = '') {
  const a = readSong(song.text), b = song.text2.trim() ? readSong(song.text2) : null, order = readOrder(own || song.order, a.secs)?.order ?? a.order, out = [], foot = credits(song, set); if (set.titles) out.push({ kind: 'title', code: '', sec: null, part: 0, lines: [song.title], more: [song.author].filter(Boolean), foot: [] });
  order.forEach((i, at) => { const s = a.secs[i], parts = split(s.lines, set.lines), two = b && (b.secs.find(x => x.code === s.code) ?? (b.secs.length === a.secs.length ? b.secs[i] : null)), more = pairUp(parts, two?.lines); parts.forEach((lines, k) => out.push({ kind: 'words', code: s.code, sec: s, at, part: k, parts: parts.length, lines, more: more[k], foot: [] })); });
  const words = out.filter(x => x.kind === 'words'); words.forEach((x, i) => { if (set.foot === 'all' || (set.foot === 'first' && !i) || (set.foot === 'last' && i === words.length - 1)) x.foot = foot; }); return out;
}
/** Slides typed as text: a line --- starts the next one. */
export const pages = s => { const out = [[]]; for (const l of String(s).replace(/\r\n?/g, '\n').split('\n')) if (/^-{2,}$/.test(l.trim())) out.push([]); else out.at(-1).push(l.trimEnd()); return out.map(l => l.join('\n').replace(/^\n+|\n+$/g, '')).filter(Boolean); };
/** A long reading in pieces of whole sentences. fits(text) says whether a piece still fits on one slide. */
export function flow(s, fits) {
  const out = []; for (const page of pages(s)) { let now = ''; const paras = page.split(/\n+/).filter(p => p.trim()); const add = (bit, gap) => { const next = now ? now + gap + bit : bit; if (fits(next)) { now = next; return; } if (now) { out.push(now); now = ''; } if (fits(bit)) { now = bit; return; } for (const cut of [/(?<=[,;:،、，])\s*/u, /\s+/u]) { const l = bit.split(cut).filter(Boolean); if (l.length < 2) continue; let run = ''; const parts = []; for (const w of l) { const t = run ? run + ' ' + w : w; if (fits(t) || !run) run = t; else { parts.push(run); run = w; } } parts.push(run); if (parts.every(p => fits(p)) || cut.source.startsWith('\\s')) { out.push(...parts.slice(0, -1)); now = parts.at(-1); return; } } let rest = [...bit]; while (rest.length) { let n = rest.length; while (n > 1 && !fits(rest.slice(0, n).join(''))) n = Math.floor(n * 0.8); out.push(rest.slice(0, n).join('')); rest = rest.slice(n); } };
    for (const p of paras) { const bits = p.trim().split(/(?<=[.!?…।。！？]["'”’»)\]]*)\s+|(?<=[。！？])|\s+(?=\d{1,3}\s+\p{Lu})/u).filter(Boolean); bits.forEach((x, i) => add(x, i ? ' ' : '\n')); } if (now) out.push(now); } return out;
}
/** Seconds as 9:05 or 1:00:00. */
export const clock = s => { const n = Math.max(0, Math.ceil(s)), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60, p = x => String(x).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(n % 60)}` : `${m}:${p(n % 60)}`; };
/** When a countdown ends: at a time of day (tomorrow if it was more than 12 hours ago), or some minutes from now. */
export function endsAt(item, now) { const m = /^(\d\d):(\d\d)$/.exec(item.at); if (!m) return now + item.mins * 60000; const d = new Date(now); d.setHours(+m[1], +m[2], 0, 0); if (now - d.getTime() > 12 * 3600000) d.setDate(d.getDate() + 1); return d.getTime(); }

/* ---------- finding songs ---------- */
export const indexOf = s => ({ id: s.id, title: plain(s.title), num: s.number.trim(), all: ` ${plain(`${s.number} ${s.title} ${s.other} ${s.author}`)} | ${plain(s.text)} | ${plain(s.text2)}` });
/** Best matches first: number, start of the title, title, start of a line, then anywhere. index: list of indexOf. */
export function search(index, q) { const w = plain(q); if (!w) return index.map(x => x.id); const words = w.split(' '), l = []; for (const x of index) { const s = x.num && x.num.toLowerCase() === q.trim().toLowerCase() ? 0 : x.title.startsWith(w) ? 1 : ` ${x.title}`.includes(' ' + w) ? 2 : x.all.includes(' ' + w) ? 3 : words.every(y => x.all.includes(' ' + y)) ? 4 : 9; if (s < 9) l.push([s, x]); } return l.sort((a, b) => a[0] - b[0] || a[1].title.localeCompare(b[1].title)).map(x => x[1].id); }
/** Two songs with the same key are the same song. */
export const keyOf = s => `${plain(s.title)}|${plain(s.text)}`;

/* ---------- records ---------- */
export const newSong = (id, more) => ({ type: 'song', id, title: '', other: '', author: '', rights: '', number: '', ccli: '', text: '', text2: '', order: '', changed: 0, ...more });
export const newPlan = (id, more) => ({ type: 'plan', id, name: '', date: '', look: '', items: [], changed: 0, ...more });
export const newItem = (id, kind, more) => ({ id, kind, look: '', note: '', auto: 0, loop: false, song: '', order: '', title: '', text: '', pics: [], fill: false, mins: 5, at: '', goOn: false, ...more });
export const newSet = more => ({ type: 'set', id: 'set', lines: 4, foot: 'last', titles: false, shape: 'wide', licence: '', logo: '', fade: true, side: false, changed: 0, ...more });
export const BLANK = { type: 'look', id: '', name: '', bg: 'fade', c1: '#1e1038', c2: '#4c1d95', pic: '', dim: 40, ink: '#ffffff', font: 'sans', bold: true, align: 'center', place: 'middle', size: 80, caps: false, shade: true, changed: 0 };
/** Checks one record from the browser or a backup. Returns null when it can't be used. */
export function clean(r) {
  if (!r || typeof r !== 'object' || !isId(r.id)) return null; const at = num(r.changed, 0, 1e15, 0);
  if (r.type === 'song') return newSong(r.id, { ...Object.fromEntries(['title', 'other', 'author', 'rights'].map(k => [k, text(r[k], 300)])), number: text(r.number, 20), ccli: text(r.ccli, 20), order: text(r.order, 400), text: text(r.text, 30000), text2: text(r.text2, 30000), changed: at });
  if (r.type === 'look') return { ...BLANK, id: r.id, name: text(r.name, 60), bg: one(r.bg, ['fade', 'plain', 'pic']), c1: colour(r.c1, BLANK.c1), c2: colour(r.c2, BLANK.c2), pic: isId(r.pic) ? r.pic : '', dim: num(r.dim, 0, 90, 40), ink: colour(r.ink, '#ffffff'), font: one(r.font, ['sans', 'serif', 'round']), bold: !!r.bold, align: one(r.align, ['center', 'left']), place: one(r.place, ['middle', 'top', 'bottom']), size: num(r.size, 30, 100, 80), caps: !!r.caps, shade: !!r.shade, changed: at };
  if (r.type === 'set') return newSet({ lines: Number.isInteger(r.lines) ? num(r.lines, 0, 12, 4) : 4, foot: one(r.foot, FEET), titles: !!r.titles, shape: one(r.shape, ['wide', 'old']), licence: text(r.licence, 40), logo: isId(r.logo) ? r.logo : '', fade: r.fade !== false, side: !!r.side, changed: at });
  if (r.type === 'log') return dayOk(r.date) && isId(r.song) ? { type: 'log', id: r.id, date: r.date, song: r.song, title: text(r.title, 300), author: text(r.author, 300), ccli: text(r.ccli, 20), changed: at } : null;
  if (r.type !== 'plan') return null; const seen = new Set(), items = (Array.isArray(r.items) ? r.items : []).slice(0, ITEMS).filter(x => x && isId(x.id) && KINDS.includes(x.kind) && !seen.has(x.id) && seen.add(x.id)).map(x => newItem(x.id, x.kind, { look: isId(x.look) ? x.look : '', note: text(x.note, 300), auto: num(x.auto, 0, 600, 0), loop: !!x.loop, song: isId(x.song) ? x.song : '', order: text(x.order, 400), title: text(x.title, 300), text: text(x.text, 30000), pics: (Array.isArray(x.pics) ? x.pics : []).filter(p => p && isId(p.id)).slice(0, PICS).map(p => ({ id: p.id, name: text(p.name, 120) })), fill: !!x.fill, mins: num(x.mins, 0.1, 600, 5), at: /^([01]\d|2[0-3]):[0-5]\d$/.test(x.at) ? x.at : '', goOn: !!x.goOn }));
  return newPlan(r.id, { name: text(r.name, 120), date: dayOk(r.date), look: isId(r.look) ? r.look : '', items, changed: at });
}
/** Pictures the records use. */
export const picsOf = l => new Set(l.flatMap(r => (r.type === 'plan' ? r.items.flatMap(i => i.pics.map(p => p.id)) : r.type === 'look' ? [r.pic] : r.type === 'set' ? [r.logo] : [])).filter(Boolean));
/** Everything one programme needs on another computer. */
export function bundleOf(plan, records) { const songs = new Set(plan.items.map(i => i.song)), looks = new Set([plan.look, ...plan.items.map(i => i.look)]); return [plan, ...records.filter(r => (r.type === 'song' && songs.has(r.id)) || (r.type === 'look' && looks.has(r.id)))]; }
/** What to take over from a file: new records, and those that are newer there. */
export const newer = (mine, theirs) => { const have = new Map(mine.map(r => [r.id, r])); return theirs.filter(r => r.type === 'log' ? !have.has(r.id) : (have.get(r.id)?.changed ?? -1) < r.changed); };
/** Which songs were shown between two days, most often first. */
export function shown(logs, from, to) { const m = new Map(); for (const l of logs) if ((!from || l.date >= from) && (!to || l.date <= to)) { const x = m.get(l.song) ?? { ...l, times: 0, last: '' }; x.times++; if (l.date >= x.last) Object.assign(x, { last: l.date, title: l.title, author: l.author, ccli: l.ccli }); m.set(l.song, x); } return [...m.values()].sort((a, b) => b.times - a.times || a.title.localeCompare(b.title)); }
/** Moves an item one place up or down. */
export const move = (l, i, by) => { const o = [...l], to = Math.max(0, Math.min(l.length - 1, i + by)); o.splice(to, 0, ...o.splice(i, 1)); return o; };
/** The place after (or before) a slide. counts: how many slides each item has. Items without slides are skipped. Null at the end. */
export function step(at, by, counts, loop = false) { let { item, slide } = at; if (slide + by >= 0 && slide + by < counts[item]) return { item, slide: slide + by }; if (loop && counts[item] && by > 0) return { item, slide: 0 }; for (item += by; item >= 0 && item < counts.length; item += by) if (counts[item]) return { item, slide: by > 0 ? 0 : counts[item] - 1 }; return null; }
