// The family book: people in the order of the generations, each with a number, as blocks for PDF and Word.
import { years, when, byName } from './logic.js';
/** From somebody down: first the person, then children, grandchildren …, partners with the one they belong to; then everybody else. */
export function order(f, id) {
  const no = new Map(), gens = [], add = (l, p) => { if (!no.has(p.id)) { no.set(p.id, no.size + 1); l.push(p); } }; let now = [f.people.get(id)].filter(Boolean);
  while (now.length) { const l = [], next = []; for (const p of now) { if (no.has(p.id)) continue; add(l, p); for (const c of f.couplesOf(p.id)) { const q = f.partner(c, p.id); if (q) add(l, q); next.push(...f.kids(c)); } } if (l.length) gens.push(l); now = next.filter(p => !no.has(p.id)); }
  const rest = [...f.people.values()].filter(p => !no.has(p.id)).sort((a, b) => (when(a.born) ?? 9999) - (when(b.born) ?? 9999) || byName(a.name, b.name)); for (const p of rest) no.set(p.id, no.size + 1); return { no, gens, rest };
}
/** o: { t, title, note, living(person): name only, pics: Map id → { canvas, img, w, h }, only: leave out people who don't belong to the first one, today, index } */
export function blocks(f, id, o) {
  const { t } = o, { no, gens, rest } = order(f, id), out = [], p = (...c) => out.push({ t: 'p', c: c.filter(Boolean).map(x => (typeof x === 'string' ? { text: x } : x)) }), ref = q => `${q.name}${no.has(q.id) && !(o.only && rest.includes(q)) ? ` (${no.get(q.id)})` : ''}`, fact = (key, s) => s && p({ text: t(key) + ': ', b: true }, s), join = l => l.join(', '), at = (d, place) => join([d, place].filter(Boolean));
  out.push({ t: 'h', level: 1, c: [{ text: o.title }] }); if (o.note) for (const s of o.note.split(/\n+/)) if (s.trim()) p(s.trim());
  const one = q => {
    const hide = o.living(q), y = hide ? '' : years(q); out.push({ t: 'h', level: 3, c: [{ text: `${no.get(q.id)}. ${q.name}${y ? ` (${y})` : ''}` }] }); if (!hide) { fact('other', q.other); fact('born', at(q.born, q.bornAt)); if (q.dead) fact('died', at(q.died, q.diedAt)); }
    const ps = f.parents(q.id); if (ps.length) fact('parentsAre', ps.map(ref).join(t('and'))); for (const c of f.couplesOf(q.id)) { const w = f.partner(c, q.id), kids = f.kids(c); if (w) fact('partner', join([ref(w), hide || o.living(w) ? '' : at(c.day, c.place), c.end ? t('e_' + c.end) : ''].filter(Boolean))); if (kids.length) fact('children', join(kids.map(ref))); }
    if (!hide) { fact('job', q.job); fact('home', q.home); for (const s of q.story.split(/\n+/)) if (s.trim()) p(s.trim()); const l = q.pics.map(i => o.pics?.get(i)).filter(Boolean); if (l.length) out.push({ t: 'pics', list: l }); }
  };
  gens.forEach((l, i) => { out.push({ t: 'h', level: 2, c: [{ text: t('generation', { n: i + 1 }) }] }); l.forEach(one); }); if (rest.length && !o.only) { out.push({ t: 'h', level: 2, c: [{ text: t('others') }] }); rest.forEach(one); }
  if (o.index) { const l = [...gens.flat(), ...(o.only ? [] : rest)].sort((a, b) => byName(a.name.split(' ').at(-1), b.name.split(' ').at(-1)) || byName(a.name, b.name)), rows = [], cell = q => [{ text: q ? `${q.name}${o.living(q) || !years(q) ? '' : `, ${years(q)}`} · ${no.get(q.id)}` : '' }], half = Math.ceil(l.length / 2); for (let i = 0; i < half; i++) rows.push([cell(l[i]), cell(l[i + half])]); out.push({ t: 'h', level: 2, c: [{ text: t('index') }], next: true }, { t: 'table', rows, bare: true }); } return out;
}
