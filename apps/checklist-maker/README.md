# Checklist and Inspection Maker

Make a list once and use it again and again: cleaning, moving house, handing over a flat, a vehicle before driving, a shop, a kitchen, a building site, fire safety. Go through the points on your phone, add photos and tasks, let people sign, and save a report.

## How to use it

1. Take one of the ten **ready-made lists** or make your own. You can paste many points at once: one on each line, and a line with `#` in front (or a colon at the end) begins a new part.
2. Each point has its own kind of answer: a tick, OK or not OK, a number with limits (such as a fridge between 2 and 8 °C), one of several words, or free words. A point can ask for a photo.
3. Press **Start**. The app makes a new check from the list, so the list is never used up. Everything is saved while you tap.
4. **Note, photo, task** under a point keeps what you saw and what must be done, by whom and until when. Open tasks wait under **Today** until you mark them as done.
5. Let people **sign** with a finger, then press **Finish**. The app says what is still missing.
6. Save the report as **PDF** (with photos and signatures) or **Excel**, or copy it as text for a message.

Lists can come back every day, week, month or year. **Dates for my calendar** saves them, with open tasks, as a file for your calendar app. You can also print an empty list and fill it in by hand.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- A check is compared with the finished one before it of the same list. If the first line at the top is filled in (such as Address or Vehicle), only checks with the same words there are compared.
- Changing a list never changes older checks.
- If something is changed after somebody signed, the report says so next to the signature. If a finished check is opened again, the signatures are taken out and the report says that it was changed.
- “Share that is OK” counts only points that are OK or not OK. Points without limits, free words and N/A are left out.
- “Finished” shows which points of a list are not OK most often.
- One list can be saved as a file and opened on another device. A backup has everything, with photos and signatures.

## Limits

- The ready-made lists are examples written by us. They are not official rules and not complete. Check what the law, your insurer or your workplace asks for.
- A drawn signature is a picture, not a certified digital signature. Whether it is enough depends on your country and on what it is for.
- The app does not remind you by itself: use the calendar file.
- Several people can't work on one check at the same time, and phones don't share by themselves (there is no server).
- Up to 400 points in a list and 6 photos for each point. The browser decides how much room there is for photos: save a backup now and then.
- Words are in English. Your own lists can be in any language, but the PDF has no Arabic, Chinese or Indian letters.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`logic.js` holds the records (`me`, `list`, `run`) and everything worked out from them, `papers.js` the report, empty list, Excel rows and message, `starters.js` the ready-made lists as text. Storage: IndexedDB `sb-open-checklist-maker` through `records.js`. The Noto Sans font is in `vendor/` (see `vendor.json`), because PDF files need the letters inside. Tests: `node --test apps/checklist-maker/app.test.mjs`.
