// Cards as plain data: four kinds of deck, reading lists, making sets by number, and what needs a look.
export const KINDS = ['free', 'trumps', 'quartet', 'pairs'];
/** Sizes in mm. */
export const SIZES = { poker: [63, 88], bridge: [57, 87], small: [44, 63], square: [70, 70], tall: [70, 120] };
export const LOOKS = ['frame', 'band', 'tint', 'plain'];
export const COLORS = ['#7c3aed', '#c62828', '#1557b0', '#1b7a3d', '#b77900', '#c2410c', '#0f766e', '#be185d', '#475569', '#17121f'];
export const MOST = 300;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n).trim() : typeof v === 'number' ? String(v).slice(0, n) : ''), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), arr = v => (Array.isArray(v) ? v : []), num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0), one = (v, l, or) => (l.includes(v) ? v : or), low = s => s.toLowerCase();
export function cleanCard(c) { const id = idOf(c?.id), x = { id, title: str(c?.title, 80), text: str(c?.text, 500), group: str(c?.group, 40), corner: str(c?.corner, 6), emo: str(c?.emo, 16), pic: idOf(c?.pic), n: Math.min(20, Math.max(1, Math.round(num(c?.n) || 1))), vals: arr(c?.vals).slice(0, 5).map(v => str(v, 20)) }; return id && (x.title || x.text || x.pic || x.emo || x.corner) ? x : null; }
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: num(r.changed) };
  if (r.type === 'me') return { ...base, id: 'me', paper: r.paper === 'letter' ? 'letter' : 'a4' };
  if (r.type !== 'deck' || !str(r.name, 80)) return null; const seen = new Set(), cards = arr(r.cards).map(cleanCard).filter(c => c && !seen.has(c.id) && seen.add(c.id)).slice(0, MOST), old = new Map(arr(r.groups).filter(g => g && typeof g === 'object').map(g => [str(g.name, 40), g])), names = [...new Set(cards.map(c => c.group).filter(Boolean))].slice(0, 60);
  return { ...base, name: str(r.name, 80), kind: one(r.kind, KINDS, 'free'), size: SIZES[r.size] ? r.size : 'poker', look: one(r.look, LOOKS, 'frame'), stats: arr(r.stats).map(s => ({ name: str(s?.name, 24), unit: str(s?.unit, 12), low: s?.low === true })).filter(s => s.name).slice(0, 5), back: { words: str(r.back?.words, 60), emo: str(r.back?.emo, 16), color: one(r.back?.color, COLORS, COLORS[0]), pic: idOf(r.back?.pic) }, rules: str(r.rules, 4000), groups: names.map((name, i) => ({ name, color: one(old.get(name)?.color, COLORS, COLORS[i % 9]), sign: str(old.get(name)?.sign, 16) })), cards };
}
export const groupOf = (d, c) => d.groups.find(g => g.name === c.group);
/** The cards as they are printed: copies repeated, pairs as two cards. side: 'b' is the second half of a pair. */
export function printed(d) { return d.cards.flatMap(c => Array.from({ length: c.n }, () => (d.kind === 'pairs' && c.text ? [{ c, side: 'a' }, { c, side: 'b' }] : [{ c, side: '' }])).flat()); }
/** The other cards of the same group, in their order. */
export const family = (d, c) => (c.group ? d.cards.filter(x => x.group === c.group) : []);

/* ---------- reading ---------- */
/** A number as people write it, or null. */
export function valueOf(s) { const m = /-?\d[\d\s.,]*/.exec(String(s).replace(/\u00a0/g, ' ')); if (!m) return null; let v = m[0].trim().replace(/[.,]$/, '').replace(/\s/g, ''); if (/^-?\d{1,3}([.,]\d{3})+$/.test(v)) v = v.replace(/[.,]/g, ''); else if (v.includes(',') && v.includes('.')) v = v.lastIndexOf(',') > v.lastIndexOf('.') ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, ''); else v = v.replace(',', '.'); const n = Number(v); return Number.isFinite(n) ? n : null; }
/** Weight | kg | low: names of the values to compare. */
export const readStats = text => String(text).split(/\r?\n/).map(l => l.split('|').map(x => x.trim())).filter(p => p[0]).slice(0, 5).map(([name, unit = '', w = '']) => ({ name, unit, low: /^low|^small|^less/i.test(w) }));
export const statLines = l => l.map(s => [s.name, s.unit, s.low && 'low'].filter((x, i) => x || (i === 1 && s.low)).join(' | ')).join('\n');
const EMO = /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\ufe0f\u200d]*/u;
/** Lines for a kind of deck. free: title | text | group. trumps: title | value | value. quartet: # group, then titles. pairs: one | two. An emoji before the title becomes the picture. */
export function readCards(text, kind) {
  const out = []; let group = ''; for (const raw of String(text).split(/\r?\n/)) { const line = raw.trim(); if (!line) continue; const h = /^#+\s*(.+?):?$/.exec(line); if (h) { group = h[1]; continue; } let copies = 1, s = line.replace(/^[-•*]\s+/, ''); const m = /^(\d{1,2})\s*[x×]\s+(?=\S)/.exec(s); if (m && kind !== 'pairs') { copies = Number(m[1]); s = s.slice(m[0].length); } const p = (s.includes('|') ? s.split('|') : s.includes('\t') ? raw.trim().split('\t') : kind !== 'trumps' && s.includes(' = ') ? [s.slice(0, s.indexOf(' = ')), s.slice(s.indexOf(' = ') + 3)] : [s]).map(x => x.trim()); let title = p[0], emo = ''; const e = EMO.exec(title); if (e) { emo = e[0]; title = title.slice(emo.length).trim(); } const c = { title, emo, n: copies, group };
    if (kind === 'trumps') c.vals = p.slice(1, 6); else if (kind === 'quartet') c.text = p[1] ?? ''; else { c.text = p[1] ?? ''; if (p[2]) c.group = p[2]; } if (title || emo) out.push(c); } return out;
}
/** A table with names of columns: Title, Text, Group, Corner, Sign, Count; other columns with numbers become values. Returns { cards, stats }. */
export function readRows(rows, kind) {
  const l = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean)), T = { title: /^(title|name|card|word|front)/i, text: /^(text|meaning|description|answer|back|second)/i, group: /^(group|family|suit|colou?r|set|kind)/i, corner: /^(corner|number|rank)/i, emo: /^(sign|emoji|symbol|picture)/i, n: /^(count|copies|how many)/i }, h = l.slice(0, 4).findIndex(r => r.some(c => T.title.test(c)) && r.filter(Boolean).length > 1); if (h < 0) return { cards: readCards(l.map(r => r.join(' | ')).join('\n'), kind), stats: [] };
  const head = l[h], at = {}, taken = new Set(); for (const k of Object.keys(T)) { const i = head.findIndex((c, j) => !taken.has(j) && T[k].test(c)); at[k] = i; if (i >= 0) taken.add(i); } const rest = l.slice(h + 1), more = head.map((c, i) => i).filter(i => !taken.has(i) && head[i] && !/^(no|nr|id|s\/n)\.?$/i.test(head[i]) && rest.filter(r => valueOf(r[i] ?? '') !== null).length > rest.length / 2).slice(0, 5); const get = (r, k) => (at[k] >= 0 ? r[at[k]] ?? '' : '');
  return { cards: rest.map(r => ({ title: get(r, 'title'), text: get(r, 'text'), group: get(r, 'group'), corner: get(r, 'corner'), emo: get(r, 'emo'), n: valueOf(get(r, 'n')) ?? 1, vals: more.map(i => r[i] ?? '') })).filter(c => c.title || c.text || c.emo), stats: more.map(i => { const m = /^(.*?)\s*[([](.+?)[)\]]\s*$/.exec(head[i]); return { name: m ? m[1] : head[i], unit: m ? m[2] : '', low: false }; }) };
}
/** A set by numbers: every group gets every corner. groups: [{ name, sign, color }], corners: texts. */
export const makeSet = (groups, corners, copies, newId) => groups.flatMap(g => corners.map(c => ({ id: newId(), title: '', text: '', group: g.name, corner: c, emo: '', n: copies, vals: [], pic: '' })));
/** 1-10, A, 2 – 5: the corners of a set. */
export function readCorners(text) { const out = []; for (const p of String(text).split(/[,;\n]/).map(x => x.trim()).filter(Boolean)) { const m = /^(\d{1,3})\s*[-–]\s*(\d{1,3})$/.exec(p); if (m) { const [a, b] = [Number(m[1]), Number(m[2])]; for (let i = a; i <= Math.max(a, b) && out.length < 60; i++) out.push(String(i)); } else out.push(p.slice(0, 6)); } return out.slice(0, 60); }
/** Files named like a card belong to it. Returns [[file, card or null]]. */
export function matchFiles(files, cards) { const key = s => low(s.normalize('NFD').replace(/\p{M}/gu, '')).replace(/[^\p{L}\p{N}]/gu, ''), by = new Map(cards.map(c => [key(c.title), c])); return files.map(f => [f, by.get(key(f.name.replace(/\.[^.]+$/, ''))) ?? null]); }

/* ---------- what needs a look ---------- */
/** [[card id or '', word, values]] */
export function check(d) {
  const out = [], names = new Map(); for (const c of d.cards) { const k = low(c.title); if (k && d.kind !== 'free') { if (names.has(k)) out.push([c.id, 'c_twice', {}]); names.set(k, c); } }
  if (d.kind === 'quartet') for (const [g, n] of [...d.groups.map(g => [g.name, d.cards.filter(c => c.group === g.name).length]), ['', d.cards.filter(c => !c.group).length]]) if (g ? n !== 4 : n) out.push(['', g ? 'c_notFour' : 'c_noGroup', { g, n }]);
  if (d.kind === 'pairs') for (const c of d.cards) if (!c.text) out.push([c.id, 'c_noSecond', {}]);
  if (d.kind === 'trumps') { if (!d.stats.length) out.push(['', 'c_noStats', {}]); const v = d.cards.map(c => d.stats.map((s, i) => { const x = valueOf(c.vals[i] ?? ''); return x === null ? null : s.low ? -x : x; })); d.cards.forEach((c, k) => { if (v[k].some(x => x === null)) out.push([c.id, 'c_noValue', {}]); else if (d.cards.length > 3 && d.stats.length && v[k].every((x, i) => v.every((o, j) => j === k || o[i] === null || o[i] >= x))) out.push([c.id, 'c_loses', {}]); }); } return out;
}
export const shuffled = l => { const a = [...l], r = crypto.getRandomValues(new Uint32Array(Math.max(1, a.length))); for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
