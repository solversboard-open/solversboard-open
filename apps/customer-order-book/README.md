# Customer Order Book

Orders, measurements, deposits and collection dates for tailors, bakers, caterers, printers, repairers, laundries and other small workshops. No account, nothing is uploaded, works offline after the first visit.

## How to use

1. **Start:** choose what you do. The app suggests the steps of your work and the questions to ask, such as fabric, flavour or fault. You can change all of it under **Shop**.
2. **New order:** customer, what they want, price, the day it must be ready, photos and the deposit. **First free day** finds a day with room for one more order.
3. **Measurements:** press **Take measurements** in the order or on the customer's page. Each customer can have several, for example for their children. An order keeps the measurements it was made with, even when you measure again later.
4. **Today** shows what is late, due today and tomorrow, ready to collect, and collected but not fully paid.
5. Move an order on with **Next step**. Write down payments with **Payment**.
6. **Message** writes the words for you: order received, fitting, ready, late, still to pay, thank you. Send them with WhatsApp or copy them.
7. **Print:** work list, job tickets for the workshop (no prices, no phone number), customer slips, tags, who owes, money received, and empty order forms to fill in by hand.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Set **Most orders for one day** and your closed days under Shop. The order form then warns you when a day is full.
- Set your **country code**, so WhatsApp also opens for numbers that start with 0.
- A new order's form is kept while you type, also when the page closes.
- What the materials cost you is only for you. It is never on a slip, ticket or message.
- Payments are cancelled, not deleted, so the book stays honest. Only a cancelled order without payments can be deleted.
- Measurements can be fractions (34 1/2) or ranges (36-40). Switching between inches and centimetres converts numbers; ranges and words stay as they are.
- A backup is one file with all orders and, if you like, all photos. Clearing the browser removes everything, so save one often.

## Limits

- One business in each browser, up to 10,000 orders, 5,000 customers and 6 photos for each order. Photos are made smaller (1,400 dots on the longer side).
- Phones do not share the book by themselves. You can carry it over with a backup file; if two phones write new orders at the same time, two orders can get the same number.
- No reminders by themselves: use the calendar file. Messages are never sent without you.
- The app writes payments down. It never moves money, and slips are not tax invoices: use the Invoice Maker for those.
- Suggested steps, questions, measurements and messages are in English. You can write your own words.
- Not yet: stock of cloth or parts, several items with different days in one order, a drawing on the photo.

## Files

- `logic.js`: orders, money, days, form, measurements, lists, calendar file; `trades.js`: suggestions for each trade
- `sheet.js`: printed pages; `store.js`: keeps records and photos in the browser (IndexedDB); `app.js`: the page; `words.js`: every word it shows
- Shared: `money.js`, `paper.js`, `font.js`, `type.js`, `bytes.js`, `sheets.js`, `zip.js`, `xml.js`
- `vendor/noto-sans.js`: a cut-down Noto Sans font (OFL-1.1) for the PDFs
