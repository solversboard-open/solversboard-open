// A match is its game, rules, players and the list of what happened. The state is played again from this list.
import { chess } from './chess.js';
import { draughts, DRAUGHTS } from './draughts.js';
import { ayo, AYO } from './ayo.js';
import { four } from './four.js';
import { ludo, snakes } from './dice.js';
import { think } from './search.js';

export const KINDS = ['ludo', 'ayo', 'draughts', 'chess', 'four', 'snakes'];
export const RULES = Object.keys(DRAUGHTS);
/** Games with dice: no taking back, up to four players. */
export const lucky = kind => kind === 'ludo' || kind === 'snakes';
const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), whole = (v, a, b, or) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.round(Number(v)))) : or), one = (v, l) => (l.includes(v) ? v : l[0]);
export function rulesOf(kind, o = {}) { return kind === 'draughts' ? { rules: one(o.rules, RULES) } : kind === 'ayo' ? { kind: one(o.kind, AYO) } : kind === 'ludo' ? { two: o.two === true, again: o.again !== false, safe: o.safe !== false, six: o.six !== false, pieces: Number(o.pieces) === 2 ? 2 : 4 } : kind === 'snakes' ? { seed: whole(o.seed, 1, 999999, 1), exact: o.exact !== false } : {}; }
const player = p => ({ name: str(p?.name, 30), who: [0, 1, 2].includes(p?.who) ? p.who : 'me' }), players = (kind, l) => { const q = (Array.isArray(l) ? l : []).slice(0, lucky(kind) ? 4 : 2).map(player); while (q.length < 2) q.push(player()); return q; };
export function clean(r) {
  if (!r || typeof r !== 'object') return null; if (r.type === 'me' || r.id === 'me') return { id: 'me', type: 'me', sound: r.sound !== false, show: r.show !== false, turn: r.turn === true, auto: r.auto !== false, last: Object.fromEntries(KINDS.filter(k => r.last?.[k]).map(k => [k, { players: players(k, r.last[k].players), o: rulesOf(k, r.last[k].o), min: whole(r.last[k].min, 0, 180, 0) }])) };
  if (typeof r.id !== 'string' || !r.id || !KINDS.includes(r.kind)) return null; const base = { id: r.id.slice(0, 60), kind: r.kind, players: players(r.kind, r.players), at: whole(r.at, 0, 9e15, 0) }, win = whole(r.win ?? r.over?.win, -1, 3, -1), why = str(r.why ?? r.over?.why, 20);
  if (r.type === 'result') return { ...base, type: 'result', win: Math.min(win, base.players.length - 1), why, n: whole(r.n, 0, 99999, 0) };
  if (r.type === 'match') return { ...base, type: 'match', o: rulesOf(r.kind, r.o), log: (Array.isArray(r.log) ? r.log : []).filter(x => typeof x === 'string' && x.length < 200).slice(0, 6000), min: lucky(r.kind) ? 0 : whole(r.min, 0, 180, 0), used: [0, 1].map(i => whole(r.used?.[i], 0, 1e9, 0)), over: r.over ? { win: Math.min(win, base.players.length - 1), why } : null, counted: r.counted === true }; return null;
}
const game = { chess, draughts, ayo, four };
export const SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
export function begin(m) { return m.kind === 'chess' ? chess.start() : m.kind === 'draughts' ? draughts.start(DRAUGHTS[m.o.rules]) : m.kind === 'ayo' ? ayo.start(m.o) : m.kind === 'four' ? four.start() : m.kind === 'ludo' ? ludo.start(SEATS[m.players.length], m.o) : snakes.start(m.players.length, m.o); }
export const turnOf = (kind, s) => (lucky(kind) ? s.now : game[kind].turn(s));
export const endOf = (kind, s) => (kind === 'ludo' ? ludo : kind === 'snakes' ? snakes : game[kind]).end(s);
export const movesOf = (kind, s) => (kind === 'snakes' ? [] : kind === 'ludo' ? ludo.moves(s) : endOf(kind, s) ? [] : game[kind].moves(s));
/** One thing that happens: the id of a move, or r and the numbers thrown. Gives null when it isn't allowed. */
export function step(kind, s, e) {
  if (endOf(kind, s)) return null; const d = /^r([1-6]{1,2})$/.exec(e)?.[1]; if (kind === 'snakes') return d?.length === 1 ? snakes.roll(s, Number(d)) : null; if (kind === 'ludo') { if (d) return s.rolled || d.length !== (s.o.two ? 2 : 1) ? null : ludo.settle(ludo.roll(s, [...d].map(Number))); const m = ludo.moves(s).find(x => x.id === e); return m ? ludo.settle(ludo.play(s, m)) : null; } const m = game[kind].moves(s).find(x => x.id === e); return m ? game[kind].play(s, m) : null;
}
/** Plays the list again. What can't be right is left out, with everything after it. */
export function replay(m, n = m.log.length) { let s = begin(m), i = 0; for (; i < n; i++) { const q = step(m.kind, s, m.log[i]); if (!q) break; s = q; } return { s, log: m.log.slice(0, i) }; }
/** How many entries stay when a person takes back their last move: back to a turn of a person. */
export function backTo(m) { if (lucky(m.kind) || !m.log.length) return m.log.length; const people = m.players.some(p => p.who === 'me'); let n = m.log.length - 1; while (n > 0 && people && m.players[turnOf(m.kind, replay(m, n).s)].who !== 'me') n--; if (people && m.players[turnOf(m.kind, replay(m, n).s)].who !== 'me') return m.log.length; return n; }
/** What the computer does now (only where nothing is thrown). */
export function choose(kind, s, level, ms) { return kind === 'chess' ? chess.best(s, level, ms) : kind === 'ludo' ? ludo.best(s, level) : think(game[kind], s, level, ms); }
/** Seeds hole by hole while they are sown, for showing it slowly. */
export function sowing(b0, from, way) { const b = b0.slice(), out = []; let n = b[from], last = from; b[from] = 0; for (const k of way) { if (!n) { n = b[last]; b[last] = 0; } b[k]++; n--; last = k; out.push({ b: b.slice(), at: k }); } return out; }
/** Won, drawn and played by name. */
export function standing(results, kind) { const m = new Map(); for (const r of results) if (!kind || r.kind === kind) r.players.forEach((p, i) => { if (!p.name) return; const k = p.name.toLowerCase(), x = m.get(k) ?? { name: p.name, n: 0, won: 0, even: 0 }; x.n++; if (r.win === i) x.won++; else if (r.win < 0) x.even++; m.set(k, x); }); return [...m.values()].sort((a, b) => b.won - a.won || b.even - a.even || a.n - b.n || a.name.localeCompare(b.name)); }
/* where the fields of the ludo board are, on 15 x 15 squares */
const WAY = []; const line = (x, y, dx, dy, n) => { for (let i = 0; i < n; i++) WAY.push([x + dx * i, y + dy * i]); }; line(1, 6, 1, 0, 5); line(6, 5, 0, -1, 6); line(7, 0, 0, 0, 1); line(8, 0, 0, 1, 6); line(9, 6, 1, 0, 6); line(14, 7, 0, 0, 1); line(14, 8, -1, 0, 6); line(8, 9, 0, 1, 6); line(7, 14, 0, 0, 1); line(6, 14, 0, -1, 6); line(5, 8, -1, 0, 6); line(0, 7, 0, 0, 2); WAY[51] = [0, 6];
export const ludoWay = WAY;
export const HOMES = [[0, 0], [9, 0], [9, 9], [0, 9]];
export function ludoSpot(seat, at, i) { if (at < 0) return [HOMES[seat][0] + 1.5 + (i % 2) * 2, HOMES[seat][1] + 1.5 + (i >> 1) * 2]; if (at < 51) return WAY[(seat * 13 + at) % 52]; const k = at - 50; return [[k, 7], [7, k], [14 - k, 7], [7, 14 - k]][seat]; }
/** Field 1 is at the bottom left, the way goes to and fro. */
export const hundred = n => { const y = Math.floor((n - 1) / 10), x = (n - 1) % 10; return n < 1 ? [-1, 9] : [y % 2 ? 9 - x : x, 9 - y]; };
