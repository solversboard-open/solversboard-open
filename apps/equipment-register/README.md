# Belongings and Equipment Register

A list of what you own: at home, in a school, a church, an office or a workshop. With photos, loans, services, counting and labels.

## How to use
1. **Add a thing.** Only the name is needed. Photo, place, price, serial number and guarantee make the list useful later. “Save and next” keeps the place and the kind.
2. **Lent out:** who has what, how many pieces, and when it is due back. Copy a reminder for WhatsApp or SMS, or print a slip to sign.
3. **Coming up:** loans that are due, services every so many months, guarantees that end. Save them as a calendar file.
4. **Count:** walk around and tick what you see, or scan the labels with the phone camera or a USB scanner. The result shows what is missing and what stands in the wrong place.
5. **Print:** a list, a list with photos for an insurance, totals by place and kind, who has what, a list to tick by hand, and labels with QR codes (plain paper to cut, four A4 and two Letter label sheets).

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Worth now** is the price you typed, or your own amount. With “Lasts (years)” it goes down evenly from the price to zero. An insurance may count differently.
- **Labels** hold the number, and the name and phone number from “More”. Anyone who scans one can read them. Leave the phone number empty if you don’t want that.
- A guarantee date, a price and a photo of the receipt help most when something is stolen or burnt. **Keep a backup and the photo list somewhere else than the things themselves.**
- Things you sold or gave away stay in the register under “No longer mine”.
- An Excel or CSV list can be read in; the app’s own Excel file too (without photos, loans and services: use the backup for those).

## Limits
- Up to 20,000 things with 6 photos each, as far as your browser has room. Photos are made smaller (1,400 pixels).
- 500 photos in one PDF. Choose a place to print the rest.
- One register in each browser. No sharing between phones except by backup file.
- It does not remind you by itself: use the calendar file.
- It does not find out what something is worth, and it is no proof by itself that you own it. Keep receipts.

## Privacy
Everything stays in this browser. The app makes no network requests. The backup file is not locked: use File Locker if others can reach it.

## For developers
`logic.js` has the records (owner, item, loan, service, check) and what follows from them: `pieceWorth`, `away`, `due`, `counted`, `byCode`, `readItems`. `sheet.js` prints with the shared `report.js`; `LABELS` has the label sheets in mm. Records and photos are kept with `records.js` in IndexedDB; the backup is a zip. Vendored: a cut-down Noto Sans font (OFL-1.1) for the PDFs, and jsQR (Apache-2.0) to read the labels, because most browsers can’t read QR codes themselves.
