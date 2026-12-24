# CV Builder

Make a clean CV and a matching cover letter, and download them as PDF or Word. No account, no watermark.

Part of [SolversBoard Open](https://open.solversboard.com). MIT licensed. Works offline. Your data stays on your device.

## How to use
1. Under **CV**, fill in your details. Open a section to edit it, and add, rename, move, hide or remove sections as you like.
2. Pick a design, colour and text size. **Fit on 1 page** makes the text smaller until it fits, but never too small to read.
3. Under **Cover letter**, write your letter. **Add an outline** gives you a structure with [brackets] to replace.
4. Under **Match a job advert**, paste an advert to see which of its main words your CV lacks.
5. Press **Download PDF** or **Word**.

**Copy for another job** makes a new version and leaves the first one as it was.

## Good to know
- Use the **Classic** design for online application forms. Hiring software reads one column most reliably. Some employers ask for Word: that file is plain on purpose.
- Email, phone and web links can be clicked in the PDF and the Word file.
- A photo is optional. In some countries, such as the US and UK, employers prefer no photo.

## Limits
- **Everything is saved only in this browser.** Clearing browser data deletes it, so use **Save backup** now and then. Backups are not password protected.
- The word check compares words, not meaning. It is not a score from any employer, it knows common words only in English, and it misses synonyms and irregular forms (lead, led). Only add what is true for you.
- The Word file does not copy the PDF's design, colours or photo.
- It can't read an existing CV yet.
- The app is in English for now, but you can rename every section and write in any language. Letters outside the included font (Chinese, Arabic, emoji and others) go into the PDF as small pictures: they look right but can't be searched or copied, so use the Word file for those.

## Develop
Plain HTML, CSS and JavaScript, no build step. `logic.js` holds the content rules and the word check, `layout.js` the page designs, `words.js` every word, `app.js` the screen. `paper.js` and `font.js` come from `packages/print`, `docs.js`, `zip.js` and `xml.js` from `packages/office`, `keep.js` from `packages/keep`.

`vendor/noto-sans.js` is a cut-down Noto Sans (SIL Open Font License 1.1, licence included). A PDF must carry its own font: the ones built into PDF readers lack many letters, such as those of Yoruba and Igbo.
