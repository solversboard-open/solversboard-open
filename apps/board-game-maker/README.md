# Board Game Maker

Make your own board game: draw the board, write the cards, try it out, and print everything at real size. Or play it on the screen.

## How to use it

1. Take a **ready-made game** (a bicycle race, ladders and slides, a quiz spiral, market day) or press **Make my own**.
2. Choose the **shape** of the way: winding, squares row by row, a spiral, or round and round. Then the number of fields (10 to 120), the size, the colours, the dice, and a picture behind the board if you like.
3. **Press a field** to decide what happens there: go forward or back, miss a turn, throw again, go to another field (drawn as a ladder or a slide), or take a card. Write your own words and add an emoji. **Fill in fields for me** makes a quick start.
4. **Drag** fields and signs where you want them. With the keyboard: Shift and the arrow keys.
5. In **Cards**, make up to 4 piles: things that happen (`You find a bicycle. | +3`) or questions (`What is 7 × 8? | 56`).
6. **Try it out:** the app plays 300 games by itself and tells you how long a game takes and whether the first player has an advantage. It warns you if some games never end.
7. **Print** the board, cards, pieces with a dice, and the rules. The app writes the rules from your settings; you can add your own.
8. Or press **Play**: 2 to 6 people on one device.

## Printing

- The board comes as one sheet (about A4), two sheets glued together (about A3) or four sheets (about A2). Cut marks and a strip to glue are on the sheets.
- For a copy shop there is the whole board on one large page.
- Cards are 63 × 88 mm, nine on a sheet, with backs if you want. For backs, print on both sides and turn on the long edge.
- Print at 100% or “real size”. Thick paper is best for cards, pieces and dice.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- If a field or a card moves you, what stands on the new field does not count. This keeps the rules simple.
- In the screen version, the app does the usual cards by itself (`+3`, `-2`, `miss`, `again`, `start`, `to 12`). Anything else on a card is shown, and you do it yourselves.
- The time of a game is a guess: 15 seconds for each throw.

## Limits

- Games with dice and a way from field to field. For chess-like games, money or building, print a board and write your own rules.
- One way: no crossroads.
- Emoji look a little different on each device, and are printed as your device shows them.
- No playing over the internet, because there is no server. No computer players.
- The app is in English; your game can be in any language.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`logic.js` has the game as plain data, `layout` (where the fields lie, in mm), `turn`/`answer` (one throw, as a list of events), `simulate`, `fill` and `check`. `sheet.js` draws everything with the shared paper kit; the screen shows the same drawing. Storage: IndexedDB `sb-open-board-game-maker` through `records.js`. Vendored: a cut-down Noto Sans (OFL-1.1), because PDFs must carry their own letters. Tests: `node --test apps/board-game-maker/app.test.mjs`.
