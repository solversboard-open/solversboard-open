# Photo Print and Collage Maker

Make a collage, print different photos on one sheet at their real size, make a contact sheet, or put borders around your photos. Free, no watermark, no account. It works offline after the first visit.

## How to use
1. Add your photos.
2. Choose what to make:
   - **Collage:** all photos on one page. Pick a layout, then drag the space between photos to change their sizes. Page sizes for paper and for social media posts.
   - **Print sheet:** photos at their real size, such as 10 × 15 cm or 35 × 45 mm. Each photo can have its own size and number of copies. The app fits them on as few sheets as it can and draws cutting lines.
   - **Contact sheet:** many small pictures with file names or numbers.
   - **Borders:** a border around each photo, an instant-photo frame with words, or a new shape (square, story) without cropping.
3. Tap a photo to select it. Then drag it to choose the part that shows, zoom, turn, swap or remove it.
4. Download a PDF for printing, or pictures.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- **Printing at the right size:** choose "Actual size" or 100 % in the print window. "Fit to page" makes photos smaller.
- Printers often can't print the outer few millimetres of the paper. Keep a paper margin of about 5 mm.
- The app says when a photo has too few pixels to print sharply (under 150 dots per inch).
- Pages are saved at 300 dots per inch. A3 is slightly lower, because some phones can't draw larger pictures.
- Photos and settings stay in this browser until you remove them. Clearing the browser's data deletes them, so keep your originals.

## What it can't do
- For official passport photos use the Passport Photo Generator: this app does not check any rules.
- iPhone HEIC photos open only in browsers that can read them (Safari can). Save them as JPEG otherwise.
- Colours are saved for screens (RGB). Print shops that ask for CMYK must convert the file.
- One title per collage; no stickers or free text. Up to 60 photos in a collage and 300 in total.
- The handwriting style depends on the fonts on your device.
- Borders on very large photos: the saved picture has at most 16.7 million pixels.
- Tested in Chromium. Not yet tested on real phones, in Safari or Firefox, or on a real printer.

## How it works
`logic.js` works out where everything goes, `paint.js` draws it, `store.js` keeps the photos. `paper.js`, `font.js`, `bytes.js` and `zip.js` are shared files; edit them in `packages/`. No libraries and no network requests.
