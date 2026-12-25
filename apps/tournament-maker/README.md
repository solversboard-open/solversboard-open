# Tournament Maker

Run a league, groups with a knock-out, or a straight cup, for 2 to 128 teams or players.

## How to use
1. **Competition:** name, sport and how it is played. The points for a win, draw and defeat follow the sport; change them to your own rules.
2. **Teams:** add them one by one, paste a list, or open an Excel or CSV file.
3. **Matches:** set the first day, times and number of pitches, then make the draw. Without a first day you only get the order of the matches.
4. Tap a match to type its result. Tables, group places and the knock-out fill themselves.
5. **Print and share:** matches, tables, bracket, results crosswise and slips for referees, with or without results. A ready message for your WhatsApp group, a picture, Excel, and a calendar file.

## How it works
- **League:** in each round everyone plays once; home and away differ by at most one. With an odd number, one side has no match in each round. Up to 40 teams, each pair meeting up to four times.
- **Knock-out:** when the number is not 2, 4, 8, 16 and so on, some start in the second round. With “By strength” those are the strongest, and the two strongest can only meet in the final.
- **After the groups:** the first and second of a group come in different halves when two go through. Best next-placed teams are compared by points, difference and goals for each match played, and are kept away from the winner of their own group in the first match where that is possible.
- **Times:** nobody plays twice at once, the rest you ask for is kept, and a knock-out match waits for the matches before it. “New times” moves only the matches not played yet, for example after rain.
- **Level on points:** difference, matches between them, or number of wins first: your choice. When the matches between teams come first, they count only once all of those matches are played. If nothing separates teams, the app says so and can draw lots.
- **Corrections:** when a corrected result changes who plays a later match, the result of that later match is removed. The app says which one, and Undo puts everything back.
- **Leaving:** opponents can win the matches that are left, or all its league matches can be left out.

## Good to know
- Points for each sport are common values, not the official rules of a federation. Bonus points (rugby, volleyball 3–2) are not worked out; add them to a team as extra points.
- The draw locks the teams and the format. Names can always be changed, and two teams can change places until the first result.
- A knock-out match that ends level needs a decider, such as penalties.
- Brackets of more than 32 are printed in parts.

## Limits
- One match decides in a knock-out: no two-leg matches, no second chance for losers (double knock-out), no Swiss rounds.
- Up to 2,000 matches. The table on a phone leaves out goals for and against; the printed one has them.
- Saved in this browser only. There is no live sharing: others see results when you send them. Save a backup to move to another device.
- In English only for now.

## Privacy
Everything stays on your device. The app makes no network requests with your data. “Open in WhatsApp” opens WhatsApp with the message; nothing is sent until you send it.

## Files
`logic.js` the draw, times, results and tables; `sheet.js` printed pages; `words.js` every word shown. PDF, Excel and saving kits are shared with other apps. Vendored: a cut-down Noto Sans (OFL-1.1), see `vendor.json`.
