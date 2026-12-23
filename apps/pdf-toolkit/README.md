# PDF Toolkit

Merge, split, rotate, watermark, convert photos and compress PDFs. Everything happens on your device; your documents are never uploaded.

## What it does
- **Merge:** combine several PDFs and put them in order.
- **Split / extract:** pick pages by clicking or typing (`1-3, 5`), save them as one PDF, or split into single pages or groups (a `.zip`).
- **Rotate & reorder:** rotate, delete and move pages with previews, then save.
- **Watermark:** add diagonal, centred, top or bottom text, plus optional page numbers.
- **Photos to PDF:** each photo becomes a page (A4, US Letter or the photo's own size).
- **Compress:** *Strong* turns pages into pictures (big savings on scans, but text is no longer selectable). *Light* keeps text sharp but usually saves little. If a result is not smaller, nothing is saved.

## Good to know
- Password-protected PDFs are not supported yet. Remove the password first.
- Watermark text supports Latin letters, numbers and common punctuation (not emoji or other scripts yet).
- Page previews are shown for the first 150 pages of a file.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## Vendored libraries (why they are here)
Reading and writing PDFs correctly is a large job, so this app bundles two well-known open-source libraries instead of re-implementing them. Both run locally and make no network requests. Their checksums, versions and licences are recorded in `vendor.json` and verified by CI.

| Library | Version | Licence | Used for |
|---|---|---|---|
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | create, merge, split, rotate, watermark |
| [pdf.js](https://github.com/mozilla/pdf.js) | 3.11.174 | Apache-2.0 | page previews, strong compression |

Licence texts are in `vendor/`.

## Develop
Interface in `app.js`, pure logic (page ranges, layout, watermark placement, zip) in `logic.js`, unit tested in `app.test.mjs`.
