# Shop Book

The till and the stock book of a small shop in one. Write down every sale in a few taps, know what should be in the cash drawer and who owes you, and see what is left, what to order and what suppliers are still owed. For shops, stalls, kiosks, salons, pharmacies, kitchens, stores and anyone who still uses a notebook. No account, nothing is sent anywhere, no AI, works offline after the first visit.

The bar at the top has the two tools. You can use only one of them: **Sales** works without the stock book, and **Stock and suppliers** works without the till.

## How the two work together

- Goods are one list. What you add under Sales is there under Stock and suppliers and the other way round. Goods without a price stay in the stock book only. When both were changed, the later change counts.
- Every sale is taken off the stock by itself, at the place where the till sells. Changing or cancelling a sale changes the stock too. In the stock book these entries say “from the till” and can’t be changed there.
- Goods you never counted or received show no amount, and selling them never makes one below zero.
- Once you write down deliveries with a price, the cost price under Sales is worked out from them.
- **If you used Sales Register and Stock Book before**, everything you saved is still here. Where both already had goods of their own, the app asks first: joined, sales count from that moment on, amounts the stock book knows stay, and sales you had taken over by file are not counted twice. Or keep them apart.
- **One backup** has both, from either page. Old backup files of the two apps can still be opened.

## Sales

- **Sell:** tap products to put them in the basket, change the number or the price (bargaining, or goods by weight), and tap **Take payment**. Cash shows the change to give. "Pays later" writes down who owes you, also when a part is paid now. **Other amount** sells something that is not on your list.
- **Receipt:** after each sale you can send the receipt as text (WhatsApp, SMS, email) or print it.
- **Day:** sales, profit and costs of one day. Write down money you paid out, took or put in, then count the cash: the app says how much is missing or too much. "Share this day" makes a short summary to send.
- **Products:** prices, cost prices, barcodes and stock. Paste a list, or open an Excel or CSV file, for example from the Price and Profit Calculator.
- **Debts:** who owes you, since when, payments and a friendly reminder to send.
- **Reports:** a week, month, year or your own dates, with the best sellers. Save everything as Excel or CSV.
- **Shop:** your shop's name for receipts, the currency and backups.

### Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Save a backup often.** Everything is only in this browser on this device. If the phone is lost or the browser data is cleared, only a backup file brings your sales back. The Day page reminds you every week.
- A cancelled sale stays in the list, crossed out, so nothing disappears quietly. It no longer counts.
- Profit is counted only for goods with a cost price; the others are named under the figures. Discounts are taken off the profit.
- Stock counts down with every sale once you have written down how many you have. The app never stops you from selling.
- The start of the cash drawer is what was counted the last time. You can change it.
- A barcode scanner that types like a keyboard works in the search box. The camera can't scan barcodes here.

### Limits

- One device. Two phones can't share live sales. A backup file from one phone can be opened on another and the sales are joined, but both may then have used the same receipt numbers.
- No sales tax lines on receipts, no refunds of part of a sale (change the sale instead) and no separate sellers with passwords.
- Receipts are plain. If your country has rules for receipts or tax machines, this app does not replace them.
- Printing goes through the browser. Small receipt printers work only if your device can print to them; this was not tested with real printers.
- Changing the currency does not convert amounts.

## Stock and suppliers

1. **Add your goods** one by one, read a list from Excel or CSV, or paste lines. Give them a unit (pieces, kg …), and packs if they come in cartons or bags.
2. **Write down what happens** under *Book*: received, went out (sold, used, given away), moved, damaged or lost, sent back. Type or scan the goods one after another; a list that is not saved yet stays there, even when you close the page.
3. **Overview** shows what needs you: goods that run out, end soon or are over their date, late orders, suppliers to pay.
4. **Orders:** the app works out what to order and from whom, in whole packs, less what is already on the way. Send the order as text or PDF. When goods arrive, press *It came*; a part is fine.
5. **Count** from time to time: type what you see, or print an empty sheet first. The difference is written down.
6. **Reports:** what is there and worth, what was sold and gained, what was lost, one supplier’s account, and more. As PDF or Excel.

### Good to know

- **Places:** shop, back store, a vehicle. Goods can be moved between them.
- **Best-before dates** are asked for when you switch them on for goods. Whatever ends first is taken first, unless you choose another date.
- **Cost for one** is the average of what you paid. Transport or a discount typed into the whole amount is shared over the goods of that delivery.
- **What to order** uses the smallest amount you typed. Without one, the app looks at how fast the goods went in the last 60 days and how long the supplier needs.
- **Suppliers:** the oldest delivery counts as paid first.
- **Scanning:** the camera reads QR codes, also the labels printed here. For the bars on ordinary goods use a USB or Bluetooth scanner that types the number, or type it.
- Entries are cancelled, never deleted.
- **Another till:** open a backup of the till on another phone or computer under *More* and what was sold there is taken off, day by day. Nothing is taken twice.

### Limits

- One stock book in each browser, up to 5,000 kinds of goods and 30,000 entries. No sharing between phones except by backup file.
- The camera can’t read ordinary barcodes, only QR codes.
- It does not send orders or pay by itself.
- Gain is the selling price less the average cost. Rent, pay and other costs are not in it. An accountant may need another way of valuing stock.
- For medicines, keep the register your authority asks for. This app does not replace it.

## In general

- “Delete everything” under Sales, Shop also empties the stock book when the two are joined.
- Portable `.zip`: unzip and open `index.html`.
- Tested in Chromium on a computer. Not yet tested on real phones, in Safari or in Firefox, nor with real scanners and printers.

## For developers

The two pages keep their own records, as the two apps did: `store.js` (`sb-open-sales-register`) and `stock/records.js` (`sb-open-stock-book`); never rename these. `logic.js` adds up the till from small records. `stock/logic.js` plays all entries from the first day (`replay`) and works out amounts by place and date, average cost, orders (`short`, `orderState`) and accounts (`account`). Amounts of goods are whole thousandths, money whole small units.

`link.js` joins them without changing a sale or an entry: `fromTill` works out the till's sales, counts and arrivals as entries of the stock book each time (never saved), `even` says what has to be saved so that both show the same goods, `begin` and `join` connect them the first time, `joined` tells how they stand. `both.js` writes and reads the common backup (`stock.json`, `till.json`, photos). The till's file format (`app: 'sales-register'`) is also read by `accounts-book`.

`stock/papers.js` writes each report once as blocks; `blocks.js` (shared) shows them on the page, on paper and in Excel. `labels.js` draws the labels. `words.js` in each folder holds every word shown. `money.js`, `goods.js`, `sheets.js`, `zip.js`, `xml.js` and others are copies from `packages/`; edit them there. Vendored: a cut-down Noto Sans font (OFL-1.1) for PDFs, because the fonts built into PDF readers have no naira sign; jsQR (Apache-2.0) to read QR codes.
