# Budget and Expense Tracker

Write down what you earn and spend, set limits, keep an eye on subscriptions and save towards goals. Free, no account, no bank login. It works offline after the first visit.

## How to use
1. Tap **Spent** each time you pay, and **Received** when money comes in. Small sums such as `300+250` work. The app remembers the category you used for the same name last time.
2. **Set up:** give categories a monthly limit, rename, add or delete them, choose the currency, and the day your month begins (for example your payday).
3. **Month** shows what came in, what went out, how much is left, about how much a day is safe to spend, and the last six months. What you buy often gets a one-tap button.
4. **Regular:** add rent, data, TV and other subscriptions. The app writes each one down on its day and shows what it costs in a year. Tick the ones you could stop to see what you would save. There is also a check whether a bus or train pass is worth its price.
5. **Savings:** set a goal and a date, or start a savings challenge (same amount, growing, shrinking or mixed). The amounts always add up to your goal.
6. **Entries:** search, change and delete.

## Bank statements
Under **Set up**, open a statement saved as CSV or Excel. The app finds the columns by itself; check them and the totals before you press **Add**. Payments with a date and amount that are already in the book are left out unless you choose otherwise. Change the category of one shop and the app offers to change the others too.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- "Left" is what you received, minus what you spent and put into savings in that month. Money from earlier months is not carried over.
- "Safe to spend" also takes off the regular payments still to come this month. It is simple arithmetic, not financial advice.
- Regular payments are written down when you open the app, also for the days you missed.
- You can keep several books, for example home and shop. Excel, CSV and backup files can be saved at any time.

## What it can't do
- It does not connect to a bank, pay anything or hold money. It can't read PDF statements.
- It can't send reminders.
- It does not convert currencies: one book has one currency, and changing it only changes the sign.
- There is no live sharing between phones. Use the backup file to move to another device. If a book was changed on both, the newer copy wins; the two are not mixed.
- Everything is saved in this browser only. Clearing the browser's data deletes it, so save a backup often. Backup files are not locked.
- One book holds up to 20,000 entries.
- Tested in Chromium. Not yet tested on real phones, in Safari or Firefox, or with real statements from each bank.

## How it works
`logic.js` does the counting, in whole cents or kobo. `money.js`, `keep.js`, `sheets.js`, `zip.js` and `xml.js` are shared files from `packages/`; edit them there. Nothing is included from others.
