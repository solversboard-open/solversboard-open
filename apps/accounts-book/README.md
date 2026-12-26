# Accounts Book

Bookkeeping in plain words for a small business, church, mosque, school, association or home. You write down what comes in and what goes out. The app keeps both sides of every entry, so the report at the end of the year adds up.

## How to use
1. **Start a book:** what it is for, the first day, and how much was in the cash box and the bank on that day. Usual categories are there and can all be changed. Or press *Try an example*.
2. **Write down** money in, money out and money moved (for example cash paid into the bank). Take a photo of the receipt. One payment can be shared over several categories.
3. **Owed:** what others owe you and what you owe, with a last day. Press *Paid* when money moves; parts are fine. A reminder can be copied.
4. **Bank check:** type what the bank says and tick what is on the statement. When the difference is 0, your book is right. A statement as Excel or CSV can be read: known entries are ticked, new ones can be written down in one go.
5. **Reports:** money in and out, income and costs, what you own and owe, funds, open bills, plan and reality, or one account. All in one PDF with lines to sign, or as Excel.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Funds** are for money kept for one purpose, such as a new roof. The report shows what each fund got, spent and still has.
- **Things you own and loans:** buying a vehicle is not a cost, the money becomes something you own. A loan is not income. Choose the right kind of category and the report does the rest. *Lost value* writes down that things get older.
- **Bills** count on their day or only when they are paid. You can choose this in the reports.
- **Close a time** after a report is approved. Entries up to that day can no longer be changed by mistake. Anyone using this browser can open it again.
- **Entries are cancelled, never deleted,** so the numbers stay complete.
- **An old cash book** from Excel or CSV can be read under *Bank check*, also with its categories.
- **From our other apps:** open a backup file of Sales Register, Fees Register or Payroll Maker under *More*. Sales and fees come in as one sum a day, finished pay runs as pay and deductions. Open a newer file later and only what is new or changed is added.
- **For an accountant:** the Excel file also has every entry with debit and credit, and all balances.
- Payment vouchers and receipts can be printed from each entry. The amount in words is in English.

## Limits
- It keeps records. **It gives no tax or legal advice, files nothing, and is not an audit.** Rules for reports differ by country and kind of organisation. Ask an accountant what you must hand in.
- The app guesses the category of bank lines from your earlier entries. Check them.
- One currency for each book. Bank statements as PDF can’t be read; ask the bank for Excel or CSV.
- Up to 50,000 entries in one book and 20 books. No stock (goods are only a sum), and no sharing between people except by backup file.
- Loan repayments that Payroll Maker takes from pay are not written down by themselves.

## Privacy
Everything stays in this browser, also the photos. The app makes no network requests. Save a backup every month and keep it somewhere else.

## For developers
`logic.js` turns every entry into sides that add up to 0 (`postings`) and works all reports out from them. Money is counted in whole small units. `papers.js` writes each report once as blocks; the page, `sheet.js` (PDF) and the Excel file show the same blocks. `bank.js` reads statements, `bring.js` reads backups of our other apps, `spell.js` writes amounts in words. Records and photos are kept one by one in IndexedDB (`records.js`). Vendored: a cut-down Noto Sans font (OFL-1.1) for the PDFs, because the fonts built into PDF readers have no naira sign.
