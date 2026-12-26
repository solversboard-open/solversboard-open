# Document Scanner

Turn phone photos of paper into straight, clean PDF pages. Free, no account, no watermark. It runs on your device, and works offline after the first visit.

## How to use
1. Press **Scan with camera** and take one picture per page, or choose, drop or paste photos you already have. Lay the paper flat on a darker surface with all four corners in view.
2. The page is found, straightened and cleaned: shadows go, the paper turns white and the writing gets dark. If the edges were not clear, the app says so. Drag the four corners onto the paper, or move them with the arrow keys (Shift for bigger steps).
3. Choose a look: clean colour, black and white (small files), grey, or the photo as it is. Turn, move or delete pages.
4. Download one PDF, download pictures, or share the PDF from your phone.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- **Upload limits:** set a largest file size (200 KB to 5 MB) and the quality is lowered only as far as needed. Check afterwards that the text can still be read.
- **ID cards:** photograph the front and back, then choose "Two pages" under "On each sheet". Cards are placed in their real size.
- **Page shape:** the real shape is worked out from the photo. Pages close to A4 or US Letter become exactly that. You can also choose the shape yourself.
- **Kept pages:** your pages stay in this browser until you delete them or press "Start again". Do that on a shared computer.

## What it can't do
- It does not read text: the PDF contains pictures, so you can't search it or copy words from it.
- Folds, creases and strongly bent pages (thick books) are not flattened. Glare and blur can't be repaired.
- White paper on an equally white table may need its corners dragged.
- In the clean looks, photos and pale colours on a page get lighter. Use "Photo" when colours matter.
- Some offices only accept scans made in a certain way. Check their rules.
- Tested in Chromium, mostly with made-up test photos. Not yet tested on real phones, in Safari or in Firefox.

## How it works
`find.js` looks for edges, then straight lines (Hough transform), then the best four-sided shape. `flatten.js` measures the sheet's real shape (Zhang and He's method), straightens it and divides out the light on the paper. These are classic algorithms: no AI, no downloads, no network requests. `store.js` keeps pages in IndexedDB. `paper.js`, `font.js`, `bytes.js` and `zip.js` are shared files; edit them in `packages/`.
