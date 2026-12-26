// Lists of people, fair picking, balanced groups, prize draws and scores. All chance comes from the browser's secure random numbers.
import { readList } from './people.js';
export const PEOPLE = 5000;
export const SIDES = 60;
const str = (s, n) => String(s ?? '').replace(/[\t\r\n]+/g, ' ').trim().slice(0, n), whole = (v, a, b, other) => { const n = Math.round(Number(v)); return n >= a && n <= b ? n : other; }, list = v => (Array.isArray(v) ? v : []), id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);

/* ---------- chance ---------- */
/** A whole number from 0 to n - 1, every one exactly as likely: numbers that would favour some are thrown away. */
export function below(n) { const most = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= most); return a[0] % n; }
export function shuffle(l, any = below) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = any(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; }

/* ---------- records ---------- */
/** Checks a list or a score from the browser or a backup. */
export function clean(d) {
  if (!d || !id(d.id)) return null; const o = { id: d.id, is: d.is, changed: Number(d.changed) || 0, name: str(d.name, 100) };
  if (d.is === 'score') { const seen = new Set(); o.sides = list(d.sides).filter(s => id(s?.id) && !seen.has(s.id) && seen.add(s.id)).slice(0, SIDES).map(s => ({ id: s.id, name: str(s.name, 80) })); o.log = list(d.log).filter(x => seen.has(x?.[0]) && Number.isFinite(x[1])).map(x => [x[0], x[1], Number(x[2]) || 0]).slice(-5000); o.low = d.low === true; o.goal = whole(d.goal, 1, 1e9, 0); o.steps = list(d.steps).map(Number).filter(n => Number.isFinite(n) && n > 0 && n <= 1e6).slice(0, 4); if (!o.steps.length) o.steps = [1, 5, 10]; return o; }
  if (d.is !== 'list') return null; const seen = new Set(); o.people = list(d.people).filter(p => id(p?.id) && str(p.name, 80) && !seen.has(p.id) && seen.add(p.id)).slice(0, PEOPLE).map(p => ({ id: p.id, name: str(p.name, 80), kind: str(p.kind, 40), level: whole(p.level, 1, 10, 0), n: whole(p.n, 1, 9999, 1), away: p.away === true, turns: whole(p.turns, 0, 1e6, 0) }));
  o.last = list(d.last).filter(id).slice(-200); o.rules = list(d.rules).filter(r => seen.has(r?.a) && seen.has(r.b) && r.a !== r.b).map(r => ({ a: r.a, b: r.b, far: r.far !== false })).slice(0, 300); o.sets = list(d.sets).filter(s => Array.isArray(s?.groups)).slice(-30).map(s => ({ at: Number(s.at) || 0, names: list(s.names).map(n => str(n, 40)), lead: s.lead === true, groups: s.groups.slice(0, 500).map(g => list(g).filter(x => seen.has(x))) }));
  o.draws = list(d.draws).filter(w => Array.isArray(w?.prizes)).slice(-20).map(w => ({ at: Number(w.at) || 0, from: whole(w.from, 0, 1e9, 0), to: whole(w.to, 0, 1e9, 0), often: w.often === true, prizes: w.prizes.slice(0, 200).map(p => ({ what: str(p.what, 100), n: whole(p.n, 1, 1000, 1) })), wins: list(w.wins).slice(0, 5000).map(x => ({ p: whole(x.p, 0, 199, 0), key: str(x.key, 40), name: str(x.name, 80), out: x.out === true })) })); return o;
}
export const newPerson = (pid, more = {}) => ({ id: pid, name: '', kind: '', level: 0, n: 1, away: false, turns: 0, ...more });

const HEAD = { name: /^(full )?(names?|students?|pupils?|players?|people|participants?|members?)$/i, kind: /^(group|kind|class|gender|sex|department|house|team|category)$/i, level: /^(level|strength|skill|grade|points|score)$/i, n: /^(tickets?|entries|chances|weight)$/i }, FIRST = /^(first|given) ?names?$/i, LAST = /^(last|family|sur) ?names?$/i;
/** People from pasted lines or a table: { name, kind, level, n }. "1. Ada", "Ada x3" (three tickets) and tables with a line of names on top are understood. */
export function readNames(input) {
  let rows = typeof input === 'string' ? readList(input) : input.map(r => r.map(c => str(c, 200))).filter(r => r.some(Boolean)); if (!rows.length) return []; const top = rows[0].map(c => str(c, 200)), col = {}; for (const [k, r] of Object.entries(HEAD)) { const i = top.findIndex(c => r.test(c)); if (i >= 0) col[k] = i; } const f = top.findIndex(c => FIRST.test(c)), l = top.findIndex(c => LAST.test(c)), split = f >= 0 && l >= 0;
  if ('name' in col || split) rows = rows.slice(1); else { for (const k of Object.keys(col)) delete col[k]; col.name = 0; if (top.length > 1 && /^\d+\.?$/.test(top[0])) col.name = 1; if (top.length > col.name + 1) col.kind = col.name + 1; }
  return rows.map(r => { let name = split ? `${r[f] ?? ''} ${r[l] ?? ''}` : r[col.name] ?? '', n = whole(r[col.n], 1, 9999, 1); name = str(name, 90).replace(/^(\d{1,4}[.)]\s*|[-•*–]\s+)/, ''); const m = /^(.*\S)\s*[x×*]\s*(\d{1,4})$/i.exec(name); if (m && !('n' in col) && (/[×*]/.test(name) || /\s[x×]\s*\d+$/i.test(name))) { name = m[1]; n = whole(m[2], 1, 9999, 1); } return { name: str(name, 80), kind: str(r[col.kind], 40), level: whole(r[col.level], 1, 10, 0), n }; }).filter(p => p.name);
}

/* ---------- picking ---------- */
export const here = l => l.people.filter(p => !p.away);
const least = l => l.reduce((n, p) => Math.min(n, p.turns), Infinity);
/** Who can be picked next. fair: only who still waits in this round, and not the last one again. */
export function eligible(l, fair) { const all = here(l); if (!fair) return all; const m = least(all), pool = all.filter(p => p.turns === m), rest = pool.filter(p => p.id !== l.last.at(-1)); return rest.length ? rest : pool; }
/** Picks k people. fair: nobody twice before everybody had a turn, and not the same one twice in a row. Returns them; `take` writes it down. */
export function pick(l, k, fair, any = below) {
  const all = here(l), out = []; k = Math.min(k, all.length); while (out.length < k) { let pool = all.filter(p => !out.includes(p)); if (fair) { const m = least(pool); pool = pool.filter(p => p.turns === m); const rest = pool.filter(p => p.id !== l.last.at(-1)); if (rest.length) pool = rest; } out.push(pool[any(pool.length)]); } return out;
}
/** Writes down who was picked. Changes the list. */
export function take(l, picked) { for (const p of picked) { const q = l.people.find(x => x.id === p.id); if (q) q.turns++; l.last.push(p.id); } l.last = l.last.slice(-200); }
/** How many still wait for their turn in this round. */
export function waiting(l) { const all = here(l), m = least(all); return all.filter(p => p.turns === m).length; }
/** Somebody comes back or is new: they join the round that is going on, instead of being picked again and again. */
export function rejoin(l, p) { const m = least(here(l).filter(x => x !== p)); if (m !== Infinity) p.turns = Math.max(p.turns, m); p.away = false; }

/* ---------- groups ---------- */
/** How large the groups are: by number of groups, or by people in each. They differ by one at most, and nobody is left alone. */
export function sizes(n, how, k) { const near = Math.round(n / Math.max(1, k)), g = Math.max(1, Math.min(n, how !== 'size' ? k : k > 1 && Math.floor(n / Math.max(1, near)) < 2 ? Math.floor(n / k) : near)); return Array.from({ length: g }, (_, i) => Math.floor(n / g) + (i < n % g ? 1 : 0)); }
/** Balanced groups by chance and many small swaps. by: { kind, level, fresh } switch on what to balance; past: earlier groups as lists of ids. Returns { groups: [[person]], broken: rules not kept, again: pairs that were together before }. */
export function makeGroups(people, want, { by = {}, rules = [], past = [], ms = 350, any = below } = {}) {
  const n = people.length, at = new Map(people.map((p, i) => [p.id, i])), kinds = [...new Set(people.map(p => p.kind.toLowerCase()))], kind = people.map(p => kinds.indexOf(p.kind.toLowerCase())), rated = people.filter(p => p.level), avg = rated.length ? rated.reduce((s, p) => s + p.level, 0) / rated.length : 0, level = people.map(p => (p.level || avg) - avg), met = by.fresh ? new Uint8Array(n * n) : null, near = Array.from({ length: n }, () => []);
  if (met) for (const g of past) { const l = g.map(x => at.get(x)).filter(x => x !== undefined); for (const a of l) for (const b of l) if (a !== b && met[a * n + b] < 250) met[a * n + b]++; } for (const r of rules) { const a = at.get(r.a), b = at.get(r.b); if (a === undefined || b === undefined) continue; near[a].push([b, r.far]); near[b].push([a, r.far]); }
  const share = kinds.map((_, k) => kind.filter(x => x === k).length / n), spread = Math.max(0.5, Math.sqrt(level.reduce((s, v) => s + v * v, 0) / n)); let where = [];
  const cost = (g, no) => { let c = 0; if (by.kind && kinds.length > 1) { const count = new Array(kinds.length).fill(0); for (const i of g) count[kind[i]]++; count.forEach((v, k) => { c += (v - share[k] * g.length) ** 2 * 4; }); } if (by.level) { let s = 0; for (const i of g) s += level[i]; c += (s / spread) ** 2 * 2; } for (const i of g) for (const [j, far] of near[i]) if ((where[j] === no) === far) c += 500; if (met) for (let x = 0; x < g.length; x++) for (let y = x + 1; y < g.length; y++) c += met[g[x] * n + g[y]] * 1.5; return c; };
  let best = null; const simple = !by.kind && !by.level && !by.fresh && !near.some(x => x.length), end = Date.now() + ms, tries = simple ? 1 : 4;
  for (let round = 0; round < tries; round++) {
    const order = shuffle(people.map((_, i) => i), any), much = shuffle(want, any), groups = []; let k = 0; where = new Array(n); much.forEach((s, no) => { const g = order.slice(k, k + s); k += s; for (const i of g) where[i] = no; groups.push(g); }); if (simple) { best = { groups, sum: 0 }; break; } const costs = groups.map(cost), stop = Date.now() + (end - Date.now()) / (tries - round); let idle = 0;
    while (groups.length > 1 && idle < n * n * 2 + 200) { if ((idle & 63) === 0 && Date.now() > stop) break; const a = any(groups.length), b = (a + 1 + any(groups.length - 1)) % groups.length, x = any(groups[a].length), y = any(groups[b].length), p = groups[a][x], q = groups[b][y]; groups[a][x] = q; groups[b][y] = p; where[p] = b; where[q] = a; const ca = cost(groups[a], a), cb = cost(groups[b], b); if (ca + cb < costs[a] + costs[b] - 1e-9) { costs[a] = ca; costs[b] = cb; idle = 0; } else { groups[a][x] = p; groups[b][y] = q; where[p] = a; where[q] = b; idle++; } }
    const sum = costs.reduce((s, v) => s + v, 0); if (!best || sum < best.sum) best = { groups: groups.map(g => [...g]), sum }; if (sum < 1e-9) break;
  }
  const groups = best.groups.map(g => shuffle(g, any).map(i => people[i])); return { groups, ...checkGroups(groups.map(g => g.map(p => p.id)), rules, past) };
}
/** What is not as wished: rules that are not kept, and how many pairs were together before. */
export function checkGroups(groups, rules, past = []) { const no = new Map(groups.flatMap((g, i) => g.map(x => [x, i]))), pairs = new Set(); for (const g of past) for (const a of g) for (const b of g) if (a < b) pairs.add(a + '|' + b); let again = 0; for (const g of groups) for (const a of g) for (const b of g) if (a < b && pairs.has(a + '|' + b)) again++; return { broken: rules.filter(r => no.has(r.a) && no.has(r.b) && (no.get(r.a) === no.get(r.b)) === r.far), again }; }

/* ---------- prize draws ---------- */
/** "1 TV", "5 x T-shirt", "Mug (3)" or just "Bag", one on a line. */
export const readPrizes = text => text.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 200).map(s => { let m = /^(\d{1,4})(?:\s*[x×*]\s*|\s+)(.*\S)$/i.exec(s); if (m) return { what: m[2].slice(0, 100), n: Math.min(1000, Math.max(1, Number(m[1]))) }; m = /^(.*\S)\s*(?:\((\d{1,4})\)|[x×*]\s*(\d{1,4}))$/i.exec(s); return m ? { what: m[1].slice(0, 100), n: Math.min(1000, Math.max(1, Number(m[2] ?? m[3]))) } : { what: s.slice(0, 100), n: 1 }; });
/** Which prize comes next: its number, or -1 when all are given. The last prize on the list is drawn first when `up`. */
export function nextPrize(d, up = false) { const got = d.prizes.map((_, i) => d.wins.filter(w => w.p === i && !w.out).length), l = d.prizes.map((p, i) => [i, p.n - got[i]]).filter(x => x[1] > 0); return l.length ? (up ? l.at(-1) : l[0])[0] : -1; }
/** Draws one winner: { key, name } or null when nobody is left. Somebody with three tickets has three chances. Who was not there is out for this draw. */
export function drawOne(d, people, any = below) {
  const out = new Set(d.wins.filter(w => w.out || !d.often).map(w => w.key)); if (d.to >= d.from && d.to > 0) { const n = d.to - d.from + 1, used = [...out].map(Number).filter(x => x >= d.from && x <= d.to).sort((a, b) => a - b); if (used.length >= n) return null; let x = d.from + any(n - used.length); for (const u of used) if (u <= x) x++; return { key: String(x), name: '' }; }
  const pool = people.filter(p => !out.has(p.id)), sum = pool.reduce((s, p) => s + p.n, 0); if (!sum) return null; let x = any(sum); for (const p of pool) { x -= p.n; if (x < 0) return { key: p.id, name: p.name }; } return null;
}

/* ---------- scores ---------- */
/** Totals and places: [{ id, name, sum, place }], best first. Equal scores share a place. */
export function ranking(s) { const m = new Map(s.sides.map(x => [x.id, 0])); for (const [k, v] of s.log) m.set(k, m.get(k) + v); const l = s.sides.map(x => ({ ...x, sum: Math.round(m.get(x.id) * 1000) / 1000 })).sort((a, b) => (s.low ? a.sum - b.sum : b.sum - a.sum)); l.forEach((x, i) => { x.place = i && l[i - 1].sum === x.sum ? l[i - 1].place : i + 1; }); return l; }
/** Who has reached the goal. */
export const reached = s => (s.goal ? ranking(s).filter(x => x.sum >= s.goal) : []);

/* ---------- time ---------- */
/** "5", "5:30", "1:00:00" or "90s" in seconds; null when it can't be read. */
export function readTime(s) { s = s.trim().toLowerCase().replace(',', '.'); let m = /^(\d+(?:\.\d+)?)\s*(s|sec|m|min|h)?$/.exec(s); if (m) { const n = Math.round(Number(m[1]) * ({ s: 1, sec: 1, h: 3600 }[m[2]] ?? 60)); return n > 0 && n <= 359999 ? n : null; } m = /^(?:(\d{1,2}):)?(\d{1,3}):(\d{2})$/.exec(s); if (!m || Number(m[3]) > 59) return null; const n = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]); return n > 0 && n <= 359999 ? n : null; }
export const showTime = n => { const h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = String(n % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
