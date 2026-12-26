// Word lists: reading, checking, and which games fit a list.
export const GAMES = ['memory', 'match', 'race', 'truth', 'guess', 'letters', 'sort'];
export const MOST = 300;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n).trim() : ''), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), arr = v => (Array.isArray(v) ? v : []), num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
export function cleanItem(i) { const x = { id: idOf(i?.id), a: str(i?.a, 120), b: str(i?.b, 200), g: str(i?.g, 40), pic: idOf(i?.pic) }; return x.id && x.a && (x.b || x.g || x.pic) ? x : null; }
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: num(r.changed) };
  if (r.type === 'me') return { ...base, id: 'me', sound: r.sound !== false };
  if (r.type === 'best') return { ...base, map: Object.fromEntries(Object.entries(r.map && typeof r.map === 'object' ? r.map : {}).filter(([k, v]) => /^[a-z]+\d*$/.test(k) && Number.isFinite(v)).slice(0, 60)) };
  if (r.type !== 'list' || !str(r.name, 120)) return null; const seen = new Set(), off = arr(r.off).filter(g => GAMES.includes(g)); return { ...base, name: str(r.name, 120), way: ['ab', 'ba', 'mix'].includes(r.way) ? r.way : 'ab', off, items: arr(r.items).map(cleanItem).filter(i => i && !seen.has(i.id) && seen.add(i.id)).slice(0, MOST) };
}
/** Letters as people count them: signs with their accents together. */
export const signs = s => (typeof Intl.Segmenter === 'function' ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(x => x.segment) : [...s.normalize('NFC')]);
const low = s => s.toLowerCase();
/** Items whose two sides are both there; the same word or meaning only once, so that every pair is clear. */
export function pairs(items) { const a = new Set(), b = new Set(); return items.filter(i => { if (!i.b && !i.pic) return false; const k = low(i.a), m = i.b ? low(i.b) : i.pic; if (a.has(k) || b.has(m) || k === m) return false; a.add(k); b.add(m); return true; }); }
/** Words for games with letters: 2 to 16 letters, at most three parts, with a clue. */
export const spelled = items => { const seen = new Set(); return items.filter(i => { const n = signs(i.a).filter(c => /\p{L}/u.test(c)).length, k = low(i.a); if (!(i.b || i.pic || i.g) || n < 2 || n > 16 || /\d/.test(i.a) || i.a.split(/\s+/).length > 3 || seen.has(k)) return false; seen.add(k); return true; }); };
/** Groups with at least one word each; words that stand in two groups are left out. */
export function groups(items) { const at = new Map(); for (const i of items) if (i.g) at.set(low(i.a), new Set([...(at.get(low(i.a)) ?? []), i.g])); const out = new Map(), seen = new Set(); for (const i of items) if (i.g && at.get(low(i.a)).size === 1 && !seen.has(low(i.a))) { seen.add(low(i.a)); out.set(i.g, [...(out.get(i.g) ?? []), i]); } return out; }
/** Which games can be played: { game: '' or the word for what is missing }. */
export function fits(items) { const p = pairs(items).length, s = spelled(items).length, g = groups(items), n = [...g.values()].reduce((x, l) => x + l.length, 0), pair = p < 4 ? 'needPairs' : ''; return { memory: p < 3 ? 'needPairs' : '', match: p < 3 ? 'needPairs' : '', race: pair, truth: pair, guess: s < 1 ? 'needWords' : '', letters: s < 1 ? 'needWords' : '', sort: g.size < 2 || g.size > 6 || n < 4 ? 'needGroups' : '' }; }

/* ---------- typed lists ---------- */
/** One word on each line: word = meaning, word | meaning | group, or with tabs. A line with # begins a group. */
export function readList(text) {
  const items = [], lost = []; let group = ''; for (const raw of String(text).split(/\r?\n/)) { const line = raw.replace(/\u00a0/g, ' ').trim(); if (!line) continue; const h = /^#+\s*(.+?):?$/.exec(line); if (h) { group = h[1].slice(0, 40).trim(); continue; }
    const s = line.replace(/^(?:\d{1,3}[.)]|[-•*])\s+/, ''), parts = (raw.includes('\t') ? raw.split('\t') : s.includes('|') ? s.split('|') : [' = ', ' – ', ' — ', ' - ', '=', ': '].reduce((l, m) => l ?? (s.includes(m) ? [s.slice(0, s.indexOf(m)), s.slice(s.indexOf(m) + m.length)] : null), null) ?? [s]).map(x => x.trim()); const [a, b = '', g = ''] = parts; if (!a || !(b || g || group)) { lost.push(s); continue; } items.push({ a, b, g: g || group }); }
  return { items, lost };
}
export function readRows(rows) { const l = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean)); if (!l.length) return { items: [], lost: [] }; const T = { a: /^(word|term|question|front|name)/i, b: /^(meaning|definition|answer|translation|back|clue)/i, g: /^(group|category|kind|topic|class|type)/i }, head = l.slice(0, 4).findIndex(r => r.some(c => T.a.test(c)) && r.some(c => T.b.test(c) || T.g.test(c))), at = { a: 0, b: 1, g: 2 }; if (head >= 0) for (const k of ['a', 'b', 'g']) at[k] = l[head].findIndex(c => T[k].test(c)); const items = [], lost = []; for (const r of l.slice(head + 1)) { const x = { a: r[at.a] ?? '', b: r[at.b] ?? '', g: r[at.g] ?? '' }; if (x.a && (x.b || x.g)) items.push(x); else lost.push(r.filter(Boolean).join(' ')); } return { items, lost }; }
/** Adds read words; the same word with the same meaning is not taken twice. */
export function addAll(list, read, newId) { const key = i => `${low(i.a)}\n${low(i.b ?? '')}\n${low(i.g ?? '')}`, seen = new Set(list.items.map(key)), more = read.filter(i => !seen.has(key(i)) && seen.add(key(i))).map(i => ({ ...i, id: newId() })), out = clean({ ...list, items: [...list.items, ...more] }); return { list: out, n: out.items.length - list.items.length }; }
