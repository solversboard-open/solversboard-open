# Text Tools

Paste a text and change its capital letters, clean it up, remove duplicates, sort lines, find and replace, and count words. Free, no account. It works offline after the first visit.

## How to use
1. Type or paste your text, or open a text, web page or Word (.docx) file.
2. Choose a tool. It changes the whole text. To change only a part, select that part first.
3. Copy the result or save it as a .txt file. **Undo** takes back every step.

## The tools
- **Letters:** Sentence case, Title Case, UPPER, lower, swap, and names for programmers such as `snake_case`.
- **Clean:** hidden characters, extra spaces, empty lines, lines cut in the middle of a sentence (from PDFs and emails), web page code, links, emoji, accents, quotes and more.
- **Lines:** remove duplicate lines, sentences or items; sort; shuffle; number; join or split; keep or remove lines that contain a word.
- **Find:** find and replace, with whole words and same capitals.
- **Count:** words, characters, sentences, reading and speaking time, the words used most, and whether the text fits in an SMS, an X post or your own limit.

## Good to know
- **Names:** in a text that was all capitals, the app can't know which words are names. Write them in "Always write these words so"; the list is remembered on your device.
- **SMS:** one special letter or sign, such as ₦, ẹ or an emoji, makes each SMS hold 70 characters instead of 160.
- **Your text** stays in this tab until you close it, even if the page reloads (up to about 2 million characters). It is not saved after that.
- Words are counted much like Microsoft Word does, but programs differ a little. If a limit matters, check it where you will send the text.

## What it can't do
- It does not check spelling or grammar, translate or rewrite.
- From a Word file it takes only the text, not the look or pictures. Old .doc files and PDFs can't be opened here.
- Title Case follows common English rules; other languages write titles differently.
- Joining cut lines is a good guess. Hyphens at the end of a line are removed, so "well-known" cut there becomes "wellknown". Read the result once.
- Find has no search patterns (regular expressions).
- Very big texts (over 1 MB) take a moment on a slow phone.
- Tested in Chromium. Not yet tested on real phones, in Safari or Firefox.

## How it works
`logic.js` holds all text work. `docs.js`, `zip.js` and `xml.js` read Word files; they come from `packages/office`, so edit them there. No outside libraries.
