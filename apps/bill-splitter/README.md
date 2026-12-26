# Bill Splitter

Split restaurant bills, trips, rent and shopping, and see who owes whom in the fewest payments. Free, no account. It runs on your device, and works offline after the first visit.

## How to use
1. Name the group, choose its currency and add the people. You can paste several names with commas between them.
2. Press **Add expense**: what it was, the amount and who paid (one person or several).
3. Choose how to split it: equally, by shares (nights, couples), by percent, by exact amounts, or by item for a restaurant bill.
4. **Settle up** shows who pays whom. Press "Mark as paid" when it is done, or "Copy result" to paste it into your chat.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **By item:** type each dish and tap who had it. Whatever is left of the bill (tax, tip or a discount) is shared in the same proportion.
- **Other currencies:** choose the currency on the expense, then type the exchange rate you agreed on. Turn it round with ⇄ if that is easier.
- **Leftover cents:** ₦100 between three people can't be equal, so someone pays one kobo more. The app varies who that is, and the total always adds up.
- **Balances:** open a person to see every expense they share in.
- **Moving a group:** your groups stay in this browser. Save one as a file to open it on another device. If both have the group, the newest one replaces the other completely.

## What it can't do
- Friends can't add expenses from their own phones to the same list, because there is no server. One person keeps the list and shares the result.
- It does not move money, look up exchange rates or read receipts.
- Refunds can't be entered as negative amounts. Lower the original expense instead.
- The number of payments is the smallest possible for up to 16 people who are not even. For larger groups it is low, but may not be the lowest, and the app says so.
- Tested in Chromium only. Not yet tested on real phones, in Safari or in Firefox.

## How it works
Money is counted in whole cents with exact arithmetic (`logic.js`). To find the fewest payments, people are divided into as many groups as possible that come out even among themselves; each group then needs one payment fewer than it has people. No libraries, no network requests. `keep.js` is a shared file; edit it in `packages/`.
