# Photo Editor

Everything for photos in one app: edit and repair, remove the background, resize many at once, hide faces and clean hidden details, read colours, compare two pictures. Free, no account. Photos are never uploaded: everything happens on your device, also without internet after the first visit. Your own file is never changed. No AI is used.

## How to use
The bar at the top has the tools. When you go to another tool, your photos come along as they look at that moment.

**Edit** (up to 60 photos)
- **Crop:** drag the corners, or choose a shape (square, 4:5, 16:9, ID photo and others), type a size, turn, mirror, straighten.
- **Light:** "Improve by itself" sets light and colour from the photo. Or move the 14 sliders, such as brightness, dark parts, warmth and sharpness.
- **Looks:** twelve ready-made looks, each as strong as you like.
- **Text:** words or your logo, placed by dragging, see-through if you like, or repeated over the whole photo as a watermark.
- **Date:** puts the date on the photo like an old camera, or plain. The app finds the date inside the photo, or in the file name. Another date and words such as a place are possible.
- **Draw:** pen, marker, arrow, line, box, oval.
- **Hide:** takes the photo to “Hide and clean”.
- **Repair:** paint over a spot, scratch or thin wire, and it is filled from close by. "Try another place" gives a different result. Red eyes from a flash can be fixed too.
- **Save:** JPEG, PNG or WebP, a longest side, and "File at most" for websites with a size limit. "The same for the other photos" copies light, date, text or shape to all of them; "Save all" makes one zip.

**Remove background**
1. Open a photo. The app makes a first cut-out by itself.
2. If something is missing or left over, pick **Keep** or **Remove** and scribble over it roughly. The app finds the edges for you. While **Keep** is on, the rest of the photo shows faintly.
3. **Bring back** and **Erase** paint exactly where you draw. Zoom in for detail; **Undo** goes back.
4. Pick a background: transparent, white, any colour, a blurred version of the original, or your own picture. Save as PNG, JPEG or WebP at the size you like, or copy the picture.

**Resize many**
Choose a largest width and height or a percentage, a format, a quality and, if a website asks for it, a largest file size. Add as many photos as you like and save them one by one or as one zip. Change a setting and all photos are done again. Photos are never enlarged.

**Hide and clean**
1. The app shows what is hidden in each photo: location, town, names, date, camera, serial number, a small copy from before it was cropped, a hidden video clip, and more.
2. To cover something, draw a box or an oval, or paint with the brush. Choose squares, blur or a solid colour. **Trim** cuts off the edges. Tap a covered part to move, resize or delete it.
3. Press **Download clean photos**. Several photos come as one zip.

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
- **Cutting out** works by colour and edges; the app does not know what a person or a cat is. Photos where the subject stands out often need no help. Fine hair, fur, glass and thin straps are hard: check the edges. A transparent cut-out saved as JPEG gets a white background. Photos over 12 megapixels are reduced to 12, and the app says so. One photo at a time.
- **Cleaning without loss:** JPEG, PNG, WebP and GIF photos that you only clean keep every dot. Only the parts needed to show the picture are copied; everything else is left behind, known or not. Photos with covered parts are saved again. Each clean photo is read again before you get it; if anything were left, it would not be saved.
- **What you can keep:** the date, the camera name and the colour profile. File names such as IMG_20260315 contain a date, so new names are used unless you turn that off.
- For numbers, names and passwords, cover them with a solid colour. It leaves nothing to guess.
- With the keyboard: "Add in the middle" places a covered part. Arrow keys move it, Shift and arrow keys change its size, Delete removes it.
- "Remove background", "Resize many" and "Hide and clean" keep no photos after you close the page. "Edit" does.

## What it can't do
- Repairs copy from close by. They work for small things on grass, sky, walls or skin, not for removing a person or anything large.
- No layers, no straightening of leaning buildings, no noise removal, no frames (use the Photo Print and Collage Maker).
- Very large photos are made smaller to fit the memory: above 50 megapixels, or 13 to 25 on phones with little memory and iPhones. The app tells you.
- It does not find faces by itself; you mark them. It can't remove what the picture itself shows, such as a street sign, and copies you already shared are not changed. No videos and no PDF files.
- HDR photos lose their extra brightness data when cleaned.
- HEIC photos (iPhone) only open in browsers that support them, such as Safari.
- CMYK codes are a first guess. A print shop's own values are more exact.
- The colour-blind view is a calculation, not a medical test.
- Words use the fonts of your device, so "Handwriting" can look different on another one.
- Cleaning was checked with ExifTool on made-up photos.
- Tested in Chromium on computer and phone sizes with made-up photos. Not yet tested on real phones, in Safari or in Firefox.

## How it works
Each tool has its own page: Edit (with Colours, Compare and Colour-blind view) in this folder, the others in `background/`, `resize/` and `clean/`. `tools.js` takes photos from one to the next.

- **Edit:** each photo has a small recipe (`logic.js`), and `paint.js` draws it, small for the screen and full size for saving. `tone.js` has light and looks, `heal.js` the repairs (finds the best fitting piece near the spot and matches it to the edge), `colors.js` colours and the colour-blind view (Machado, Oliveira and Fernandes, 2009), `diff.js` the comparison, `exif.js` the date.
- **Remove background:** `cut.js` runs GrabCut (Rother, Kolmogorov and Blake, 2004) on a small copy: it describes the colours of subject and background and finds the best border with a minimum graph cut. Scribbles are fixed points. `logic.js` tidies stray pieces, then a guided filter (He, Sun and Tang) lines the border up with the real edges. `engine.js` runs it in the background.
- **Hide and clean:** `meta.js` reads and rebuilds the files, `hide.js` works out the covered parts.

No AI, no libraries, no network requests. `zip.js`, `tools.js`, `empty.js` and `example.js` are shared files; edit them in `packages/`.
