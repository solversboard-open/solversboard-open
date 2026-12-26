// A small made-up business, shown as the live example on the start page. No real people.
import { fresh, newPerson, newRun, newLoan, addMonths, addDays, endOf, book, finish, ONE } from './logic.js';
import { startWith } from './starters.js';
export function sample(today, t, newId) {
  const now = today.slice(0, 8) + '01', d = fresh(newId(), { name: 'Sunrise Bakery', address: '12 Market Road', by: 'Grace Mensah', cur: 'USD', every: 'month', ...startWith('own', t, newId) }), by = k => d.items.find(i => i.name === t(k)), begun = addMonths(now, -14);
  by('i_social').value = 5 * ONE; by('i_socialFirm').value = 5 * ONE; by('i_tax').bands = [{ to: 600000, rate: 0 }, { to: 2400000, rate: 10 * ONE }, { to: null, rate: 20 * ONE }];
  d.people = [['Ada Obi', 'Manager', 'Office', 185000, 'bank'], ['Kofi Boateng', 'Baker', 'Kitchen', 120000, 'bank'], ['Maria Santos', 'Baker', 'Kitchen', 120000, 'bank'], ['Samuel Kim', 'Driver', 'Delivery', 98000, 'mobile'], ['Lena Fischer', 'Shop assistant', 'Shop', 86000, 'cash']].map(([name, job, group, pay, way], i) => newPerson(newId(), { name, job, group, pay, way, ref: 'S0' + (i + 1), from: begun, bank: way === 'bank' ? 'Example Bank' : '', acc: way === 'cash' ? '' : '000100' + (i + 1) }));
  by('i_allowance').value = 5000; d.people[3].own[by('i_allowance').id] = { v: 5000 }; d.loans = [newLoan(newId(), { who: d.people[1].id, name: 'Advance', sum: 30000, each: 7500, from: addMonths(now, -2) })];
  for (const n of [-2, -1, 0]) { const from = addMonths(now, n), to = endOf(from, 'month'), r = newRun(newId(), { from, to, day: addDays(to, -2), put: { [d.people[1].id]: { q: { [by('i_overtime').id]: (6 + n) * ONE }, fix: {}, loan: {} } } }); d.runs.push(r); if (n) { finish(d, book(d), r.id, 1); for (const p of d.people) r.paid[p.id] = r.day; } }
  return d;
}
