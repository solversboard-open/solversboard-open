# Notebook and Journal

Private notes, a daily journal and habits, in one place, on your own device. No account, nothing is uploaded. Set a password and everything is encrypted.

## How to use

- **Notes:** press "New note", or begin with something ready-made (shopping, meeting, lecture, recipe). The buttons put in points to tick, lists, headings and bold words. Press "Done" to read: points can be ticked, links pressed. Add up to 20 photos, a notebook such as "Work", and keep important notes at the top.
- Type `#word` to find notes by a word and `[[name of a note]]` to link to another one. The other note shows where it is mentioned.
- **Finding** looks through all notes and the journal. Accents don't matter: "ibadan" finds "Ìbàdàn".
- **Journal:** one page a day, with five faces for how it was, photos, and a question when you don't know what to write. "On this day" brings back what you wrote a month, half a year or years ago.
- **Habits:** every day or some times a week, just ticked or with a number (glasses, pages, minutes). The app counts days or weeks in a row; today never breaks a row before it is over.
- **Password and backup:** set a password, save a backup, print the journal as a book (PDF or Word), take everything away as text files, or bring notes in from text, Markdown and Word files or from Google Keep (Takeout).

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **A forgotten password can't be brought back, by nobody.** Write it down.
- With a password, every note, day, habit and photo is encrypted with AES-256-GCM. The key is random and is itself encrypted with your password (PBKDF2-SHA-256, 600,000 rounds). Somebody with the browser's files can see how many entries there are, how long they are and when a photo was added, but not what is in them.
- The password protects what lies in the browser and in backups. It can't protect against somebody who looks over your shoulder, or against bad programs or add-ons on the device while the notebook is open.
- The app locks by itself after some minutes without use. Browsers slow down hidden pages, so it may lock a little later there, at the latest when you come back.
- Browsers can lose data, for example when the history is cleared. Save a backup now and then. Opening a backup joins both: the newer version of a note wins, and two texts for the same day are both kept.
- Text files and PDFs you save are not encrypted.
- A note stays in the bin for 30 days.

## Limits

- No sharing between devices by itself (there is no server): carry the backup file over.
- Not yet: voice notes, drawings, tables, reminders, more than one photo size, several people with their own password.
- Tested in Chromium on a computer and at phone size. Not yet tested on real phones, in Safari or in Firefox.
