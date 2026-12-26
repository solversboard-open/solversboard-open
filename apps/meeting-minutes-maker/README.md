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

## Sound

**Notes**, then **Sound**: record the meeting, or open a recording made on a phone. Each line remembers the moment you began to type it; tap ▶ beside it to hear that moment, starting five seconds earlier. Ask everyone before you record: in many places the law requires it.

- Recordings stay in this browser and are written down every few seconds, so a crash loses little. One hour takes about 20 MB.
- They are **not** in the backup file. Use **Save file** to keep or share a recording.
- Keep the page open. A phone may stop the microphone when the screen goes dark or a call comes in; the app keeps the screen on where the browser allows it.

## Summary

**Print and send**, then **Summary**: decisions, votes, actions and the most telling sentences of your notes, for a message, PDF or Word. It can also stand at the top of the minutes. The app chooses sentences by counting words; it does not understand them and writes none itself. Tap a note and mark it as important to have it always in.

## Filling in

- **Find decisions and actions** looks through your notes for lines such as "We agreed to …", "Ada will … by Friday" and "8 for, 2 against", and shows them for you to tick.
- **Open a notes file** also takes a transcript (`.vtt` or `.srt`) from Zoom, Teams or Meet: speakers become the people present.
- **Fill in the usual words** writes the opening, apologies, last minutes and closing from what you entered. Check them; words in [brackets] are for you to finish.
- While you type, names and earlier lines are offered. A new meeting with a name you used before takes over its people, points and open actions.

**Paste rough notes** reads a whole page: `1. Budget`, `Budget:` and `# Budget` become points; `Present:`, `Apologies:`, `Date:`, `Time:`, `Place:` and `Chair:` at the top are understood. Text, Markdown and Word files can be opened too.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- After each line the kind goes back to **Note**.
- **Private** notes stay in the app. They are in the backup file, but never in anything you print, copy or save for others.
- A name is only filled in when it is clear. With two people called Ade, type the full name.
- Votes: more for than against; or two thirds of the votes for and against; or more than half of the members present. Abstentions are not counted as votes for or against. Check which rule your group uses.
- Guests don't count towards the number of people needed. People online do.
- Ticking an action ticks it everywhere, except in later minutes that are already approved.
- The calendar file holds the next meeting and the days on which actions are due.

## Limits

- The app records sound but does not turn speech into text: that would need AI. The summary picks out your own sentences; it does not reword them.
- Names, dates and votes are understood in English. Always look at what was read; tap a line to change it.
- Tables in the Word file have columns of equal width, and decisions have no coloured box there.
- Up to 500 people, 100 points and 1,500 lines for a meeting.
- Not yet: a logo, several people writing at once (there is no server), votes by name, attached files, other languages.

## Privacy

Meetings stay in this browser. The app makes no network requests and sends no messages itself. Clearing the browser's data removes the meetings: save a backup.

## Files

- `logic.js`: meetings, votes, quorum, actions, next meeting, calendar file; `read.js`: understands typed lines and rough notes
- `content.js`: what each paper says; `sheet.js`: draws it as pages; `starters.js`: ready-made agendas
- `sound.js`: recording and keeping sound; `short.js`: chooses sentences for the summary; `fill.js`: filling in; `spot.js`: finds decisions and actions, reads transcripts
- `app.js`: the page; `words.js`: every word it shows
- Shared: `keep.js` (saving), `docs.js`, `zip.js`, `xml.js` (Word), `paper.js`, `type.js`, `font.js`, `bytes.js` (PDF)
- `vendor/noto-sans.js`: Noto Sans (OFL-1.1), because a PDF must carry its own letters
