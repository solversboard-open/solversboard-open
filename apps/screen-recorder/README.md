# Screen Recorder and Screenshot Editor

Record your screen, or take a screenshot and mark it up. No watermark, no time limit, and nothing is uploaded.

## How to use
**Record**
1. Tick what you want to include: your microphone, computer sound, your camera in a round corner picture.
2. Press **Choose what to record** and pick a screen, a window or a tab in your browser's own window.
3. After the countdown, switch to whatever you want to show. Keep this tab open.
4. Press **Stop** here, or your browser's **Stop sharing** button. Watch it back, then download it.

**Screenshot**
1. Capture your screen (with a delay if you need to open a menu), or drop, paste or choose a picture. You can also use any frame of a recording.
2. Add arrows, lines, boxes, circles, pen, highlights, text and numbered steps. Pixelate or black out private details. Crop.
3. **Select** moves, resizes, recolours or deletes a mark. Undo is Ctrl/Cmd + Z.
4. Download a PNG or JPEG, or copy the picture.

## Good to know
- **Recording needs a computer.** Phone and tablet browsers don't allow screen capture. The screenshot editor works on them with your own pictures.
- **Computer sound** depends on the browser: Chrome and Edge can share the sound of a tab, and on Windows the whole computer. Firefox and Safari can't.
- **MP4 or WebM:** the app saves MP4 when the browser can make one that plays almost anywhere, and WebM otherwise. Some browsers can only make WebM when sound is included. WebM opens in all modern browsers and in VLC.
- **Private details:** use **Black out** for passwords, card numbers and names. Pixelated text can sometimes be worked out.
- The recording is held by the browser until you download it. Closing the tab loses it, and very long recordings need free memory and disk space.
- The camera picture is part of the video and can't be moved afterwards. There is no video trimming yet.
- Pictures over 24 megapixels are reduced.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## How it works
Recording uses the browser's own screen capture and `MediaRecorder` (`recorder.js`). Browsers save WebM without its length, so the app writes it in afterwards. Marks are kept as shapes over the untouched picture (`editor.js`) and only drawn into it when you save. No libraries are used.

## Develop
Interface in `app.js`, testable logic in `logic.js`, tests in `app.test.mjs`.
