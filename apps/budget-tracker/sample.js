// A made-up household, shown as the live example on the start page.
import { newEntry, clean } from './logic.js';
/** Fills an empty book with half a year. day(n) is the day n days from today, today its date. */
export function sample(b, day, today) {
  const out = b.cats.filter(c => c.out), pay = b.cats.find(c => !c.out); b.name = 'Home'; b.currency = 'USD'; out.slice(0, 5).forEach((c, i) => { c.limit = [45000, 16000, 95000, 12000, 8000][i]; });
  for (let n = -170; n <= 0; n++) { const date = day(n), d = +date.slice(8); if (d === 1) { newEntry(b, { date, n: 260000, out: false, cat: pay.id, what: 'Pay' }); newEntry(b, { date, n: 85000, cat: out[2].id, what: 'Rent' }); } if (d % 6 === 2) newEntry(b, { date, n: 5200 + ((n * n) % 23) * 110, cat: out[0].id, what: 'Market' }); if (d % 5 === 3) newEntry(b, { date, n: 900 + ((n * n) % 7) * 100, cat: out[1].id, what: 'Bus' }); if (d === 12) newEntry(b, { date, n: 6400, cat: out[3].id, what: '' }); if (d % 11 === 7) newEntry(b, { date, n: 2300 + ((n * n) % 9) * 400, cat: out[4].id, what: '' }); }
  b.goals.push({ id: 'g' + b.next++, name: 'New bicycle', target: 40000, by: day(120), moves: [{ date: day(-60), n: 12000 }, { date: day(-25), n: 9000 }], plan: [] }); return clean(b);
}
