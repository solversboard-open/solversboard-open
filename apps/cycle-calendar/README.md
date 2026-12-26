# Cycle and Pregnancy Calendar

A private calendar for periods and for the weeks of a pregnancy. Everything stays on your own device.

**All dates ahead are estimates.** Don’t use them to prevent a pregnancy: it can happen on any day. The app gives no medical advice.

## How to use
1. **Write down your period:** the first day, and the last day when it ends. Add a few earlier ones under “My cycles”.
2. **Today** shows the day of your cycle, and when the next period may come: the most likely day and the range. **Calendar** shows it by month; tap a day to write down bleeding, pain, how you feel, temperature, weight or a note.
3. **My cycles:** what is usual for you, every cycle, and when signs such as headaches come back. A summary as PDF for a doctor or clinic.
4. **Pregnancy:** weeks and days as clinics count them, the date of birth, all weeks with their dates, the visits the WHO suggests, a counter for movements and a clock for contractions.
5. **Visits** with notes and questions, and a calendar file for your phone’s reminders. By default it says only “Reminder”.

While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own calendar starts empty.

## How it works out the dates
- A cycle runs from the first day of one period to the day before the next. The most likely day comes from the **middle value of your last six cycles**; the range from the shortest and the longest of them. It grows with every month further ahead.
- With fewer than three cycles it uses your own number, or 28 days, and says that this is a rough guess.
- Cycles shorter than 15 or longer than 60 days are not used (a period is probably missing), nor cycles you leave out, nor a pregnancy. When the last period is very long ago, no guess is made.
- **Days when pregnancy is more likely** are shown only if you switch them on: from 19 days before the earliest to 13 days before the latest next period. That is wide on purpose, and still only a guess.
- **Pregnancy:** 280 days from the first day of the last period, or 266 days from the day it began. The date your clinic gives after a scan is better: choose it.
- The suggested visits are the eight contacts of the WHO’s 2016 recommendations (weeks 12, 20, 26, 30, 34, 36, 38, 40). Your clinic decides.

## Privacy
- The app makes no network requests. There is no account and no server.
- **With a password** the book is encrypted (AES-256-GCM, key from PBKDF2-SHA-256 with 600,000 rounds). It locks when the page is closed, after 3 minutes in the background, or with “Lock now”. Backup files are then locked too. **Nobody can open it without the password, not even we.**
- Without a password, anyone who uses this browser can open it.
- The name of the page can still show in the browser’s list of visited pages. A person who controls your device (for example with spying software) can see what you see: no app can prevent that.

## Limits
- It can’t tell whether you are pregnant or why a period is late.
- The movement counter is no safety check. **If your baby moves less than usual, call your midwife or hospital at once.**
- No sizes or development of the baby, no temperature method, no reminders by itself (use the calendar file).
- One person in each browser. No sharing.

## For developers
`logic.js` works everything out from one plain book (`usual`, `ahead`, `now`, `marks`, `weeks`, `patterns`). `vault.js` has the encryption: don’t change the format, old backups must open. `sheet.js` prints with the shared `report.js`. Vendored: a cut-down Noto Sans font (OFL-1.1) for the PDF, because the fonts built into PDF readers lack many letters.
