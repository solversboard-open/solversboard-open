# Document Compare

See what changed between two versions of a contract, letter or any other text, on your own device.

## How to use
1. Put the older version on the left and the newer one on the right: open a file, drop it, or paste the text.
2. Read the changes in one text or side by side. The arrows go from change to change. **Only changed numbers and dates** is a quick check for contracts.
3. Save the result as a Word file with tracked changes, as a web page, or print it.

It opens Word (.docx), PDF, Excel (.xlsx), LibreOffice Writer (.odt), text, Markdown, web pages and CSV. The two files may be of different kinds, such as a Word file and the PDF made from it.

## Good to know
- Words are compared, not lines, so a new line break or another page size is no change. Spaces, curly or straight quotes and kinds of dashes never count either. You can also ignore capitals, punctuation and list numbers.
- Paragraphs that only moved are marked as moved. Very short ones (under four words) count as removed and added.
- In PDFs, page numbers and lines repeated at the edge of the pages are left out; the app shows which. You can switch this off.
- For two PDFs, **Pages as pictures** shows where the pages look different. This also works for scans, stamps and signatures, if the pages were scanned the same way.
- Text boxes, footnotes and page headers of Word files are compared too, after the main text.
- Nothing is sent anywhere, and nothing is kept: when you close the page, the documents are gone.

## Limits
- Fonts, colours, sizes, pictures, charts and comments are not compared; only words are.
- Scanned pages have no words to compare. The app says so and does not guess text from pictures.
- Automatic numbers in Word lists are shown but not compared, as Word does not store them in the text.
- A Word file that already has tracked changes is compared as if all were accepted.
- PDFs don't store the order of the text. Pages with columns, tables or forms can come out in another order in the two files, and then show changes that aren't real.
- The Word file with tracked changes keeps the words, headings and bullets, not the design of your document.
- Old .doc and .xls files, PowerPoint and RTF can't be opened. Files up to 100 MB.
- It helps you find changes; it is not legal advice. Read an important contract yourself before signing.

## Vendored files
See `vendor.json`. pdf.js (Apache-2.0) reads PDF files. Writing a PDF reader ourselves would be unreasonable.
