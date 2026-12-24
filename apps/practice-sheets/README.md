# Practice Sheet and Graph Paper Maker

Handwriting sheets, graph paper and maths worksheets to print, made on your own device.

## How to use
1. Choose **Handwriting**, **Paper** or **Maths**.
2. Change what you like. The preview shows the real page.
3. **Download PDF** and print it at "Actual size" or 100%, so that the sizes stay exact.

### Handwriting
Type your own words, names or sentences, or fill in the alphabet, numbers, days, months, or the letters of Yoruba, Igbo, Hausa, Spanish, French or German. Each line gets its own rows; for a class, write one name on each line and choose "A new page for every line".

Letters are printed, joined, or joined with loops; to trace they are dotted, light grey or an outline. The size (2 to 20 mm) is the height of a small x.

### Paper
Lined, squared (also 1 mm), dots, triangles, hexagons, graph with axes, circles, logarithmic (one or both sides), handwriting lines, music, notes page, times table and hundred square, on A5, A4, A3 or US Letter.

### Maths
Add, subtract, multiply, divide, missing number, fractions, percent and telling the time, with an answer page. The same sheet number with the same settings always gives the same questions. "Different sheets" makes up to 30 versions for a class.

## Good to know
- Your settings and text stay in this browser until you change them. Nothing is sent anywhere.
- A question comes back only when there are not enough different ones (for example 100 sums with numbers up to 10).
- Fractions in the answers are in lowest terms, with whole numbers in front: 1 1/2.

## Limits
- The letters are one common school style each. Schools and countries teach some letters differently, so compare the preview with the style your school uses.
- No arrows or numbers that show in which order to write a letter.
- Joins are made for the letters a to z. Letters with an accent join as usual; other special letters (ɓ, ß, Cyrillic) stand alone, some in the printed style.
- Arabic, Hebrew, Indian, Chinese, Japanese and Korean writing can't be drawn; the app tells you which letters it left out.
- Up to 60 handwriting pages, 50 pages of paper and 200 questions a sheet.
- Some printers can't print close to the edge of the paper. If a border is missing, choose a wider edge.

## Vendored files
See `vendor.json`. `noto-sans.js` is for the normal text in the PDF. `letter-shapes.js` holds letter outlines taken from the fonts Andika (SIL International), Playwrite NG Modern and Playwrite US Trad (The Playwrite Project Authors), all under the SIL Open Font License 1.1. `scripts/make-letter-shapes.py` makes it: it keeps only the letters needed and works out all joins of joined writing beforehand, so the app needs no font engine. Drawing school letters ourselves would be unreasonable.
