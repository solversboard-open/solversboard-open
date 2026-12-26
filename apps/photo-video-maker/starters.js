// Ready-made films: a look, words at the beginning and at the end. [brackets] are to be replaced.
const w = (big, small = '') => ({ big, small });
export const STARTERS = [
  { id: 'birthday', name: 'Birthday', look: 'party', first: w('Happy birthday, [name]!', '[age] years'), last: w('Many happy returns', 'With love from [family]') },
  { id: 'wedding', name: 'Wedding', look: 'gold', first: w('[Name] & [Name]', '[day and place]'), last: w('Thank you', 'for being with us') },
  { id: 'memory', name: 'In loving memory', look: 'calm', first: w('In loving memory of', '[Name]\n[year] – [year]'), last: w('Always in our hearts') },
  { id: 'thanks', name: 'Thanksgiving', look: 'green', first: w('Thanksgiving', '[occasion and date]'), last: w('We are grateful', '[family]') },
  { id: 'shop', name: 'Shop or offer', look: 'shop', first: w('[Name of the shop]', '[what you sell]'), last: w('Order now', '[phone number]\n[address]') },
  { id: 'trip', name: 'Trip or holiday', look: 'clean', first: w('[Place]', '[month and year]'), last: null },
  { id: 'baby', name: 'New baby', look: 'paper', first: w('Welcome, [name]', '[date of birth]'), last: w('With love', '[parents]') },
  { id: 'empty', name: 'Only photos', look: 'clean', first: null, last: null },
];
