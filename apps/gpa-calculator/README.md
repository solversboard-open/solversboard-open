# GPA and Exam Score Calculator

Work out your GPA and CGPA, the average you need for the class you want, and the score you need in an exam.

Part of [SolversBoard Open](https://open.solversboard.com). MIT licensed. Works offline. Your data stays on your device.

## How to use
1. Pick your grading scale. Open **See or change the grades** to compare it with your student handbook and correct it if yours differs.
2. **My GPA:** add your courses with their units and grades, or type scores and let the app find the grade. If you already have a CGPA, enter it once instead of listing every old semester.
3. **GPA I need:** type the CGPA you want and the units you still have to take.
4. **Exam score I need:** type the marks you have and what each is worth. You see what you need in the exam for each grade.

## Good to know
- GPA = points x units, added up, divided by the units. Results show two decimals.
- Tick **Not finished yet** on a semester to try out grades you hope for. It stays out of your real CGPA and shows the result separately.
- Untick **Count** for a course your school leaves out, such as a failed course you have passed since.
- When rounding to two decimals is the only reason you reach a class, the app says so, because some schools do not round up.
- The needed average and exam score are rounded up, so reaching them is always enough.

## Limits
- The built-in scales are common versions, not official ones. **Schools differ, even in one country**, in grades, borders, classes, repeated courses and rounding. Your school's own result is the one that counts.
- Some schools use other rules for classes, such as weighting the final years more or a limit on failed courses. The app does not know these.
- It holds one student's record at a time.
- **Everything is saved only in this browser.** Clearing browser data deletes it, so use **Save backup** now and then. Backups are not password protected.

## Develop
Plain HTML, CSS and JavaScript, no build step and no libraries. `logic.js` holds the scales and sums, `words.js` every word, `app.js` the screen. `keep.js` comes from `packages/keep`.
