# SolversBoard Open: project guide for Claude

Read this first. It records decisions already made so you don't re-ask them.

## What this is
SolversBoard Open is an open-source collection of small, practical, privacy-first apps (goal: 1,000+), published at **open.solversboard.com**. It shares a brand with SolversBoard (an AI whiteboard platform) but is a **separate project with separate infrastructure**: own GitHub org (`solversboard-open`), own Vercel project (a different Vercel team from the main product), no shared database, no shared secrets. Never reference or depend on the main SolversBoard repo, Supabase, or keys.

The owner is a self-funded solo founder. Keep everything free to run: static hosting, no databases, no paid services.

## Decisions (do not re-litigate)
- **Licence:** MIT.
- **Targets:** browser, offline PWA, portable `.zip`, and (planned) Windows/macOS/Linux installers from one shared Tauri shell built in GitHub Actions. **No iOS. No Android.**
- **No AI:** no app may use, need or download an AI model, and none is on the roadmap (owner's rule). Use classic algorithms instead. `validate-apps` refuses model files.
- **Visible wording:** on this site "free" is fine ("free for everyone, open forever"). No accounts, no ads, no tracking, no usage limits, no subscriptions.
- **Privacy:** files are processed on the user's device. Apps must not make network requests. Never send user data anywhere.
- **No backend or database** for the apps or the directory.
- **Dependencies:** plain HTML/CSS/JS, no build step, no framework. A library may be vendored only when re-implementing it would be unreasonable, and it must be declared in the app's `vendor.json` (name, version, licence, source, why, sha256) and justified in the app README. CI verifies checksums. Currently vendored: pdf-lib (MIT) and pdf.js (Apache-2.0) in `pdf-toolkit` and `pdf-form-filler`; pdf.js and lamejs (LGPL-3.0, MP3 encoder, kept as a separate unchanged file) in `file-converter`; a cut-down Noto Sans font (OFL-1.1) in `study-planner`, `attendance-register`, `invoice-maker`, `cv-builder`, `pdf-form-filler`, `id-card-maker` and `certificate-maker` (which also has Playfair Display Bold and Great Vibes, OFL-1.1); jsQR (Apache-2.0, reads QR codes) in `qr-code-maker` and `attendance-register`.
- **Honesty:** only mark an app `stable` when it is functional, tested, documented and works offline. Say plainly what an app can't do. For rules that change by country (passport photo sizes etc.), tell users to check the official source.
- **Design:** one purple brand (`--sb-purple`), shared CSS only in `packages/ui/open.css`. Mobile first (no sideways scroll at 360px), keyboard accessible. The directory site and all apps are always white-background (no dark mode, no purple bands) with purple as the accent: owner's choice.

## Repo layout
- `apps/<slug>/`: one folder per app (`index.html`, `app.js` and optional `logic.js`, `app.json`, `README.md`, `manifest.webmanifest`, `sw.js`, `open.css`, `app.test.mjs`, optional `vendor/` + `vendor.json`).
- `packages/ui/open.css`: shared design; `npm run sync-ui` copies it into every app. Edit only the source.
- `packages/media/`: shared MP4/WebM reading, writing, sound encoding and video compression. To use a file in an app, copy it there once; `npm run sync-ui` then keeps every copy up to date. Edit only the source.
- `packages/print/`: pages with text, boxes and pictures, drawn on screen and saved as PDF from one description (`paper.js`, `font.js`, plus `bytes.js` from media, and `vendor/noto-sans.js`, made by `scripts/make-print-font.py`; `vendor/certificate-fonts.js`, two fancy faces; `ink.js` lifts a signature from a photo). Shared the same way.
- `packages/office/`: Word reading and writing (`docs.js`), `sheets.js` (Excel and CSV), `people.js` (lists of people, `{column}` words), `zip.js`, `xml.js`. `packages/keep/`: `keep.js` saves an app's documents in the browser, safe with two open tabs (use it for new apps that save things; `invoice-maker` still has its own older version). `packages/codes/`: `qr.js` makes QR codes (for tickets too), `bars.js` makes Code 128 barcodes, `scan.js` reads QR codes with the camera or from pictures (needs `vendor/jsQR.js`). `packages/money/`: `money.js` reads and shows amounts in whole small units (use it for new apps with money; `bill-splitter` still has its own copy). All shared the same way.
- `packages/template/`: scaffold used by `npm run new-app -- <slug> "<Name>" "<tagline>"`.
- `schema/app.schema.json`: manifest schema. `scripts/`: tooling. `tests/`: framework tests.
- `site/`: the directory generator (`node site/build.mjs` writes `dist/`). Search runs in the browser. Roadmap cards come from `site/roadmap.json`; categories from `site/categories.json`. Home page and wall-of-blocks icons come from `site/app-icons.mjs` (add an entry per app, otherwise the category icon is used); the wall and its counts are generated from the real app list.
- `.github/workflows/ci.yml` (checks) and `release.yml` (publishes GitHub Releases).

## Workflow for a new app
1. `npm run new-app -- my-app "My App" "One-line tagline"` then edit `app.json` first.
2. Put testable logic in exported functions (`logic.js`), write tests in `app.test.mjs`.
3. `npm run sync-ui && npm run check` (design sync, manifest validation, privacy scan, vendor checksums, all tests). It must pass.
4. **Test in a real browser** (Playwright with Chromium is available in the cloud sandbox: `/opt/node22/lib/node_modules/playwright`), with real files. Cover the main flow, offline reload (service worker), and 360px width. Don't claim it works from unit tests alone.
5. Write an honest README (how to use, good to know, limits).
6. Commit and push to `main`. Always check the check/build exit code before pushing.

## How apps are packaged
- Online: the app folder is copied to `dist/launch/<slug>/` (ES modules over http are fine).
- Portable zip: `scripts/release-apps.mjs` zips each app and **bundles module scripts into a single classic `app.bundle.js`** (`scripts/bundle-classic.mjs`), because browsers block ES modules on `file://`. Only named imports/exports of `./files` are supported in `app.js`/`logic.js`; no `export default`, no `import.meta`, and one `export const` per name (the bundler and `npm run check` refuse anything else). Always try the new app's portable copy from `file://` too. Vendor `<script>` tags stay classic.
- Downloads are **GitHub Releases** (tag `<slug>-v<version>`, zip + sha256), not files on the website, to keep Vercel storage small. Bump `version` in `app.json` to publish a new release, and always bump the `CACHE` version in the app's `sw.js` with it (`vendor/` files are served cache-first; everything else is network-first with the saved copy as the offline fallback). The release workflow can also be run by hand.
- The site's service worker caches the directory for offline use.
- **Logos/icons** live once on the site at `/icons/` (from `site/assets/icons/`, taken from the main SolversBoard brand). Apps reference them by absolute path (`/icons/icon-96.png` favicon, `/icons/icon-192.png` and `/icons/icon-512.png` in `manifest.webmanifest`), so they are not copied into each app (`scripts/release-apps.mjs` copies the ones an app uses into its portable zip). App headers show the wordmark logo, "Open" and the app name (linking to the directory), plus a "SolversBoard ↗" text link to the main site in a new tab (not a second logo). The source logos have solid white backgrounds, so they sit on white (nav bar, About card), never directly on purple. App headers link back to open.solversboard.com; the site links to https://solversboard.com in the nav, footer and About page.

## Current apps
- `bulk-image-resizer` 1.0.4 (beta): resize/compress batches in the browser, zip download.
- `passport-photo-generator` 0.2.0 (beta): crop to country sizes or exact pixels for online forms (Nigeria upload preset), print sheets, size-limited JPEG, 300 dpi.
- `pdf-toolkit` 0.1.4 (beta): merge, split, reorder/rotate, watermark, photos to PDF, compress. Not yet: password-protected PDFs, non-Latin watermark text.
- `background-remover` 0.3.0 (beta): automatic first cut-out with GrabCut (`cut.js`, a colour-statistics + minimum-cut algorithm, no AI), keep/remove scribbles, exact brush, transparent/white/colour/blur/picture backgrounds, PNG/JPEG/WebP download with size and quality, copy. Not yet: batches.
- `screen-recorder` 0.1.0 (beta): screen recording (mic, computer sound, camera corner, pause; MP4 or WebM with length written in), screenshot capture and editor (arrows, text, numbers, pixelate, black out, crop). Not yet: video trimming. Recording is desktop browsers only.
- `noise-remover` 0.1.0 (beta): steady-noise removal for sound and video (`clean.js`, spectral method, no AI), hum filter, before/after listening. Videos: only the sound track is replaced; `mp4.js`/`webm.js` are our own readers/writers, shared through `packages/media`. Not yet: sudden noises.
- `video-compressor` 0.1.1 (beta): WebCodecs re-encoding to H.264 MP4 or VP9 WebM, quality presets or fit-a-size, picture size, frame rate, mute. Not yet: batches, trimming.
- `gpa-calculator` 0.1.0 (beta): GPA/CGPA on 8 preset scales or an own one, class of degree, planned semesters, average needed for a goal, exam score needed; CSV. No vendored files. Preset scales are common versions, not official: users are told to check their handbook. Not yet: several students, PDF.
- `cv-builder` 0.1.1 (beta): CV and cover letter as PDF or Word, three designs, fit on one or two pages, photo, versions per job, word check against a job advert (plain word matching, English common words). Not yet: importing an existing CV, other languages.
- `id-card-maker` 0.2.0 (beta): staff/student ID cards and business cards, one or up to 1,000 from a list, photos matched by file name, QR code or Code 128 barcode, backs (ID: five designs with return address, details, rules, two signatures, ownership line and ready-made words; business: logo and code, services, stamp card, appointment, notes), sheets with cut marks (two-sided or fold and glue), one per page, print-shop PDF with 3 mm bleed. Not yet: saving a list's photos.
- `budget-tracker` 0.1.0 (beta): entries, category limits, budget month from any day, safe-to-spend a day, regular payments written down on opening (`runRules`), subscription costs, bus/train pass check, savings goals and challenges (`challenge` adds up exactly), six-month chart, bank statements from CSV/XLSX (`guessColumns`, `readBank`), several books, Excel/CSV. Saved with `keep.js`. No vendored files. Not yet: PDF statements or reports, reminders, carrying money over.
- `text-tools` 0.1.0 (beta): one text box; letters (sentence/title/upper/lower/swap, code styles, list of names to keep), cleaning steps (`STEPS` in `logic.js`), duplicates, sort, number, join/split, filter, find and replace, counts, reading time, SMS/X limits; works on the selected part or everything, own undo. Opens text, web page and Word files. The text is kept in sessionStorage only. Not yet: patterns (regex) in find, translations.
- `study-planner` 0.1.0 (beta): subjects with topics, exams, deadlines, weekly free times; `makePlan` in `logic.js` shares the free slots by difficulty and exam date (mixes subjects, topics come back after 1, 3, 7, 14 days, last sessions before an exam are for it), re-planning keeps finished and self-placed sessions; focus timer, calendar file (.ics), PDF. For one student, not for making a school's timetable. Not yet: weekly class timetable, sharing.
- `attendance-register` 0.1.0 (beta): registers with present/late/absent/excused, several sessions a day, visitors, one-by-one roll call, check-in by typed number, USB scanner or camera (QR codes from `id-card-maker`), minimum %, absences in a row, Excel/CSV/PDF, empty sheet to print. Up to 1,000 people. Not yet: Code 128 barcodes with the camera, sharing between phones except by backup file.
- `photo-collage-maker` 0.1.0 (beta): four modes over one set of photos: collage (automatic layouts, draggable lines, titles), print sheet (mixed real sizes packed by `pack` in `logic.js`), contact sheet, borders (whole photo, blurred fill, instant photo). `logic.js` makes pages as lists in mm or px, `paint.js` draws them; pages are saved as 300 dpi pictures, also inside the PDF. Photos kept in IndexedDB (`store.js`). Not yet: several texts or stickers, photo-book pages.
- `teleprompter` 0.1.0 (beta): scripts saved with `keep.js`, speed in words per minute or fitted to a time, mirror, looks, clicker keys, camera recording (`camera.js`), "Follow my voice" by loudness only (`makeEar` in `script.js`, no speech recognition). The reading screen may be black (needed for glass teleprompters); white is the default. Not yet: remote control from a second device.
- `video-trimmer` 0.1.0 (beta): trim, split, join, crop, turn, sound level per part. `cut.js` decides (cuts, framing, sizes), `join.js` makes the film: pictures copied when possible ("Fast"), otherwise redrawn with WebCodecs; sound is decoded in 40-second stretches (`Tape`) so long films fit in memory. MP4, or WebM where MP4 can't be made or VP9 is copied. Not yet: music, titles, transitions, speed.
- `photo-privacy-cleaner` 0.1.0 (beta): `meta.js` reads Exif, XMP, IPTC, PNG text, hidden clips and more, and copies only the parts needed to show the picture (JPEG, PNG, WebP, GIF: no quality loss; other kinds are saved again); optional date/camera/colour profile; every result is read again before it is handed out. `hide.js`: box, oval, brush and trim with squares, blur or solid colour. No face finding (would need a trained model). Not yet: videos, PDFs.
- `bill-splitter` 0.1.0 (beta): groups, people, expenses split equally, by shares, percent, exact amounts or items, tip, several payers, typed exchange rates, payments, text/CSV result. `logic.js` counts in whole cents (BigInt) and finds the true minimum number of payments for up to 16 open balances. Saved with `keep.js`. Not yet: live sharing between phones (no server), refunds, PDF.
- `document-scanner` 0.1.0 (beta): camera or photos to PDF; `find.js` finds the page (edges + Hough lines), `flatten.js` straightens and removes shadows, draggable corners, four looks, size limit, two to a sheet; pages kept in IndexedDB (`store.js`). Black-and-white pages are 1-bit pictures (`paper.js` takes `{width,height,bits}`). No text recognition (would need AI). Not yet: bent book pages, batches of separate PDFs.
- `certificate-maker` 0.1.1 (beta): one or up to 3,000 certificates from pasted names, XLSX or CSV; six designs or an own background, movable parts, logos, signatures, seal, QR code, numbering; one PDF, a zip of PDFs, or PNG. Not yet: emailing, more fonts.
- `qr-code-maker` 0.1.1 (beta): ten kinds of code, colours, dots, logo, caption, PNG/SVG, self-test; reads codes from camera, picture or paste and shows where links lead. Not yet: batches, barcodes.
- `pdf-form-filler` 0.1.1 (beta): fill form boxes, add text, ticks, dates and a signature (drawn, typed, or lifted from a photo) anywhere; `stamp.js` flattens the form into the original with pdf-lib; protected files are saved as page pictures. Not yet: XFA forms, form sums, certified digital signatures. No white-out tool, on purpose.
- `invoice-maker` 0.1.2 (beta): invoices, quotes, receipts, purchase orders, delivery notes as PDF; logo, tax, discount, currencies; saved in the browser (localStorage) with backup files. All its words are in `words.js`, ready for translation (new apps follow this). Not yet: other languages, stock, reminders.
- `file-converter` 0.1.0 (beta): pictures, video, sound, PDF (out of), DOCX, HTML, Markdown, text, XLSX, CSV, JSON, in batches. Our own DOCX/XLSX/GIF/ICO/BMP code. Not yet: anything to PDF except pictures, PDF to Word, PPTX, old .doc/.xls, AVI.

## Roadmap (initial ten, in `site/roadmap.json`)
Done: Bulk Image Resizer, Passport Photo Generator, PDF Toolkit, Image Background Remover, Screen Recorder and Screenshot Editor, Noise Remover, Universal Video Compressor, Universal File Converter. The initial list and wave 1 are finished. Wave 2 (the next ten) is approved and built in the order given in `docs/app-plan.md`, which maps every idea from the owner's lists; check its status line. (Transcription and AI Photo Naturalizer were dropped: they need AI.) Heavy media apps sometimes need the desktop build. Label each app honestly ("works in browser" / "best on desktop"). When an app ships, remove its entry from `site/roadmap.json` (the real app replaces it automatically if the slug matches).

## Still to do
- Confirm CI and the release workflow run green on GitHub (Actions tab); run **Release apps** so Download buttons work.
- Test the apps on real phones and in Safari/Firefox (so far only Chromium).
- Planned CI gates: Playwright smoke test, axe accessibility, size budget, dependency audit.
- Tauri desktop shell and installer workflow (Windows/macOS/Linux). Code signing costs money, so first installers will show an "unrecognized app" warning; document it.
- Directory: screenshots/demos on app pages, a built-in Install button.
- Vercel storage: watch the usage meter; if it nears the limit move hosting to Cloudflare Pages or GitHub Pages (Cloudflare caps ~20k files).

## Working with the owner
- Plain, honest, concise answers. Give a recommendation, not a survey. Say what was and wasn't verified.
- They are not a developer: explain steps they must do themselves (GitHub/Vercel/DNS settings) one by one.
- Don't create pull requests unless asked; push to `main` after checks pass.
- Commit messages end with the attribution lines the session provides.
