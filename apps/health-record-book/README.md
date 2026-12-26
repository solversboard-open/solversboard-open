# Health Record Book

One book for the health of the whole family: readings, medicines, vaccinations, visits and questions for the doctor. It works without an account and without the internet, and nothing leaves your device.

**It keeps records. It gives no medical advice.** If somebody is very unwell, get help at once.

## How to use

1. Write the name of the first person, or tap **Show an example** to look around. Up to 30 people fit in one book.
2. **Readings**: blood pressure, sugar, weight, temperature, pulse, oxygen, height, any other result (such as HbA1c) and how you feel. The app shows the newest, the average, lowest to highest, morning and evening, and a chart. Tap the chart to see one reading, tap a reading to change it.
3. **My range**: write the range your doctor gave you. Readings outside it are marked. The app has no ranges of its own.
4. **Read old ones** takes readings from pasted lines, Excel or CSV files, such as the file from a blood pressure device's own app.
5. **Medicines**: what, how much, when and until when. **Today** lists every dose for everybody, to tick as taken or left out. If you write how many are left, the app says until when they are enough.
6. **Vaccines, visits**: what was given and what is due. **Copy from the card** reads the plan of your clinic, such as `6 weeks: this one, that one`, and works out the days from the date of birth.
7. **Print**: a page for the doctor with averages and charts, a week with a box for every dose, emergency cards for wallets and school bags, the vaccination list, and an empty table for writing by hand.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Reminders**: the app can't ring while it is closed. Under Medicines you can save a calendar file; your phone's calendar then reminds you. If a medicine changes, make a new file and remove the old entries.
- **Privacy**: anyone who uses the same browser can open the book. There is no password. A backup file can be read by anyone who has it; the File Locker app can lock it.
- **Backups**: the book is only in this browser. Clearing the browser's data deletes it, so save a backup now and then. To use another device, open the backup there. For each person the newer version replaces the older one; two devices are not mixed line by line.
- Every reading keeps the unit it was typed in and is only converted for showing (1 mmol/L sugar = 18.02 mg/dL).
- "Left" for medicines counts only what you tick. "Last 30 days" counts from the day a medicine was entered.
- Weight for height (BMI) is shown only for grown-ups, as a number without a judgement.
- The app looks for slips of the finger, such as a lower pressure above the upper one. That is not a medical check.
- It doesn't check doses, or whether medicines go together. Ask a doctor or pharmacist.
- There is no ready-made vaccination plan, because countries have different ones and change them.

## Limits

- Up to 10,000 readings, 200 medicines and 1,000 vaccinations and visits for each person.
- Not yet: photos of papers, a password on the book, growth curves for children, reading a device by Bluetooth.

## Files

`logic.js` keeps and counts, `chart.js` works out charts for the page and the PDF, `say.js` turns records into words, `sheet.js` draws the printed pages, `words.js` has every word for translation. Shared code: `keep.js`, `paper.js`, `font.js`, `type.js`, `bytes.js`, `sheets.js`, `zip.js`, `xml.js`. `vendor/noto-sans.js` is a cut-down Noto Sans font (OFL-1.1): PDFs need a font inside them to show names correctly everywhere.
