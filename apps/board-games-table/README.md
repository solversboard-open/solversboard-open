# Board Games Table

Ludo, ayo (oware), draughts, chess, four in a row, and snakes and ladders on one device: two to four people, or against the computer.

## How to use it

1. Choose a game, type the names, and say who plays: a person, or the computer (easy, medium, strong).
2. Press a piece to see where it can go, then press the field.
3. Open games are kept. You find them under **Go on playing**.
4. **Results** counts who played, won and drew, for all games or one.

## The games

- **Ludo:** 2 to 4 players, 2 or 4 pieces each, one or two dice. Choose if a six is needed to come out, if sending somebody home gives another throw, and if fields with a star are safe.
- **Ayo:** two ways to play: oware (take holes with 2 or 3 seeds) and ayoayo (sow on until an empty hole). Seeds are shown moving one by one.
- **Draughts:** English (8 × 8), international (10 × 10, kings fly, the largest capture must be taken), or 8 × 8 with flying kings.
- **Chess:** all rules with castling, taking in passing and draws. The moves are written down and can be saved as a .pgn file for other chess programs.
- **Four in a row** and **snakes and ladders** (a new board for every number).
- Games for two can have a clock. Without dice you can take moves back and ask for a hint.

## Good to know

- Rules differ from place to place, above all for ludo, ayo and draughts. Agree on them before you begin; “How to play” under the board says what this app does.
- The dice are fair: each number comes equally often, for people and for the computer.
- The computer looks some moves ahead with ordinary search. The strong level thinks up to one second a move. It will beat beginners; a good club player will beat it.

## Limits

- No playing over the internet, because there is no server. Everybody uses the same device.
- In ludo each player has one colour (not two).
- You can’t set up your own chess position or open a .pgn file.
- In international draughts a game is drawn after 80 quiet moves; the special rules for few pieces are not there.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

A match is a list of what happened (`log`), and `replay` in `logic.js` works out the state from it. Each game has `start`, `moves`, `play`, `end`: `chess.js` (with its own search), `draughts.js`, `ayo.js`, `four.js` (search in `search.js`), `dice.js` (ludo and snakes; throws are given from outside). The tests compare the number of positions in chess and draughts with published counts. `draw.js` makes boards and pieces as SVG. Storage: IndexedDB `sb-open-board-games-table` through `records.js`. No libraries. Tests: `node --test apps/board-games-table/app.test.mjs`.
