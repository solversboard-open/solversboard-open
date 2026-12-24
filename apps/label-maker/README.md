# Label and Envelope Maker

Product labels, price tags, address labels, name badges, parcel labels and addressed envelopes, made on your own device.

## How to use
1. Choose **Labels** or **Envelopes**, and for labels the kind you need.
2. Type the words, or choose **From a list** and paste from Excel, open an .xlsx or .csv file, or paste addresses with an empty line between them. The columns are put on the label for you; change this with the words in curly brackets, such as `{price}`.
3. Choose your label sheet, plain paper to cut yourself, a label printer, or type the sizes of your own sheet.
4. **Download PDF** and print at "Actual size" or 100%. "Picture of this one" gives one label as a PNG, for label printer apps that only take pictures.

## Good to know
- Words are made as large as fits, up to the size you choose. If they can't fit, the app says so.
- `{number}` counts on by itself on every label, `{date}` is a date you choose, and `{until}` is a number of days later, for "best before". A line with only empty columns is left out.
- "Copies from column" prints as many of each label as your list says; empty or 0 prints none.
- "Start at label" uses up a sheet with some labels already gone.
- If the print sits a little off, print the test page on plain paper, hold it with a label sheet against the light, and type how far to move it.
- Codes: QR code, shop barcodes (EAN-13, EAN-8, UPC-A) and Code 128. The app makes the bars; it can't give you a number. Shops usually need numbers bought from GS1.
- Designs and lists are saved in this browser until you delete them. Nothing is sent anywhere.

## Limits
- The ready-made sheets follow published sizes. The codes are Avery numbers for comparing; this app has nothing to do with Avery. Test one page on plain paper first.
- Up to 5,000 labels or envelopes at a time.
- One layout for all words: they can't be dragged around, and there is one picture for all labels.
- The app does not know what a food, medicine or parcel label must say by law, and it makes no postage or courier labels. Check the rules where you sell.
- The page can't choose paper for you: set the envelope or label size in the print window. Printers take envelopes in different ways, so try a plain sheet first.
- Your own sizes are typed in millimetres (1 inch is 25.4 mm).

## Vendored files
See `vendor.json`. `noto-sans.js` is the font for the PDF, with the naira sign and letters of many languages.
