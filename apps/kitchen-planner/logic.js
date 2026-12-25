// Recipes, meals, the shopping list and what is at home. Nothing here touches the page, so it can all be tested.
import { UNITS, WEIGHTS, AISLES, PLACES } from './food.js';
import { readNumber, over, decimals } from './money.js';
export const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'];
export const KINDS = ['main', 'side', 'soup', 'breakfast', 'baking', 'sweet', 'drink', 'other'];
export const SPOTS = ['fridge', 'freezer', 'cupboard'];
export const RECIPES = 1000;
export const MEALS = 5000;
const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : ''), whole = (v, lo, hi, other) => (Number.isInteger(v) && v >= lo && v <= hi ? v : other), day = v => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : ''), pick = (v, l, other) => (l.includes(v) ? v : other), list = v => (Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : []);
export const addDays = (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10);
export const daysTo = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);
export const monday = (s, first = 1) => addDays(s, -((new Date(Date.parse(s)).getUTCDay() - first + 7) % 7));

/* ---------- the saved kitchen ---------- */
export const fresh = more => ({ id: 'kitchen', changed: 0, people: 4, units: 'own', cup: 250, currency: 'USD', shopFrom: '', shopDays: 7, soon: 3, recipes: [], meals: [], home: [], extra: [], got: {}, prices: {}, aisles: {}, ...more });
export const newRecipe = (id, more) => ({ id, name: '', serves: 4, minutes: 0, kind: 'main', lines: '', steps: '', note: '', star: false, ...more });
const cleanRecipe = r => (typeof r.id === 'string' && r.id && typeof r.name === 'string' && r.name.trim() ? { id: r.id.slice(0, 40), name: r.name.trim().slice(0, 120), serves: whole(r.serves, 1, 999, 4), minutes: whole(r.minutes, 0, 9999, 0), kind: pick(r.kind, KINDS, 'main'), lines: text(r.lines, 6000), steps: text(r.steps, 12000), note: text(r.note, 2000), star: r.star === true } : null);
const size = q => (typeof q === 'number' && Number.isFinite(q) && q > 0 && q < 1e7 ? q : null), unit = u => (Object.hasOwn(UNITS, u) ? u : ''), cleanItem = h => (typeof h.id === 'string' && h.id && typeof h.name === 'string' && h.name.trim() ? { id: h.id.slice(0, 40), name: h.name.trim().slice(0, 80), q: size(h.q), u: unit(h.u) } : null);
const cleanHome = h => { const x = cleanItem(h); return x && { ...x, spot: pick(h.spot, SPOTS, 'cupboard'), date: day(h.date), kind: h.kind === 'use' ? 'use' : 'best', note: text(h.note, 200) }; };
const once = l => { const seen = new Set(); return l.filter(x => x && !seen.has(x.id) && seen.add(x.id)); }, map = (o, f) => { const out = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o).slice(0, 5000)) { const x = f(v); if (x !== null && k !== '__proto__') out[k.slice(0, 80)] = x; } return out; };
/** Makes a saved kitchen safe to use, or returns null. */
export function clean(d) {
  if (!d || typeof d !== 'object' || d.id !== 'kitchen') return null; const o = fresh(), recipes = once(list(d.recipes).map(cleanRecipe)).slice(0, RECIPES), known = new Set(recipes.map(r => r.id));
  return { ...o, changed: Number.isFinite(d.changed) ? d.changed : 0, people: whole(d.people, 1, 999, 4), units: pick(d.units, ['own', 'metric', 'us'], 'own'), cup: pick(d.cup, [240, 250], 250), currency: /^[A-Z]{3}$/.test(d.currency) ? d.currency : 'USD', shopFrom: day(d.shopFrom), shopDays: whole(d.shopDays, 1, 60, 7), soon: whole(d.soon, 0, 60, 3), recipes,
    meals: once(list(d.meals).map(m => (typeof m.id === 'string' && day(m.date) && (known.has(m.recipe) || text(m.text, 1)) ? { id: m.id.slice(0, 40), date: m.date, slot: pick(m.slot, SLOTS, 'dinner'), recipe: known.has(m.recipe) ? m.recipe : '', text: text(m.text, 120), people: whole(m.people, 1, 999, 4), note: text(m.note, 200), done: m.done === true, took: list(m.took).map(cleanHome).filter(Boolean) } : null))).slice(0, MEALS),
    home: once(list(d.home).map(cleanHome)).slice(0, 3000), extra: once(list(d.extra).map(cleanItem)).slice(0, 1000), got: map(d.got, v => (Array.isArray(v) ? v.filter(a => a && size(a.q) && typeof a.d === 'string').map(a => ({ d: a.d.slice(0, 12), q: a.q })) : null)), prices: map(d.prices, v => (v && Number.isSafeInteger(v.p) && v.p >= 0 && size(v.q) && typeof v.d === 'string' ? { p: v.p, q: v.q, d: v.d.slice(0, 12) } : null)), aisles: map(d.aisles, v => (AISLES.includes(v) ? v : null)) };
}
/** A backup ({ doc }) or recipes somebody shared ({ recipes }). */
export function readBackup(f) { if (f?.app !== 'kitchen-planner') return null; if (f.doc) { const doc = clean(f.doc); return doc && { doc }; } const recipes = once(list(f.recipes).map(cleanRecipe)).slice(0, RECIPES); return recipes.length ? { recipes } : null; }

/* ---------- reading "1 1/2 cups rice, washed" ---------- */
const FRACTIONS = { '½': 1 / 2, '¼': 1 / 4, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8, '⅕': 1 / 5, '⅖': 2 / 5, '⅗': 3 / 5, '⅘': 4 / 5, '⅙': 1 / 6, '⅚': 5 / 6 }, UNIT = new Map(Object.entries(UNITS).flatMap(([k, u]) => u.words.split(' ').map(w => [w, k])));
const NUMBER = String.raw`(?:\d+\s+\d+\s*[/⁄]\s*\d+|\d+\s*[/⁄]\s*\d+|\d+(?:[.,]\d+)*\s*[½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]?|[½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚])`;
/** "1 1/2", "1½", "0,5" as a number. */
export function readAmount(s) { s = String(s).trim(); let m = s.match(/^(?:(\d+)\s+)?(\d+)\s*[/⁄]\s*(\d+)$/); if (m) return +m[3] ? +(m[1] ?? 0) + m[2] / m[3] : null; m = s.match(/^([\d.,]*)\s*([½¼¾⅓⅔⅛⅜⅝⅞⅕⅖⅗⅘⅙⅚]?)$/); if (!m || !s) return null; let v = 0; if (m[1]) { const n = /^\d{1,3}(,\d{3})+$/.test(m[1]) ? m[1].replace(/,/g, '') : m[1].replace(',', '.'); v = Number(n); if (!Number.isFinite(v)) return null; } return v + (FRACTIONS[m[2]] ?? 0); }
const unitOf = w => (w === 'T' ? 'tbsp' : w === 't' ? 'tsp' : UNIT.get(w.toLowerCase().replace(/\.$/, '')));
const splitName = s => { s = s.trim().replace(/^(of|x)\s+/i, '').replace(/\s+/g, ' ').trim(); const loose = /[,;]?\s*\(?\b(to taste|as needed|optional|for frying|for serving|to serve|a little)\b\)?/i, m = s.match(loose); let note = ''; if (m) { note = m[1]; s = s.replace(m[0], ''); } const b = s.match(/\(([^)]*)\)/); if (b) { note = [b[1], note].filter(Boolean).join(', '); s = s.replace(b[0], ' '); } const i = s.search(/,|;| - | – /); if (i > 0) { note = [s.slice(i).replace(/^[\s,;–-]+/, ''), note].filter(Boolean).join(', '); s = s.slice(0, i); } return { name: s.replace(/\s+/g, ' ').trim(), note }; };
/** One line of a recipe or list: { q, to, u, name, note } or { head }. q is null when no amount is given. */
export function readLine(raw) {
  let s = String(raw).replace(/[\u00a0\u2000-\u200a]/g, ' ').replace(/^\s*(?:[-*•▢☐□·–]|\d+[.)](?=\s))\s*/, '').trim(); if (!s) return null; if (/^[^\d½¼¾⅓⅔]{1,80}:$/.test(s)) return { head: s.slice(0, -1).trim() };
  s = s.replace(/\bfl\.?\s*oz\b\.?/gi, 'floz'); const words = s.match(/^(an?|half an?|one|two|three|four|five|six)\s+(?=\S)/i); if (words) { const n = { a: 1, an: 1, 'half a': 0.5, 'half an': 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[words[1].toLowerCase()], rest = s.slice(words[0].length); if (/^(few|little|bit|some)\b/i.test(rest)) return { q: null, to: null, u: '', ...splitName(rest.replace(/^(few|little|bit|some)\s+/i, '')) }; s = `${n} ${rest}`; }
  const m = s.match(new RegExp(`^(?:about |approx\\.? |ca\\.? )?(${NUMBER})(?:\\s*(?:-|–|to|or)\\s*(${NUMBER}))?\\s*`, 'i')); let q = null, to = null, u = '', note = '';
  if (m) { q = readAmount(m[1]); to = m[2] ? readAmount(m[2]) : null; if (!(to > q)) to = null; s = s.slice(m[0].length); const pack = s.match(/^(?:[x×]\s*)?\(?(\d+(?:[.,]\d+)?)\s*-?\s*(kg|g|ml|cl|l|oz|lb)\.?\)?\s+([a-z]+)\b/i); if (pack && UNITS[unitOf(pack[3])] && !UNITS[unitOf(pack[3])].d) { u = unitOf(pack[3]); note = `${pack[1]} ${pack[2]}`; s = s.slice(pack[0].length); } else { const times = s.match(/^[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|oz|lb)\b/i); if (times) { q *= readAmount(times[1]); to = null; u = unitOf(times[2]); s = s.slice(times[0].length); } else { s = s.replace(/^[x×]\s+/, ''); const w = s.match(/^(?:heaped |level |large |small |big |good )?([a-z]+)\.?(?=[\s,]|$)/i), k = w && unitOf(w[1]); if (k && s.slice(w[0].length).trim()) { u = k; s = s.slice(w[0].length); } else if (k && UNITS[k].d) { u = k; s = s.slice(w[0].length); } } } }
  else { const e = s.match(new RegExp(`^(.*?[^\\d\\s:–-])[\\s:–x×-]+(${NUMBER})\\s*([a-z]+)?\\.?$`, 'i')); if (e && (!e[3] || unitOf(e[3]))) { q = readAmount(e[2]); u = e[3] ? unitOf(e[3]) : ''; s = e[1]; } }
  const x = splitName(s); if (!x.name) return null; return { q: q > 0 ? q : null, to, u, name: x.name.slice(0, 120), note: [note, x.note].filter(Boolean).join(', ') };
}
export const readLines = s => s.split(/\r?\n/).map(readLine).filter(Boolean);
/** "Rice, 2 kg" typed as an amount only: "2 kg", "3", "1/2 cup". */
export function readSize(s) { s = s.trim(); if (!s) return { q: null, u: '' }; const m = s.match(new RegExp(`^(${NUMBER})\\s*([a-z ]+)?\\.?$`, 'i')); if (!m) return null; const w = (m[2] ?? '').trim().replace(/^fl\s*oz$/i, 'floz'), q = readAmount(m[1]), u = w ? unitOf(w) : ''; return q > 0 && q < 1e7 && u !== undefined ? { q, u } : null; }
/** A whole recipe pasted as text. */
export function readRecipe(s) {
  const rows = s.replace(/\r\n?/g, '\n').split('\n').map(x => x.replace(/^#+\s*|\*\*/g, '').trim()), out = { name: '', serves: 0, minutes: 0, lines: [], steps: [] }; let part = '';
  for (const r of rows) {
    if (!r) continue; const bare = r.replace(/[:\s]+$/, ''); if (/^(ingredients?|you will need|what you need|shopping list)\b.{0,30}$/i.test(bare)) { part = 'lines'; const n = bare.match(/(?:serves|for)\s*(\d+)/i); if (n) out.serves = +n[1]; continue; } if (/^(method|directions?|instructions?|steps?|preparation|how to (make|cook|prepare).{0,40}|what to do)$/i.test(bare)) { part = 'steps'; continue; } if (/^(notes?|tips?|nutrition.*)$/i.test(bare)) { part = 'note'; continue; }
    const n = r.match(/^(?:serves|servings?|makes|yields?|portions?|for)\b\D{0,12}(\d{1,3})/i) ?? r.match(/^(\d{1,3})\s*(?:servings?|portions?|people)$/i); if (n && r.length < 60) { out.serves ||= +n[1]; if (!/(cook|prep|time)/i.test(r)) continue; }
    if (/^(prep|cook|total|time|ready)/i.test(r) && /\d/.test(r) && r.length < 80 && part !== 'steps') { const h = r.match(/(\d+)\s*(?:h|hr|hrs|hours?)\b/i), m = r.match(/(\d+)\s*(?:m|min|mins|minutes?)\b/i), v = (h ? h[1] * 60 : 0) + (m ? +m[1] : 0); if (/^total/i.test(r)) { out.total = v; } else out.minutes += v; if (v) continue; }
    if (!out.name) { out.name = r.slice(0, 120); continue; } const amount = new RegExp(`^(?:[-*•▢☐□]\\s*)?${NUMBER}(?![.)]\\s)`).test(r) && r.length < 90; if (part === 'note') { (out.note ??= []).push(r); continue; } if (part === 'lines' || (!part && (amount || (out.lines.length && !out.steps.length && r.length < 40 && !/[.!]$/.test(r))))) out.lines.push(r.replace(/^[-*•▢☐□·]\s*/, '')); else out.steps.push(r.replace(/^(?:step\s*)?\d+[.):]\s*|^[-*•]\s*/i, ''));
  }
  return { name: out.name, serves: whole(out.serves, 1, 999, 0), minutes: whole(out.total || out.minutes, 0, 9999, 0), lines: out.lines.join('\n').slice(0, 6000), steps: out.steps.filter(Boolean).join('\n').slice(0, 12000), note: (out.note ?? []).join('\n').slice(0, 2000) };
}

/* ---------- names and amounts ---------- */
const LOOKS = /^(fresh|freshly|large|small|medium|medium-sized|big|ripe|raw|chopped|sliced|diced|minced|grated|crushed|peeled|washed|finely|roughly|thinly|boneless|skinless|cold|warm|hot|softened|melted|beaten|good|quality|plain|of|a|an|the|some|extra|virgin|free-range|unsalted|salted|whole|cooked|uncooked|organic)$/, WHOLE = new Set(['molasses', 'couscous', 'hummus', 'asparagus', 'swiss', 'oats', 'matches', 'houmous', 'citrus', 'octopus', 'schnapps', 'grits', 'watercress', 'cress']);
const single = w => (WHOLE.has(w) || w.length < 4 ? w : /ies$/.test(w) && w.length > 4 ? w.slice(0, -3) + 'y' : /leaves$/.test(w) ? w.slice(0, -3) + 'f' : /loaves$/.test(w) ? 'loaf' : /(tomato|potato|mango|chilli|ch|sh|ss|x)es$/.test(w) ? w.slice(0, -2) : /[^su]s$/.test(w) ? w.slice(0, -1) : w);
/** The same thing under different spellings: "Large onions, chopped" and "onion" are both "onion". */
export function key(name) { const l = name.toLowerCase().normalize('NFC').replace(/\([^)]*\)/g, ' ').split(/[,;]/)[0].replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, ' ').split(/\s+/).filter(Boolean); let k = l.filter(w => !LOOKS.test(w)); if (!k.length) k = l; if (k.length) k[k.length - 1] = single(k.at(-1)); return k.join(' ').slice(0, 80); }
const ends = (k, w) => k === w || k.endsWith(' ' + w), weigh = k => WEIGHTS.filter(w => ends(k, w[0])).sort((a, b) => b[0].length - a[0].length)[0], cooked = name => /\bcooked\b/i.test(name);
const SPOT = Object.entries(PLACES).flatMap(([a, l]) => l.split(',').map(w => [w, a])).sort((a, b) => b[0].length - a[0].length);
export const aisleOf = (doc, k) => doc.aisles[k] ?? (SPOT.find(([w]) => ends(k, w)) ?? SPOT.find(([w]) => w.length > 3 && ` ${k} `.includes(` ${w} `)))?.[1] ?? 'other';
const factor = (u, cup) => (u === 'cup' ? cup : u === 'pint' ? (cup === 240 ? 473.176 : 568.261) : UNITS[u].k);
/** An amount as { d, q }: d is g, ml, n (pieces) or a unit such as tin. */
export const base = (q, u, cup = 250) => (!u ? { d: 'n', q } : UNITS[u].d ? { d: UNITS[u].d, q: q * factor(u, cup) } : { d: u, q });
/** Grams and millilitres of the same food become one of them, when its weight is known. */
export function same(a, k) { const w = weigh(k); if (!w || (a.d !== 'g' && a.d !== 'ml')) return a; const to = w[2] ? 'ml' : 'g'; return a.d === to ? a : { d: to, q: to === 'g' ? a.q * w[1] : a.q / w[1] }; }
const STEPS = [0, 1 / 8, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1], SIGNS = ['', '⅛', '¼', '⅓', '½', '⅔', '¾', ''];
const fraction = q => { if (q >= 10) return String(Math.round(q)); let w = Math.floor(q + 1e-9), i = STEPS.reduce((b, s, n) => (Math.abs(s - (q - w)) < Math.abs(STEPS[b] - (q - w)) - 1e-9 ? n : b), 0); if (i === 1 && w) i = q - w < 0.125 ? 0 : 2; if (i === 7) { w++; i = 0; } if (!w && !i) return '⅛'; return (w || '') + SIGNS[i]; }, plain = (q, digits) => String(+q.toFixed(digits) || +q.toPrecision(1));
const tidy = q => (q < 10 ? plain(q, q < 2 ? 1 : 0) : q < 100 ? String(Math.round(q)) : String(Math.round(q / 5) * 5));
/** The number and unit to show, rounded to what people can measure. */
export function show(q, u) {
  if (u === 'g' && q >= 1000) return { n: plain(q / 1000, 2), u: 'kg' }; if (u === 'ml' && q >= 1000) return { n: plain(q / 1000, 2), u: 'l' }; if (u === 'kg' && q < 1) return show(q * 1000, 'g'); if (u === 'l' && q < 1) return show(q * 1000, 'ml'); if (u === 'g' || u === 'ml') return { n: tidy(q), u }; if (['kg', 'l', 'cl', 'dl', 'mg'].includes(u)) return { n: plain(q, 2), u };
  if (u === 'tsp' && q >= 2.9) return show(q / 3, 'tbsp'); if (u === 'tbsp' && q < 0.45) return show(q * 3, 'tsp'); if (u === 'cup' && q < 0.23) return show(q * 16, 'tbsp'); if (u === 'oz' && q >= 16) return show(q / 16, 'lb'); return { n: fraction(q), u };
}
/** Turns an amount into grams and litres, or cups and ounces. Spoons stay spoons. */
export function convert(q, u, to, name, cup = 250) {
  if (to === 'own' || !u || !UNITS[u].d || u === 'tsp' || u === 'tbsp') return { q, u }; const a = base(q, u, cup), w = cooked(name) ? null : weigh(key(name));
  if (to === 'metric') { if (a.d === 'ml' && w && !w[2] && (u === 'cup' || u === 'pint' || u === 'floz')) return { q: a.q * w[1], u: 'g' }; return { q: a.q, u: a.d }; }
  if (u === 'cup' || u === 'oz' || u === 'lb' || u === 'floz' || u === 'pint') return { q, u }; if (a.d === 'g' && w) { a.d = 'ml'; a.q /= w[1]; } if (a.d === 'g') return { q: a.q / 28.3495, u: 'oz' }; return a.q >= cup * 0.23 ? { q: a.q / cup, u: 'cup' } : a.q >= 14 ? { q: a.q / 15, u: 'tbsp' } : { q: a.q / 5, u: 'tsp' };
}
/** The amount to show for a line of a recipe, times k: [{ n, u }] with two entries for "2 to 3". */
export function amount(l, k = 1, to = 'own', cup = 250) { if (l.q === null) return []; const a = [l.q, ...(l.to ? [l.to] : [])].map(q => convert(q * k, l.u, to, l.name, cup)); if (k === 1 && a[0].u === l.u) return a.map(x => ({ n: x.u && UNITS[x.u].d === 'g' ? plain(x.q, 2) : Math.abs(readAmount(fraction(x.q)) - x.q) < 0.02 ? fraction(x.q) : plain(x.q, 2), u: x.u })); const s = a.map(x => show(x.q, x.u)); return s.length > 1 && (s[0].u !== s[1].u || s[0].n === s[1].n) ? [s[1]] : s; }
/** Writes oven heat both ways: "180 °C" becomes "180 °C (355 °F)". */
export const heat = s => s.replace(/(\d{1,3})\s*(?:°|º|degrees )\s*([CF])\b(\s*[(/]\s*\d{2,3}\s*(?:°|º)?\s*[CF]?\)?)?/g, (all, n, c, both) => (both ? all : `${n} °${c} (${Math.round((c === 'C' ? n * 1.8 + 32 : (n - 32) / 1.8) / 5) * 5} °${c === 'C' ? 'F' : 'C'})`));

/* ---------- what is needed ---------- */
const FREE = /^(water|ice|ice water|boiling water|tap water|water for .*)$/;
const put = (all, l, k, why, cup) => { const id = key(l.name); if (!id || FREE.test(id)) return; const x = all.get(id) ?? all.set(id, { key: id, name: l.name.replace(/^\p{Ll}/u, c => c.toUpperCase()), am: [], loose: false, why: [] }).get(id); if (why && !x.why.includes(why)) x.why.push(why); if (l.q === null) { x.loose = true; return; } let a = base((l.to ?? l.q) * k, l.u, cup); if (l.u === 'pinch' || l.u === 'handful') { if (l.u === 'pinch') { x.loose = true; return; } } if (!cooked(l.name)) a = same(a, id); const h = x.am.find(y => y.d === a.d); if (h) h.q += a.q; else x.am.push(a); };
export const recipeOf = (doc, id) => doc.recipes.find(r => r.id === id);
/** Everything the meals need: a Map from key to { key, name, am: [{ d, q }], loose, why }. */
export function needs(doc, meals) { const all = new Map(); for (const m of meals) { const r = recipeOf(doc, m.recipe); if (r) for (const l of readLines(r.lines)) if (!l.head) put(all, l, m.people / r.serves, r.name, doc.cup); } return all; }
export const state = (h, today, soon = 3) => (!h.date ? '' : h.date < today ? (h.kind === 'use' ? 'gone' : 'past') : daysTo(today, h.date) <= soon ? 'soon' : 'ok');
/** What is at home, by key: { am, some }. Things past their use-by date don't count. `some` means there is some, amount not known. */
export function stock(doc, today) { const all = new Map(); for (const h of doc.home) { if (state(h, today) === 'gone') continue; const k = key(h.name), x = all.get(k) ?? all.set(k, { am: [], some: false }).get(k); if (h.q === null) { x.some = true; continue; } const a = same(base(h.q, h.u, doc.cup), k), y = x.am.find(z => z.d === a.d); if (y) y.q += a.q; else x.am.push(a); } return all; }
const lacking = (x, s) => { if (!s) return { am: x.am, loose: x.loose }; if (s.some) return { am: [], loose: false }; const am = x.am.map(a => ({ d: a.d, q: a.q - (s.am.find(y => y.d === a.d)?.q ?? 0) })).filter(a => a.q > 1e-6 && a.q > 0.01 * (x.am.find(y => y.d === a.d).q)); return { am, loose: false }; };
export const window = (doc, today) => { const from = doc.shopFrom > today ? doc.shopFrom : today; return { from, to: addDays(from, doc.shopDays - 1) }; };
export const mealsIn = (doc, from, to) => doc.meals.filter(m => m.date >= from && m.date <= to);
/** The shopping list: needs of the coming meals, less what is at home, plus things added by hand. */
export function shopping(doc, today) {
  const { from, to } = window(doc, today), all = needs(doc, mealsIn(doc, from, to).filter(m => !m.done)), home = stock(doc, today), out = new Map(); for (const [k, x] of all) { const l = lacking(x, home.get(k)); if (l.am.length || l.loose) out.set(k, { ...x, am: l.am.map(a => ({ ...a })), loose: l.loose, extra: [] }); }
  for (const e of doc.extra) { const had = out.has(key(e.name)); put(out, { ...e, to: null }, 1, '', doc.cup); const x = out.get(key(e.name)); if (!x) continue; x.extra ??= []; x.extra.push(e.id); if (!had) x.name = e.name; }
  const items = [...out.values()].map(x => { const was = doc.got[x.key], got = !!was && x.am.every(a => (was.find(y => y.d === a.d)?.q ?? 0) >= a.q * 0.99), c = costOf(doc, x.key, x.am); return { ...x, extra: x.extra ?? [], aisle: aisleOf(doc, x.key), got, cost: c }; }).sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.name.localeCompare(b.name));
  return { items, total: items.reduce((n, x) => n + (x.cost ?? 0), 0), unknown: items.filter(x => x.cost === null).length, left: items.filter(x => !x.got).length, from, to };
}
/** What amounts of something cost, in small units, or null when the price is not known. */
export function costOf(doc, k, am) { const p = doc.prices[k]; if (!p || !am.length) return null; let n = 0; for (const a of am) { if (a.d !== p.d) return null; n += Math.round(p.p * a.q / p.q); } return n; }
/** The cost of a recipe for so many people: { n, unknown: names without a price }. */
export function recipeCost(doc, r, people) { let n = 0; const unknown = []; for (const x of needs({ ...doc, recipes: [r] }, [{ recipe: r.id, people }]).values()) { const c = costOf(doc, x.key, x.am); if (c === null) { if (x.am.length) unknown.push(x.name); } else n += c; } return { n, unknown }; }
/** Ticks or unticks something in the shopping list. */
export const tick = (doc, x, on) => { if (on) doc.got[x.key] = x.am.map(a => ({ ...a })); else delete doc.got[x.key]; };
const guess = a => (a === 'frozen' ? 'freezer' : a === 'meat' || a === 'dairy' || a === 'veg' ? 'fridge' : 'cupboard');
export const spotOf = (doc, k) => guess(aisleOf(doc, k));
/** Puts the ticked things away at home and takes them off the list. Returns how many. */
export function putAway(doc, today, id) { const l = shopping(doc, today).items.filter(x => x.got); for (const x of l) { for (const a of x.am.length ? x.am : [{ d: 'n', q: null }]) { const u = a.d === 'n' ? '' : a.d, h = a.q && doc.home.find(y => !y.date && y.q && y.u === u && key(y.name) === x.key); if (h) h.q = round(h.q + a.q); else if (a.q || !doc.home.some(y => key(y.name) === x.key && y.q === null)) doc.home.push({ id: id(), name: x.name, q: a.q && round(a.q), u, spot: spotOf(doc, x.key), date: '', kind: 'best', note: '' }); } delete doc.got[x.key]; doc.extra = doc.extra.filter(e => !x.extra.includes(e.id)); } return l.length; }
const round = q => +q.toFixed(3);
/** Marks a meal as cooked and takes what it used from home, oldest date first. Undone, everything goes back. */
export function cook(doc, meal, on, today) {
  if (meal.done === on) return; meal.done = on; if (!on) { for (const h of meal.took) { const x = doc.home.find(y => y.id === h.id); if (x && x.q !== null && x.u === h.u) x.q = round(x.q + h.q); else if (!x) doc.home.push(h); } meal.took = []; return; }
  for (const x of needs(doc, [meal]).values()) for (const a of x.am) { let left = a.q; for (const h of doc.home.filter(y => key(y.name) === x.key && y.q !== null && state(y, today) !== 'gone').sort((p, q) => (p.date || '9').localeCompare(q.date || '9'))) { const have = same(base(h.q, h.u, doc.cup), x.key); if (have.d !== a.d || left <= 1e-6) continue; const part = Math.min(1, left / have.q), q = round(h.q * part); left -= have.q * part; meal.took.push({ ...h, q: q || h.q }); if (part > 0.995) doc.home = doc.home.filter(y => y !== h); else h.q = round(h.q - q); } }
}
/** For each recipe: how many of its things are at home, what is missing, and which of them should be used soon. */
export function cookable(doc, today) { const home = stock(doc, today), soon = new Set(doc.home.filter(h => ['soon', 'past'].includes(state(h, today, doc.soon))).map(h => key(h.name))); return doc.recipes.map(r => { const l = [...needs(doc, [{ recipe: r.id, people: Math.min(r.serves, 999) }]).values()], missing = l.filter(x => { const s = home.get(x.key), m = lacking(x, s); return m.am.length || (m.loose && !s); }); return { r, all: l.length, missing: missing.map(x => x.name), soon: l.filter(x => soon.has(x.key)).map(x => x.name) }; }).filter(x => x.all).sort((a, b) => b.soon.length - a.soon.length || a.missing.length - b.missing.length || a.r.name.localeCompare(b.r.name)); }
/** Fills empty meals with recipes: first those that use what goes off soon, then ones not planned lately. */
export function suggest(doc, dates, slot, id, today, random = Math.random) {
  const free = dates.filter(d => !doc.meals.some(m => m.date === d && m.slot === slot)), fits = doc.recipes.filter(r => (slot === 'breakfast' ? r.kind === 'breakfast' : slot === 'snack' ? ['sweet', 'baking', 'drink'].includes(r.kind) : ['main', 'soup'].includes(r.kind))); if (!fits.length) return 0; const soon = new Map(cookable(doc, today).map(x => [x.r.id, x.soon.length])), used = new Set();
  for (const date of free) { const last = r => Math.max(-999, ...doc.meals.filter(m => m.recipe === r.id).map(m => -Math.abs(daysTo(m.date, date)))), best = fits.map(r => [r, (used.has(r.id) ? 0 : (soon.get(r.id) ?? 0) * 40) + (r.star ? 4 : 0) + Math.min(28, -last(r)) * 2 + random() * 12]).sort((a, b) => b[1] - a[1])[0][0]; used.add(best.id); doc.meals.push({ id: id(), date, slot, recipe: best.id, text: '', people: doc.people, note: '', done: false, took: [] }); } return free.length;
}
/** Copies the meals of a week to another week; days that already have that meal are left alone. */
export function copyWeek(doc, from, to, id) { let n = 0; for (const m of mealsIn(doc, from, addDays(from, 6))) { const date = addDays(m.date, daysTo(from, to)); if (doc.meals.some(x => x.date === date && x.slot === m.slot && x.recipe === m.recipe && x.text === m.text)) continue; doc.meals.push({ ...m, id: id(), date, done: false, took: [] }); n++; } return n; }
/** Money people type, in small units; null when it can't be read. */
export function toSmall(s, currency) { const n = readNumber(s); if (n === null || n < 0n) return null; const v = Number(over(n * 10n ** BigInt(decimals(currency)), 10000n)); return v < 1e12 ? v : null; }
export const fromSmall = (n, currency) => { const d = decimals(currency), s = (n / 10 ** d).toFixed(d); return d && /\.0+$/.test(s) ? s.replace(/\.0+$/, '') : s; };
