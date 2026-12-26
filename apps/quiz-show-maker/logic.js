// Quizzes (categories with questions), games (a quiz being played, with its own copy of the questions), and everything worked out from them.
export const MODES = ['board', 'rounds', 'climb'];
export const WHO = ['buzz', 'turn', 'all'];
export const TIMES = [0, 10, 15, 20, 30, 45, 60, 90, 120, 180];
export const COLORS = ['#6d28d9', '#1d4ed8', '#15803d', '#b91c1c', '#b45309', '#0f766e', '#be185d', '#475569'];
export const MOST_TEAMS = 8;
export const MOST_CATS = 30;
export const MOST_ITEMS = 600;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), idOf = v => (typeof v === 'string' && /^[\w-]{1,60}$/.test(v) ? v : ''), whole = (v, lo, hi, other) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : other), arr = v => (Array.isArray(v) ? v : []), timeOf = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v) ? v : ''), obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const unique = l => { const seen = new Set(); return l.filter(x => x && !seen.has(x.id) && seen.add(x.id)); };
export function cleanItem(i) { const id = idOf(i?.id), q = str(i?.q, 600).trim(), a = str(i?.a, 300).trim(); return id && (q || i.pic || i.snd) && a ? { id, q, a, wrong: arr(i.wrong).map(w => str(w, 200).trim()).filter(Boolean).slice(0, 5), why: str(i.why, 600).trim(), pts: whole(i.pts, 0, 100000, 100), pic: idOf(i.pic), snd: idOf(i.snd), dbl: i.dbl === true } : null; }
export function cleanCats(l) { let left = MOST_ITEMS; return unique(arr(l).map(c => (idOf(c?.id) && str(c.name, 80).trim() ? { id: c.id, name: str(c.name, 80).trim(), items: arr(c.items) } : null))).slice(0, MOST_CATS).map(c => { const items = unique(c.items.map(cleanItem)).slice(0, left); left -= items.length; return { ...c, items }; }); }
const cleanLast = l => { const q = str(l?.q, 600).trim(), a = str(l?.a, 300).trim(); return q && a ? { q, a } : null; };
export function clean(r) {
  if (!r || typeof r !== 'object' || !idOf(r.id)) return null; const base = { id: r.id, type: r.type, changed: whole(r.changed, 0, 9e15, 0) };
  if (r.type === 'me') return { ...base, id: 'me', sound: r.sound !== false, paper: r.paper === 'letter' ? 'letter' : 'a4', teams: arr(r.teams).map(x => str(x, 40).trim()).filter(Boolean).slice(0, MOST_TEAMS), set: obj(r.set) };
  if (r.type === 'quiz') return str(r.name, 120).trim() ? { ...base, name: str(r.name, 120).trim(), cats: cleanCats(r.cats), last: cleanLast(r.last) } : null;
  if (r.type !== 'game') return null; const cats = cleanCats(r.cats), teams = unique(arr(r.teams).map((x, i) => (idOf(x?.id) && str(x.name, 40).trim() ? { id: x.id, name: str(x.name, 40).trim(), color: COLORS[i % COLORS.length] } : null))).slice(0, MOST_TEAMS), qs = new Set([...cats.flatMap(c => c.items.map(i => i.id)), 'last']), ts = new Set(teams.map(x => x.id)), s = obj(r.set), run = obj(r.run), nums = (o, lo, hi) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => ts.has(k) && Number.isFinite(v)).map(([k, v]) => [k, whole(v, lo, hi, 0)])); if (!teams.length || !qs.size) return null;
  return { ...base, quiz: idOf(r.quiz), name: str(r.name, 120).trim() || '–', mode: MODES.includes(r.mode) ? r.mode : 'board', start: timeOf(r.start), end: timeOf(r.end), set: { time: TIMES.includes(s.time) ? s.time : 0, minus: s.minus === true, who: WHO.includes(s.who) ? s.who : 'buzz', show: s.show !== false, steps: whole(s.steps, 3, 15, 10) }, teams, cats, last: cleanLast(r.last), marks: Object.fromEntries(Object.entries(obj(r.marks)).filter(([k]) => qs.has(k)).map(([k, m]) => [k, Object.fromEntries(Object.entries(nums(m, -1, 1)).filter(([, v]) => v))])), done: [...new Set(arr(r.done).filter(q => qs.has(q)))], fix: nums(r.fix, -1e6, 1e6), stake: nums(r.stake, 0, 1e6), turn: whole(r.turn, 0, teams.length - 1, 0), open: qs.has(r.open) ? r.open : '', shown: r.shown === true, said: str(r.said, 300), run: { team: whole(run.team, 0, teams.length, 0), step: whole(run.step, 0, 15, 0), helps: arr(run.helps).filter(h => HELPS.includes(h)), gone: arr(run.gone).map(x => str(x, 300)), state: ['', 'right', 'out'].includes(run.state) ? run.state : '' }, reached: nums(r.reached, 0, 15) };
}

/* ---------- playing ---------- */
export const items = g => g.cats.flatMap(c => c.items);
export const itemOf = (g, id) => (id === 'last' ? g.last && { id, q: g.last.q, a: g.last.a, wrong: [], why: '', pts: 0, pic: '', snd: '', dbl: false } : items(g).find(i => i.id === id)) || null;
export const catOf = (g, id) => g.cats.find(c => c.items.some(i => i.id === id)) ?? null;
/** What a question is worth for a team: double fields count twice, the last question is worth what the team put on it. */
export const worth = (g, q, team) => (q === 'last' ? g.stake[team] ?? 0 : (itemOf(g, q)?.pts ?? 0) * (itemOf(g, q)?.dbl && g.mode === 'board' ? 2 : 1));
export function scores(g) { if (g.mode === 'climb') return Object.fromEntries(g.teams.map((x, i) => [x.id, g.reached[x.id] ?? (i === g.run.team ? g.run.step : 0)])); const out = Object.fromEntries(g.teams.map(x => [x.id, g.fix[x.id] ?? 0])); for (const [q, m] of Object.entries(g.marks)) for (const [team, v] of Object.entries(m)) if (team in out && (v > 0 || g.set.minus || q === 'last')) out[team] += v * worth(g, q, team); return out; }
/** Best first; the same points give the same place. */
export function ranking(g) { const s = scores(g), l = g.teams.map(x => ({ team: x, score: s[x.id] })).sort((a, b) => b.score - a.score); l.forEach((x, i) => { x.place = i && l[i - 1].score === x.score ? l[i - 1].place : i + 1; }); return l; }
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
/** The answers to choose from, mixed, but always in the same order within one game. */
export const choicesOf = (g, i) => (i.wrong.length ? [i.a, ...i.wrong].map((x, k) => [hash(`${g.id} ${i.id} ${k}`), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]) : []);
/** Marks a team right (1) or wrong (-1); the same mark again takes it away. */
export function mark(g, q, team, v) { const m = { ...g.marks[q] }; if (m[team] === v) delete m[team]; else m[team] = v; return { ...g, marks: { ...g.marks, [q]: m } }; }
export const opened = (g, id) => ({ ...g, open: id, shown: false, said: '' });
/** Closes the open question. Afterwards the next team chooses. */
export function closed(g) { if (!g.open) return g; const fresh = !g.done.includes(g.open); return { ...g, done: fresh ? [...g.done, g.open] : g.done, turn: fresh && g.open !== 'last' ? (g.turn + 1) % g.teams.length : g.turn, open: '', shown: false, said: '' }; }
/** The next question that was not played yet, in the order of the list. */
export const nextOf = g => items(g).find(i => !g.done.includes(i.id) && i.id !== g.open)?.id ?? (g.last && !g.done.includes('last') && g.open !== 'last' ? 'last' : '');
export const left = g => items(g).filter(i => !g.done.includes(i.id)).length;

/* ---------- the ladder: one after the other, questions get harder, two wrong answers can be taken away ---------- */
export const HELPS = ['half', 'swap', 'ask'];
/** Questions with choices, shared out over the steps from few points to many. */
export function ladder(g) { const l = items(g).filter(i => i.wrong.length).map((i, k) => ({ i, k })).sort((a, b) => a.i.pts - b.i.pts || hash(g.id + a.i.id) - hash(g.id + b.i.id)).map(x => x.i), n = Math.min(g.set.steps, l.length); return Array.from({ length: n }, (_, s) => l.slice(Math.floor(s * l.length / n), Math.floor((s + 1) * l.length / n))); }
/** Steps nobody can fall below: every fifth one, and for short ladders the middle. */
export const safe = (step, n) => step > 0 && step < n && (n < 8 ? step === Math.floor(n / 2) : step % 5 === 0);
const freshOf = (g, l) => l.filter(i => !g.done.includes(i.id) && i.id !== g.open);
/** Opens the question for the next step. */
export function climb(g) { const l = ladder(g), s = l[g.run.step]; if (!s || g.run.team >= g.teams.length) return g; const i = freshOf(g, s)[0] ?? s[hash(g.id + g.run.team) % s.length]; return { ...opened(g, i.id), run: { ...g.run, gone: [], state: '' } }; }
export function answered(g, said) { const l = ladder(g), n = l.length, i = itemOf(g, g.open), good = said === i.a, step = good ? g.run.step + 1 : Array.from({ length: g.run.step + 1 }, (_, k) => k).filter(k => safe(k, n)).at(-1) ?? 0; const out = !good || step >= n, team = g.teams[g.run.team].id; return { ...g, said, shown: true, done: [...new Set([...g.done, g.open])], run: { ...g.run, step, state: out ? 'out' : 'right' }, ...(out && { reached: { ...g.reached, [team]: step } }) }; }
export const stopped = g => ({ ...g, open: '', shown: false, said: '', run: { ...g.run, state: 'out' }, reached: { ...g.reached, [g.teams[g.run.team].id]: g.run.step } });
export const nextClimber = g => ({ ...g, open: '', shown: false, said: '', run: { team: g.run.team + 1, step: 0, helps: [], gone: [], state: '' } });
export function help(g, h) { const i = itemOf(g, g.open); if (!i || g.shown || g.run.helps.includes(h)) return g; const run = { ...g.run, helps: [...g.run.helps, h] }; if (h === 'half') { const w = i.wrong.map((x, k) => [hash(`${g.id}half${i.id}${k}`), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return { ...g, run: { ...run, gone: w.slice(0, Math.max(0, w.length - 1)) } }; } if (h === 'swap') { const n = freshOf(g, ladder(g)[g.run.step])[0]; return n ? { ...opened({ ...g, done: [...new Set([...g.done, g.open])] }, n.id), run: { ...run, gone: [] } } : g; } return { ...g, run }; }
export const canSwap = g => !!ladder(g)[g.run.step] && freshOf(g, ladder(g)[g.run.step]).length > 0;

/** A new game from a quiz. cats: ids of the chosen categories. */
export function newGame(quiz, { id, mode, teams, set, cats, last, start }) { const pick = quiz.cats.filter(c => c.items.length && (!cats || cats.includes(c.id))); return clean({ id, type: 'game', quiz: quiz.id, name: quiz.name, mode, start, set, teams: teams.map((name, i) => ({ id: 't' + (i + 1), name })), cats: structuredClone(pick), last: last && mode !== 'climb' ? quiz.last : null }); }

/* ---------- questions from text and tables ---------- */
const LETTER = /^\(?([A-Ha-h])[.):]\s*(\*?)\s*(.+?)(\s*\*)?$/, ANSWER = /^(?:right |correct )?(?:answers?|ans|key)\s*[:.\-–]\s*(.+)$/i;
const letterAt = (s, n) => { const m = /^\(?([A-Ha-h])[.)]?$/.exec(s.trim()); const k = m ? m[1].toLowerCase().charCodeAt(0) - 97 : -1; return k >= 0 && k < n ? k : -1; };
/** Typed questions. A line with # begins a category. One line is “question = answer” or “question | answer | wrong | wrong”; or a question with lines A) B) C) and “Answer: B” under it. A number and a colon in front are the points. Returns { cats: [{ name, items }], lost: questions without an answer }. */
export function readQuestions(text) {
  const cats = [], lost = []; let cat = null, cur = null; const into = () => { if (!cat) cats.push(cat = { name: '', items: [] }); return cat; }, put = (q, a, wrong = [], pts = null) => into().items.push({ q, a, wrong, pts });
  const flush = () => { if (!cur) return; if (cur.a) put(cur.q, cur.a, cur.opts.filter(o => o !== cur.a), cur.pts); else lost.push(cur.q); cur = null; };
  for (const raw of String(text).split(/\r?\n/)) { const line = raw.replace(/\u00a0/g, ' ').trim(); if (!line) continue; const h = /^#+\s*(.+)$/.exec(line) ?? /^(?:category|topic|round|section)\s*(?:\d+\s*)?[:\-–]\s*(.+)$/i.exec(line); if (h) { flush(); cats.push(cat = { name: h[1].trim().replace(/:$/, ''), items: [] }); continue; }
    if (cur) { const o = LETTER.exec(line); if (o) { cur.opts.push(o[3].trim()); if (o[2] || o[4]) cur.a = o[3].trim(); continue; } const a = ANSWER.exec(line); if (a) { const k = letterAt(a[1], cur.opts.length); cur.a = k >= 0 ? cur.opts[k] : a[1].replace(/^\(?[A-Ha-h][.)]\s+/, '').trim(); flush(); continue; } }
    let s = line.replace(/^(?:q(?:uestion)?\s*)?\d{1,3}[.)]\s+/i, '').replace(/^[-•]\s+/, ''), pts = null; const p = /^(\d{1,5})\s*(?:pts?|points?)?\s*:\s+(.+)$/i.exec(s); if (p && +p[1] % 5 === 0) { pts = +p[1]; s = p[2]; } const parts = s.includes('|') ? s.split('|') : s.includes('\t') ? s.split('\t') : null; flush();
    if (parts) { const l = parts.map(x => x.trim()).filter(Boolean); if (l.length > 1) put(l[0], l[1], l.slice(2), pts); else lost.push(l[0] ?? ''); continue; } const e = s.lastIndexOf(' = '); if (e > 0 && s.slice(e + 3).trim()) { put(s.slice(0, e).trim(), s.slice(e + 3).trim(), [], pts); continue; } cur = { q: s, opts: [], a: '', pts }; }
  flush(); return { cats: cats.filter(c => c.items.length), lost: lost.filter(Boolean) };
}
const WORDS = { cat: /^(category|topic|round|section|subject)/i, q: /^(question|q$)/i, a: /^(answer|correct|right|solution)/i, pts: /^(points?|score|value|pts)/i, why: /^(note|explan|why|remark)/i };
/** A table with the columns Category, Question, Answer, other answers, Points in any order; without titles: question, answer, wrong answers. */
export function readTable(rows) {
  const l = rows.map(r => r.map(c => String(c ?? '').trim())).filter(r => r.some(Boolean)); if (!l.length) return { cats: [], lost: [] }; const head = l.slice(0, 5).findIndex(r => r.some(c => WORDS.q.test(c)) && r.some(c => WORDS.a.test(c))), at = {}; let from = 0, rest = []; if (head >= 0) { l[head].forEach((c, i) => { const k = Object.keys(WORDS).find(x => !(x in at) && WORDS[x].test(c)); if (k) at[k] = i; else if (c && !/^(no\.?|nr\.?|n°|#|id|s\/?n\.?)$/i.test(c)) rest.push(i); }); from = head + 1; } else { at.q = 0; at.a = 1; rest = l[0].map((_, i) => i).slice(2); }
  const cats = [], lost = []; let last = ''; for (const r of l.slice(from)) { const q = r[at.q] ?? ''; let a = r[at.a] ?? ''; const c = (at.cat !== undefined && r[at.cat]) || last; last = c; if (!q) continue; let opts = rest.map(i => r[i]).filter(Boolean); const k = letterAt(a, opts.length); if (k >= 0) a = opts[k]; if (!a) { lost.push(q); continue; } opts = opts.filter(o => o !== a); let x = cats.find(y => y.name === c); if (!x) cats.push(x = { name: c, items: [] }); const pts = Number(r[at.pts]); x.items.push({ q, a, wrong: opts.slice(0, 5), pts: r[at.pts] && Number.isFinite(pts) ? pts : null, ...(r[at.why] && { why: r[at.why] }) }); }
  return { cats, lost };
}
/** Puts read questions into a quiz: known categories get more, points go up in steps of 100 where none are given. */
export function addAll(quiz, read, newId, other) { const cats = quiz.cats.map(c => ({ ...c, items: [...c.items] })); let n = 0; for (const c of read.cats) { let x = c.name ? cats.find(y => y.name.toLowerCase() === c.name.toLowerCase()) : cats.at(-1); if (!x) cats.push(x = { id: newId(), name: c.name || other, items: [] }); for (const i of c.items) { x.items.push({ ...i, id: newId(), pts: i.pts ?? nextPoints(x) }); n++; } } const out = clean({ ...quiz, cats }); return { quiz: out, n: Math.min(n, out.cats.reduce((a, c) => a + c.items.length, 0) - quiz.cats.reduce((a, c) => a + c.items.length, 0)) }; }
export const nextPoints = c => { const l = c.items.map(i => i.pts ?? 0); return l.length ? Math.min(100000, l.at(-1) + (l.length > 1 && l.at(-1) > l.at(-2) ? l.at(-1) - l.at(-2) : 100)) : 100; };
