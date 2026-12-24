# Invoice and Receipt Maker

Make invoices, quotes, receipts, purchase orders and delivery notes, and download them as PDF. No account, no watermark.

Part of [SolversBoard Open](https://open.solversboard.com). MIT licensed. Works offline. Your data stays on your device.

## How to use
1. Pick what you need: invoice, quote, receipt, purchase order or delivery note.
2. Fill in your business once. It is remembered for next time, with your logo, currency, tax and payment details.
3. Add the customer and the items. The total and the preview update as you type.
4. Press **Download PDF**, or **Share** on phones that support it.

Under **Saved documents** you can open, copy or delete a document, mark an invoice as paid, and turn a quote into an invoice or an invoice into a receipt.

## Good to know
- Discounts come off before tax. Items can have different tax rates, and prices can already include tax.
- A receipt counts as paid in full unless you type an amount in **Already paid**.
- Each number follows on from your last one. You are warned if a number is already used.
- Customers and item prices you used before are suggested as you type.
- Sums use whole numbers (cents, kobo), so nothing is lost to rounding.

## Limits
- **Everything is saved only in this browser.** Clearing browser data deletes it, so use **Save backup** now and then. Backups are not password protected.
- The words on the documents are in English for now. You can change the main heading.
- Chinese, Japanese, Korean, Arabic, Hebrew, emoji and other letters outside the included font are put in the PDF as small pictures: they look right but can't be searched or copied.
- It does not send invoices, take payments, convert currencies or make official e-invoices. It is not accounting software.
- Invoice and tax rules differ by country. Check with your tax office what your invoice must show.

## Develop
Plain HTML, CSS and JavaScript, no build step. `logic.js` holds the sums and rules, `layout.js` the page design, `words.js` every word (add a language there), `app.js` the screen. `paper.js` and `font.js` come from `packages/print`.

`vendor/noto-sans.js` is a cut-down Noto Sans (SIL Open Font License 1.1, licence included). A PDF must carry its own font: the ones built into PDF readers have no ₦ and no Yoruba or Igbo letters. Made with `scripts/make-print-font.py`.
