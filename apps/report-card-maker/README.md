# School Report Card Maker

Turn the scores of a class into printed report cards, with totals, grades, places, comments, attendance and behaviour.

## How to use
1. **Class:** type the school, class and term. Add a logo and signatures if you like. Choose subjects, how scores are made up (such as two tests and an exam) and a grade scale.
2. **Students:** add them one by one, paste a list, or open an Excel or CSV file. Photos are matched by file name: the student's name or number.
3. **Scores:** type them by subject or by student; Enter goes to the next student. You can paste columns from Excel. Or save the score sheets, let each teacher fill theirs in, and open the filled files.
4. **Comments:** days present, behaviour ratings, comments chosen by average, and "promoted" or "to repeat". Open a student to write something of your own.
5. **Results:** places, averages for each subject, and a list of what is missing. Look at it before you print.
6. **Print:** report cards (one or two on a sheet), broadsheet, places, subject results and empty score sheets, on A4 or US Letter. Save one PDF, one PDF for each student, or Excel.

At the end of term choose **Start the next term**. The students and settings stay, and the results of earlier terms can be shown with an average for the year.

## How it counts
- "Out of" is what a paper is marked out of; "Counts" is how much of the final score it gives. An exam of 70 out of 100 that counts 60 gives 42.
- "abs" counts as 0. A missing score counts as 0 too, and is listed under "Please check".
- A subject with nothing typed is treated as not taken: it is left out of that student's average.
- The average is the mean of the subject percentages. Places go by average or by total score, and equal results share a place.
- Grades use the score before it is shortened for display, so 69.99 is not a 70. Turn on "Round final scores to whole numbers" if your school rounds first.
- The average for the year is the mean of the term averages. The pass-or-repeat rule uses it when there are earlier terms; subjects passed are counted in the present term.

## Limits
- Up to 200 students, 40 subjects and 8 score parts in a class.
- The grade scales are common versions, not official ones. Use the one your school or education authority gives you.
- Places are worked out within one class, not across several classes.
- Everything is saved in this browser only. Clearing the browser's data deletes it, so save a backup every term. Teachers share scores by Excel file, not live.
- A report card always fits one page, so with very many subjects and long comments the words get small.
- The app is in English only. The words you type can be in many languages.

## Privacy
Names, photos and scores of children stay on your device. The app makes no network requests with your data. Backup and Excel files are not locked: keep them safe, or lock them with the File Locker app.

## Files
`logic.js` counts and reads lists; `sheet.js` draws the printed pages; `starters.js` has the ready-made lists; `store.js` keeps pictures; `ink.js` lifts a signature from a photo; `words.js` has every word shown. Noto Sans (OFL-1.1) is included so names in many languages print correctly.
