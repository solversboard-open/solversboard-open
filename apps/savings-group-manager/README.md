# Savings Group Manager

Keep the book of a savings group: who has paid, whose turn it is, what everybody owes and what everybody gets.

It works for two kinds of group:
- **Take turns** (ajo, esusu, susu, chama, tanda, committee): everybody pays in each round, and one member gets the pot.
- **Save together** (savings club, cooperative): everybody saves, the group can lend to members, and everything is shared out at the end.

The app keeps records only. It does not hold or move money.

## How to use
1. **Group:** choose the kind of group, the first round, how often, and the amount for one hand (one share). Add the organiser's part, days of grace, a fine and your own rules if you have them.
2. **Members:** add them one by one, paste a list, or open an Excel or CSV file. A member can have several hands.
3. **This round:** tap **Paid** for each member, or the name to type a different amount, date or note. Money above this round goes to older open rounds and then to coming ones. Fine late members with one tap. Pay out the turn.
4. **Turns:** change the order, or draw lots. Turns already paid out never move.
5. **Money:** see what should be in the box and compare it with what you counted. Write down loans, fines, costs and other money. The book shows every entry.
6. **Share out** (saving together): what everybody would get today, with gains, loans and fines counted.
7. **Print:** statements, payments by round, order of turns, the group's money, an empty list to tick, and rules to sign. Also Excel and a calendar file.

Open a member to copy a message with what they owe and when their turn is, or to open it in WhatsApp.

## How it counts
- A mistake is cancelled, not deleted, so it stays visible in the book. A payment spread over several rounds is cancelled as a whole.
- Changing the amount, or a member's hands, also changes rounds already past. If the amount changes, start a new cycle.
- A member who joined later is not expected to pay for rounds before that day. A member who left is not expected to pay for rounds after it.
- Loans with interest **once** add it at the start. Loans with interest **every month** add it on the same day of each month, on the part still owed, without interest on interest. Payments cover interest first.
- Gains are interest, fines and other money in, less costs. They are shared by how much each member saved, or equally among those who saved. The parts always add up exactly to the money that should be in the box.
- A member who owes more than their part shows a negative amount: that money has to come in first.

## Limits
- Up to 200 members and 15,000 entries in one cycle.
- One person keeps the book on one device. Members can't look at it live; send them a statement or a message.
- Everything is saved in this browser only. Clearing the browser's data deletes it, so save a backup after every round.
- The app can't prove that somebody paid or protect a group from a dishonest organiser. Count the money together and give every member a statement.
- It is not legal or tax advice. Some countries have rules for groups that lend money or take deposits: check them.
- In English only for now.

## Privacy
Names, phone numbers and amounts stay on your device. The app makes no network requests with your data. The WhatsApp button opens WhatsApp with the message only when you tap it. Backup files are not locked.

## Files
`logic.js` does all the counting; `sheet.js` draws the printed pages; `words.js` has every word shown; `keep.js`, `paper.js`, `sheets.js` and `money.js` are shared with other apps. Noto Sans (OFL-1.1) is included so names print correctly in many languages.
