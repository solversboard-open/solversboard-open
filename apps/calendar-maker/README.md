# Calendar Maker

Make printable calendars with your own dates. Everything happens in your browser. Nothing is uploaded.

## What it makes

- **Month pages**: one page for each month (1 to 24 months, from any month, so school years work too), with a photo on the page or on a page of its own, a front page, small months, lines for notes and room for binding.
- **Year on one page**, with a list of your dates. A long list goes on a page of its own.
- **Wall planner**: all days in columns, twelve months on a wide page or six on an upright page.
- **Week pages**: a planner with lines to write on.
- **Phone wallpaper**: a picture for the lock screen, with room for the clock.

Paper: A3, A4, A5, US Letter and US Tabloid. Four looks and any colour. Month and day names in about 40 languages. Weeks start on Monday, Sunday or Saturday. You can also show week numbers, moon phases, and a second calendar (Islamic, Hebrew, Chinese, Persian, Ethiopian or Indian).

## How to use it

1. **Calendar**: choose what to print, the first month and the language.
2. **Dates**: add birthdays, anniversaries, school breaks and meetings. They can repeat every week, two weeks, month or year. Paste a list, or open an Excel, CSV, calendar (.ics) or contacts (.vcf) file. Then tick the holidays you want.
3. **Photos**: add up to 13, one for each month and one for the front page. Tap the spot that must stay in the picture.
4. **Design**: look, colour, paper and extras.
5. **Download PDF** or **Pictures**. Under Dates you can also save a file that puts your dates in your phone's or computer's calendar app, with reminders.

## Good to know

- **Check holidays with the official list.** They are worked out by rule for Nigeria, Ghana, Kenya, South Africa, England and Wales, Ireland, the United States, Canada (national) and India (only the three national days). Governments add days and move them, sometimes a few days ahead. Ghana often moves a holiday in the middle of the week. Extra days off that Nigeria declares are not included.
- **Islamic dates are calculated** (Umm al-Qura calendar) and can be a day earlier or later where you live. Jewish days are shown on the daytime date and begin the evening before.
- Somebody born on 29 February is shown on 28 February in other years. A date repeated every month on the 31st is left out in shorter months.
- Week numbers follow the international rule: week 1 has the year's first Thursday.
- When a day has too many names, they get smaller, and the page tells you how many had no room. Large paper or no photo helps.
- Calendars are saved in this browser. Clearing the browser's data deletes them, so save a backup.
- The calendar file is a copy. Dates you change later are not updated in your calendar app.

## What it can't do

- It sends no reminders itself. Your calendar app does that with the file.
- Names of the ready-made holidays are in English.
- No photos on single days, no moving parts by hand, no times of day.
- From a calendar file, it takes simple repeats (weekly, two-weekly, monthly, yearly). An event with another pattern is added once.

## Files

`days.js` works out holidays, other calendars and the moon. `logic.js` holds dates, repeats, and reading and writing files. `names.js` has month and day names that browsers lack (Yoruba, Hausa, Igbo, Somali, Zulu, Xhosa, Kinyarwanda). `layout.js` draws the pages. `store.js` keeps photos in the browser. `keep.js`, `paper.js`, `type.js`, `font.js`, `bytes.js`, `sheets.js`, `zip.js` and `xml.js` are shared with other apps (see `packages/`).

Vendored: a cut-down Noto Sans, Playfair Display Bold and Great Vibes (fonts, OFL-1.1), so that the PDF has real text. See `vendor.json`.
