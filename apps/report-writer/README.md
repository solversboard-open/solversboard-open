# Report and Project Writer

Write a final year project, thesis, internship report, lab report or a report for work. Chapters, the contents page, numbers of tables and pictures, footnotes, citations and the list of references are done for you. Save it as Word or PDF.

The app does not write the text for you. It takes care of everything around it.

## How to use it

1. **Begin** with one of seven structures (project or thesis, industrial training, lab report, report for work, proposal, school project, empty), or **open a Word file** you have already begun.
2. **Write**: choose a part on the left. Each part has a short hint about what belongs there. Headings, tables and pictures get their numbers by themselves.
3. **Citation** puts a source into the text, such as (Obi, 2021, p. 12). The list of references makes itself from what you cite, in APA, MLA, Chicago, Harvard, Vancouver or IEEE.
4. **Link to a table or chapter** writes “Table 4.2” or “Section 2.1”, and the number changes when you move things.
5. **Title page and rules**: title page with logo, letters, size, space between lines, margins, how chapters are called, page numbers (i, ii, iii, then 1, 2, 3), contents, lists of tables and figures.
6. **Pages and saving** shows every page as it will be printed, and lists what is still missing: [brackets] to replace, tables never mentioned, sources never cited, headings without text. Then save as PDF or Word.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- The words “Chapter”, “Table”, “References” and so on can be changed, for a report in another language.
- Sources can be pasted from Google Scholar, Zotero or Mendeley (BibTeX, RIS), typed, or taken from a backup of our Citation Maker.
- Tables can be pasted from Excel or Word, or opened from an Excel or CSV file.
- The letters in the PDF are exactly as wide as Times New Roman and Arial, so pages break nearly the same in Word.
- In the Word file, contents, footnotes, styles and links between tables and text are real. Numbers of chapters and tables are plain text there, so move or add chapters here, not in Word. After changes in Word, press the contents with the right button and choose “Update field”.
- Ctrl+Z takes back, Ctrl+B, I and U change the look, Tab moves a point of a list further in.

## Limits

- The structures and rules are common ones, not those of your school. The guide of your department always wins.
- From Word files, footnotes, text boxes, equations and columns don’t come along, and citations come as plain text.
- No editor for equations: signs, raised and lowered letters only, or a picture of the equation.
- One table fits up to 16 columns and 400 lines. All pages stand upright. Table cells can’t be joined.
- No spelling check of its own (your browser may have one) and no check for copied text.
- No working together at the same time. Pass on the file of this app, or Word.
- Writing from right to left and Arabic, Chinese or Indian letters are not in the fonts for the PDF. Use the Word file for these.
- Tested in Chromium and with LibreOffice, and the Word files follow the published format. They were not yet opened in Microsoft Word itself. The page numbers in the contents can be off by one in Word until you update it there.

## Privacy

Reports, pictures and sources stay in this browser. Nothing is sent anywhere. **Save a backup often**: a browser can lose its data, and a thesis is too much work to lose.

## For developers

`logic.js` keeps a report as plain data and `compose` turns it into one list of things to draw, with all numbers worked out. `pages.js` lays that list out on paper (lines, footnotes, tables over several pages, contents; repeated until the page numbers stay the same) and `word.js` writes the same list as .docx. `edit.js` turns blocks into the page people type on and back, `bring.js` finds parts in Word files, `starters.js` has the structures. Citations come from `packages/cite`. Storage: IndexedDB `sb-open-report-writer` through `records.js`. Vendored: Tinos and Arimo (OFL-1.1), because a PDF must carry its letters and these have the widths of Times New Roman and Arial. Tests: `node --test apps/report-writer/app.test.mjs`.
