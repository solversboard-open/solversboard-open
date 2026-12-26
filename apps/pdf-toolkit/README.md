# PDF Toolkit

Everything for PDFs in one app: put files together, sort, turn and split pages, watermark, compress, fill in forms and sign them, and scan paper. Free, no account, no watermark of ours. Your documents are never uploaded: everything happens on your device, also without internet after the first visit.

The bar at the top has the tools. What is open comes along when you go to another tool, so you can fill in a form, add a scanned letter and make the whole file smaller.

## Pages
1. Choose or drop PDFs and photos, as many as you like. All their pages stand side by side, in one row of order.
2. Press the pages you mean, or type them (`1-3, 5`). Turn, move or delete them; every step can be undone. With a mouse you can also drag pages.
3. Save all pages as one PDF, only the chosen ones, cut the file after chosen pages, or make a PDF of each page or every few pages (a `.zip`).

Photos become pages in A4, US Letter or their own size.

**Watermark:** words from corner to corner, in the middle, at the top or bottom, and page numbers. You see them on the pages before you save.

**Compress:** *Shrink the pictures inside* keeps the text sharp and searchable. *Turn pages into pictures* saves the most on scans, but the text can no longer be selected. If the result is not smaller, the file is saved without compressing, and the app says so.

**Good to know**
- A PDF with a password opens when you know it. Its pages are put in as pictures, and the new file has no password. Files whose maker allows neither changing nor printing are refused.
- A single file whose pages stay in their order keeps its form boxes and contents list. When files are joined, form boxes no longer work as a form: fill them in first.
- Pages are not kept after you close the app. Save first.

## Fill and sign
1. Choose a PDF.
2. If it is a real form, its boxes turn purple. Tap one and type, tick or choose.
3. For anything else, such as a scanned form, pick **Text**, **Tick**, **Cross**, **Date** or **Signature**, then tap the page. Drag to move, or use the arrow keys on the ✥ handle. **Space letters** spreads text over forms with one box per letter.
4. Draw your signature, type it, or lift it from a photo of your signature on paper.
5. Press **Download PDF**. You get a final copy named `<name>-filled.pdf`; your original is not changed.

**Good to know**
- In the saved copy the form boxes become part of the page, so it looks the same everywhere and can't be edited as a form. Keep the original if you may need to change something.
- Everything happens on your device. What you type is **not saved** until you download. Only a signature is remembered, and only if you tick the box; you can delete it at any time.
- Text shrinks to fit its box. A box turns red when the text is still too long.
- The original page is kept as it is: text stays sharp and selectable.
- Turned and cropped pages work, and so do letters such as ₦, ọ, ẹ and ṣ.

**Limits**
- **The signature is a picture.** It is not a certified digital signature (with a certificate), which some offices ask for. Check what the receiver accepts. Only sign for yourself.
- Changing a PDF that already carries a digital signature makes that signature invalid. The app warns you when it finds one.
- Protected PDFs (you need the password, if there is one) are saved as pictures of their pages, without a password. They look the same, but the printed text can't be selected. If the maker allows neither filling, changing nor printing, the app refuses.
- Old Adobe XFA forms don't work; the app says so.
- Sums and checks built into some forms don't run, so work out totals yourself.
- List boxes you change show only what you chose.
- Letters outside Latin, Greek and Cyrillic are saved as small pictures.
- There is no white-out tool: this app adds to a page and never hides what is printed on it.

## Scan paper
1. Press **Scan with camera** and take one picture per page, or choose, drop or paste photos you already have. Lay the paper flat on a darker surface with all four corners in view.
2. The page is found, straightened and cleaned: shadows go, the paper turns white and the writing gets dark. If the edges were not clear, the app says so. Drag the four corners onto the paper, or move them with the arrow keys (Shift for bigger steps).
3. Choose a look: clean colour, black and white (small files), grey, or the photo as it is. Turn, move or delete pages.
4. Download one PDF, download pictures, or share the PDF from your phone.

**Good to know**
- **Upload limits:** set a largest file size (200 KB to 5 MB) and the quality is lowered only as far as needed. Check afterwards that the text can still be read.
- **ID cards:** photograph the front and back, then choose "Two pages" under "On each sheet". Cards are placed in their real size.
- **Page shape:** the real shape is worked out from the photo. Pages close to A4 or US Letter become exactly that. You can also choose the shape yourself.
- **Kept pages:** your pages stay in this browser until you delete them or press "Start again". Do that on a shared computer.

**Limits**
- It does not read text: the PDF contains pictures, so you can't search it or copy words from it.
- Folds, creases and strongly bent pages (thick books) are not flattened. Glare and blur can't be repaired.
- White paper on an equally white table may need its corners dragged.
- In the clean looks, photos and pale colours on a page get lighter. Use "Photo" when colours matter.
- Some offices only accept scans made in a certain way. Check their rules.

## In general
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- No text recognition, no turning a PDF into Word, no old Adobe XFA forms.
- Large files need memory: on a phone, work with a few hundred pages at most.
- Tested in Chromium on computer and phone sizes. Not yet tested on real phones, in Safari or in Firefox.

## Vendored libraries (why they are here)
Reading and writing PDFs correctly is a large job, so two well-known open-source libraries are included instead of written again. They run on your device and make no network requests. Versions, licences and checksums are in `vendor.json` and checked by CI. They make this app larger than most (about 2 MB, once).

| Library | Version | Licence | Used for |
|---|---|---|---|
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | copying, turning, marking and filling pages |
| [PDF.js](https://github.com/mozilla/pdf.js) | 3.11.174 | Apache-2.0 | showing pages, reading form boxes |
| Noto Sans, selected letters | 0.4.2 | OFL-1.1 | letters for filled forms, such as ₦, ọ and ṣ |

## How it works
Each tool has its own page: Pages, Watermark and Compress in this folder, the others in `fill/` and `scan/`. `tools.js` takes files from one to the next. `logic.js` has the page sums, `shrink.js` makes JPEG pictures inside a PDF smaller. In `scan/`, `find.js` looks for edges, then straight lines (Hough transform), then the best four-sided shape; `flatten.js` measures the sheet's real shape (Zhang and He's method), straightens it and divides out the light on the paper; `store.js` keeps the pages. Classic algorithms, no AI. `paper.js`, `font.js`, `bytes.js`, `zip.js`, `tools.js`, `empty.js`, `example.js` and `fill/ink.js` are shared files; edit them in `packages/`.
