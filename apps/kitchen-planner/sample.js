// A made-up week, shown as the live example on the start page.
import { newRecipe, suggest, clean, addDays } from './logic.js';
/** Fills an empty kitchen with the ready-made recipes and dinners and lunches for the week. */
export function sample(doc, starters, week, today, newId) {
  doc.people = 4; doc.recipes = starters.map(r => newRecipe(newId(), r)); const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(week, i)); for (const s of ['dinner', 'lunch']) suggest(doc, s === 'lunch' ? days.slice(5) : days, s, newId, today); return clean(doc);
}
