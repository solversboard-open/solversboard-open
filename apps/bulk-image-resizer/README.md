# Bulk Image Resizer and Compressor

Resize and compress hundreds of images in one go. Everything happens on your device; nothing is uploaded.

## How to use
1. Choose a size: a largest width/height in pixels, or a percentage. Photos are never enlarged.
2. Choose the format (same as original, JPEG, WebP or PNG) and the quality.
3. Drop your images in (or tap to choose). Save them one by one, or download everything as a `.zip`.

## Good to know
- Location and camera details (EXIF) are removed from the saved copies.
- WebP usually gives the smallest files. PNG ignores the quality setting.
- Transparent images saved as JPEG get a white background.
- Works offline after the first visit. Install it from your browser's address bar if you like.

## Get it
- **Browser:** open it on open.solversboard.com.
- **Portable:** download the `.zip`, unzip, open `index.html`.

## Develop
Plain HTML, CSS and JavaScript, no dependencies. Logic is in `logic.js` (unit tested in `app.test.mjs`), the interface in `app.js`.
