# School Timetable Maker

Makes a week for every class, teacher and room without clashes. No account, nothing is uploaded, works offline. It uses ordinary search, not AI.

## How to use

1. **Start a timetable**, or try the example school first.
2. **Times**: days, lessons a day (each day can be shorter), when the first lesson begins, how long lessons are, and breaks.
3. **Lessons**: add them one by one, paste a list, or open an Excel or CSV file. One line for each lesson: `JSS 1A, Mathematics, Mrs Ade, 5` (class, subject, teacher, lessons a week). You can add double lessons and a shared room: `JSS 1A, Science, Mr Bello, 4, 1, Laboratory`.
4. **Teachers**: mark the times when a teacher or room can't, and the most lessons a teacher should have in a day.
5. **Timetable**: tap **Make the timetable**. It usually takes less than ten seconds. Then tap a lesson and tap where it should go; places that work are marked.
6. **Print**: one page for each class, teacher or room, the whole school day by day, and a list of who teaches what. Or an Excel file.

**Away** shows, for a teacher who is absent, who is free for each lesson. Those who know the class and have few lessons that day come first.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Put `+` between classes that have a lesson together, and between teachers who teach together: `1A + 1B, Sports, Mr Kalu, 2`.
- Before it starts, the app counts whether it can work: a class with more lessons than places, or a teacher with too little time.
- **Fix here** keeps a lesson where it is when you make the timetable again.
- When you change something later, only the lessons that no longer fit lose their place. **Only place what is missing** puts them back and moves as few others as it can.
- The app avoids empty lessons in the middle of a class's day, spreads a subject over the week, and keeps waiting times for teachers short.
- Making it again gives a different timetable. **Undo** brings the old one back.
- Pasting your list again updates lessons with the same class, subject and teachers.

## Limits

- Very tight schools can leave a few lessons without a place. In our tests this happened only when teachers had almost no free time to choose from. Those lessons wait below the timetable, and you can place them by hand or give a teacher more time.
- It can't promise the best possible week, only one without clashes that it made as good as it could in the time.
- Every week is the same: no week A and week B. No options where one class splits over several subjects at the same time, except as one lesson with a joint name and all its teachers.
- Double lessons are the longest. It does not plan examinations.
- Up to 80 classes, 200 teachers, 60 rooms and 1,200 lines of lessons.
- The list of who takes over is not saved.
- One device at a time. To work on another one, take the backup file with you.

## Privacy

Everything stays in this browser. Clearing the browser's data removes your timetables: save a backup.

## Files

- `logic.js`: times, lessons, clashes, moving, counting problems, reading lists, who can take over
- `solve.js`: finds places for all lessons, then improves the week
- `sheet.js`: printed pages; `app.js`: the page; `words.js`: every word it shows
- Shared: `keep.js` (saving), `paper.js`, `font.js`, `type.js`, `bytes.js` (PDF), `sheets.js`, `zip.js`, `xml.js` (Excel)
- `vendor/noto-sans.js`: a cut-down Noto Sans font (OFL-1.1), so PDFs show names such as Ọlá
