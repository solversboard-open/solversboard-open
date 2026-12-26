# Backup and Move

One backup file for all your SolversBoard Open apps. Bring everything back on a new phone or computer, join two copies, see how much room is used, and empty the apps before you give a device away. Free, private, and it works without internet.

## How to use
1. **Save:** press Save backup. The file holds the lists, texts, pictures and sounds of every app that keeps something. Choose fewer apps, leave out the pictures, or add a password if you like. The file is read again after saving, to be sure it is good.
2. Put the file somewhere else too: send it to yourself, or copy it to a computer or memory card. A backup on the same phone is lost with the phone.
3. **Open:** on the other device, open this page and choose the file. For each app you can join both copies, replace what is there, or leave it. You can undo it while the page is open.
4. **Room and cleaning:** see how full the shared room is, ask the browser to keep your data, and empty one app or all of them.

## Good to know
- "Join both" keeps everything from both. When the same document is in both, the newer one stays. Your settings stay as they are.
- Something you deleted on one device comes back if you join a copy that still has it.
- Some apps hold one piece of work, or one book in a single text (Cycle Calendar, Audio Cutter, Photo Editor, Document Scanner, List Cleaner and a few more). Two copies of these can't be joined: choose which one stays.
- The file is a normal zip. Pictures and sounds are ordinary files inside, so you can reach them even without this app.
- With a password, the file is locked the same way as in File Locker, and File Locker can open it too. If you forget the password, nobody can help.
- A password you set inside Cycle Calendar stays: its data is copied locked.
- All apps on the website share one room for lists and texts, about 5 million letters. Records and pictures of the larger apps have much more room. The numbers shown are estimates.
- Close our other apps before you bring something back.

## What it can't do
- It sees only the browser you are using. Chrome and Firefox on the same phone keep separate data, and so does a private window.
- On iPhone and iPad, an app on the home screen keeps its data apart from Safari. Use the backup button inside that app. Safari may also delete saved data after 7 days without a visit.
- Downloaded (portable) copies keep their data apart from the website. In Chrome and Edge the portable copy of this app can save the data of your other portable copies; other browsers may not allow it.
- Work you never saved, such as text in an open form, is not in the backup. Text Tools keeps its text only until you close the tab.
- It can't send anything to a cloud or between devices, and can't remind you by itself. It gives you a file for your calendar app instead.
- A backup made inside one app must be opened in that app.
- One file holds up to 4 GB and 60,000 pictures or sounds.

## Technical
Plain HTML, CSS and JavaScript. `hold.js` reads and writes localStorage and IndexedDB, `bundle.js` makes and opens the file, `logic.js` decides what belongs to which app and joins copies, `names.js` is made by `scripts/sync-ui.mjs` from every app. `locker.js`, `zip.js`, `ics.js` and `desk.js` are shared files from `packages/`.

The zip has `backup.json` (`form`, `version: 1`, `made`, `note`, `media`, `apps`), one `<app>.json` for each app (`texts` for localStorage; `bases` with stores and rows for IndexedDB) and a folder `<app>/` with its files. Values JSON has no form for are written as `{ "$": "date" | "file" | "bytes" | "map" | … }`. Only names that belong to our own apps are ever written to the browser. Licence: MIT.
