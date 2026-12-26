# Photo Editor

Crop, improve, write on and repair photos, read their colours, and compare two pictures. Free, no account. Photos are never uploaded: everything happens on your device, also without internet after the first visit. Your own file is never changed.

## How to use
Choose, drop or paste up to 60 photos. Four buttons at the top decide what you do with them.

**Edit**
- **Crop:** drag the corners, or choose a shape (square, 4:5, 16:9, ID photo and others), type a size, turn, mirror, straighten.
- **Light:** "Improve by itself" sets light and colour from the photo. Or move the 14 sliders, such as brightness, dark parts, warmth and sharpness.
- **Looks:** twelve ready-made looks, each as strong as you like.
- **Text:** words or your logo, placed by dragging, see-through if you like, or repeated over the whole photo as a watermark.
- **Date:** puts the date on the photo like an old camera, or plain. The app finds the date inside the photo, or in the file name. Another date and words such as a place are possible.
- **Draw:** pen, marker, arrow, line, box, oval.
- **Hide:** covers a face, number plate or card number with squares, blur or a solid colour.
- **Repair:** paint over a spot, scratch or thin wire, and it is filled from close by. "Try another place" gives a different result. Red eyes from a flash can be fixed too.
- **Save:** JPEG, PNG or WebP, a longest side, and "File at most" for websites with a size limit. "The same for the other photos" copies light, date, text or shape to all of them; "Save all" makes one zip.

**Colours:** press a spot for its code (hex, RGB, HSL, CMYK) and name, see the main colours, and check if text in one colour can be read on another.

**Compare:** finds what is different between two pictures, even when one is a little shifted or brighter. See the places marked, slide a line, side by side, or both in turn.

**Colour-blind view:** shows a picture as people with weak or no green, red or blue see it, and which main colours they would mix up.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- Every step can be undone, also after you moved on to another tool. Hold **Before** to see the photo without changes.
- Zoom with + and −, two fingers, or Ctrl and the mouse wheel. The arrow keys move a chosen part, Delete removes it.
- Photos and changes stay in this browser until you close them in the app. Clearing the browser data removes them, so save your pictures.
- Saved pictures hold no place, phone or other hidden details. The date taken is written in only if you leave that box ticked.
- When a photo has no date inside and none in its name, the app uses the date of the file and says so. That can be the day it was sent to you: check it.
- For numbers and names, cover them with a solid colour. It leaves nothing to guess.

## What it can't do
- Repairs copy from close by. They work for small things on grass, sky, walls or skin, not for removing a person or anything large.
- No layers, no cutting out (use the Background Remover), no straightening of leaning buildings, no noise removal, no frames (use the Photo Print and Collage Maker).
- Very large photos are made smaller to fit the memory: above 50 megapixels, or 13 to 25 on phones with little memory and iPhones. The app tells you.
- HEIC photos (iPhone) only open in browsers that support them, such as Safari.
- CMYK codes are a first guess. A print shop's own values are more exact.
- The colour-blind view is a calculation, not a medical test.
- Words use the fonts of your device, so "Handwriting" can look different on another one.
- Tested in Chromium on computer and phone sizes with made-up photos. Not yet tested on real phones, in Safari or in Firefox.

## How it works
Each photo has a small recipe (`logic.js`), and `paint.js` draws it, small for the screen and full size for saving. `tone.js` has light and looks, `heal.js` the repairs (finds the best fitting piece near the spot and matches it to the edge), `colors.js` colours and the colour-blind view (Machado, Oliveira and Fernandes, 2009), `diff.js` the comparison, `exif.js` the date. No AI, no libraries, no network requests. `zip.js` is a shared file; edit it in `packages/`.
