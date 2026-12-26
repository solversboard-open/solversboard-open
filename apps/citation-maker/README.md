# Reference and Citation Maker

Reference lists and citations for essays, projects and theses in seven styles: APA 7, MLA 9, Chicago (notes, or author and date), Harvard (Cite Them Right), Vancouver and IEEE.

## How to use
1. **Choose the style** your school asks for. You can change it later; the whole list changes with it.
2. **Add a source:** say what it is (article, book, chapter, web page, newspaper, thesis, report, conference paper, video) and type the details. The finished reference shows while you type.
3. **Or paste:** in Google Scholar tap *Cite*, then *BibTeX*, copy everything and paste it here. Files from Zotero, Mendeley, EndNote and PubMed (`.bib`, `.ris`, `.nbib`, `.enw`, CSL `.json`) work too.
4. **In the text:** choose a source and a page, and copy the citation: in brackets, in the sentence, or as a footnote.
5. **Check my text:** open your essay (`.docx` or text). The app shows citations that are missing in the list, wrong years, and sources you never cite.
6. **Copy the list** into Word or Google Docs, or save it as a Word, `.bib` or `.ris` file.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **It can’t look anything up.** The app works offline, so it can’t find the details of a book from its title or DOI. That also means nobody sees what you write about.
- **Capital letters** in titles are set for the style. In APA, Harvard, Vancouver and IEEE most words become small. The app knows common countries, towns and peoples; for other names, tap them under the preview to keep the capital.
- **Finished references** pasted as plain lines are read by guessing. They are marked “please check” until you open and save them.
- **Same author, same year** becomes 2020a and 2020b by itself, and people with the same family name get their initials.
- In Vancouver and IEEE the list keeps your order, because sources are numbered as they first come in the text.
- If your department has its own guide, the guide wins. Schools change these styles more often than you would think.

## Limits
- Up to 1,000 sources in a list and 200 lists.
- No laws and court cases, music, pictures, interviews, social media posts or datasets as kinds of their own. Choose the closest one and check it.
- The check looks for names, years and numbers in brackets. For MLA it also looks for names in the text; for footnotes it only sees whether the author’s name comes up. Unusual ways of citing can be missed.
- It does not work inside Word: you copy citations over. No tool for “ibid.”.
- The styles themselves are in English (*edited by*, *Accessed*), whatever language you write in.

## Privacy
Everything stays in this browser. The app makes no network requests. The essay you check is not saved.

## For developers
`cite-parts.js` reads names, dates, pages and sets capital letters. `cite-style.js` has the rules of the styles; `reference`, `citation` and `arrange` (order, letters, initials, numbers) give pieces with or without italics. `cite-read.js` reads and writes BibTeX, RIS and others, `essay.js` compares a text with the list, `cite-list.js` finishes the list, `logic.js` keeps lists. The `cite-` files are shared (`packages/cite`). The output was compared with the official CSL style files through citeproc-js for 27 sources; the differences that are left are on purpose (videos, reports and conference papers follow the printed manuals). No vendored files.
