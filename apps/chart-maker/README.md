# Chart Maker

Turns a table into a clear chart for a report, a slide or a notice. Everything happens on your device; nothing is uploaded, and it works offline.

## How to use
1. **Table**: type names on the left and numbers beside them, paste from Excel, Google Sheets or Word straight into a box, or open an `.xlsx` or `.csv` file. Titles above the table, empty columns and serial numbers are left out by themselves. If there are only words (such as survey answers), it counts how often each one stands there.
2. **Chart**: kinds that fit your table are listed first and marked "fits well". Pick one, type a title that says what the chart shows, and change shape, letter size, colours, order and numbers if you like.
3. Save a **picture** (large enough for print), **PDF**, **SVG**, or copy the picture into Word, Google Docs or a message.

Kinds: lying bars, columns, lines, areas, bars or columns in parts, shares to 100%, pie, ring, before and after, points (with the line that fits best), and spread (how many are low, middle, high).

## Good to know
- **Good to know** below the chart says what may mislead: a total among the parts, too many slices, percentages that don't add up to 100, an axis that does not begin at 0, a line between things that have no order. Often one press repairs it.
- Bars and columns always begin at 0, because their length is what people compare. Lines may begin higher; the app says so when they do.
- **The chart in words** gives sentences for your report (highest, lowest, change, how strongly two numbers go together). They are worked out by fixed rules from your table, so check that they say what you mean.
- Greys, and lines with different dashes, stay readable after copying in black and white.
- Numbers are read as people write them: `₦1,200.50`, `(35)`, `12 %`, `1.234,50`, `3k`. `1.234` alone is read as a little more than 1, `1,234` as more than a thousand.
- Point at the chart, or press the arrow keys, to read each number.
- Charts are saved in this browser. Save a backup now and then.

## Limits
- Up to 500 lines and 12 columns of numbers; at most 6 columns are shown in one chart, because more colours can't be told apart. A pie shows 6 parts; the smallest become "Others".
- No two scales in one chart, no 3D and no maps, on purpose or for now.
- Excel files keep only their values: formulas arrive as their last result. Old `.xls` files must be saved as `.xlsx` first.
- The chart in the Excel file is not an Excel chart; the file holds the table only.
- Names are written level, never turned. When there is no room they are shortened, or some are left out below lines.
- In the PDF, letters outside Latin, Greek and Cyrillic may be missing; the picture and SVG use the letters of your device.

## Files made by others
Noto Sans (cut down, OFL-1.1) is included for the PDF. See `vendor.json`.
