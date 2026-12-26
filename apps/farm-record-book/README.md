# Farm Record Book

Write down what happens on a farm, and see what every crop and every herd brings in.

## How to use
1. **Add a crop or animals.** One for each season or flock, for example *Maize 2027* or *Layers 2027*.
2. **Write down** costs, sales, harvests, eggs and milk, what is used from the store, work, treatments, animals born or dead, rain and notes. “The same again” repeats the things you write every day.
3. **Tasks:** what is due, also repeating (feeding, cleaning, vaccination). Save them as a calendar file for your phone.
4. **Crops and animals** shows income, costs, profit, profit per hectare or animal, yield, eggs or milk a day, and how many animals there are.
5. **Store:** what should be there, from harvests and purchases less sales and use. Count it, and the difference is written down.
6. **Results:** by year or any dates, by crop and herd, by kind of cost, month by month, and what is still to be paid. As PDF for a cooperative or a bank, or Excel.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Units:** write the weight with the unit, such as `bag (50 kg)`. Then bags and kilos add up. A plain `bag` is counted on its own, because the app can’t know how heavy it is.
- **Costs of the whole farm** (rent, fence, fuel) can stay apart, be spread evenly over what was going on that day, or over the crops by size. A cost can also be split between several crops or herds.
- **Waiting times:** type the days from the label or from your vet. The app shows them and warns when you write a harvest or a sale too early. It does not stop you.
- **Animals one by one** (tag, sex, birth, mother, treatments) are a list of their own. The number of animals comes from the book: write births, deaths and sales there.
- **Moving in:** an Excel or CSV list with columns such as Date, What, For, Quantity, Unit, Income and Costs can be read. So can the app’s own Excel file.
- An empty sheet can be printed for workers who write on paper.

## Limits
- It only keeps records. **It gives no advice** on sprays, medicines, doses or waiting times. Read the label and ask your extension officer or vet.
- Up to 60,000 entries. One farm in each browser.
- Profit is income less costs as you wrote them. It leaves out your own work, wear of machines, and harvest that is not sold yet. It is not a tax return.
- No sharing between phones except by backup file, no maps, no photos, no weather forecast.

## Privacy
Everything stays in this browser. The app makes no network requests. Save a backup file every week.

## For developers
`logic.js` works everything out from one list of entries (`totals`, `about`, `heads`, `store`). Money is counted in whole small units; `parts` divides it so that the parts always add up. `sheet.js` prints with the shared `report.js`, `ics.js` writes the calendar. Each record is its own entry in IndexedDB (`records.js`). Vendored: a cut-down Noto Sans font (OFL-1.1) for the PDFs, because the fonts built into PDF readers have no naira sign.
