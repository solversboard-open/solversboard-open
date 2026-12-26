# Arcade Game Maker

Draw your own figures and levels, choose what everything does, and play. No programming. For children, for lessons, and for everybody who always wanted to make a game.

## How to use it

1. Play a **ready-made game**: jump for the stars, the cat in the maze, or the running robot. Then change it.
2. Or press **Make my own** and choose the kind: seen **from the side** (run and jump) or **from above** (walk in all directions). In a jumping game the hero can also run by itself.
3. **Levels:** choose a figure and draw it into the level. Draw freely, fill an area, or fill everything of one kind. Undo works.
4. **Figures:** 16 × 16 squares, 24 colours, one or two pictures (with two, the figure moves). Take one of 34 ready-made pictures, or turn a photo into squares.
5. **What does it do?** Each figure has one job: hero, wall, box to push, something to collect, key, door, one more life, way out, flag to go on from, danger, four kinds of enemies, spring, sign with words, or only to look at.
6. **Can it be finished?** The app tries thousands of ways through your level and says if it found one.
7. **Save for players:** one file with the whole game. It opens in any browser, also without the internet.

## Playing

- Computer: arrow keys (or W A S D), space to jump, X to throw, P for a pause.
- Phone and tablet: buttons under the picture. You can slide from left to right without lifting your finger.
- Hold the jump button longer to jump higher.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- If the app finds no way through a level, there may still be one, above all with boxes to push or things to throw. If it finds one, there certainly is one.
- “You have finished it” is shown for levels you finished yourself. It goes away when you change something that matters.
- Some phones, above all iPhones, open web files badly from a messenger. Then put the file on a website; a free host is enough.

## Limits

- Up to 40 levels, 50 figures, 150 × 40 squares in a level. Figures are always 16 × 16.
- No own sounds or music, no second player, no final enemy with several lives.
- No online lists of best results, because there is no server.
- The app is in English. Names, signs and texts of your game can be in any language.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`world.js` has all rules of a running level (one step is a sixtieth of a second, no chance in it), `play.js` the playing screen; both are written as text into the file for players and must stay self-contained. `logic.js`: data (`clean`), changing levels, `check`, `findWay` (best-first search over the real rules). `pictures.js`: palette and figures as text. The tests let `findWay` finish every ready-made level, also with everything collected. Storage: IndexedDB `sb-open-arcade-game-maker` through `records.js`. No libraries. Tests: `node --test apps/arcade-game-maker/app.test.mjs`.
