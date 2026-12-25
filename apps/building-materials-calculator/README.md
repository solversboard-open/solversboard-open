# Building Materials Calculator

How many blocks, bags of cement, loads of sand, iron rods, tiles and roofing sheets a building or a room needs, and what they cost at your prices. Everything is worked out on your device, without an account and without the internet.

## How to use

1. Choose a part, such as **Walls** or **Concrete**, and type the measurements. What you need is shown at once. Lengths and areas can be sums: `2 x 12 + 2 x 9`, or `4 x 3.5 + 5 x 4`. A unit can be typed too: `12 ft 6 in`, `350 cm`.
2. Or tap **A whole house**, type its length, width and the length of all inside walls, and get the usual parts of a house with one floor. Each one can be changed.
3. **Shopping list** adds everything up in whole bags, rods and boxes. Type a price for one of each and the total appears. **I bought some** keeps what is bought, what it cost and what is left to buy.
4. **Print** makes a shopping list with boxes to tick, an estimate, a page with every sum so that somebody can check it, and a plan for cutting the rods. All as PDF, and the lists as Excel.
5. **Settings** has the currency, metres or feet, the weight of a cement bag, how sand is sold (cubic metre, tonne, truck load, cubic yard), the length of a rod and the size of doors and windows.

## How it is worked out

- **Concrete**: volume, times 1.54 because loose cement, sand and stone shrink when they are mixed, shared by the mix (1:2:4 and others, or your own). One cubic metre of loose cement is 1,440 kg.
- **Mortar and plaster**: the same with 1.33. For walls, the room between the blocks at the chosen joint.
- **Iron rods**: thickness squared × 0.00617 kg a metre. The cutting plan puts long and short bars together so that little is left over. Bars longer than a rod get an overlap (50 times the thickness, can be changed). Binding wire is counted as 1% of the weight.
- **Rings (stirrups)**: around the inside of the concrete cover, plus 20 times the thickness for hooks.
- **Roof**: the sloping area with the part beyond the walls; sheets by the width they cover. Rafters and purlins are counted from the distance between them. For four slopes, sheets, rafters and purlins are worked out from the area, so they are less exact.
- **Tiles**: tile and joint, adhesive by weight, grout from the joint.
- Waste is added to every part and can be changed. Whole bags, rods and boxes are rounded up once for the whole project, not for every part.

## Good to know

- **Amounts only.** This is not a structural design. How deep, how thick, how strong and how many rods is for an engineer, and your country's building rules apply.
- The first values (mix, thickness, waste, distances) are common ones, not advice. Ask your builder which ones they use. Cement in particular differs a lot between builders.
- A whole house leaves the iron rods out on purpose. The example shows a ring beam with rods only so that you can see the cutting plan.
- Digging counts all soil as taken away; some of it is usually filled back.
- Projects are saved in this browser only. Save a backup now and then, or to move to another device.

## Limits

- Up to 150 parts and 2,000 purchases in a project.
- Not yet: floors above the ground floor in one step, making your own blocks, trusses, pipes and electric cables by themselves (use **Anything else**), drawings, sharing between phones except by backup file.
- Prices are never looked up: there is no internet connection in this app.

## Files

`logic.js` has all sums, `say.js` turns results into words, `sheet.js` draws the printed pages, `words.js` has every word for translation. Shared code: `keep.js`, `money.js`, `paper.js`, `font.js`, `type.js`, `bytes.js`, `sheets.js`, `zip.js`, `xml.js`. `vendor/noto-sans.js` is a cut-down Noto Sans font (OFL-1.1): PDFs need a font inside them to show letters and money signs such as ₦ correctly everywhere.
