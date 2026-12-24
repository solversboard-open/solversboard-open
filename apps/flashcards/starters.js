// Small decks to begin with. Facts only, checked by hand.
const CAPITALS = 'Algeria=Algiers|Angola=Luanda|Benin=Porto-Novo|Botswana=Gaborone|Burkina Faso=Ouagadougou|Burundi=Gitega|Cameroon=Yaoundé|Cape Verde=Praia|Central African Republic=Bangui|Chad=N’Djamena|Comoros=Moroni|Democratic Republic of the Congo=Kinshasa|Republic of the Congo=Brazzaville|Côte d’Ivoire=Yamoussoukro|Djibouti=Djibouti|Egypt=Cairo|Eritrea=Asmara|Ethiopia=Addis Ababa|Gabon=Libreville|Gambia=Banjul|Ghana=Accra|Guinea=Conakry|Guinea-Bissau=Bissau|Kenya=Nairobi|Lesotho=Maseru|Liberia=Monrovia|Libya=Tripoli|Madagascar=Antananarivo|Malawi=Lilongwe|Mali=Bamako|Mauritania=Nouakchott|Mauritius=Port Louis|Morocco=Rabat|Mozambique=Maputo|Namibia=Windhoek|Niger=Niamey|Nigeria=Abuja|Rwanda=Kigali|São Tomé and Príncipe=São Tomé|Senegal=Dakar|Seychelles=Victoria|Sierra Leone=Freetown|Somalia=Mogadishu|South Sudan=Juba|Sudan=Khartoum|Tanzania=Dodoma|Togo=Lomé|Tunisia=Tunis|Uganda=Kampala|Zambia=Lusaka|Zimbabwe=Harare';
const ELEMENTS = 'H=Hydrogen|He=Helium|Li=Lithium|Be=Beryllium|B=Boron|C=Carbon|N=Nitrogen|O=Oxygen|F=Fluorine|Ne=Neon|Na=Sodium|Mg=Magnesium|Al=Aluminium / Aluminum|Si=Silicon|P=Phosphorus|S=Sulfur / Sulphur|Cl=Chlorine|Ar=Argon|K=Potassium|Ca=Calcium|Fe=Iron|Cu=Copper|Zn=Zinc|Ag=Silver|Sn=Tin|I=Iodine|Au=Gold|Hg=Mercury|Pb=Lead|U=Uranium';
const NUMBERS = { Fe: 26, Cu: 29, Zn: 30, Ag: 47, Sn: 50, I: 53, Au: 79, Hg: 80, Pb: 82, U: 92 };
const pairs = s => s.split('|').map(x => x.split('='));
/** key: the word for its name in words.js. */
export const STARTERS = [
  { key: 'sTables', cards: () => Array.from({ length: 11 }, (_, i) => i + 2).flatMap(a => Array.from({ length: 11 }, (_, i) => i + 2).filter(b => b >= a).map(b => ({ q: `${a} × ${b}`, a: String(a * b) }))) },
  { key: 'sCapitals', cards: () => pairs(CAPITALS).map(([q, a]) => ({ q, a, both: q !== a })) },
  { key: 'sElements', cards: () => pairs(ELEMENTS).map(([q, a], i) => ({ q, a, both: true, why: `${NUMBERS[q] ?? i + 1}` })) },
];
