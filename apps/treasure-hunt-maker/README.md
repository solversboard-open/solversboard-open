# Treasure Hunt and Escape Room Maker

Make a treasure hunt or an escape room for home, class or a party: one step leads to the next. Play it on a phone, send it to other teams as one file, or print the clues.

## How to use it

1. Take a **ready-made hunt**: a treasure hunt at home (8 places), the professor's study (an escape room with 7 locks), five locks for the class, or a hunt outside where you fill in your own place. Or make your own.
2. Add **steps**. Each has a clue or a riddle, a picture if you like, and one way to solve it:
   - find a **hidden card** with a code
   - **number lock**
   - **word** or short answer (several right ones are possible)
   - **choose** one answer
   - lock with **arrows**
   - lock with **colours**
   - **do something**, then press a button
3. Add a **secret message**: backwards, letters moved by three places, numbers for letters, secret signs or Morse code, with or without the key.
4. Write **hints**. They are shown one after another and can cost minutes.
5. **What is missing** tells you what still has to be done: no answer, no hint, two cards at the same place, words in [brackets].
6. **Play**, or **Print**.

## Ways to play

- **On one phone:** the group passes it around. The clock runs, hints can be asked for, and the result goes into the list. The place in the game is kept if the page is closed.
- **With hidden cards:** print the cards with codes and hide them. The players scan the code or type its 4 signs.
- **Several teams with their own phones:** save the file for players and send it. Each team can begin at another step, so that they don't all run to the same place. Type their times into the results.
- **Only on paper:** print the clue cards and hide each one where the clue before it leads to. The list for the organiser says which card lies where and has all answers.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Capital letters, accents, spaces and a leading “the” don't matter in answers.
- After a wrong choice, or three wrong tries, the players wait 10 seconds. That stops guessing.
- Let the last hint give the answer, so that nobody stays stuck.
- Play the hunt once yourself before others do.
- Hide cards only where it is safe, and tell people who live or work there. Unknown bags and boxes in public places can frighten people.

## Limits

- The answers in the file for players are only disguised. A clever person can find them.
- Some phones, above all iPhones, open such files badly from messages. Put the file on a free web host then.
- In that file, codes are typed in. Most phones show the code when their own camera looks at it.
- Phones don't talk to each other, because there is no server: no live view of the teams.
- No map and no GPS. Secret writing works with the letters A to Z.
- Up to 40 steps in a hunt. The app is in English; your clues can be in any language.

## Privacy

Nothing leaves your device. No account, no tracking, works offline. The camera is used only to read codes. The players' file loads nothing and sends nothing.

## For developers

`logic.js` has the steps as plain data, answers (`answersOf`, `sumOf`), secret writing (`secret`, `sign`, `keyOf`) and `check`. `play.js` holds the whole game in one function that is also written as text into the players' file (`page.js`), so it may use nothing from outside. `sheet.js` prints. Storage: IndexedDB `sb-open-treasure-hunt-maker` through `records.js`. Vendored: a cut-down Noto Sans (OFL-1.1) because PDFs must carry their own letters, and jsQR (Apache-2.0) to read codes. Tests: `node --test apps/treasure-hunt-maker/app.test.mjs`.
