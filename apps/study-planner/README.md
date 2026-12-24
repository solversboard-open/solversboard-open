# Study and Exam Planner

Add your subjects, exam dates and free times, and get a day-by-day revision plan. Track assignments and deadlines, study with a focus timer, print the plan or put it in your calendar. Free, no account. It works offline after the first visit.

## How to use
1. **Subjects and times:** type your subjects, for example `Maths, English, Biology`. Tap a subject to set how hard it is and to list its topics. Check the times when you can study.
2. **Exams and dates:** add your exams, and any assignments with the hours of work they need.
3. Press **Make my plan**.
4. In **Today**, tick what you have done, or press **Start** to use the timer, which ticks the session for you.
5. Missed some days, or a date changed? Press **Plan again**. Finished sessions, and those you placed yourself, stay.

## How the plan is made
- Study time is shared between subjects. Hard subjects get about twice as much as easy ones, and nearer exams come first. Subjects are mixed, not studied in long blocks.
- Each topic is learned once (twice for hard subjects, if there is time) and comes back for review after 1, 3, 7 and 14 days, then every 30.
- The last sessions in the two days before an exam are for that exam.
- Assignments get their hours before the due date.
- The app tells you when something does not fit.

These are simple rules, not advice made for you. Move or change any session.

## Good to know
- The **calendar file** (.ics) opens in Google Calendar (on a computer), Apple Calendar and Outlook. Your calendar app then reminds you. After planning again, old study sessions stay there, so keep them in a separate calendar that you can delete.
- Keep the page open while the timer runs. If the phone sleeps it may not ring, but the time is still counted when you come back.
- You can keep several plans, for example one per child or term.

## What it can't do
- It can't send reminders itself. Use the calendar file for that.
- It plans for one student. It does not make a school's exam timetable with rooms and invigilators.
- It does not know official exam dates. Copy them from your school or exam board, and check them again before the day.
- Plans are saved in this browser only. Clearing the browser's data deletes them, so save a backup. Use the backup file to move to another device.
- Tested in Chromium. Not yet tested on real phones, in Safari or Firefox, or by importing the file into each calendar app.

## How it works
`logic.js` makes the plan and the calendar file, `sheet.js` draws the PDFs. Shared files come from `packages/`; edit them there. One file is included from others: a cut-down Noto Sans font (OFL-1.1), so that PDFs show names such as Yorùbá correctly.
