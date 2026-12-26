# Exam Maker and Marker

Makes question papers with mixed versions and answer sheets, and marks the filled-in sheets with a phone camera. No account, nothing is uploaded, works offline. It uses ordinary picture processing, not AI.

## How to use

1. **Exams**: start an exam, or try the example first. If your paper is already printed or on the board, choose **My paper is ready: only mark it** and type the right answers.
2. **Questions**: write them, paste them, or open a Word, Excel, CSV, PDF or text file. Press the letter of the right answer. Passages, headings, pictures and questions to answer in writing are possible too.
3. **Students** (not needed): type or paste names, or open a list. Then every student gets an answer sheet with their name on it.
4. **Print**: choose how many versions (A to F), then print the question papers and the answer sheets. Print answer sheets at full size (100%).
5. **Mark**: hold the camera over a filled-in sheet. Wait for the sound and the name, then change the paper; you press nothing. Or open photos, or a PDF from a scanner. You can also type the answers of a sheet.
6. **Results**: marks, grades, places, Excel, a printed list and a slip for each student.

Questions can look like this:

```
1. Which gas do plants take in?
A. Oxygen
B. Carbon dioxide *
C. Nitrogen
D. None of the above

2. The sun is a
A) star  B) planet  C) moon
Answer: A

3. Explain how rain forms. (6 marks)
```

A list of answers at the end ("Answers: 1. B 2. A") works as well.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **The first print fixes the order** of questions and choices, so that the sheets can be marked. You can still correct words and right answers; everything already marked is counted again.
- Version A keeps your order. "None of the above" stays last, choices such as "Both A and B" are not mixed, and questions stay with their passage.
- Marks that are hard to see, erased answers and two answers to one question are put on a list for you to look at. The app shows the photo with the answers it read. Look at a few sheets yourself before you give out marks.
- Fill in the whole circle, dark. Clear crosses are read too; thin ticks in light pencil often have to be checked by hand.
- All four black corner squares must be in the picture. A sheet may lie sideways or upside down. Several uncut sheets on one scanned page are found too.
- Without a list of names, students write their number in the circles beside the questions.
- **Each question** shows how many got it right, and warns when strong students chose another answer: often the key is wrong. You can then leave out that question or give everyone the mark, and nothing has to be marked again.
- Small raised and lowered numbers: `x^2`, `H_2O`. Bold: `**word**`. Underlined: `__word__`.

## Limits

- **Only multiple choice is marked from photos.** For written answers you type the marks.
- It reads only answer sheets printed by this app, not those of other makers or exam boards.
- We tested the reading with several thousand answers on computer-made pictures of sheets (tilted, curled, shaded, blurred). Real paper, printers and cameras differ: try a few sheets before a real exam.
- Formulas from Word become plain text, such as (a+1)/2. Old `.doc` files and scanned question papers can't be opened.
- "Save for Word" writes the words only, without pictures.
- Up to 120 multiple-choice questions with 2 to 6 choices, 6 versions, 2,000 students and 60 exams.
- One device at a time. To work on another one, take the backup file with you. Photos of answer sheets are not in the backup.

## Privacy

Everything stays in this browser: questions, names, photos and marks. Clearing the browser's data removes them: save a backup.

## Files

- `form.js`: where everything is on an answer sheet, and the code at its top
- `see.js`: finds the sheet in a picture, straightens it and reads the circles
- `logic.js`: exams, versions, students, marks, results; `read.js`: reads questions
- `sheet.js`: printed pages; `store.js`: pictures; `starters.js`: the example; `app.js`: the page; `words.js`: every word it shows
- Shared: `keep.js` (saving), `paper.js`, `font.js`, `bytes.js` (PDF), `docs.js`, `sheets.js`, `zip.js`, `xml.js` (Word and Excel)
- `vendor/noto-sans.js`: a cut-down Noto Sans font (OFL-1.1), so PDFs show names such as Ọlá
- `vendor/pdf.min.js`, `vendor/pdf.worker.min.js`: pdf.js (Apache-2.0), opens PDF files with questions or scanned sheets. Reading any PDF is too large a job to write again.
