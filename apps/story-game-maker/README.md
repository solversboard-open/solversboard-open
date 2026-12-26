# Story Game Maker

Write stories in which the reader decides what happens next. Pages, choices, things to collect, luck and several endings. No programming.

## How to use it

1. Open a **ready-made story** to see how it works (a goat that ran away, a night market, a first day at work), or press **Begin my own**.
2. Write the first page. Below it, type **what the reader can do** and press Add: a new page is made for each choice, and the arrow takes you there.
3. Mark the pages where the story is over as **endings**: good, bad, or simply the end.
4. Add **things and numbers** (a key, coins, points). A page can give or take them, and a choice can be open only for readers who have them. A choice can also depend on **luck**, or on where the reader has been.
5. The **map** shows the whole story. **What to look at** walks all ways through it and tells you about pages nobody can reach, choices that lead nowhere, places where readers get stuck, and circles without a way out.
6. **Read** it yourself, or press **Try from here** on any page.
7. **Save for readers:** one file with all pictures inside. It opens in any browser, also without the internet, and remembers where the reader stopped.
8. Or print it **as a book** (PDF or Word): pages become numbers in mixed order, “go to 23”, and luck is decided with a dice.

## The story as text

The tab **As text** shows everything as plain text. It is quick for writing, for translating, or for working in another program.

```
# The door
You stand at a door.
> get key
> coins +2
* Open it [key] -> The hall
* Pay [coins 5, hidden] -> The hall
* Jump -> The river 3/6 The rocks

# The river
You made it!
> end good
```

`[key]` and `[no key]` also work at the beginning of a paragraph: only those readers see it. `{coins}` shows a number, `{name}` the reader’s name.

## For schools and work

Stories with decisions are also good for practising: talking to customers, safety, first aid, history. The example “First day in the shop” shows it.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Some phones, above all iPhones, open web files badly from a messenger. Then put the file on a website; a free host is enough.
- Readers can look into the file and find all pages. It is a story, not a safe.
- What a page gives counts only at the first visit, unless you switch that off.
- Very large stories with many numbers can have too many ways to try them all; the app then says so.

## Limits

- Up to 400 pages, 10 choices on a page, 40 things. One picture per page; no sound or video.
- No results come back to you, because there is no server.
- The app is in English. Stories can be in any language, but the words of the reading page (such as “Begin”) are English for now.
- Stories from other programs can’t be opened, except as text in the form above.

## Privacy

Nothing leaves your device. No account, no tracking, works offline.

## For developers

`engine.js` has the rules of a running story and `play.js` the reading page; both are written as text into the file for readers, so they must stay self-contained. `logic.js` has the data (`clean`), `toText`/`fromText`, `check` (walks all states), `mapOf`, `numbers`/`bookOf`. Storage: IndexedDB `sb-open-story-game-maker` through `records.js`. Vendored: a cut-down Noto Sans (OFL-1.1), because PDFs must carry their own letters. Tests: `node --test apps/story-game-maker/app.test.mjs`.
