# Attendance Register

Mark who came to a class, church service, club, meeting or shift. See who is missing often, and save the register as Excel, CSV or PDF. Free, no account. It works offline after the first visit.

## How to use
1. Paste your list of names, or open an Excel or CSV file.
2. In **Take attendance**, tap P (present), L (late), A (absent) or E (excused). Tap again to clear. **Rest present** marks everyone else in one tap. **One by one** shows one big name at a time.
3. In **Reports**, see percentages, who needs attention, and download the register.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **ID cards:** type a number and press Enter, use a USB card scanner, or scan QR codes with the camera. Cards from our ID Card Maker work when their code holds the person's number or name. Set a time after which scanned people are marked late.
- **Percentage:** present ÷ (present + late + absent). You choose how late and excused count. Days when a person was not marked are left out, so people who join later are not punished.
- **Minimum:** set one, such as 75%, to see who is below it. Check your school's or employer's own rule; this app is not official.
- **Several sessions a day** are possible, such as Period 1 and Period 2.
- **Copy summary** gives a short text for a message, with the names of absent people.
- **Empty sheet to print** is for days without power.
- **Left:** tick this for people who leave. Their old marks stay.

## What it can't do
- Two phones can't mark the same register live; that would need a server. To move a register, save a backup and open it on the other device. The newest version of a register replaces the older one; marks from two devices are not mixed.
- Registers are saved in this browser only. Clearing the browser's data deletes them. Save backups.
- Scanning a card proves only that the card was there, not the person.
- The camera reads QR codes, not barcodes. USB scanners read both.
- Up to 1,000 people in a register.
- Names are personal data. Ask for permission where your law or school requires it, and keep backup files safe: they are not encrypted.
- Tested in Chromium with a test camera. Not yet tested on real phones, in Safari or Firefox, or with a real USB scanner.

## How it works
`logic.js` counts, `sheet.js` draws the PDF, `scan.js` reads the camera. Shared files come from `packages/`; edit them there. Two files are included from others: jsQR (Apache-2.0) finds QR codes in camera pictures, which would be unreasonable to rewrite, and a cut-down Noto Sans font (OFL-1.1) so that PDFs show names such as Ṣọlá correctly.
