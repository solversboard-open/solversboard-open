# Name Picker, Groups and Scoreboard

Pick names fairly, make balanced groups, draw prizes, keep time and count points. For classes, meetings, games and parties. Free, private, and it works without internet.

## How to use
1. **Names**: type or paste one name on each line, or open an Excel or CSV file. A second column is the kind (girls and boys, departments, houses). A table with the headings Name, Kind, Level and Tickets is understood. Take the tick away from who is not here today.
2. **Pick**: press the button or the wheel. With "Everybody has a turn" nobody comes twice before everybody was picked, and the wheel shows only the names that can still come. Pick up to 20 at once. If somebody is not there, say so and pick again.
3. **Groups**: choose the number of groups or the people in each. Groups can mix the kinds evenly, be equally strong (levels 1 to 10), avoid pairs that were together before, and keep chosen people apart or together. Press a name to move it. Copy, print, save as Excel, or keep scores for the groups.
4. **Prize draw**: draw from the list or from ticket numbers such as 1 to 500. Write the prizes ("3 x School bag"), then draw one after another or all at once. Somebody with three tickets has three chances. If a winner is not there, draw again: it stays written down.
5. **Timer**: count down with a sound at the end, or a stopwatch with laps.
6. **Scores**: points for up to 60 players or teams, your own numbers on the buttons, a goal, and games where the fewest points win.
7. **Full screen** shows a part large for a projector or television. The space bar picks, draws, or starts the clock there.

## Is it fair?
Yes. The app uses the secure random numbers of your browser (`crypto.getRandomValues`) and leaves out the numbers that would favour some names. The result is chosen before the wheel turns; the wheel only shows it. Balanced groups are also made by chance: the app starts with random groups and swaps people while that makes them more even.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- Lists, groups, draws and games stay in this browser. Save a backup under More when you change phones, or before you clear the browser.
- Levels are never shown in groups, printed or copied. They are written into the Excel file of the list, because that is your own copy.
- Two people with the same name need something to tell them apart, such as "Ada O." and "Ada B.".
- The last 30 groups, the last 20 draws and the last 200 picks are kept.
- A raffle with paid tickets may need a permit where you live. Please ask the authority there.

## What it can't do
- It has no server: other phones can't watch or keep scores with you.
- It can't prove to somebody who did not watch that a draw was fair. Draw in front of people.
- The timer needs the page to stay open. Some phones stop the sound when the screen goes off.
- The wheel shows up to 60 names. Larger lists (up to 5,000) are shown as one large name.
- It has no ready-made games, and no tables for a league: Tournament Maker does that.

## Technical
Plain HTML, CSS and JavaScript, no libraries. `logic.js` has the chance, picking, groups (`makeGroups`: random start, then swaps that improve), draws and scores; `wheel.js` draws the wheel; `words.js` has every word. `desk.js`, `keep.js`, `people.js`, `sheets.js`, `zip.js` and `xml.js` are shared files from `packages/`. Licence: MIT.
