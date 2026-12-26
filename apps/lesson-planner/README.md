# Lesson Plan and Scheme Maker

Your scheme of work and your lesson notes in one place, ready to use again next term, next year or for another class.

## How to use
1. **Schemes:** type a scheme, or read the one you have from Word, Excel, CSV or a paste. Give the Monday of week 1, and the app knows which week it is.
2. **This week** shows what each class should be doing. Press *Write the lesson* and the topic, objectives, materials and activities of that week are already filled in.
3. **Lessons:** write under your own headings. Add, move, rename or delete them. Steps have minutes, what the teacher does and what learners do. It saves while you type.
4. **Tick what was taught.** Lost a week? Open the week, press *Put a week in*, and the rest moves on with its dates.
5. **Use it again:** copy a scheme with all its lessons to another class or term. The days move, and what you wrote under *How it went* comes along as a reminder.
6. Save as **PDF** or **Word**: one lesson, all lessons of a week or a scheme, or the scheme itself.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Six ready-made layouts (full lesson note; starter, main, plenary; 5E; practical; early years; short plan). Change the headings of a lesson and press *Keep as a layout* to make your own.
- In a text, lines that begin with `-` or `1.` become a list.
- *Worth a look* tells you about empty headings, steps that take longer than the lesson, and objectives nobody can see, such as “understand”.
- *Read an old lesson* turns a Word file or a paste into headed parts. Look through it afterwards.
- *Send to a colleague* makes a file with one scheme and its lessons. They open it under *More*.

## Limits
- It has no curriculum inside and does not write lessons for you. You type or paste your own.
- Reading works best with a table that has a “Topic” column, or lines such as “Week 1: Fractions”. Scans, PDFs and old .doc files can’t be read; save them as .docx first.
- Pictures inside a Word file are not taken over.
- One plan in each browser, up to 6,000 schemes and lessons. No live sharing.

## Privacy
Everything stays in this browser. The app makes no network requests. Save a backup now and then.

## For developers
`logic.js` has the records (`scheme`, `note`, `layout`, `me`), weeks (`weekAt`, `progress`, `shiftWeeks`), copying, reading (`readScheme`, `readTable`, `readLines`, `readNote`) and `lacks`. `content.js` writes each paper once as blocks; the shared `written.js` draws them as PDF and on the page, `docs.js` as Word. Saved with `records.js`. Vendored: a cut-down Noto Sans font (OFL-1.1) for PDFs, because the fonts built into PDF readers lack many letters teachers need.
