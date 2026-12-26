# Stock and Supplier Book

What is there, what ends soon, what to order, and what you still owe your suppliers. For a small shop, store, kitchen, clinic, school or workshop.

## How to use
1. **Add your goods** one by one, read a list from Excel or CSV, or paste lines. Give them a unit (pieces, kg …), and packs if they come in cartons or bags.
2. **Write down what happens** under *Book*: received, went out (sold, used, given away), moved, damaged or lost, sent back. Type or scan the goods one after another; a list that is not saved yet stays there, even when you close the page.
3. **Overview** shows what needs you: goods that run out, end soon or are over their date, late orders, suppliers to pay.
4. **Orders:** the app works out what to order and from whom, in whole packs, less what is already on the way. Send the order as text or PDF. When goods arrive, press *It came*; a part is fine.
5. **Count** from time to time: type what you see, or print an empty sheet first. The difference is written down.
6. **Reports:** what is there and worth, what was sold and gained, what was lost, one supplier’s account, and more. As PDF or Excel.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Places:** shop, back store, a vehicle. Goods can be moved between them.
- **Best-before dates** are asked for when you switch them on for goods. Whatever ends first is taken first, unless you choose another date.
- **Cost for one** is the average of what you paid. Transport or a discount typed into the whole amount is shared over the goods of that delivery.
- **What to order** uses the smallest amount you typed. Without one, the app looks at how fast the goods went in the last 60 days and how long the supplier needs.
- **Suppliers:** the oldest delivery counts as paid first.
- **Scanning:** the camera reads QR codes, also the labels printed here. For the bars on ordinary goods use a USB or Bluetooth scanner that types the number, or type it.
- **From the till:** open a backup of our Sales Register under *More* and what was sold is taken off, day by day. Nothing is taken twice.
- Entries are cancelled, never deleted.

## Limits
- One stock book in each browser, up to 5,000 kinds of goods and 30,000 entries. No sharing between phones except by backup file.
- The camera can’t read ordinary barcodes, only QR codes.
- It does not send orders or pay by itself.
- Gain is the selling price less the average cost. Rent, pay and other costs are not in it. An accountant may need another way of valuing stock.
- For medicines, keep the register your authority asks for. This app does not replace it.

## Privacy
Everything stays in this browser, also the photos. The app makes no network requests. Save a backup every week.

## For developers
`logic.js` plays all entries from the first day (`replay`) and works out amounts by place and date, average cost, orders (`short`, `orderState`) and accounts (`account`). Amounts of goods are whole thousandths, money whole small units. `papers.js` writes each report once as blocks; `blocks.js` (shared) shows them on the page, on paper and in Excel. `labels.js` draws the labels. Records and photos are kept one by one in IndexedDB (`records.js`). Vendored: a cut-down Noto Sans font (OFL-1.1) for PDFs, because the fonts built into PDF readers have no naira sign; jsQR (Apache-2.0) to read QR codes.
