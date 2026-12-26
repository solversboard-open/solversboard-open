# Fees, Dues and Rent Register

Who should pay, who has paid and who still owes, for schools, churches and mosques, associations and landlords. No account, nothing is uploaded, works offline.

## How to use

1. **New book**: choose what it is for, its name and the currency. You can keep up to 50 books.
2. Add the people one by one, paste a list, or open an Excel or CSV file. A **Balance** column takes over what they owe from before.
3. **Charges**: say what they should pay and when: once, on certain days (school terms), every week, month, 3 or 6 months, or year; for everyone, some classes, or chosen people. Some can pay a different amount.
4. **Write down a payment**. A numbered receipt opens at once: save or share it as a picture, print two copies, or copy it as text.
5. **Overview** shows what is owed today, who is late and what came in.
6. **Print**: payment notices (two on a sheet), statements, who owes, money received, receipts, and a list to tick by hand.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- A payment covers the oldest open amount first. Choose a charge under **For** to change that. What is left over counts as paid ahead.
- Someone is late from the day after the due day.
- **Paste payments** reads bank statement lines or typed lines such as `Ada Obi 5,000 12/3 cash`. It finds people by number or by at least two of their names. You check everything before it is added.
- Entries are cancelled, never deleted, so receipt numbers stay complete.
- For a rise, open the charge and tap **New amount from a day**. Older amounts stay as they were.
- **Extra charge** is for fines, damage or a deposit; **Discount** for a scholarship or a waived amount.
- **Start the next year** makes a new book with the same people and what they owe or have paid ahead.
- WhatsApp opens only when you tap it, with the message ready. You send it yourself. The phone number needs its country code.

## Limits

- It writes payments down. It never moves money and can't check with the bank that money has arrived.
- It is not a full accounting system: no costs, taxes or salaries. Its receipts may not be enough as tax invoices in your country.
- One device at a time. To work on another one, take the backup file with you.
- No messages are sent by themselves, and no reminders come while the app is closed. Use the calendar file for due days.
- Anyone who can use your browser can read the book.
- Up to 1,500 people, 200 charges and 20,000 entries in a book. The browser's own storage (about 5 MB) may be full earlier; the app says so.
- Notices for a very large school (600 students, 300 pages) can take about half a minute on an old phone.
- Amounts in words on receipts are in English.
- Not yet: late fines by themselves, several people working together, other languages.

## Privacy

Everything stays in this browser. Clearing the browser's data removes your books: save a backup often.

## Files

- `logic.js`: charges, accounts, reading lists and payments, amounts in words, calendar file
- `sheet.js`: receipts and printed pages; `app.js`: the page; `words.js`: every word it shows
- Shared: `money.js`, `keep.js` (saving), `paper.js`, `font.js`, `type.js`, `bytes.js` (PDF), `sheets.js`, `zip.js`, `xml.js` (Excel)
- `vendor/noto-sans.js`: a cut-down Noto Sans font (OFL-1.1), so PDFs show ₦ and names such as Ọlá
