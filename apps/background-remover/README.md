# Image Background Remover

Cut the subject out of a photo and give it a new background. Everything happens on your own device, so your photo is never uploaded. No AI is used.

## How to use
1. Drop, paste or choose a photo. The app makes a first cut-out by itself.
2. If something is missing or left over, pick **Keep** or **Remove** and scribble over it roughly. The app finds the edges for you. While **Keep** is on, the rest of the photo shows faintly so you can see what is missing.
3. For small fixes, **Bring back** and **Erase** paint exactly where you draw. Zoom in for detail, and **Undo** (or Ctrl/Cmd + Z) goes back.
4. Pick a background: transparent, white, any colour, a blurred version of the original, or your own picture.
5. Choose **PNG**, **JPEG** or **WebP** (any background works with any type), a picture size, and whether to trim the empty space around the subject. Then download, or use **Copy picture** to paste it somewhere else.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- It works by colour and edges; it does not know what a person or a cat is. Photos where the subject stands out from the background often need no help. Busy photos, or a subject the same colour as its background, need some scribbles.
- Fine hair, fur, glass and thin straps are hard. Check the edges before you use the result.
- Photos over 12 megapixels are reduced to 12, so phones don't run out of memory. The app tells you when this happens.
- JPEG can't be see-through: a transparent cut-out saved as JPEG gets a white background. Use PNG or WebP to keep it see-through.
- WebP and Copy picture show only in browsers that support them.
- Location and camera details are not kept in the saved picture.
- One photo at a time for now.
- HEIC photos open only in browsers that support them, such as Safari.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## How it works
1. `cut.js` runs GrabCut (Rother, Kolmogorov and Blake, 2004) on a small copy of the photo. It describes the colours of the subject and the background, then finds the best border between them with a minimum graph cut (Boykov and Kolmogorov). Your scribbles are fixed points it must respect.
2. `logic.js` tidies stray pieces, then a guided filter (He, Sun and Tang) lines the border up with the real edges in the full-size photo.

No libraries are used.

## Develop
Interface in `app.js`, background worker in `engine.js`, the cut in `cut.js`, other image maths in `logic.js`, unit tested in `app.test.mjs`.
