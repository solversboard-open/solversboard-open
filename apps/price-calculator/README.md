# Price and Profit Calculator

Set prices that leave you a profit. For shops, makers, caterers, freelancers and online sellers, and for anyone who wants to know which pack in the shop is really cheaper.

## How to use

- **Price:** write what the product costs you (or add up materials, transport and wages), then choose a goal: margin, markup, or an amount on each sale. You get the price to charge. "I know my price" shows what your present price leaves you. Under it you see what a discount does to your profit, and the lowest price without a loss.
- **Price list:** paste a list or open an Excel or CSV file with names, costs and today's prices. The app suggests a price for each product and marks the ones sold at a loss or below your goal. When your supplier raises prices, change all costs by a percentage. Save the result as Excel or CSV.
- **Break-even:** how many you must sell each month to cover rent, salaries and other fixed costs, with "what if" rows.
- **Offers:** compare packs of different sizes, "buy 2 get 1 free" and other offers by price per kilo, litre or piece. Work out one or two discounts in a row, or the price before a discount.

## Good to know

- **Margin and markup differ.** Margin is a share of the price; markup is added to the cost. 30% markup is only about 23% margin.
- Suggested prices are always rounded up, so you never fall below your goal by more than a rounding of the smallest coin.
- Sums work in the amount fields: `500 + 1200 + 75`.
- Importing a product that is already on the list (same name) updates it instead of adding it twice.
- Everything is saved in this browser only. Save a backup file before you clear your browser data or change phones.

## Limits

- Sales tax is counted as one percentage on top of the price. Tax that you pay on purchases and can claim back, and different rates for different products, are not worked out. Check the rules of your country.
- One price list with up to 2,000 products. No stock keeping.
- Changing the currency does not convert amounts.
- Price lists are saved as Excel or CSV, not as PDF.
- Break-even is for one typical product. If you sell many, use average prices and costs.

No account, no internet needed after the first visit, no AI.

## Development

`logic.js` holds the sums and has tests in `app.test.mjs`. `words.js` holds every word shown, ready for translation. `money.js`, `keep.js`, `sheets.js`, `zip.js` and `xml.js` are copies from `packages/`; edit them there.
