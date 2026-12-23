# Image Background Remover

Cut out the background from a photo. A small AI model runs on your own device, so your photo is never uploaded.

## How to use
1. Drop, paste or choose a photo. The background is removed automatically.
2. Fix mistakes if you need to: **Erase** removes more, **Bring back** restores parts of the photo. Zoom in for detail, and **Undo** (or Ctrl/Cmd + Z) goes back.
3. Pick a background: transparent, white, any colour, a blurred version of the original, or your own picture.
4. Download. Transparent cut-outs are saved as PNG, the others as JPEG. You can also trim the empty space around the subject.

## Good to know
- It works best with one clear subject: people, pets, products, vehicles, flowers.
- It can struggle with fine hair, fur, glass, thin straps, busy scenes, and subjects the same colour as the background. Check the edges before you use the result.
- The first visit loads about 15 MB (the AI model and the engine that runs it) from this site. After that it works offline.
- Expect a few seconds per photo on a computer, and longer on an older phone.
- Photos over 12 megapixels are reduced to 12, so phones don't run out of memory. The app tells you when this happens.
- Location and camera details are not kept in the saved picture.
- One photo at a time for now.
- Needs a browser from about 2021 or later (Safari 16.4 or later). HEIC photos open only in browsers that support them, such as Safari.
- Portable `.zip`: unzip and open `index.html`.

## How it works
The [U²-Net](https://github.com/xuebinqin/U-2-Net) "p" (small) model looks at a 320 × 320 copy of the photo and marks the subject. A guided filter in `logic.js` then lines that rough mask up with the real edges in the full-size photo.

## Vendored files (why they are here)
Running a neural network is not something to re-implement, so this app bundles an engine and a model. Both run locally and make no network requests. Checksums, versions and licences are in `vendor.json` and verified by CI.

| File | Version | Licence | Used for |
|---|---|---|---|
| [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) | 1.17.3 | MIT | running the model |
| [U²-Net p](https://github.com/xuebinqin/U-2-Net) model | from the [rembg](https://github.com/danielgatis/rembg) project | Apache-2.0 | finding the subject |

Licence texts are in `vendor/`.

## Develop
Interface in `app.js`, model loading and worker in `engine.js`, pure image maths in `logic.js`, unit tested in `app.test.mjs`. Vendor files marked `"embed": true` in `vendor.json` become scripts in the portable zip, because browsers can't read data files from disk.
