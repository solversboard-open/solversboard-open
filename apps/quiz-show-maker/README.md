# Quiz Show Maker

Your own questions as a show for class, church, family or a party. One person leads, everybody else plays.

## How to use it

1. Take one of four **ready-made quizzes** (general knowledge, Africa, Bible, for children) or make your own.
2. Type questions one by one, **paste many at once**, or open an Excel or CSV file. The simplest line is `question = answer`. With answers to choose from: `question | right answer | wrong | wrong`. Questions with lines A) B) C) and “Answer: B” under them work too. A line with `#` begins a category.
3. Press **Play**, type the teams and choose the kind of show:
   - **Board:** teams choose a category and points.
   - **Quiz:** one question after the other.
   - **Ladder:** one player after the other climbs 5, 10 or 15 steps. Questions get harder with their points. There are three helps, and stars mark steps nobody falls below.
4. Say who answers: the fastest team (buzzer), one team after the other, or all teams, for example on paper.
5. Press ✓ or ✗ at a team, or press the answer it gave. Points are added by themselves.

A quiz can end with a **last question**: each team decides how many of its points to risk.

## On a projector

**Second screen** opens a window that shows only what everybody may see. Move it to the projector or television and press F. You keep the answers and the buttons on your own screen. With only one screen, use **Full screen**.

## Buzzers

The keys 1 to 8 are the buzzers of the teams. You can plug in a second keyboard, or buzzers that work like a keyboard. On a phone or tablet, press the name of the team.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Questions can have a picture and a sound (up to 8 MB). “Double field” counts twice on the board.
- A game keeps its own copy of the questions, so changing a quiz never changes a game. A game that was not finished can go on later, also after closing the page.
- “One step back” takes back wrong presses.
- Two lists as PDF: questions with answers for the person who asks, and an answer sheet for teams.
- A quiz can be saved as a file and opened on another device.

## Limits

- Everything runs on one device. Phones of the players can't be used as buzzers, because there is no server.
- Many keyboards notice only a few keys pressed at the same moment, and the app can't tell apart two keys pressed in the very same instant: the one the computer reports first wins.
- The person who leads decides about typed or spoken answers; the app does not listen.
- The ready-made questions are written by us. If one looks wrong or out of date, change it.
- Up to 8 teams, 30 categories and 600 questions in a quiz. No videos.
- The app is in English. Your questions can be in any language, but the PDF has no Arabic, Chinese or Indian letters.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`logic.js` has the records (`me`, `quiz`, `game`), scores, the ladder and reading of questions; `stage.js` draws what everybody sees, in the app and in the second window (`second.js`, shared); `fun.js` (shared) makes sounds without files. Storage: IndexedDB `sb-open-quiz-show-maker` through `records.js`. The Noto Sans font in `vendor/` is for the PDFs. Tests: `node --test apps/quiz-show-maker/app.test.mjs`.
