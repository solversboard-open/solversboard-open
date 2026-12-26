// A made-up café team, shown as the live example on the start page. No real people.
import { newPerson, newWork, addNeeded, assign, addDays } from './logic.js';
/** Fills an empty team: a week behind (with hours worked) and the week of the given first day. */
export function sample(team, week) {
  team.name = 'Corner Café'; team.kinds.forEach((k, i) => { k.need = i === 0 ? [2, 2, 2, 2, 2, 2, 1] : i === 1 ? [1, 1, 1, 1, 2, 2, 1] : Array(7).fill(0); });
  for (const [name, rate, more] of [['Ada Obi', 1600], ['Ben Carter', 1400], ['Fatima Bello', 1400], ['Julia Rossi', 1300, { days: [true, true, true, false, false, true, true] }], ['Kwame Boateng', 1300]]) newPerson(team, name, { rate, ...more });
  const last = addDays(week, -7); addNeeded(team, last, addDays(week, 6)); assign(team, last, addDays(week, 6)); for (const s of team.shifts.filter(x => x.date < week && x.person)) newWork(team, { person: s.person, date: s.date, start: s.start - 5, end: s.end + (s.kind === team.kinds[1].id ? 20 : 0), rest: 0 });
  team.off.push({ id: 'o' + team.next++, person: team.people[4].id, from: addDays(week, 9), to: addDays(week, 11), note: 'Family visit' }); return team;
}
