# Travel Planner

Days, packing, money and papers for any trip, from a day at the beach to a month abroad. No account, nothing is uploaded, works offline.

## How to use

1. **New trip**: where, when and who. Tick what kind of trip it is and the app suggests things to pack and tasks before you go.
2. **Day plan**: add journeys, places to sleep and things to see, or paste a plan: `10 March 09:30 Flight to Accra`, `Day 2: museum`.
3. **Packing**: tick things off, add your bags with the allowed weight, and let the app put things into bags.
4. **Money**: enter what it will cost (once, every day, every night, for each person) and what you spend on the way. Set exchange rates once.
5. **Papers**: passports, visas, licences and vaccination cards with their last day. The app compares them with your trips.
6. **Overview** says what still needs a look. Print the plan, copy it as text for people at home, or save a calendar file.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Trip file for others** holds one whole trip, with its money and booking numbers but without your papers. The other person opens it with **Open a backup or trip file**.
- The printed or copied plan has no money and no paper numbers. Booking numbers are left out unless you tick the box.
- In **Add things** you can type several: `Charger, 2 books, rice 1 kg`.
- Without your own budget, "Left" is what you planned minus what you spent.
- A night on a bus, train or plane counts as a place to sleep.
- Times are always the clock of the place where you are at that moment. In the calendar file they have no time zone.

## Limits

- **Rules differ by country.** Six months left on a passport is a common rule, not one everywhere. Check the official site of the country you travel to, also for visas and vaccinations. The app does not know them.
- Weights of suggested things are rough guesses. Weigh the full bag. Look up your airline's limits and hand luggage rules.
- The app does not fetch exchange rates, flight times, weather or maps: it makes no network requests.
- Paper numbers are saved without a password on this device. The last four digits are often enough.
- No notifications while the app is closed: use the calendar files.
- Up to 200 trips, 366 days for a trip, and 1,000 lines in each list.
- Not yet: time zones and flight lengths, splitting costs between people (use Bill Splitter), attached files, sharing live, other languages.

## Privacy

Everything stays in this browser. Clearing the browser's data removes your trips: save a backup.

## Files

- `logic.js`: days, clashes, money, papers, bags, typed plans, calendar files; `starters.js`: things to pack and tasks
- `app.js`: the page; `words.js`: every word it shows
- Shared: `money.js`, `keep.js` (saving), `sheets.js`, `zip.js`, `xml.js` (Excel)
