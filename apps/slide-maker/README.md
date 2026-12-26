# Slide Maker

Make presentations for school, work, church or a business idea. Save them as PowerPoint, PDF or paper to hand out, or show them full screen straight from the browser.

## How to use it

1. **Begin** with one of seven ready-made presentations, with an empty one, or let the app make slides from your text or a Word file.
2. **Press something on the slide** to change it: words, pictures, tables, charts and shapes. Drag to move it, drag the corner to change its size. The size of the words fits by itself.
3. **Look** changes the design and colour of all slides at once (8 looks, any colour).
4. **Check** tells you about words that are too small, slides with too many words and [brackets] you forgot to fill in.
5. **Show** fills the screen. Go on with a press, a swipe, the arrow keys or a presenter’s clicker. **Show with my notes** opens a second window for the projector, while you see your notes, the next slide and the time.
6. **Save as** PowerPoint, PDF, PDF with your notes, three or six slides on a page to hand out, pictures, or text.

## Slides from text

```
# Water for all
Ada Obi

# Why it matters
- Clean water keeps families healthy
  - fewer days away from school
Notes: tell the story of the well
```

A line with `#` begins a slide, `-` makes points, “Notes:” is only for you.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- In the PowerPoint file, words, tables and charts can still be changed; charts have their numbers inside. Notes and hidden slides go along.
- PowerPoint files use Arial, because every computer has it. Lines may break a little differently from here. Look through the file once before the day.
- Keys in the show: B makes the screen black, a number and Enter jumps to that slide, Home and End go to the first and last slide.
- Settings has “Go on by itself” for a screen in a hall or shop window.
- Moving things by hand also works with the keyboard: arrow keys move, Shift and arrow keys change the size.

## Limits

- It can’t open PowerPoint files, only make them.
- No video and no sound on slides. The only movement is a soft fade, and points that come one after the other. In the PowerPoint file all points are there at once.
- No working together at the same time. Pass on the file of this app instead.
- Up to 200 slides. Charts show up to 6 colours.
- Tested in Chromium and with LibreOffice, and the files follow Microsoft’s published format. They were not yet opened in PowerPoint itself.

## Privacy

Presentations and pictures stay in this browser. Nothing is sent anywhere. Save a backup now and then: a browser can lose its data.

## For developers

`look.js` has looks, layouts and the places on a slide (960 × 540 points, or 720 × 540). `logic.js` keeps a presentation as plain data. `draw.js` draws a slide on paper (`paper.js`), used for the editor, the show, PDF and pictures. `pptx.js` writes the same slide as real PowerPoint placeholders, tables and charts. `show.js` runs in the app and in the second window. Storage: IndexedDB `sb-open-slide-maker` through `records.js`. Vendored: Noto Sans (OFL-1.1), so that words look the same on every device and in the PDF. Tests: `node --test apps/slide-maker/app.test.mjs`.
