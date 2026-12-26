# Brain Games

Five new puzzles every day, and seven games to play as often as you like. Your records stay on your device.

## The games

- **Find the word:** five letters, six tries.
- **Sudoku:** easy, medium, hard, and a small one with 6 × 6 fields. With notes, a check, and help for one field.
- **Reach the number:** make a number from 4 or 6 others by adding, taking away, multiplying and dividing.
- **Minefield:** in three sizes. You never have to guess: the app only gives fields that can be solved by thinking.
- **Sliding numbers:** 3 × 3 to 5 × 5.
- **Double the numbers:** push equal numbers together, up to 2048 and further.
- **Pairs:** remember where the cards are, 12 to 30 cards.

## How to use it

1. **Today** has five puzzles. They are the same for everybody on that day, so you can compare with friends: press **Copy my results**.
2. **All games** is for playing as much as you like. Open puzzles are kept.
3. **My records** shows days in a row, how often you solved each game, your best and your average.

## Good to know

- The time counts only while the puzzle is on the screen.
- Help adds 30 seconds. In sudoku you can ask for a check for free.
- In “Find the word” any five letters may be tried. The app does not check if they are a real word; the word to find is always a common one.
- A new day begins at midnight on your device.
- Everything works with the keyboard and by touch. In the minefield, hold a field to set a flag.

## Limits

- The words are English (about 750, so a word comes back after about two years).
- No world list of best results, because there is no server.
- Puzzles of past days can’t be played again.
- These are games. They don’t measure intelligence, and we don’t promise that they train the brain.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`logic.js`: `begin` makes a puzzle from a seed (`seedFor` a day), so changing a maker or the order of `wordlist.js` changes the puzzles of a day; `better` keeps records, `streak` counts days. `noGuess` proves that a minefield can be solved. `sudoku.js` and `chance.js` are shared through `packages/puzzles`. `app.js`: `DRAW` shows each game, `set` keeps a new state and draws at once. Storage: IndexedDB `sb-open-brain-games` through `records.js`. No libraries. Tests: `node --test apps/brain-games/app.test.mjs`.
