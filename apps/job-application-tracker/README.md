# Job Application Tracker

Every job you want or have applied for, what happens next, and how long you have worked. No account, nothing is uploaded, works offline.

## How to use

1. **Applications**, then **Paste an advert**: the app looks for the job, company, place, pay, last day and contact. Check it and save. Or use **Add a job**, or **Open a list** you already keep in Excel or CSV.
2. Open a job and **add a step** whenever something happens: applied, they answered, interview, offer. The state follows.
3. **Today** shows interviews, last days, reminders, and when to ask again or say thank you. **Calendar file** puts the coming days into your phone's calendar with alarms.
4. **Write to them** has eight messages with your details filled in, to copy or open in your email program.
5. **Numbers**: how many applications got an answer, where interviews come from, and a list of what you did in a period, to print or save as PDF.
6. **Work experience**: add your earlier jobs, or paste them, one on each line: `Cashier, Shoprite, Mar 2019 - Jun 2021`.
7. **Get ready**: a short list before the interview and the usual questions, with room for your own answers.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- An interview counts as an answer on the day you wrote it down, not on the day of the interview.
- "Ask how it stands" comes after 10 quiet days (you can change it). After two questions without an answer, or 60 days, the app offers to close the application.
- Work experience: first and last day both count. Jobs held at the same time count once. Single days are added up as months of 30 days. "As full-time work" uses the hours a week; two part-time jobs together count at most as one full-time job. An employer or office may count differently.
- Dates like 5/12/2027 are read with the day first, or the month first when your browser is set to US English.

## Limits

- Adverts are read with fixed English patterns, so always check the result. The app cannot open a web page for you: copy the text of the advert.
- The warnings about false adverts notice common signs (fees, bank codes, only a private chat). No warning does not mean an advert is safe.
- There are no notifications while the app is closed. Use the calendar file for alarms, and save it again after changes.
- Up to 2,000 applications with 200 steps each, and 100 earlier jobs.
- Not yet: attached files, comparing offers side by side, sharing between devices except by backup, other languages.

## Privacy

Everything stays in this browser. The app makes no network requests and sends no messages itself; links and emails open only when you tap them. Clearing the browser's data removes your jobs: save a backup.

## Files

- `logic.js`: steps, what to do, numbers, work experience, calendar file; `read.js`: reads adverts, lists and dates
- `app.js`: the page; `words.js`: every word it shows, also the messages and questions
- Shared: `keep.js` (saving), `sheets.js`, `zip.js`, `xml.js` (Excel and CSV)
