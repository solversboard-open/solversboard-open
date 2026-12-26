// Notes, journal days, habits: what they are, and everything worked out from them.
export const MOODS = [1, 2, 3, 4, 5];
export const BIN_DAYS = 30;
const MOST_TEXT = 200000;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), num = (v, a, b, o) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : o), arr = v => (Array.isArray(v) ? v : []);
export const dayOf = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v ? v : '');
export const addDays = (d, n) => new Date(Date.parse(d) + n * 86400000).toISOString().slice(0, 10);
export const mondayOf = d => addDays(d, -weekDay(d));
const weekDay = d => (new Date(d).getUTCDay() + 6) % 7, between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const text = v => str(v, MOST_TEXT).replace(/\r\n?/g, '\n'), pics = v => [...new Set(arr(v).map(idOf).filter(Boolean))].slice(0, 20);
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: num(r.changed, 0, 9e15, 0) };
  if (r.type === 'me') return { ...base, id: 'me', wait: [1, 5, 15, 60].includes(r.wait) ? r.wait : 5, paper: r.paper === 'letter' ? 'letter' : 'a4', saved: num(r.saved, 0, 9e15, 0), order: ['changed', 'made', 'name'].includes(r.order) ? r.order : 'changed' };
  if (r.type === 'note') return { ...base, name: str(r.name, 200), text: text(r.text), book: str(r.book, 60).trim(), pin: r.pin === true, bin: num(r.bin, 0, 9e15, 0), pics: pics(r.pics), made: num(r.made, 0, 9e15, 0) };
  if (r.type === 'day') { const day = dayOf(r.day); return day ? { ...base, id: 'day-' + day, day, text: text(r.text), mood: MOODS.includes(r.mood) ? r.mood : 0, pics: pics(r.pics) } : null; }
  if (r.type === 'habit') return str(r.name, 80).trim() ? { ...base, name: str(r.name, 80).trim(), per: Math.round(num(r.per, 1, 7, 7)), goal: Math.round(num(r.goal, 1, 1000, 1)), unit: str(r.unit, 20).trim(), from: dayOf(r.from), off: r.off === true, no: num(r.no, 0, 1e6, 0) } : null;
  if (r.type === 'mark') { const m = /^\d{4}-\d\d$/.test(r.month) ? r.month : ''; if (!idOf(r.habit) || !m) return null; const days = {}; for (const [k, v] of Object.entries(r.days ?? {})) if (dayOf(`${m}-${k}`) && num(v, 1, 1000, 0)) days[k] = Math.round(num(v, 1, 1000, 1)); return { ...base, id: `m-${r.habit}-${m}`, habit: r.habit, month: m, days }; }
  return null;
}

/* ---------- the text of a note ---------- */
const HASH = /(^|[\s(])#([\p{L}][\p{L}\p{N}_-]{0,38}[\p{L}\p{N}]|\p{L})(?![\p{L}\p{N}_-])/gu;
/** Words such as #church in a text, small letters, each once. */
export const tagsOf = s => [...new Set([...s.matchAll(HASH)].map(m => m[2].toLowerCase()))];
/** Pieces of a line: { text, b, i, s, href, to: a note's name, tag }. */
export function inline(s, look = {}) {
  const out = [], re = /(https?:\/\/[^\s<>"]+)|\[\[([^[\]\n]{1,200})\]\]|(?<![\p{L}\p{N}])\*(?=\S)([^*\n]*?[^\s*])\*(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])_(?=\S)([^_\n]*?[^\s_])_(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])~(?=\S)([^~\n]*?[^\s~])~(?![\p{L}\p{N}])|(?<=^|[\s(])#(\p{L}[\p{L}\p{N}_-]{0,38}[\p{L}\p{N}]|\p{L})(?![\p{L}\p{N}_-])/gu; let at = 0; const push = x => { if (x.text) out.push({ ...look, ...x }); };
  for (const m of s.matchAll(re)) { push({ text: s.slice(at, m.index) }); at = m.index + m[0].length; if (m[1]) { let u = m[1], tail = ''; while (/[.,;:!?'")\]]$/.test(u) && !(u.endsWith(')') && u.split('(').length >= u.split(')').length)) { tail = u.at(-1) + tail; u = u.slice(0, -1); } push({ text: u, href: u }); push({ text: tail }); } else if (m[2]) push({ text: m[2], to: m[2].trim() }); else if (m[3] !== undefined) out.push(...inline(m[3], { ...look, b: true })); else if (m[4] !== undefined) out.push(...inline(m[4], { ...look, i: true })); else if (m[5] !== undefined) out.push(...inline(m[5], { ...look, s: true })); else push({ text: '#' + m[6], tag: m[6].toLowerCase() }); }
  push({ text: s.slice(at) }); return out;
}
const LINE = /^([ \t]*)(?:(☐|☑|\[ ?\]|\[[xX✓]\])|([•\-*–])|(\d{1,3})[.)])[ \t]+(.*)$/;
/** Lines of a text as blocks: { t: h | tick | li | quote | hr | p | gap, c, level, done, n, line }. line: its place in the text. */
export function blocks(s) {
  return s.split('\n').map((l, line) => { let m; if (!l.trim()) return { t: 'gap', line }; if (/^\s*([-_*])(\s*\1){2,}\s*$/.test(l)) return { t: 'hr', line }; if ((m = /^(#{1,3}) +(.+)$/.exec(l))) return { t: 'h', level: m[1].length, c: inline(m[2]), line }; if ((m = /^> ?(.*)$/.exec(l))) return { t: 'quote', c: inline(m[1]), line }; if ((m = LINE.exec(l))) { const level = Math.min(4, Math.floor(m[1].replace(/\t/g, '  ').length / 2)); if (m[2]) return { t: 'tick', done: /☑|[xX✓]/.test(m[2]), c: inline(m[5]), level, line }; return { t: 'li', n: m[4] ? +m[4] : 0, c: inline(m[5]), level, line }; } return { t: 'p', c: inline(l), line }; });
}
export const isTick = l => /^[ \t]*(☐|☑|\[ ?\]|\[[xX✓]\])[ \t]/.test(l);
/** Ticks or unticks a line. */
export const flip = (s, line) => s.split('\n').map((l, i) => (i !== line ? l : l.replace(/☐|☑|\[ ?\]|\[[xX✓]\]/, m => (/☑|[xX✓]/.test(m) ? '☐' : '☑')))).join('\n');
/** { done, all } of the points to tick, or null. */
export function ticks(s) { let done = 0, all = 0; for (const l of s.split('\n')) if (isTick(l)) { all++; if (/^[ \t]*(☑|\[[xX✓]\])/.test(l)) done++; } return all ? { done, all } : null; }
/** Unticks all, puts the ticked ones at the end of their list, or takes them away. */
export function sweep(s, how) { const out = [], lines = s.split('\n'); if (how === 'open') return lines.map(l => (isTick(l) ? l.replace(/☑|\[[xX✓]\]/, '☐') : l)).join('\n'); const isDone = l => /^[ \t]*(☑|\[[xX✓]\])/.test(l); if (how === 'drop') return lines.filter(l => !isDone(l)).join('\n'); for (let i = 0; i < lines.length;) { if (!isTick(lines[i])) { out.push(lines[i++]); continue; } const l = []; while (i < lines.length && isTick(lines[i])) l.push(lines[i++]); out.push(...l.filter(x => !isDone(x)), ...l.filter(isDone)); } return out.join('\n'); }
/** What Enter does in a list: the sign for the next line, '' for an ordinary one, null: the empty sign is to be removed. at: place of the cursor. */
export function nextLine(s, at) { const from = s.lastIndexOf('\n', at - 1) + 1, end = s.indexOf('\n', at), line = s.slice(from, end < 0 ? undefined : end), m = /^([ \t]*)(☐|☑|\[ ?\]|\[[xX✓]\]|[•\-*–]|(\d{1,3})([.)]))([ \t]+)/.exec(line); if (!m || at - from < m[0].length) return ''; if (line.length === m[0].length) return null; const sign = m[3] ? `${+m[3] + 1}${m[4]}` : /☐|☑|\[/.test(m[2]) ? '☐' : m[2]; return `${m[1]}${sign}${m[5]}`; }
/** Puts a sign (☐, •, #, 1.) before the chosen lines, or takes it away when all have it. Returns { text, from, to }. */
export function signLines(s, a, b, kind) {
  const from = s.lastIndexOf('\n', a - 1) + 1, e = s.indexOf('\n', Math.max(a, b > a && s[b - 1] === '\n' ? b - 1 : b)), to = e < 0 ? s.length : e, l = s.slice(from, to).split('\n'), re = { tick: /^([ \t]*)(?:☐|☑|\[ ?\]|\[[xX✓]\])[ \t]+/, dot: /^([ \t]*)[•\-*–][ \t]+/, num: /^([ \t]*)\d{1,3}[.)][ \t]+/, head: /^()#{1,3} +/ }[kind], any = /^([ \t]*)(?:(?:☐|☑|\[ ?\]|\[[xX✓]\]|[•\-*–]|\d{1,3}[.)])[ \t]+|#{1,3} +)?/, full = l.filter(x => x.trim()), off = full.length > 0 && full.every(x => re.test(x)); let n = 0;
  const out = l.map(x => (!x.trim() && l.length > 1 ? x : off ? x.replace(re, '$1') : x.replace(any, (_, g) => (kind === 'head' ? '# ' : `${g}${{ tick: '☐ ', dot: '• ', num: `${++n}. ` }[kind]}`)))).join('\n'); return { text: s.slice(0, from) + out + s.slice(to), from, to: from + out.length };
}
export const plain = s => blocks(s).map(b => (b.c ? (b.t === 'tick' ? (b.done ? '☑ ' : '☐ ') : b.t === 'li' ? (b.n ? `${b.n}. ` : '• ') : '') + b.c.map(x => x.text).join('') : '')).join('\n');
/** The name shown for a note: its own, or its first line. */
export const nameOf = n => n.name.trim() || plain(n.text).split('\n').map(l => l.replace(/^[☐☑•] /, '').trim()).find(Boolean)?.slice(0, 80) || '';
export const preview = (n, most = 180) => { const l = plain(n.text).split('\n').map(x => x.trim()).filter(Boolean); if (!n.name.trim()) l.shift(); const s = l.join('\n'); return s.length > most ? s.slice(0, most).trimEnd() + '…' : s; };
export const words = s => (s.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) ?? []).length;

/* ---------- finding ---------- */
export const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const cache = new WeakMap(), folded = r => { let v = cache.get(r); if (v === undefined) cache.set(r, v = fold(`${r.name ?? r.day}\n${r.book ?? ''}\n${r.text}`)); return v; };
/** Notes and days that have all the words, best first. */
export function find(list, q) { const w = fold(q).split(/\s+/).filter(Boolean); if (!w.length) return list; const whole = w.join(' '); return list.map(r => { const s = folded(r); if (!w.every(x => s.includes(x))) return null; const n = fold(r.name ?? ''); return { r, k: (n.includes(whole) ? 4 : 0) + (w.every(x => n.includes(x)) ? 2 : 0) + (s.includes(whole) ? 1 : 0) }; }).filter(Boolean).sort((a, b) => b.k - a.k || (b.r.changed ?? 0) - (a.r.changed ?? 0)).map(x => x.r); }
/** A piece of the text around the first word found. */
export function around(s, q, most = 150) { const p = plain(s).replace(/\s*\n\s*/g, ' · ').replace(/^( · )+/, ''), w = fold(q).split(/\s+/).filter(Boolean); if (!w.length) return p.slice(0, most); const f = [...p].map(c => fold(c) || c), at = [], line = f.map((c, i) => { for (let k = 0; k < c.length; k++) at.push(i); return c; }).join(''), i = Math.min(...w.map(x => { const k = line.indexOf(x); return k < 0 ? Infinity : at[k]; })), chars = [...p], from = Number.isFinite(i) ? Math.max(0, i - Math.min(40, Math.floor(most / 3))) : 0, cut = chars.slice(from, from + most).join(''); return `${from ? '…' : ''}${cut}${from + most < chars.length ? '…' : ''}`; }
/** [{ text, hit }] for showing what was found. */
export function hits(s, q) { const w = fold(q).split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length); if (!w.length) return [{ text: s, hit: false }]; const chars = [...s], at = [], line = chars.map((c, i) => { const f = fold(c); for (let k = 0; k < f.length; k++) at.push(i); return f; }).join(''), on = new Array(chars.length).fill(false); for (const x of w) for (let i = line.indexOf(x); i >= 0; i = line.indexOf(x, i + x.length)) for (let k = i; k < i + x.length; k++) on[at[k]] = true; const out = []; chars.forEach((c, i) => { const l = out.at(-1), h = on[i] || (/^\p{M}$/u.test(c) && !!l?.hit); if (l && l.hit === h) l.text += c; else out.push({ text: c, hit: h }); }); return out; }
export const ordered = (l, how, name = nameOf) => [...l].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (how === 'name' ? name(a).localeCompare(name(b), undefined, { numeric: true, sensitivity: 'base' }) : how === 'made' ? b.made - a.made : b.changed - a.changed));
/** Notes whose text has [[the name of this note]]. */
export const linked = (list, name) => { const k = fold(name).trim(); return k ? list.filter(n => [...n.text.matchAll(/\[\[([^[\]\n]+)\]\]/g)].some(m => fold(m[1]).trim() === k)) : []; };

/* ---------- habits ---------- */
/** What was done on a day. marks: Map id → record. */
export const markOf = (marks, h, day) => marks.get(`m-${h}-${day.slice(0, 7)}`)?.days[day.slice(8)] ?? 0;
export const setMark = (marks, h, day, v) => { const id = `m-${h}-${day.slice(0, 7)}`, old = marks.get(id), days = { ...old?.days }; if (v > 0) days[day.slice(8)] = Math.min(1000, Math.round(v)); else delete days[day.slice(8)]; return { id, type: 'mark', habit: h, month: day.slice(0, 7), days }; };
/** { now, best, unit: 'day' | 'week', done, month: part of the last 30 days, 0 to 1 }. Today and this week never break a row while they last. */
export function streak(h, marks, today) {
  const first = [...marks.values()].filter(m => m.habit === h.id && Object.keys(m.days).length).map(m => `${m.month}-${Object.keys(m.days).sort()[0]}`).sort()[0], ok = d => markOf(marks, h.id, d) >= h.goal; if (!first || first > today) return { now: 0, best: 0, unit: h.per === 7 ? 'day' : 'week', done: 0, month: 0 };
  let done = 0, now = 0, best = 0, count = 0; for (let d = first; d <= today; d = addDays(d, 1)) if (ok(d)) done++; const start = [h.from && h.from < first ? h.from : first, addDays(today, -29)].sort().at(-1); for (let d = start; d <= today; d = addDays(d, 1)) if (ok(d)) count++;
  if (h.per === 7) for (let d = first; d <= today; d = addDays(d, 1)) { if (ok(d)) best = Math.max(best, ++now); else if (d !== today) now = 0; } else for (let w = mondayOf(first); w <= today; w = addDays(w, 7)) { let n = 0; for (let i = 0; i < 7; i++) if (ok(addDays(w, i))) n++; if (n >= h.per) best = Math.max(best, ++now); else if (w !== mondayOf(today)) now = 0; }
  const span = between(start, today) + 1; return { now, best, unit: h.per === 7 ? 'day' : 'week', done, month: Math.min(1, count / Math.max(1, span * h.per / 7)) };
}

/* ---------- journal ---------- */
export const isWritten = d => !!d && (!!d.text.trim() || !!d.mood || d.pics.length > 0);
/** Days written on the same date in earlier years, and one month, half a year ago. */
export function earlier(days, day) { const out = [], add = (d, k, n) => { const r = days.get('day-' + d); if (isWritten(r)) out.push({ r, k, n }); }, [y, m, dd] = day.split('-').map(Number), back = n => { const d = new Date(Date.UTC(y, m - 1 - n, 1)), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); return dd <= last ? new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), dd)).toISOString().slice(0, 10) : ''; }; for (const [n, k] of [[1, 'month'], [6, 'half']]) if (back(n)) add(back(n), k, 1); for (let n = 1; n <= 80; n++) { const d = dayOf(`${y - n}${day.slice(4)}`); if (d) add(d, 'year', n); } return out; }
/** Weeks of a month for a calendar, Monday first: days or ''. */
export function monthDays(month) { const first = `${month}-01`, out = new Array(weekDay(first)).fill(''); for (let d = first; d.startsWith(month); d = addDays(d, 1)) out.push(d); while (out.length % 7) out.push(''); return out; }
export const moodOver = (days, from, to) => { const l = days.filter(d => d.mood && d.day >= from && d.day <= to); return l.length ? { n: l.length, mean: l.reduce((a, d) => a + d.mood, 0) / l.length } : null; };

/* ---------- joining, reading, writing ---------- */
/** One day written on two devices: nothing is lost. */
export function joinDay(a, b) { const x = a.text.trim(), y = b.text.trim(), [old, fresh] = a.changed <= b.changed ? [a, b] : [b, a], one = x.includes(y) ? a.text : y.includes(x) ? b.text : `${old.text.trimEnd()}\n\n${fresh.text.trimStart()}`; return { ...fresh, text: one, mood: fresh.mood || old.mood, pics: [...new Set([...old.pics, ...fresh.pics])].slice(0, 20), changed: Math.max(a.changed, b.changed) + (one === fresh.text ? 0 : 1) }; }
export const joinMark = (a, b) => ({ ...(a.changed > b.changed ? a : b), days: (() => { const d = { ...a.days }; for (const [k, v] of Object.entries(b.days)) d[k] = Math.max(d[k] ?? 0, v); return d; })(), changed: Math.max(a.changed, b.changed) + 1 });
/** Records of a backup, joined with those that are here. here: Map. */
export const joined = (list, here) => list.map(clean).filter(Boolean).map(r => { const h = here.get(r.id); if (!h || JSON.stringify({ ...h, changed: 0 }) === JSON.stringify({ ...r, changed: 0 })) return r; return r.type === 'day' ? joinDay(h, r) : r.type === 'mark' ? joinMark(h, r) : r; });
/** A note from Google Keep (Takeout), or null. */
export function fromKeep(j) { if (!j || typeof j !== 'object' || !('userEditedTimestampUsec' in j || 'textContent' in j || 'listContent' in j)) return null; if (j.isTrashed) return null; const list = arr(j.listContent).map(x => `${x?.isChecked ? '☑' : '☐'} ${str(x?.text, 5000).replace(/\n/g, ' ')}`).join('\n'), labels = arr(j.labels).map(l => str(l?.name, 60)).filter(Boolean), links = arr(j.annotations).map(a => str(a?.url, 2000)).filter(u => /^https?:/.test(u) && !str(j.textContent, 1e6).includes(u)), time = v => { const n = Number(v) / 1000; return n > 0 && n < 9e15 ? Math.round(n) : 0; }; const body = [str(j.textContent, MOST_TEXT), list, links.join('\n')].filter(Boolean).join('\n'); return str(j.title, 200) || body ? { name: str(j.title, 200), text: body, book: labels[0] ?? '', pin: j.isPinned === true, made: time(j.createdTimestampUsec) || time(j.userEditedTimestampUsec), changed: time(j.userEditedTimestampUsec) } : null; }
/** Blocks of docs.js as the text of a note. */
export function fromDoc(list) { let n = 0; const w = c => arr(c).map(x => (x.br ? '\n' : x.img ? '' : (x.b && x.text.trim() ? x.text.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1*$2*$3') : x.text ?? ''))).join(''); return list.map(b => { if (b.t !== 'li' || !b.ordered) n = 0; if (b.t === 'h') return `${'#'.repeat(Math.min(3, b.level))} ${arr(b.c).map(x => x.text ?? '').join('')}`; if (b.t === 'li') return `${'  '.repeat(b.level ?? 0)}${b.ordered ? `${++n}.` : '•'} ${w(b.c)}`; if (b.t === 'table') return b.rows.map(r => r.map(c => w(c).replace(/\n/g, ' ')).join(' | ')).join('\n'); if (b.t === 'hr') return '---'; if (b.t === 'quote') return `> ${w(b.c)}`; return b.c ? w(b.c) : b.text ?? ''; }).join('\n').replace(/\n{3,}/g, '\n\n').trim(); }
/** The text of a note as blocks for Word and PDF (docs.js, written.js). */
export function toDoc(s, deep = 1) { const c = l => l.map(x => ({ text: x.text, ...(x.b && { b: true }), ...(x.i && { i: true }), ...(x.href && { href: x.href }) })); return blocks(s).map(b => (b.t === 'gap' || b.t === 'hr' ? null : b.t === 'h' ? { t: 'h', level: Math.min(4, b.level + deep), c: c(b.c) } : b.t === 'tick' ? { t: 'p', c: [{ text: `${'    '.repeat(b.level)}[${b.done ? 'x' : '  '}]  ` }, ...c(b.c)] } : b.t === 'li' ? { t: 'li', level: b.level, ordered: !!b.n, c: c(b.c) } : { t: 'p', c: b.t === 'quote' ? c(b.c).map(x => ({ ...x, i: true })) : c(b.c) })).filter(Boolean); }
/** Text files for every note and every month of the journal: [{ name, text }]. */
export function textFiles(notes, days, fileName) { const used = new Set(), free = (dir, s) => { let n = 1, k; do { k = `${dir}${s}${n > 1 ? ` ${n}` : ''}.txt`; n++; } while (used.has(k.toLowerCase())); used.add(k.toLowerCase()); return k; }, out = notes.map(n => ({ name: free(n.book ? `${fileName(n.book)}/` : '', fileName(nameOf(n), 'note')), text: `${n.name.trim() ? n.name.trim() + '\n\n' : ''}${n.text}\n` })), months = new Map(); for (const d of [...days].filter(isWritten).sort((a, b) => a.day.localeCompare(b.day))) months.set(d.day.slice(0, 7), [...(months.get(d.day.slice(0, 7)) ?? []), `${d.day}${d.mood ? `  (${d.mood}/5)` : ''}\n\n${d.text.trim()}\n`]); for (const [m, l] of months) out.push({ name: `journal/${m}.txt`, text: l.join('\n\n') }); return out; }
