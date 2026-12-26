// Words, turns, points and the spy. All chance goes through below, so nothing is favoured.
import { PACKS } from './packs.js';
/** The games and the kind of words they need. */
export const GAMES = { act: 'word', no: 'no', who: 'people', spy: 'place', rather: 'rather', talk: 'talk' };
export const KINDS = ['word', 'people', 'no', 'place', 'rather', 'talk'];
/** Games in which teams take turns against the clock. */
export const timed = g => g === 'act' || g === 'no' || g === 'who';
const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n), whole = (v, a, b, or) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.round(Number(v)))) : or), list = v => (Array.isArray(v) ? v : []), names = (l, n) => { const seen = new Set(); return list(l).map(x => str(x, 30)).filter(x => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, n); };
export const readNames = (s, n = 20) => names(String(s ?? '').split(/[\n,;]+/), n);
/** Cards from typed lines. { w } or { w, no: [...] } or { a, b }. */
export function readCards(kind, text) { const seen = new Set(), out = []; for (const raw of String(text ?? '').split('\n').slice(0, 3000)) { const s = str(raw.replace(/^\s*(?:[-*•]|\d{1,4}[.)])\s+/, ''), 300); if (!s) continue; let c = null; if (kind === 'rather') { const m = s.split(s.includes('|') ? /\s*\|\s*/ : /\s+or\s+/i).filter(Boolean); if (m.length === 2) c = { a: m[0].slice(0, 120), b: m[1].slice(0, 120) }; } else if (kind === 'no') { const i = s.search(/[:=|]/); if (i > 0) c = { w: s.slice(0, i).trim().slice(0, 60), no: names(s.slice(i + 1).split(/[,;]/), 8) }; if (c && (!c.w || !c.no.length)) c = null; } else c = { w: s.slice(0, kind === 'talk' ? 300 : 80) }; if (!c) continue; const k = keyOf(c); if (seen.has(k)) continue; seen.add(k); out.push(c); } return out; }
export const keyOf = c => (c.w ?? `${c.a}|${c.b}`).toLowerCase();
export function clean(r) {
  if (!r || typeof r !== 'object') return null; if (r.id === 'me') return { id: 'me', type: 'me', sound: r.sound !== false, teams: names(r.teams, 8), players: names(r.players, 20), secs: whole(r.secs, 10, 600, 60), rounds: whole(r.rounds, 1, 20, 3), spies: whole(r.spies, 1, 4, 1), mins: whole(r.mins, 1, 60, 6), hint: r.hint === true, packs: Object.fromEntries(Object.keys(GAMES).map(g => [g, list(r.packs?.[g]).filter(x => typeof x === 'string').slice(0, 100)])) };
  if (r.id === 'used') return { id: 'used', type: 'used', l: list(r.l).filter(x => typeof x === 'string').slice(-5000) }; if (typeof r.id !== 'string' || !r.id) return null;
  if (r.type === 'pack' && KINDS.includes(r.kind)) return { id: r.id.slice(0, 60), type: 'pack', kind: r.kind, name: str(r.name, 60) || '–', text: String(r.text ?? '').slice(0, 60000) };
  if (r.id !== 'game') return null; const l = names(r.names, 20), g = Object.keys(GAMES).includes(r.game) ? r.game : 'act', num = v => whole(v, 0, 1e6, 0);
  return { id: 'game', type: 'game', game: g, names: l, secs: whole(r.secs, 10, 3600, 60), rounds: whole(r.rounds, 1, 20, 3), spies: whole(r.spies, 1, 4, 1), hint: r.hint === true, packs: list(r.packs).filter(x => typeof x === 'string').slice(0, 100), log: list(r.log).slice(0, 400).map(x => (g === 'spy' ? { end: ['caught', 'free', 'guessed'].includes(x?.end) ? x.end : 'free', spies: list(x?.spies).map(num).filter(i => i < l.length), w: str(x?.w, 80) } : { who: num(x?.who), got: list(x?.got).map(w => str(w, 80)), miss: list(x?.miss).map(w => str(w, 80)), bad: list(x?.bad).map(w => str(w, 80)) })) };
}
export function below(n) { const a = new Uint32Array(1), top = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; }
export const mixed = (l, draw = below) => { const q = [...l]; for (let i = q.length - 1; i > 0; i--) { const j = draw(i + 1); [q[i], q[j]] = [q[j], q[i]]; } return q; };
export const allPacks = own => [...PACKS, ...own];
/** Cards of the chosen packs: those not seen yet come first, both parts mixed. */
export function deck(packs, ids, kind, used, draw = below) { const seen = new Set(used), one = new Map(); let l = packs.filter(p => p.kind === kind && ids.includes(p.id)); if (!l.length) l = packs.filter(p => p.kind === kind); for (const p of l) for (const c of readCards(kind, p.text)) if (!one.has(keyOf(c))) one.set(keyOf(c), c); const all = [...one.values()]; return [...mixed(all.filter(c => !seen.has(keyOf(c))), draw), ...mixed(all.filter(c => seen.has(keyOf(c))), draw)]; }
/** Words that were seen; when everything has been seen, the list of these words begins again. */
export function remember(used, cards) { const l = [...used], have = new Set(l); for (const c of cards) { const k = keyOf(c); if (have.has(k)) { l.splice(l.indexOf(k), 1); } l.push(k); have.add(k); } return l.slice(-5000); }
export const turnOf = g => g.log.length % g.names.length;
export const roundOf = g => Math.floor(g.log.length / g.names.length) + 1;
export const over = g => timed(g.game) && g.log.length >= g.names.length * g.rounds;
/** Points by name. Timed: one for each word, one less for a forbidden word. Spy: 1 for everybody else when the spy is caught, 2 for the spy who isn't, 3 for the spy who guesses the word. */
export function points(g) { const p = g.names.map(() => 0); for (const x of g.log) if (g.game === 'spy') p.forEach((_, i) => { if (x.end === 'caught') { if (!x.spies.includes(i)) p[i]++; } else if (x.spies.includes(i)) p[i] += x.end === 'guessed' ? 3 : 2; }); else p[x.who] += x.got.length - x.bad.length; return p; }
export function ranking(g) { const p = points(g), l = g.names.map((name, i) => ({ name, i, n: p[i] })).sort((a, b) => b.n - a.n || a.i - b.i); l.forEach((x, i) => { x.place = i && l[i - 1].n === x.n ? l[i - 1].place : i + 1; }); return l; }
/** Who gets which card. The spies are drawn at random, and so is who asks first. */
export function deal(n, spies, card, draw = below) { const l = mixed(Array.from({ length: n }, (_, i) => i), draw).slice(0, Math.min(spies, Math.floor((n - 1) / 2))); return { w: card.w, spies: l.sort((a, b) => a - b), first: draw(n) }; }
