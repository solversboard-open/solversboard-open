// A family as people and couples. A couple has up to two partners and any number of children; a person can belong to several couples. No browser features, so it can be tested in Node.
export const MOST = 10000;
export const WAYS = ['down', 'up', 'around'];
export const SIZES = ['small', 'normal', 'photo'];
export const TONES = ['none', 'level', 'branch'];
const str = (v, n) => String(v ?? '').slice(0, n), line = (v, n) => str(v, n).replace(/\s+/g, ' ').trim(), ids = (v, n) => [...new Set((Array.isArray(v) ? v : []).slice(0, n).map(x => str(x, 60)).filter(Boolean))];
const gens = (v, or) => (Number.isInteger(+v) && +v > 0 && +v < 13 ? +v : or);
export const ENDS = ['', 'divorced', 'apart', 'widowed'];
export const KIDS = ['', 'adopted', 'step'];
/** Makes any record whole, whatever a file says. */
export function clean(r) {
  if (!r?.id || typeof r.id !== 'string') return null; const o = { id: r.id, type: r.type, changed: Number(r.changed) || 0 };
  if (r.type === 'me') return { ...o, paper: r.paper === 'letter' ? 'letter' : 'a4', saved: Number(r.saved) || 0, cur: str(r.cur, 60) };
  if (r.type === 'tree') return { ...o, name: line(r.name, 120), note: str(r.note, 4000), root: str(r.root, 60), made: Number(r.made) || 0, look: { way: WAYS.includes(r.look?.way) ? r.look.way : 'down', up: gens(r.look?.up, 4), down: gens(r.look?.down, 6), size: SIZES.includes(r.look?.size) ? r.look.size : 'normal', tone: TONES.includes(r.look?.tone) ? r.look.tone : 'level', partners: r.look?.partners !== false, sideways: Boolean(r.look?.sideways), places: Boolean(r.look?.places) } };
  if (r.type === 'person') return { ...o, tree: str(r.tree, 60), name: line(r.name, 120), other: line(r.other, 120), sex: ['m', 'f'].includes(r.sex) ? r.sex : '', born: line(r.born, 40), bornAt: line(r.bornAt, 120), died: line(r.died, 40), diedAt: line(r.diedAt, 120), dead: Boolean(r.dead || line(r.died, 40)), job: line(r.job, 160), home: line(r.home, 160), story: str(r.story, 20000), pics: ids(r.pics, 6) };
  if (r.type === 'couple') { const seen = new Set(); return { ...o, tree: str(r.tree, 60), partners: ids(r.partners, 2), kids: (Array.isArray(r.kids) ? r.kids : []).slice(0, 60).map(k => ({ id: str(k?.id ?? k, 60), kind: KIDS.includes(k?.kind) ? k.kind : '' })).filter(k => k.id && !seen.has(k.id) && seen.add(k.id)), day: line(r.day, 40), place: line(r.place, 120), end: ENDS.includes(r.end) ? r.end : '', made: Number(r.made) || 0 }; }
  return null;
}
export const plain = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
/* ---------- days as families know them: "12 May 1990", "about 1920", "before 1950", "1920–1925" ---------- */
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export function yearOf(s) { const m = /(?:^|\D)(\d{4})(?!\d)/.exec(s ?? ''); return m && +m[1] > 0 ? +m[1] : null; }
/** A number to put days in order; only for the order. */
export function when(s) { const y = yearOf(s); if (y === null) return null; const w = s.toLowerCase(), iso = /(\d{4})-(\d\d)(?:-(\d\d))?/.exec(w); if (iso && +iso[2] < 13) return y + (+iso[2] - 1) / 12 + (+(iso[3] ?? 0)) / 400; const m = MONTHS.findIndex(k => new RegExp(`\\b${k}`).test(w)), d = /(?:^|\s)(\d{1,2})(?:st|nd|rd|th)?\.?\s+[a-z]/.exec(w); if (m >= 0) return y + m / 12 + (d ? +d[1] / 400 : 0); const n = /(\d{1,2})[/.](\d{1,2})[/.]\d{4}/.exec(w); return n && +n[2] < 13 ? y + (+n[2] - 1) / 12 + +n[1] / 400 : y; }
/** The year only, with "about" and the like as a small sign. */
export function short(s) { const y = yearOf(s); if (y === null) return s ? '?' : ''; const w = s.toLowerCase(); return (/^(about|around|circa|c\.|ca|abt|est|~)/.test(w) ? '~' : /^(before|bef|<)/.test(w) ? '<' : /^(after|aft|>)/.test(w) ? '>' : '') + y; }
export const years = p => { const a = short(p.born), b = short(p.died); return !a && !p.dead ? '' : p.dead ? `${a || '?'} – ${b || '†'}` : a; };
export const alive = (p, year) => { if (p.dead) return false; const y = yearOf(p.born); return y === null || year - y < 111; };

/** Everything ready to look up. */
export function family(people, couples) {
  const P = new Map(people.map(p => [p.id, p])), C = couples.map(c => ({ ...c, partners: c.partners.filter(x => P.has(x)), kids: c.kids.filter(k => P.has(k.id)) })), from = new Map(), of = new Map(); for (const c of C) { for (const x of c.partners) of.set(x, [...(of.get(x) ?? []), c]); for (const k of c.kids) if (!from.has(k.id)) from.set(k.id, c); }
  const order = c => when(c.day) ?? Math.min(...c.kids.map(k => when(P.get(k.id).born) ?? Infinity)); for (const l of of.values()) l.sort((a, b) => (order(a) === order(b) ? a.made - b.made : order(a) - order(b)));
  const kids = c => { const l = c.kids.map(k => P.get(k.id)); return l.every(p => when(p.born) !== null) ? l.map((p, i) => [p, i]).sort((a, b) => when(a[0].born) - when(b[0].born) || a[1] - b[1]).map(x => x[0]) : l; };
  const couplesOf = id => of.get(id) ?? [], home = id => from.get(id) ?? null, parents = id => { const c = home(id); if (!c) return []; const l = c.partners.map(x => P.get(x)); return l.length === 2 && l[0].sex === 'f' && l[1].sex !== 'f' ? [l[1], l[0]] : l; }, partner = (c, id) => P.get(c.partners.find(x => x !== id)) ?? null;
  const all = (id, step) => { const out = new Set(), q = [id]; while (q.length) for (const p of step(q.pop())) if (!out.has(p.id) && p.id !== id) { out.add(p.id); q.push(p.id); } return out; };
  return { people: P, couples: C, couplesOf, home, parents, partner, kids, kidsOf: id => couplesOf(id).flatMap(kids), above: id => all(id, parents), below: id => all(id, x => couplesOf(x).flatMap(kids)), brothers: id => { const c = home(id); return c ? kids(c).filter(p => p.id !== id) : []; } };
}
export const find = (people, text) => { const w = plain(text).split(/\s+/).filter(Boolean); return people.filter(p => { const s = plain([p.name, p.other, p.born, p.bornAt, p.died, p.diedAt, p.home, p.job].join(' ')); return w.every(x => s.includes(x)); }).sort((a, b) => byName(a.name, b.name) || (when(a.born) ?? 9999) - (when(b.born) ?? 9999)); };

/* ---------- putting people together. Each gives the changed couples, or a word for what is wrong. ---------- */
const bare = c => ({ ...c, kids: c.kids.map(k => ({ ...k })), partners: [...c.partners] }), fresh = (tree, id, more) => clean({ id, type: 'couple', tree, made: Date.now(), ...more });
export function addParent(f, tree, child, parent, newId) { if (child === parent) return 'self'; if (f.below(child).has(parent)) return 'circle'; const c = f.home(child); if (!c) return [fresh(tree, newId(), { partners: [parent], kids: [{ id: child }] })]; if (c.partners.includes(parent)) return 'already'; if (c.partners.length > 1) return 'twoParents'; if (c.kids.some(k => k.id === parent || f.below(k.id).has(parent))) return 'circle'; const both = f.couplesOf(parent).find(x => !x.kids.length && x.partners.length === 2 && x.partners.includes(c.partners[0])); if (both) return [{ ...bare(both), kids: bare(c).kids }, { ...bare(c), partners: [], kids: [] }]; return [{ ...bare(c), partners: [...c.partners, parent] }]; }
/** couple: the id of a couple that has only one partner so far, or '' for a new one. */
export function addPartner(f, tree, a, b, couple, newId) { if (a === b) return 'self'; if (f.couplesOf(a).some(c => c.partners.includes(b))) return 'already'; if (f.above(a).has(b) || f.below(a).has(b)) return 'circle'; const c = f.couplesOf(a).find(x => x.id === couple); if (!c) return [fresh(tree, newId(), { partners: [a, b] })]; if (c.partners.length > 1) return 'already'; if (c.kids.some(k => k.id === b || f.below(k.id).has(b))) return 'circle'; return [{ ...bare(c), partners: [...c.partners, b] }]; }
export function addChild(f, tree, parent, child, couple, newId, kind = '') { if (child === parent) return 'self'; if (f.home(child)) return 'hasParents'; const c = f.couplesOf(parent).find(x => x.id === couple); for (const p of c?.partners ?? [parent]) if (p === child || f.above(p).has(child)) return 'circle'; return [c ? { ...bare(c), kids: [...c.kids, { id: child, kind }] } : fresh(tree, newId(), { partners: [parent], kids: [{ id: child, kind }] })]; }
export function addBrother(f, tree, one, other, newId) { if (one === other) return 'self'; if (f.home(other)) return 'hasParents'; const c = f.home(one); if (!c) return f.below(one).has(other) || f.above(one).has(other) ? 'circle' : [fresh(tree, newId(), { partners: [], kids: [{ id: one }, { id: other }] })]; if (c.partners.some(p => p === other || f.above(p).has(other))) return 'circle'; return [{ ...bare(c), kids: [...c.kids, { id: other, kind: '' }] }]; }
/** A couple that holds nobody together any more can go. */
export const empty = c => c.partners.length + c.kids.length < 2;
/** What changes when somebody is deleted: { put, drop }. */
export function without(f, id) { const put = [], drop = [id]; for (const c of f.couples) { if (!c.partners.includes(id) && !c.kids.some(k => k.id === id)) continue; const q = { ...bare(c), partners: c.partners.filter(x => x !== id), kids: c.kids.filter(k => k.id !== id) }; if (empty(q)) drop.push(c.id); else put.push(q); } return { put, drop }; }

/** The child has no longer this parent; the other parent stays. */
export function noParent(f, child, parent, newId) { const c = f.home(child), k = c.kids.find(x => x.id === child), other = c.partners.filter(x => x !== parent), old = { ...bare(c), kids: c.kids.filter(x => x.id !== child) }, out = { put: [], drop: [] }; if (empty(old)) out.drop.push(c.id); else out.put.push(old); if (other.length) out.put.push(fresh(c.tree, newId(), { partners: other, kids: [k] })); return out; }
/** Two are no longer a couple; the children stay with `stays`. */
export function noPartner(f, couple, stays) { const c = f.couples.find(x => x.id === couple), q = { ...bare(c), partners: [stays], day: '', place: '', end: '' }; return empty(q) ? { put: [], drop: [couple] } : { put: [q], drop: [] }; }
/** The person to begin a drawing with: somebody at the top with the most descendants. */
export function topOf(f) { let best = '', most = -1; for (const p of f.people.values()) { if (f.parents(p.id).length) continue; const n = f.below(p.id).size + (p.sex === 'm' ? 0.5 : 0); if (n > most) { most = n; best = p.id; } } return best || [...f.people.keys()][0] || ''; }

/** What can hardly be right: [{ id, k, … }]. */
export function odd(f, year) {
  const out = []; for (const p of f.people.values()) { const b = when(p.born), d = when(p.died); if (b !== null && d !== null && d < Math.floor(b)) out.push({ id: p.id, k: 'diedFirst' }); if (b !== null && ((d !== null && d - b > 120) || (!p.dead && year - b > 115))) out.push({ id: p.id, k: 'tooOld' }); if ((b !== null && b >= year + 1) || (d !== null && d >= year + 1)) out.push({ id: p.id, k: 'future' }); }
  for (const c of f.couples) for (const k of c.kids) { const kid = f.people.get(k.id), b = yearOf(kid.born); if (b === null) continue; for (const id of c.partners) { const p = f.people.get(id), pb = yearOf(p.born), pd = yearOf(p.died); if (pb !== null && !k.kind && b - pb < 12) out.push({ id: kid.id, k: 'youngParent', name: p.name }); if (pb !== null && p.sex === 'f' && !k.kind && b - pb > 60) out.push({ id: kid.id, k: 'oldParent', name: p.name }); if (pd !== null && !k.kind && b > pd + (p.sex === 'f' ? 0 : 1)) out.push({ id: kid.id, k: 'afterDeath', name: p.name }); } } return out;
}

/* ---------- how two people are related ---------- */
function ups(f, id) { const far = new Map([[id, 0]]), via = new Map(), q = [id]; for (let i = 0; i < q.length; i++) for (const p of f.parents(q[i])) if (!far.has(p.id)) { far.set(p.id, far.get(q[i]) + 1); via.set(p.id, q[i]); q.push(p.id); } return { far, via }; }
/** b as seen from a, by blood: { k, n, times, half, sex } or null. n: greats or the degree of cousins, times: generations between them. */
export function blood(f, a, b) {
  const A = ups(f, a), B = ups(f, b); let best = null; for (const [id, x] of A.far) { const y = B.far.get(id); if (y === undefined) continue; if (!best || x + y < best.x + best.y) best = { x, y, tops: [id] }; else if (x === best.x && y === best.y) best.tops.push(id); } if (!best) return null; const { x, y } = best, sex = f.people.get(b).sex, half = x > 0 && y > 0 && best.tops.length === 1 && f.parents([...chain(A.via, best.tops[0])].at(-2) ?? a).length === 2 && f.parents([...chain(B.via, best.tops[0])].at(-2) ?? b).length === 2, o = { sex, half, n: 0, times: 0, x, y };
  if (!x && !y) return { ...o, k: 'self' }; if (!y) return { ...o, k: x === 1 ? 'parent' : 'grandparent', n: Math.max(0, x - 2) }; if (!x) return { ...o, k: y === 1 ? 'child' : 'grandchild', n: Math.max(0, y - 2) }; if (x === 1 && y === 1) return { ...o, k: 'sibling' }; if (y === 1) return { ...o, k: 'uncle', n: x - 2 }; if (x === 1) return { ...o, k: 'nephew', n: y - 2 }; return { ...o, k: 'cousin', n: Math.min(x, y) - 1, times: Math.abs(x - y) };
}
/** From the person up to an ancestor. */
function chain(via, top) { const l = [top]; while (via.has(l[0])) l.unshift(via.get(l[0])); return l; }
/** { blood } or { of: 'their', mid, rel } (b is the partner of mid, who is rel to a) or { of: 'mine', mid, rel } (b is rel to a's partner mid), and the shortest way through the tree. */
export function related(f, a, b) {
  const way = path(f, a, b); if (a === b) return { blood: { k: 'self' }, way }; if (f.couplesOf(a).some(c => c.partners.includes(b))) return { partner: true, sex: f.people.get(b).sex, end: f.couplesOf(a).find(c => c.partners.includes(b)).end, way, both: blood(f, a, b) }; const r = blood(f, a, b); if (r) return { blood: r, way }; let best = null; const far = q => q.x + q.y;
  for (const c of f.couplesOf(b)) { const m = f.partner(c, b), q = m && blood(f, a, m.id); if (q && (!best || far(q) < far(best.rel))) best = { of: 'their', mid: m.id, rel: q, sex: f.people.get(b).sex }; } for (const c of f.couplesOf(a)) { const m = f.partner(c, a), q = m && blood(f, m.id, b); if (q && (!best || far(q) < far(best.rel))) best = { of: 'mine', mid: m.id, rel: q, sex: m.sex }; } return { ...(best ?? {}), way };
}
/** The shortest way: [{ id, step: parent, child or partner }], the first without a step. */
export function path(f, a, b) { const from = new Map([[a, null]]), q = [a]; for (let i = 0; i < q.length && !from.has(b); i++) { const id = q[i], go = (l, step) => { for (const p of l) if (p && !from.has(p.id)) { from.set(p.id, { id, step }); q.push(p.id); } }; go(f.parents(id), 'parent'); go(f.couplesOf(id).map(c => f.partner(c, id)), 'partner'); go(f.kidsOf(id), 'child'); } if (!from.has(b)) return []; const out = []; for (let id = b; id; id = from.get(id)?.id) out.unshift({ id, step: from.get(id)?.step ?? '' }); return out; }
/** Generations below and above somebody, and numbers for the first page. */
export function sums(f, year) { const l = [...f.people.values()], deep = new Map(), g = id => { if (deep.has(id)) return deep.get(id); deep.set(id, 1); const n = 1 + Math.max(0, ...f.parents(id).map(p => g(p.id))); deep.set(id, n); return n; }, lives = l.map(p => [when(p.born), when(p.died), p]).filter(x => x[0] !== null && x[1] !== null).map(([a, b, p]) => [Math.floor(b - a), p]).filter(x => x[0] >= 0 && x[0] < 121).sort((a, b) => b[0] - a[0]), born = l.map(p => yearOf(p.born)).filter(y => y !== null); return { people: l.length, alive: l.filter(p => alive(p, year)).length, couples: f.couples.filter(c => c.partners.length === 2).length, generations: Math.max(0, ...l.map(p => g(p.id))), first: born.length ? Math.min(...born) : null, oldest: lives[0] ?? null }; }
