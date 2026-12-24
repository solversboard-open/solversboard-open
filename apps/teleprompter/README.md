# Teleprompter

Read your script while you record a video or give a talk. The text scrolls at your speed, and you can film yourself in the same app. Free, no watermark, no account. It works offline after the first visit.

## How to use
1. Type or paste your script, or open a Word, text or Markdown file.
2. Set your speed in words per minute, or type how many minutes you have and press **Set speed**. The app shows how long the script takes.
3. Press **Open teleprompter**, then **Start**. Tap the text to pause, drag it to move.
4. To film yourself, tick **Film myself while I read** first. In the teleprompter press **Record**, and download the video at the end.

## Good to know
- **Heading** (`# Title`) is a place to jump to. **Note to self** (`[smile]`) is shown lighter. Neither is counted as reading time. **Stress** (`**word**`) makes words stand out.
- **Follow my voice** moves the text while you speak and waits when you are silent. It only measures loudness on your device. It does not recognise words, so it can't notice when you skip a line, and loud background noise can fool it.
- **Look at the camera:** keep the reading line near the lens. On a phone that is the top of the screen.
- **Glass teleprompter:** choose Mirror left and right, and White on black.
- **Keys:** Space starts and pauses, ↑ ↓ change speed, ← → jump between lines, Home goes back, M mirrors, + and − change the size, R records, Esc closes. Clickers that send Page Up and Page Down work.
- The screen is kept awake while the teleprompter is open, where the browser allows it.
- You see yourself mirrored, as in a mirror. The video is saved the right way round.

## What it can't do
- It can't scroll on top of another app, such as your phone's own camera app. Use the camera in this app, or a second device.
- No remote control from a second phone; that would need a server.
- The video is MP4 or WebM, depending on the browser. Long recordings are kept in memory until you download them, so make several short ones on older phones.
- Scripts are saved in this browser only. Use **Save backup**.
- On iPhone the page may not fill the whole screen.
- Tested in Chromium with a test camera and a recorded voice. Not yet tested on real phones, in Safari or in Firefox.

## How it works
`script.js` reads the script and works out the timing, `camera.js` records. `keep.js`, `docs.js`, `xml.js` and `zip.js` are shared files; edit them in `packages/`. No libraries and no network requests.
