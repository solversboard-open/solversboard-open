# Letter and Document Filler

Write one letter, or use your own Word file, and fill it in for everybody on a list. Without a list it is a form that you fill in once.

## How to use
1. **Letter:** type it, start from one of eight ready-made letters, or open your own Word file (.docx). Write words such as `{name}` or `{amount}` where something should be filled in.
2. **List:** open an Excel or CSV file, paste a table, or add people one by one. The headings become the words: a column “Amount” fills `{amount}`. You choose who gets a letter.
3. **Words:** check where each word comes from and how it is shown: capitals, first name only, 45,000, “forty-five thousand”, or a date in words. A word can also be the same for everybody, today’s date, or a number that counts on.
4. **Look:** go through the finished letters one by one.
5. **Save:** one file for all, or one for each person in a zip, as PDF or Word. You can also send the words through WhatsApp or e-mail; you press send yourself there.

## Words for some people only
`{if balance}You still owe {balance}.{else}Thank you for paying.{end}`

- Without anything after the word, it means “has something in it”. Empty, no and 0 count as no.
- You can compare: `{if class = JSS 1}`, `{if amount > 5000}`, `{if town has Lagos}`, `{if not card}`. Also `!=`, `<`, `>=` and `<=`.
- It works inside a sentence and over several paragraphs or tables. One can stand inside another.

## Good to know
- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Your own Word file** keeps its design: only the words in brackets change, also in tables, text boxes, headers and footers. Files made for Word’s own mail merge work too.
- Lines and table rows that only have words without anything to fill in are left out. An address without a second line leaves no gap.
- In one Word file for all, every letter is its own section with its own page numbers.
- `{signature}` puts in your signature, or leaves space to sign by hand. Anyone who gets a file with your signature can copy it.
- If you print on both sides, you can let every letter start on a new sheet.
- A list can have up to 2,000 people.
- Letters, lists and Word files stay in this browser. Save a backup now and then. A backup holds your list, so keep it safe.
- Ready-made letters are examples to start from, not legal advice.

## Limits
- **PDF from your own Word file:** it shows the words, tables and pictures in a simple design, without headers and text boxes. For a PDF with your design, save as Word, open it in Word and save it as PDF there.
- Words in footnotes are not filled in, and Word’s own rules (IF, NEXT) are not worked out.
- Numbered lists made with Word styles may count on from letter to letter in one file for all. Save one file each if they do.
- “Page 1 of 3” counts the pages of each letter in Word. LibreOffice may show a wrong total in one file for all.
- Only .docx and .dotx files: no old .doc, no password, no macros.
- One line of the list makes one letter. A table with several lines for the same person is not possible yet, and neither is a different picture for each person.
- Numbers in words are in English.
- WhatsApp and e-mail get plain text, without the design or a file.
- Not tried in Microsoft Word itself yet. The files were checked against the Word file standard and opened in LibreOffice.
