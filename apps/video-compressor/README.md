# Universal Video Compressor

Make big videos small enough to email, message or store. Everything happens on your own device and nothing is uploaded.

## How to use
1. Drop or choose a video: MP4, MOV, WebM or MKV.
2. Pick **Best quality**, **Balanced** or **Small file**. Or pick **Fit a size** and type the largest size in MB; the app adjusts until the video fits.
3. **More choices** has picture size, pictures per second, file type and removing the sound.
4. Watch the result, then download it. If you don't like it, choose **Try other settings**.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file.
- **Compressing always loses a little quality.** With Best quality or Balanced it is usually hard to see. When a long video must fit a small size, the picture gets softer, and the app warns you.
- Videos that are already well compressed, such as ones downloaded from the web or received in a chat app, may not get much smaller. The app says so.
- **MP4** plays almost anywhere. **WebM** is often smaller, but some phones, TVs and video editors can't open it.
- **Speed depends on your device.** Long or 4K videos can take a while. Keep the tab open; the app shows the time left.
- **iPhone videos** are often in HEVC, which not every browser can read. The app tells you when that happens. Safari can, and so can Chrome and Edge on many newer computers.
- HDR videos become normal (SDR) videos.
- Subtitles, extra sound tracks and details such as the filming location are not kept.
- Sound is copied as it is when it is already small. Otherwise it becomes AAC, or Opus in browsers that can't make AAC; QuickTime and some older players can't play Opus in MP4.
- One video at a time for now. No trimming yet.
- Needs a browser with WebCodecs: recent versions of Chrome, Edge, Safari or Firefox.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## How it works
`compress.js` reads the video piece by piece, decodes each picture with the browser's own decoder, makes it smaller if needed, and encodes it again with the browser's own encoder (WebCodecs), which uses your graphics hardware where it can. `plan.js` decides the size and data rate. `mp4.js`, `webm.js`, `media.js`, `encode.js` and `bytes.js` read and write the files; together with the first two they are shared with other apps and live in `packages/media`.

No libraries are used.

## Develop
Interface in `app.js`, tests in `app.test.mjs`.
