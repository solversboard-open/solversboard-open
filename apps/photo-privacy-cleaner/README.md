# Photo Privacy Cleaner

Photos can carry the place, date, phone and owner inside the file. See what yours reveal, remove it, and cover faces, number plates or names before you share. Free, no account. It runs on your device, and works offline after the first visit.

## How to use
1. Choose, drop or paste photos. The app shows what is hidden in each one: location, town, names, date, camera, serial number, a small copy of the photo before it was cropped, a hidden video clip, and more.
2. To cover something, draw a box or an oval, or paint with the brush. Choose squares, blur or a solid colour. **Trim** cuts off the edges, for example of a screenshot. Tap a covered part to move, resize or delete it.
3. Press **Download clean photos**. Several photos come as one zip.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- **No quality loss:** JPEG, PNG, WebP and GIF photos that you only clean keep every dot. Only the parts needed to show the picture are copied; everything else is left behind, known or not. Photos with covered parts are saved again.
- **Checked twice:** each clean photo is read again before you get it. If anything were left, it would not be saved.
- **What you can keep:** the date (useful for photo albums), the camera name and the colour profile. A note about which way up the photo goes is always kept when it is needed.
- **File names:** names like IMG_20260315 contain a date, so new names are used unless you turn that off.
- **Covering text:** use a solid colour for numbers, names and passwords. Blur and squares are strong here, but solid leaves nothing.
- **Keyboard:** "Add in the middle" places a part. Arrow keys move it, Shift and arrow keys change its size, Delete removes it.

## What it can't do
- It does not find faces by itself; you mark them.
- It can't remove what the picture shows. A street sign or a school uniform can also tell where it was taken.
- It does not clean videos or PDF files.
- HEIC photos (iPhone) only open in browsers that support them, such as Safari. They are saved as JPEG.
- HDR photos lose their extra brightness data, so they may look less bright on some phones.
- Copies you already shared are not changed.
- Checked with ExifTool on made-up test photos, in Chromium. Not yet tested on real phones, in Safari or in Firefox.

## How it works
`meta.js` reads and rebuilds the files, `hide.js` works out the covered parts. No libraries and no network requests. `zip.js` is a shared file; edit it in `packages/`.
