# Card Game Maker

Make your own playing cards from a list or one by one, print them at real size with backs and a small box, or use them as a shuffled pile on the screen.

## How to use it

1. Take a **ready-made deck** (colours and numbers, animals to compare, four of a kind, opposites, the usual 52 cards) and change it, or press **Make my own**.
2. Choose the **kind of deck**:
   - **Free:** title, text, picture. For question cards, luck cards, tasks, anything.
   - **Compare values:** each card has up to 5 numbers, such as weight and speed. The highest (or lowest) wins.
   - **Four of a kind:** groups of four; each card shows which others belong to it.
   - **Pairs:** two cards that belong together, for a memory game.
3. Add cards **one by one**, **paste a list**, open an **Excel or CSV** table, or **make a set by number** (each colour with the numbers 1 to 9, for example).
4. **Add many pictures** at once: a file named like a card (`Lion.jpg`) is put on that card.
5. Give groups their own colour and sign. Choose the size, the look and the back, or use a picture for the whole back.
6. **What to look at** shows gaps: cards with the same title, groups that don't have four cards, values that are missing, cards that can never win.
7. **Print** the cards, a small box to fold, and the rules.

## Printing

- Print at 100% or “real size”. Five sizes; the usual one is 63 × 88 mm, nine cards on an A4 or Letter sheet.
- For backs, print on both sides and turn on the long edge. Printers are often a millimetre or two off. If that shows, choose a back in one colour.
- Use thick paper (200 to 300 g), or put thin prints in plastic sleeves with an old playing card behind.
- **All cards as pictures** gives one PNG for each card at 300 dots per inch. Print shops often want extra space at the edges, which these pictures don't have; ask first.

## Table for Excel

The first line has names: `Title`, `Text`, `Group`, `Corner`, `Sign`, `Count`. Any other column with numbers becomes a value to compare; `Weight (kg)` gives the name and the unit.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- The numbers of the ready-made animals are usual or high values, rounded. They are for playing, not for school work.
- Up to 300 different cards in a deck, each up to 20 times.
- Emoji look a little different on each device, and are printed as your device shows them.

## Limits

- Parts of a card can't be moved by hand; the four looks place them.
- No card games against the computer, and no playing over the internet, because there is no server. The pile on the screen shows cards; it doesn't know the rules of your game.
- The app is in English; your cards can be in any language.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`logic.js` has decks as plain data, reading lists and tables, sets, `printed` (copies and pairs) and `check`. `sheet.js` draws cards, backs, sheets, box and rules with the shared paper kit; the screen and the PNG files use the same drawing. Storage: IndexedDB `sb-open-card-game-maker` through `records.js`. Vendored: a cut-down Noto Sans (OFL-1.1), because PDFs must carry their own letters. Tests: `node --test apps/card-game-maker/app.test.mjs`.
