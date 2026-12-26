# Passport Photo Generator

Make correctly sized passport, visa and ID photos at home. Your photo never leaves your device.

## How to use
1. Add a recent, front-facing photo (plain background, even light).
2. Pick the photo type (US, UK, Schengen/EU, Canada, India, Nigeria, China, Australia, small ID, or a custom size in millimetres or pixels).
3. Drag the photo to position it, use Zoom, and line your face up with the dashed guide.
4. Download a **print sheet** (4×6 in, 5×7 in, A4 or US Letter) to print at a shop or at home, or a **single photo**. For online forms with a size limit, enter the maximum KB first.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- **Online forms** often ask for pixels, not millimetres. **Nigeria passport, online upload** saves 900 × 1200 pixels under 2 MB, because the upload page refuses photos that are not larger than 600 × 800. The two dashed lines show the smallest and largest head the page allows (29 to 34 mm of a 45 mm high photo). For other forms choose **Custom size in pixels**.
- The app warns you when your photo is too small for a sharp result.
- Printed sizes are 300 dpi and the file records its real print size.
- Print at 100% / "actual size", then cut along the grey lines.
- The face guide is a helper only. Rules (background colour, glasses, expression, size) differ by country and change. Check your passport office's current requirements.
- It does not remove or change your background. Use a plain wall, or change it to white first with “Remove background” in the Photo Editor app.

## Develop
Plain HTML, CSS and JavaScript, no dependencies. Logic (sizes, cropping, sheet layout, JPEG print size, file-size fitting) is in `logic.js`, unit tested in `app.test.mjs`. Interface in `app.js`.
