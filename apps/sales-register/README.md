# Sales Register

Write down every sale of a small shop in a few taps, and know at the end of the day what you sold, what you earned and what should be in the cash drawer. For shops, stalls, kiosks, salons, food sellers and anyone who still uses a notebook.

## How to use

- **Sell:** tap products to put them in the basket, change the number or the price (bargaining, or goods by weight), and tap **Take payment**. Cash shows the change to give. "Pays later" writes down who owes you, also when a part is paid now. **Other amount** sells something that is not on your list.
- **Receipt:** after each sale you can send the receipt as text (WhatsApp, SMS, email) or print it.
- **Day:** sales, profit and costs of one day. Write down money you paid out, took or put in, then count the cash: the app says how much is missing or too much. "Share this day" makes a short summary to send.
- **Products:** prices, cost prices, barcodes and stock. Paste a list, or open an Excel or CSV file, for example from the Price and Profit Calculator.
- **Debts:** who owes you, since when, payments and a friendly reminder to send.
- **Reports:** a week, month, year or your own dates, with the best sellers. Save everything as Excel or CSV.
- **Shop:** your shop's name for receipts, the currency and backups.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Save a backup often.** Everything is only in this browser on this device. If the phone is lost or the browser data is cleared, only a backup file brings your sales back. The Day page reminds you every week.
- A cancelled sale stays in the list, crossed out, so nothing disappears quietly. It no longer counts.
- Profit is counted only for goods with a cost price; the others are named under the figures. Discounts are taken off the profit.
- Stock counts down with every sale once you have written down how many you have. The app never stops you from selling.
- The start of the cash drawer is what was counted the last time. You can change it.
- A barcode scanner that types like a keyboard works in the search box. The camera can't scan barcodes here.

## Limits

- One device. Two phones can't share live sales. A backup file from one phone can be opened on another and the sales are joined, but both may then have used the same receipt numbers.
- No sales tax lines on receipts, no refunds of part of a sale (change the sale instead) and no separate sellers with passwords.
- Receipts are plain. If your country has rules for receipts or tax machines, this app does not replace them.
- Printing goes through the browser. Small receipt printers work only if your device can print to them; this was not tested with real printers.
- Changing the currency does not convert amounts.

No account, no internet needed after the first visit, no AI.

## Development

`logic.js` adds everything up from small records and has tests in `app.test.mjs`; `store.js` keeps them in IndexedDB; `words.js` holds every word shown. `money.js`, `goods.js`, `sheets.js`, `zip.js` and `xml.js` are copies from `packages/`; edit them there.
