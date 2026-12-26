// A made-up weekend, shown as the live example on the start page. No real people.
import { newGroup, newEntry, newId, clean } from './logic.js';
export function sample(day) {
  const g = newGroup('USD'); g.name = 'Weekend at the lake'; g.people = ['Ada', 'Ben', 'Julia', 'Kwame'].map(name => ({ id: newId(), name })); const id = g.people.map(p => p.id);
  for (const [what, amount, n, payer, who] of [['Cabin, two nights', '360', -3, 0], ['Food from the market', '84.60', -3, 1], ['Boat', '60', -2, 2, [0, 2, 3]], ['Dinner', '118', -2, 3], ['Petrol', '45.20', -1, 1]]) g.entries.push({ ...newEntry(g), what, amount, date: day(n), payers: [{ p: id[payer], v: '' }], who: who ? who.map(i => id[i]) : id }); g.entries.push({ ...newEntry(g, 'pay'), amount: '50', date: day(0), payers: [{ p: id[3], v: '' }], to: id[0] }); return clean(g);
}
