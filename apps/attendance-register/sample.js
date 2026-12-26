// A made-up class, shown as the live example on the start page. No real people.
import { newRegister, addPeople, newDay, clean } from './logic.js';
export function sample(day, newId) {
  const r = newRegister(newId(), 'Class 4 Mathematics'); r.min = 75; addPeople(r, ['Ada Obi', 'Ben Carter', 'Chidi Okafor', 'Emma Novak', 'Fatima Bello', 'George Asante', 'Hana Suzuki', 'Ibrahim Sani', 'Julia Rossi', 'Kwame Boateng'].map((name, i) => ({ name, no: String(101 + i) })));
  for (let n = -9; n <= 0; n++) { const d = newDay(r, day(n)); r.people.forEach((p, i) => { if (n === 0 && i > 5) return; d.marks[p.id] = i === 7 && n > -4 ? 'a' : (i * 7 + n * n) % 11 === 3 ? 'a' : (i * 5 - n) % 13 === 6 ? 'l' : i === 3 && n === -5 ? 'e' : 'p'; }); } return clean(r);
}
