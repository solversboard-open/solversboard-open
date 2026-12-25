# Typing Trainer

Learn to type with all ten fingers. No account, nothing is uploaded, works offline.

## How to use

1. Choose your keyboard and language under **Settings** (the app guesses first).
2. Press **Start** under **Lessons**. The first lesson has two keys; every lesson adds two more. The picture shows the next key and the finger for it.
3. Two stars or more move you on. Being right comes before being fast: three stars need 97% right and the speed you chose.
4. **Speed test**: from half a minute to ten minutes with common words, words with punctuation, sentences or numbers.
5. **Practise my hard keys** makes words from the keys you miss or find slowly.
6. **Texts**: paste your own text or open a text file, or use the ready-made ones. Long texts are cut into parts and the app remembers where you were.
7. **Progress** shows your speed over time, hard keys, days in a row and all results, also as CSV.

Several people can use one computer: each **learner** has their own settings, stars and results.

## Good to know

- Keyboards: QWERTY (United States, United Kingdom, Spain, Brazil, Portugal, Italy), QWERTZ (Germany, Austria), AZERTY (France), Dvorak and Colemak. There are also five lessons for the number pad.
- Words: English, French, German, Spanish, Portuguese, Italian and Swahili. The longer ready-made texts are in English, and so are the app's own words.
- A word is five characters, as in other typing tests. **Right the first time** counts a character as missed even if you correct it.
- If you stop for more than ten seconds in a lesson or text, the break is not counted. A speed test keeps running.
- To learn Dvorak or Colemak without changing your computer, turn on **Turn my keys into the keyboard chosen above**.
- Curly quotes and long dashes in your texts become the plain ones on the keyboard. Accents your keyboard can't write are left out, and other signs without a key are skipped.

## Limits

- Made for a real keyboard. It works with a phone's on-screen keyboard, but the finger lessons make little sense there, and word suggestions can get in the way; turn them off if you can.
- A web page can't see which finger you use, or which keyboard your computer is set to. It can only notice when the letters don't match.
- Keyboards of Macs and laptops differ in a few signs, mostly those with AltGr.
- The word lists were not checked by a teacher of each language. Tell us if a word is wrong.
- Up to 3,000 results and 200 own texts for each learner.
- Not yet: Arabic, Cyrillic and other scripts, Hausa, Yoruba and Igbo words, games, a class view for teachers.

## Privacy

Texts and results stay in this browser. The app makes no network requests. Clearing the browser's data removes them: save a backup.

## Files

- `layouts.js`: keyboards, fingers and which presses write a sign
- `texts.js`: words, sentences and texts
- `logic.js`: lessons, exercises, measuring, progress
- `app.js`: the page; `words.js`: every word it shows; `keep.js`: saving (shared)
