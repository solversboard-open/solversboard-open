// Days, puzzles, records. The same day gives everybody the same puzzles.
import { chance } from './chance.js';
import { WORDS } from './wordlist.js';
import { sudoku } from './sudoku.js';

export const GAMES = ['word', 'sudoku', 'reach', 'mines', 'slide', 'double', 'pairs'];
/** What can be chosen for each game. The first one is the usual one. */
export const LEVELS = { word: ['5'], sudoku: ['easy', 'medium', 'hard', 'six'], reach: ['easy', 'hard'], mines: ['small', 'middle', 'large'], slide: ['3', '4', '5'], double: ['4'], pairs: ['12', '20', '30'] };
/** The five puzzles of a day. */
export const DAILY = { word: LEVELS.word[0], sudoku: 'medium', reach: 'easy', mines: 'middle', slide: '3' };
export const TRIES = 6;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), whole = (v, a, b, or = a) => (Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : or), isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)), idOf = (game, level) => `best-${game}-${level}`;
export function clean(r) {
  if (!r || typeof r !== 'object' || typeof r.id !== 'string') return null; if (r.id === 'me') return { id: 'me', type: 'me', sound: r.sound !== false, last: Object.fromEntries(GAMES.map(g => [g, LEVELS[g].includes(r.last?.[g]) ? r.last[g] : LEVELS[g][0]])) };
  if (r.id.startsWith('day-') && isDay(r.id.slice(4))) return { id: r.id, type: 'day', done: Object.fromEntries(Object.keys(DAILY).filter(g => r.done?.[g]).map(g => [g, { ok: r.done[g].ok === true, n: whole(r.done[g].n, 0, 1e6), ms: whole(r.done[g].ms, 0, 1e9) }])) };
  if (r.id.startsWith('best-')) { const [, g, l] = r.id.split('-'); if (!LEVELS[g]?.includes(l)) return null; return { id: r.id, type: 'best', plays: whole(r.plays, 0, 1e7), won: whole(r.won, 0, 1e7), ms: r.ms === null || r.ms === undefined ? null : whole(r.ms, 0, 1e9), n: r.n === null || r.n === undefined ? null : whole(r.n, 0, 1e9), sum: whole(r.sum, 0, 1e13), by: (Array.isArray(r.by) ? r.by : []).slice(0, TRIES).map(x => whole(x, 0, 1e7)) }; }
  if (r.id.startsWith('run-')) { const g = r.game; if (!LEVELS[g]?.includes(r.level) || !r.s || typeof r.s !== 'object') return null; return { id: `run-${isDay(r.day) ? 'day-' : ''}${g}`, type: 'run', game: g, level: r.level, day: isDay(r.day) ? r.day : '', seed: whole(r.seed, 1, 4294967295, 1), ms: whole(r.ms, 0, 1e9), over: r.over === true, won: r.won === true, s: JSON.parse(JSON.stringify(r.s)) }; } return null;
}
const FEW = 'few';
/** Is a larger number the better one, or less time, or fewer steps? */
export const RANK = { word: FEW, sudoku: 'time', reach: 'time', mines: 'time', slide: 'few', double: 'most', pairs: 'few' };
export function better(old, game, level, r) { const b = clean(old ?? { id: idOf(game, level) }), k = RANK[game], q = { ...b, plays: b.plays + 1 }; if (r.won) q.won++; if (r.won || k === 'most') { q.sum += k === 'time' ? r.ms : r.n; if (k === 'time' ? b.ms === null || r.ms < b.ms : false) q.ms = r.ms; if (k !== 'time' && (b.n === null || (k === 'most' ? r.n > b.n : r.n < b.n))) q.n = r.n; } if (game === 'word' && r.won) { q.by = Array.from({ length: TRIES }, (_, i) => (b.by[i] ?? 0) + (i === r.n - 1 ? 1 : 0)); } return q; }
export const bestId = idOf;
export const dayNumber = day => Math.round(Date.parse(day) / 864e5);
export const dayAfter = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
/** Days in a row with at least one daily puzzle solved. Today may still be open. */
export function streak(days, today) { const ok = new Set(days.filter(d => Object.values(d.done).some(x => x.ok)).map(d => d.id.slice(4))); let d = ok.has(today) ? today : dayAfter(today, -1), n = 0; while (ok.has(d)) { n++; d = dayAfter(d, -1); } return n; }
export function longest(days) { const l = days.filter(d => Object.values(d.done).some(x => x.ok)).map(d => dayNumber(d.id.slice(4))).sort((a, b) => a - b); let best = 0, n = 0; l.forEach((x, i) => { n = i && x === l[i - 1] + 1 ? n + 1 : 1; best = Math.max(best, n); }); return best; }
export const seedFor = (day, game) => { let h = 2166136261; for (const c of `${day} ${game}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h || 1; };

/* ---------- the word ---------- */
const ORDER = chance(20260101).mix(WORDS);
export const wordFor = (seed, day) => (day ? ORDER[((dayNumber(day) - 20454) % ORDER.length + ORDER.length) % ORDER.length] : WORDS[chance(seed).below(WORDS.length)]);
/** For each letter: 2 right place, 1 elsewhere, 0 not there. A letter counts only as often as it is there. */
export function mark(guess, word) { const out = Array(word.length).fill(0), rest = {}; [...word].forEach((c, i) => { if (guess[i] === c) out[i] = 2; else rest[c] = (rest[c] ?? 0) + 1; }); [...guess].forEach((c, i) => { if (!out[i] && rest[c]) { out[i] = 1; rest[c]--; } }); return out; }

/* ---------- reach the number ---------- */
const does = { '+': (a, b) => a + b, '−': (a, b) => (a > b ? a - b : a < b ? b - a : null), '×': (a, b) => (a > 1 && b > 1 ? a * b : null), '÷': (a, b) => (b > 1 && a % b === 0 ? a / b : a > 1 && b % a === 0 ? b / a : null) };
/** One step: two of the numbers become one. Gives the new list, or null when it can't be done with whole numbers above 0. */
export function combine(list, i, op, j) { if (i === j || list[i] === undefined || list[j] === undefined) return null; const [a, b] = [list[i], list[j]], v = op === '+' ? a + b : op === '×' ? a * b : op === '−' ? (a - b > 0 ? a - b : null) : a % b === 0 ? a / b : null; if (v === null || v > 1e7) return null; const l = list.filter((_, k) => k !== i && k !== j); l.push(v); return l; }
/** Steps to the target, as few as can be found, or null. */
export function reachSteps(nums, target) { for (let most = 1; most < nums.length; most++) { const dead = new Set(), go = (l, left) => { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) for (const op of ['+', '−', '×', '÷']) { const v = does[op](l[i], l[j]); if (!v || v === l[i] || v === l[j]) continue; const [a, b] = l[i] >= l[j] ? [l[i], l[j]] : [l[j], l[i]], step = `${a} ${op} ${b} = ${v}`; if (v === target) return [step]; if (left < 2) continue; const n = l.filter((_, k) => k !== i && k !== j); n.push(v); n.sort((x, y) => x - y); const key = left + ':' + n.join(); if (dead.has(key)) continue; dead.add(key); const r = go(n, left - 1); if (r) return [step, ...r]; } return null; }, r = go([...nums], most); if (r) return r; } return null; }
export function makeReach(seed, level) { const r = chance(seed), n = level === 'hard' ? 6 : 4; for (;;) { const nums = r.mix([...r.mix([25, 50, 75, 100, 10, 20]).slice(0, level === 'hard' ? 2 : 1), ...r.mix([1, 2, 3, 4, 5, 6, 7, 8, 9, 2, 3, 4]).slice(0, level === 'hard' ? 4 : 3)]); let l = [...nums], steps = 0; while (l.length > 1 && steps < n - 1) { const i = r.below(l.length), j = r.below(l.length), op = r.pick(['+', '+', '−', '×', '×', '÷']), q = combine(l, i, op, j); if (q && q.at(-1) !== l[i] && q.at(-1) !== l[j]) { l = q; steps++; } else if (r.below(30) === 0) break; } const t = l.at(-1); if (steps < n - 1 || t < (level === 'hard' ? 101 : 11) || t > (level === 'hard' ? 999 : 200) || nums.includes(t)) continue; const s = reachSteps(nums, t); if (s && s.length >= n - 2) return { nums, target: t, steps: s }; } }

/* ---------- sliding ---------- */
/** 0 is the hole. Only positions that can be solved. */
export function makeSlide(seed, n) { const r = chance(seed), N = n * n; let l; do { l = r.mix([...Array(N).keys()]); let turns = 0; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) if (l[i] && l[j] && l[i] > l[j]) turns++; const row = n - Math.floor(l.indexOf(0) / n); if (n % 2 ? turns % 2 : (turns + row) % 2 === 0) { const [a, b] = [0, 1, 2].filter(i => l[i]); [l[a], l[b]] = [l[b], l[a]]; } } while (slid(l)); return l; }
export const slid = l => l.every((v, i) => v === (i + 1) % l.length);
/** Presses a tile in the row or column of the hole: it and all between move. Returns the new list and how many moved, or null. */
export function slide(l, n, at) { const h = l.indexOf(0), [ax, ay, hx, hy] = [at % n, Math.floor(at / n), h % n, Math.floor(h / n)]; if (at === h || (ax !== hx && ay !== hy)) return null; const d = ax === hx ? (ay > hy ? n : -n) : ax > hx ? 1 : -1, q = [...l]; let k = h, m = 0; while (k !== at) { q[k] = q[k + d]; k += d; m++; } q[at] = 0; return { l: q, m }; }

/* ---------- double the numbers ---------- */
export const DIRS = { left: [0, 1], right: [3, -1], up: [0, 4], down: [12, -4] };
/** Everything goes to one side; two equal neighbours become one. Returns { g, got, from } or null when nothing moves. */
export function push(g, dir) { const [a, d] = DIRS[dir], side = dir === 'left' || dir === 'right' ? 4 : 1, out = Array(16).fill(0); let got = 0; const grown = []; for (let i = 0; i < 4; i++) { const line = [0, 1, 2, 3].map(k => a + i * side + k * d), l = line.map(c => g[c]).filter(Boolean), q = []; for (let k = 0; k < l.length; k++) if (l[k] === l[k + 1]) { q.push(l[k] * 2); got += l[k] * 2; grown.push(line[q.length - 1]); k++; } else q.push(l[k]); q.forEach((v, k) => { out[line[k]] = v; }); } return out.every((v, i) => v === g[i]) ? null : { g: out, got, grown }; }
export function drop(g, r) { const free = g.map((v, i) => (v ? -1 : i)).filter(i => i >= 0); if (!free.length) return g; const q = [...g]; q[r.pick(free)] = r.below(10) ? 2 : 4; return q; }
export const stuck = g => Object.keys(DIRS).every(d => !push(g, d));

/* ---------- mines ---------- */
export const FIELD = { small: [8, 8, 9], middle: [8, 11, 15], large: [8, 15, 24] };
export const around = (i, w, h) => { const x = i % w, y = Math.floor(i / w), out = []; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (a >= 0 && b >= 0 && a < w && b < h && (a !== x || b !== y)) out.push(b * w + a); return out; };
export const counts = (mines, w, h) => { const set = new Set(mines); return Array.from({ length: w * h }, (_, i) => (set.has(i) ? -1 : around(i, w, h).filter(k => set.has(k)).length)); };
/** Opens a field, and everything around it as long as the number is 0. */
export function openField(open, num, w, h, at, flags = []) { const out = new Set(open), l = [at]; while (l.length) { const i = l.pop(); if (out.has(i) || (flags.includes(i) && i !== at)) continue; out.add(i); if (num[i] === 0) l.push(...around(i, w, h)); } return [...out]; }
/** What can be known for certain from the open fields: { safe, mines }. */
export function deduce(open, num, w, h, total) { const seen = new Set(open), safe = new Set(), sure = new Set(); let rules = []; const refresh = () => { rules = []; for (const i of seen) { if (num[i] <= 0) continue; const l = around(i, w, h).filter(k => !seen.has(k) && !safe.has(k)), u = l.filter(k => !sure.has(k)); if (u.length) rules.push([u, num[i] - (l.length - u.length)]); } const u = Array.from({ length: w * h }, (_, k) => k).filter(k => !seen.has(k) && !safe.has(k) && !sure.has(k)); if (u.length && u.length < 13) rules.push([u, total - sure.size]); }; for (let go = true; go;) { go = false; refresh(); const add = (l, set) => { for (const k of l) if (!set.has(k)) { set.add(k); go = true; } }; for (const [u, n] of rules) if (n === 0) add(u, safe); else if (n === u.length) add(u, sure); if (go) continue; for (const [a, n] of rules) { for (const [b, m] of rules) { if (a === b || a.length >= b.length || !a.every(k => b.includes(k))) continue; const rest = b.filter(k => !a.includes(k)); if (m - n === 0) add(rest, safe); else if (m - n === rest.length) add(rest, sure); if (go) break; } if (go) break; } } return { safe: [...safe], mines: [...sure] }; }
/** Can everything be opened without ever guessing? */
export function noGuess(start, num, w, h, total) { let open = openField([], num, w, h, start); for (;;) { if (open.length === w * h - total) return true; const { safe } = deduce(open, num, w, h, total); if (!safe.length) return false; for (const i of safe) open = openField(open, num, w, h, i); } }
export function makeMines(seed, level) { const [w, h, n] = FIELD[level], r = chance(seed); for (let k = 0; ; k++) { const start = r.below(w * h), near = new Set([start, ...around(start, w, h)]), mines = r.mix([...Array(w * h).keys()].filter(i => !near.has(i))).slice(0, n).sort((a, b) => a - b), num = counts(mines, w, h); if (noGuess(start, num, w, h, n)) return { w, h, mines, start, tried: k + 1 }; if (k > 3000) return { w, h, mines, start, tried: -1 }; } }

/* ---------- starting ---------- */
export const PICS = ['🍎', '🍌', '🍇', '🥕', '🌽', '🍉', '🐘', '🐢', '🦁', '🐸', '🐟', '🦋', '⚽', '🎸', '🚲', '⏰', '🔑', '🎈'];
export function begin(game, level, seed, day = '') {
  const r = chance(seed); if (game === 'word') return { word: wordFor(seed, day), l: [], now: '' }; if (game === 'sudoku') { const q = level === 'six' ? sudoku(seed, 6, 'medium') : sudoku(seed, 9, level); return { n: q.n, bw: q.bw, bh: q.bh, given: q.given, full: q.full, own: Array(q.n * q.n).fill(0), notes: Array(q.n * q.n).fill(0), helped: 0 }; } if (game === 'reach') return { ...makeReach(seed, level), l: null, log: [] }; if (game === 'slide') { const n = Number(level); return { n, l: makeSlide(seed, n), moves: 0 }; } if (game === 'double') return { g: drop(drop(Array(16).fill(0), r), r), points: 0, back: [], reached: false }; if (game === 'mines') { const m = makeMines(seed, level), num = counts(m.mines, m.w, m.h); return { ...m, open: openField([], num, m.w, m.h, m.start), flags: [], hit: -1 }; } const n = Number(level) / 2; return { cards: r.mix(r.mix(PICS).slice(0, n).flatMap(p => [p, p])), found: [], up: [], tries: 0 };
}
