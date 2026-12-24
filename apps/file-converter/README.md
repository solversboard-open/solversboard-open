# Universal File Converter

Convert pictures, videos, sound, documents and tables on your own device, many files at once. Nothing is uploaded.

## How to use
1. Drop files, or tap to choose them. You can mix kinds.
2. Choose what each file becomes. Files of the same kind follow your first choice until you change them one by one.
3. Pick a quality, then **Convert**.
4. Download files one by one, or all together as a `.zip`.

## What it converts
| From | To |
| --- | --- |
| JPG, PNG, WebP, GIF, SVG, AVIF, BMP, ICO | JPG, PNG, WebP, PDF, GIF, ICO, BMP |
| MP4, MOV, WebM, MKV | MP4, WebM, GIF, or the sound as MP3, M4A, WAV |
| MP3, WAV, M4A, AAC, OGG, Opus, FLAC | MP3, M4A, WAV |
| PDF | JPG, PNG, plain text |
| Word (DOCX) | web page, Markdown, plain text |
| Web page, Markdown, plain text | Word, and each other |
| Excel (XLSX), CSV, JSON | each other |

## Good to know
- **Not yet:** Word or Excel to PDF, PDF to Word, PowerPoint, old `.doc` and `.xls` files, AVI and WMV video.
- **Video:** when the pictures can go into the new file as they are (most MOV to MP4), they are copied without any loss, very quickly. Otherwise the video is made again, which takes longer and loses a little quality. Subtitles and extra sound tracks are not kept.
- **iPhone HEVC videos** become MP4 without loss, but stay HEVC, which some devices can't play.
- **M4A** can only be made in browsers with an AAC encoder, such as Chrome and Edge on Windows and Mac. **WebP** can't be made in Safari. The app tells you.
- **HEIC and TIFF pictures** open only in browsers that know them, such as Safari.
- **Sound** is made at 48 kHz, in stereo at most. Titles and cover pictures are not kept.
- **GIF** from video is up to 30 seconds, at about 12 pictures per second. GIF files get big quickly.
- **See-through pictures** get a white background in JPG, PDF and BMP. Only the first frame of a moving GIF is used.
- **PDF to text** keeps the words, not the layout. Scanned pages are pictures and have no text to take out.
- **Word files:** text, headings, lists, links, tables and (for web pages) pictures are kept. Page layout, headers, footnotes, comments and colours are not.
- **Excel files:** values are kept, not formulas, colours or charts. Each sheet becomes its own CSV. Codes such as `007` stay text.
- Very large files are limited by the memory of your device.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## Libraries
- **pdf.js** (Mozilla, Apache-2.0) reads PDF files. Writing a complete PDF reader ourselves would be unreasonable.
- **lamejs** (LGPL-3.0) makes MP3 files, because no browser can. It is kept as a separate, unchanged file in `vendor/`, so it can be replaced.

Everything else is our own code.

## Develop
Interface in `app.js`. `convert.js` runs each conversion. `docs.js` (Word, web, Markdown), `sheets.js` (Excel, CSV, JSON), `formats.js` (BMP, ICO, GIF, PDF, WAV), `zip.js` and `xml.js` have no browser interface and are tested in `app.test.mjs`. The video and sound files are shared with other apps and live in `packages/media`.
