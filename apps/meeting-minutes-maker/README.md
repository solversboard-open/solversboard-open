# Meeting Minutes Maker

Write the minutes while the meeting runs, and send them before everyone is home. No account, nothing is uploaded, works offline.

## How to use

1. **New meeting**: give it a name and a date, and choose a ready-made agenda if one fits.
2. **Who and when**: type or paste the names and mark who came. If your rules need a certain number of people, enter it and the app says whether the meeting could decide.
3. **Notes**: under each point, type a line and press Enter. Choose note, decision, action, vote or private, or start the line with the word: `Decision: repair the roof`.
4. **Print and send**: minutes, agenda, a list of who does what, or an attendance sheet to sign, as PDF or Word, or copied as text for a message or an email.
5. **Who and when**, then **Make the next meeting**: the same people, the points you put off and all actions still open.

**Actions** shows what is open over all your meetings, by date and by person. **Search all meetings** finds an old decision again.

## What a line can say

| You type | The app reads |
| --- | --- |
| `Action: Ada to call the bank by Friday` | Action for Ada Obi (from your list of people), due the Friday after the meeting |
| `Ada and Bola: paint the gate, 1 February` (as action) | Two people, due 1 February |
| `Vote: buy a bus: 8 for, 2 against, 1 abstained` or `8-2-1` | The counts, and whether it was carried |
| `[x] Femi: pay the bill` | A finished action |

**Paste rough notes** reads a whole page: `1. Budget`, `Budget:` and `# Budget` become points; `Present:`, `Apologies:`, `Date:`, `Time:`, `Place:` and `Chair:` at the top are understood. Text, Markdown and Word files can be opened too.

## Good to know

- After each line the kind goes back to **Note**.
- **Private** notes stay in the app. They are in the backup file, but never in anything you print, copy or save for others.
- A name is only filled in when it is clear. With two people called Ade, type the full name.
- Votes: more for than against; or two thirds of the votes for and against; or more than half of the members present. Abstentions are not counted as votes for or against. Check which rule your group uses.
- Guests don't count towards the number of people needed. People online do.
- Ticking an action ticks it everywhere, except in later minutes that are already approved.
- The calendar file holds the next meeting and the days on which actions are due.

## Limits

- The app does not listen or write down speech: that would need AI. It does not shorten or reword your notes.
- Names, dates and votes are understood in English. Always look at what was read; tap a line to change it.
- Tables in the Word file have columns of equal width, and decisions have no coloured box there.
- Up to 500 people, 100 points and 1,500 lines for a meeting.
- Not yet: a logo, several people writing at once (there is no server), votes by name, attached files, other languages.

## Privacy

Meetings stay in this browser. The app makes no network requests and sends no messages itself. Clearing the browser's data removes the meetings: save a backup.

## Files

- `logic.js`: meetings, votes, quorum, actions, next meeting, calendar file; `read.js`: understands typed lines and rough notes
- `content.js`: what each paper says; `sheet.js`: draws it as pages; `starters.js`: ready-made agendas
- `app.js`: the page; `words.js`: every word it shows
- Shared: `keep.js` (saving), `docs.js`, `zip.js`, `xml.js` (Word), `paper.js`, `type.js`, `font.js`, `bytes.js` (PDF)
- `vendor/noto-sans.js`: Noto Sans (OFL-1.1), because a PDF must carry its own letters
