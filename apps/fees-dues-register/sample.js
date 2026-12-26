// A made-up school book, shown as the live example on the start page. No real people.
import { fresh, newPerson, newCharge, addDays } from './logic.js';
export function sample(today, newId) {
  const d = fresh(newId(), { name: 'Hilltop Primary School', address: '4 Garden Street', phone: '+1 555 0100', by: 'Grace Mensah', pay: 'Example Bank, account 0001002003', prefix: 'R', cur: 'USD', kind: 'school' }), start = addDays(today, -45);
  d.people = [['Ada Obi', 'Class 4'], ['Ben Carter', 'Class 4'], ['Chidi Okafor', 'Class 4'], ['Emma Novak', 'Class 5'], ['Fatima Bello', 'Class 5'], ['George Asante', 'Class 5'], ['Hana Suzuki', 'Class 6'], ['Ibrahim Sani', 'Class 6'], ['Julia Rossi', 'Class 6'], ['Kwame Boateng', 'Class 6']].map(([name, group], i) => newPerson(newId(), { name, group, ref: String(101 + i), phone: `+1 555 01${10 + i}`, from: addDays(start, -10) }));
  d.charges = [newCharge(newId(), { name: 'School fees', sum: 30000, start }), newCharge(newId(), { name: 'Books', sum: 4500, start: addDays(start, 7) }), newCharge(newId(), { name: 'School trip', sum: 2500, start: addDays(today, 9), who: 'groups', groups: ['Class 6'] })];
  const paid = [34500, 20000, 30000, 34500, 10000, 34500, 0, 34500, 25000, 30000], pay = (i, day, sum, how) => d.entries.push({ id: newId(), type: 'in', who: d.people[i].id, date: addDays(start, day), sum, how, to: '', note: '', no: 'R' + String(++d.last).padStart(3, '0'), off: false });
  paid.forEach((sum, i) => { if (!sum) return; const first = Math.min(sum, 20000); pay(i, 2 + i, first, i % 3 ? 'cash' : 'transfer'); if (sum > first) pay(i, 24 + i, sum - first, i % 2 ? 'cash' : 'transfer'); }); return d;
}
