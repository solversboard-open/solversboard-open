# Subtitle Maker and Fixer

Type subtitles while a video plays, or repair a subtitle file that does not fit. Everything happens on your device: videos and words are never uploaded.

**This app does not listen and write for you.** Turning speech into text by itself needs AI, which this collection does not use. What it does is make typing quick, and find by itself where somebody speaks.

## How to use

**Make subtitles**
1. Choose a video or a sound file.
2. Under **Lines**, play it and type what you hear. The video stops while you type. Press Enter: the line gets the time since the last one, without the silence around it, and the video goes on. Shift+Enter starts a second row.
3. Is the text ready already (a script, the words of a song)? Press **Paste a text**. The lines are shared over the spoken parts as a first guess. Then correct them, or use **Timing, Tap along**: tap when each line begins.
4. Look at **Check**, then **Save**.

**Repair subtitles**
1. Choose the video and the subtitle file together.
2. Too early or too late? Under **Timing**, press **Find it**: the app compares the lines with where somebody speaks. Or move all lines by hand, or say with one button that the chosen line starts now.
3. Right at the start but wrong at the end? Use **Two points**, or **Another film speed**.
4. **Check** finds lines that run into each other, are too short, too fast to read, too long, or repeated, and repairs times and rows. It never changes your words.

**Save**
- **.srt** for almost everything, **.vtt** for web pages, **.lrc** for songs, or only the words.
- **A video with the subtitles always visible**, for WhatsApp, Instagram or TikTok, with your choice of size, colour and place.
- **A video with subtitles that can be switched on and off** (MP4). This takes seconds and leaves the picture exactly as it was.

## Good to know
- Opens .srt, .vtt, .sbv, .ass/.ssa, .lrc and .sub files with picture numbers, also old files with strange letters and automatic captions that repeat every row.
- A second language can be added under each line, typed or from another subtitle file. Save one language, or both above each other.
- No video? The clock runs anyway, so you can make subtitles for a film that plays somewhere else.
- On the time line, drag a block to move it or its ends to change it. It sticks to where speech starts and ends. Everything can also be done with buttons and keys (see **Keys**).
- Lines are saved in this browser by themselves; videos are not, so you choose the video again next time. **Save a backup** moves the lines to another device.

## Limits
- “Find it” works from loudness only. It is good with a whole film or episode, less so with short clips, loud music or noise. The app says when it is not sure. Always play a few places.
- Subtitle files carry only slanted, bold and underlined words and “at the top”. Other colours, fonts and places in .ass or .vtt files are left out, and the app tells you.
- Drawing subtitles into a video makes the whole video again. That needs a recent Chrome, Edge, Safari or Firefox, takes a while on slow devices, and the picture loses a little quality.
- Subtitles that can be switched on and off work in VLC, QuickTime and many TVs, not in WhatsApp or Instagram. WebM videos with VP8 or VP9 pictures cannot become such an MP4.
- What plays depends on the browser: AVI, and HEVC from some phones, may not. The subtitles can still be made with the clock.
- Up to 6,000 lines in one piece of work.
- Tested in Chromium on a computer and at phone size. Not yet tested in Safari, Firefox or on real phones.

## For developers
`logic.js` reads and writes files, moves times, checks and repairs. `voice.js` finds speech from loudness (300 to 3000 Hz, a limit that follows the loudness nearby), shares lines over it (dynamic programming) and finds the shift and speed. `sound.js` decodes the sound a minute at a time. `paint.js` draws subtitles, the same way in the preview and in the finished video. `burn.js` puts them into a video, using the shared kit in `packages/media` (its `compress` can draw on every picture through `hooks.paint`), or writes a `tx3g` track. All words are in `words.js`. No vendored files.
