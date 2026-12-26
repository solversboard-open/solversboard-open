# Party Games

Six games with one phone: for a party, a class, a family evening or a long journey.

## The games

- **Charades:** act a word without speaking.
- **Forbidden words:** explain a word, but five other words are not allowed.
- **Who am I?** Everybody sees the name on your phone, only you don’t. The word is as large as the screen allows, also when you turn the phone.
- **Find the spy:** the phone goes round, all see the same word, one to four spies don’t. Then you ask each other questions.
- **Would you rather:** two choices, everybody presses one, the app shows the shares.
- **Good questions:** for a table, a journey or a new group.

## How to use it

1. Choose a game and type the teams or players. Choose seconds, rounds and which cards.
2. In games against the clock, press **Got it** or **Skip** (on a computer: arrow right and left).
3. After a turn you can press any word to correct it.
4. **Cards:** add your own in any language, one on each line, or copy ready-made ones and change them.

## Good to know

- Cards you have seen come last, so nothing is repeated until everything was there once.
- When a turn is running and you press **Pause**, the word is hidden.
- The screen stays on during a turn, if your browser allows it.
- Points for the spy: everybody else gets 1 when the spy is found; the spy gets 2 when not found and 3 for guessing the word.
- If the page is closed during a turn, this turn is lost. Finished turns are kept.

## Limits

- One phone goes round; other phones can’t join, because there is no server.
- No tilting of the phone to go on, only buttons.
- The ready-made cards are in English (about 400 words, 60 cards with forbidden words, 45 choices, 25 questions), made for all ages.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`packs.js` has the ready-made cards, `logic.js` reads cards (`readCards`), mixes (`deck`: unseen first; all chance through `below`), and works out turns, points and who is the spy (`deal`). `app.js` draws one phase at a time (`VIEW`). Storage: IndexedDB `sb-open-party-games` through `records.js`. No libraries. Tests: `node --test apps/party-games/app.test.mjs`.
