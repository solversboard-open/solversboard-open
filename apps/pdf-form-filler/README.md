# PDF Form Filler and Signer

Fill in and sign any PDF on your own device: no printing, no upload, no account, no watermark.

## How to use
1. Choose a PDF.
2. If it is a real form, its boxes turn purple. Tap one and type, tick or choose.
3. For anything else, such as a scanned form, pick **Text**, **Tick**, **Cross**, **Date** or **Signature**, then tap the page. Drag to move, or use the arrow keys on the ✥ handle. **Space letters** spreads text over forms with one box per letter.
4. Draw your signature, type it, or lift it from a photo of your signature on paper.
5. Press **Download PDF**. You get a final copy named `<name>-filled.pdf`; your original is not changed.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- In the saved copy the form boxes become part of the page, so it looks the same everywhere and can't be edited as a form. Keep the original if you may need to change something.
- Everything happens on your device. What you type is **not saved** until you download. Only a signature is remembered, and only if you tick the box; you can delete it at any time.
- Text shrinks to fit its box. A box turns red when the text is still too long.
- The original page is kept as it is: text stays sharp and selectable.
- Turned and cropped pages work, and so do letters such as ₦, ọ, ẹ and ṣ.

## Limits
- **The signature is a picture.** It is not a certified digital signature (with a certificate), which some offices ask for. Check what the receiver accepts. Only sign for yourself.
- Changing a PDF that already carries a digital signature makes that signature invalid. The app warns you when it finds one.
- Protected PDFs (you need the password, if there is one) are saved as pictures of their pages, without a password. They look the same, but the printed text can't be selected. If the maker allows neither filling, changing nor printing, the app refuses.
- Old Adobe XFA forms don't work; the app says so.
- Sums and checks built into some forms don't run, so work out totals yourself.
- List boxes you change show only what you chose.
- Letters outside Latin, Greek and Cyrillic are saved as small pictures.
- There is no white-out tool: this app adds to a page and never hides what is printed on it.
- Tested in Chromium only so far, not yet on Safari, Firefox or real phones.

## Built with
[pdf-lib](https://pdf-lib.js.org/) (MIT) writes into the original PDF, [PDF.js](https://mozilla.github.io/pdf.js/) (Apache-2.0) shows pages and reads form boxes, and a cut-down Noto Sans (OFL-1.1) supplies the letters. Writing a safe PDF reader from scratch would be unreasonable. They make this app larger than most (about 2 MB, once).
