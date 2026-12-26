# Timesheet and Shift Planner

Plan who works when, and count the hours. For a shop, a clinic, church ushers, volunteers, or just yourself. Free, no account. It works offline after the first visit.

## How to use
**A team**
1. **People:** paste the names. Tap a name to set the hours a week, the days and kinds of shift they can do, and pay per hour if you like. Add days off below.
2. **Set up:** name your shifts, set their times, and say how many people each one needs on each weekday.
3. **Rota:** press **Fill the week**. Move, add or change any shift by tapping it. **Copy last week** repeats a week.
4. Share it: copy as text for WhatsApp, or save a PDF, Excel or calendar file.

**Hours worked**
1. Under **Hours**, choose a person and press **Start work**, **Start break** and **Stop work**, or type the hours in. **Take from the rota** writes planned shifts down as worked.
2. Look at a week or a month, for one person or everyone, and save a timesheet to sign as PDF, or Excel and CSV. There is also an empty sheet to print.

For only your own hours, choose **My own hours** at the start.

## How "Fill the week" decides
- It adds the shifts that are missing and gives out the open ones. Shifts you gave to someone yourself stay.
- It keeps to days off, weekdays, kinds of shift, most hours a week, most days a week, and the rest between two days. Nobody gets more than one shift a day.
- People with the fewest hours for their size of week come first. The four weeks before count a little.
- When nobody is free it tries moving others. If a shift still can't be filled, it stays open and you are told.
- In the current week it starts from today.

These are simple rules, not a promise of the best possible rota. Shifts you place yourself can break a rule; they are then marked under "Please check".

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- A shift that ends before it begins ends the next day. All its hours count for the day it began. Same begin and end means 24 hours.
- Overtime can begin after a number of hours a day, a week, or both. No hour is counted as overtime twice.
- The clock keeps counting when the page is closed, because it only remembers when you started.
- Times are plain clock times. On the night the clocks change, correct the entry by hand.

## What it can't do
- It does not know the labour law or contract that applies to you. Check the limits, overtime and rounding you set.
- Pay is hours times rate, before tax and other deductions. It is not a payslip.
- Everything is saved in this browser only. There is no live sharing: staff can't see the rota or clock in from their own phones unless you send it to them. Clearing the browser's data deletes everything, so save a backup often. If a team was changed on two devices, the newer copy wins; the two are not mixed.
- The clock is based on trust. It has no PIN, location or photo check, and entries can be changed.
- It can't send reminders. The calendar file can do that.
- Up to 200 people in a team, and 20,000 shifts and 20,000 entries of hours.
- Tested in Chromium. Not yet tested on real phones, in Safari or Firefox, or by importing the file into each calendar app.

## How it works
`logic.js` makes the rota and counts the hours, `sheet.js` draws the PDFs. Shared files come from `packages/`; edit them there. One file is included from others: a cut-down Noto Sans font (OFL-1.1), so that PDFs show names such as Adébáyọ̀ correctly.
