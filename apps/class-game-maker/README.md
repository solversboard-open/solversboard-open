# Class Game Maker

One list of words becomes seven games: for class, homework, language learning or fun.

## How to use it

1. Take one of six **ready-made lists** (animals and their young, capitals of Africa, opposites, first words in French, nouns/verbs/adjectives, times seven) or make your own.
2. Add words one by one, **paste many at once**, or open an Excel or CSV file. The simplest line is `word = meaning`. The meaning can be a translation, an answer or a sum. A third part is the group: `word | meaning | group`, or put a line with `#` above the words of a group. A word can have a picture.
3. Press **Play** and choose a game:
   - **Memory:** find two cards that belong together, 1 to 4 players.
   - **Match:** connect words and meanings as fast as you can.
   - **Race against time:** choose the right answer.
   - **Right or wrong:** do the two belong together?
   - **Guess the word:** find the letters before seven hearts are gone.
   - **Mixed letters:** put the letters in order.
   - **Sorting:** which group does it belong to?
4. After a game, the app shows what to look at again.

## A file for pupils

**Save the file for pupils** makes one web page with the list and its games. It opens in a browser on a computer, tablet or phone, without internet and without this app.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- The app offers only games that fit the list and says what the others need.
- When two words have the same meaning, only the first one is used in pair games, so that every pair is clear.
- “Name and questions” decides whether the word or the meaning is shown, or both ways mixed.
- In “Guess the word”, letters with accents are found with the plain letter: E also finds É.
- The best results are kept on this device, without names.

## Limits

- Some phones, above all iPhones, open the pupils' file badly from messages. Put the file on your school's website or a free web host then.
- The file does not send results to the teacher, because there is no server.
- “Guess the word” and “Mixed letters” use words of 2 to 16 letters. They work best with alphabets that write one letter after the other.
- Up to 300 words in a list. The games use a random part of long lists each time.
- No sound recordings and no reading aloud. The app is in English; your words can be in any language.

## Privacy

Nothing leaves your device. No account, no tracking, works offline. The pupils' file loads nothing and sends nothing.

## For developers

`logic.js` reads lists and decides which games fit (`fits`). `play.js` has all games in one function, `play`, which is also written as text into the pupils' file (`page.js`), so it may use nothing from outside. Storage: IndexedDB `sb-open-class-game-maker` through `records.js`. No vendored files. Tests: `node --test apps/class-game-maker/app.test.mjs`.
