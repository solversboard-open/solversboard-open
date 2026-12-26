# Video Trimmer and Joiner

Cut the start and end off a video, take out the middle, join several videos, crop for tall or square screens, and turn sideways videos. Free, no watermark, no account. It runs on your device, and works offline after the first visit.

## How to use
1. Choose one or more videos (MP4, MOV, WebM or MKV). Each one becomes a part of your new video.
2. **Trim:** drag the purple ends, press **Start here** or **End here**, or type a time. The ‹ and › buttons move one picture at a time.
3. **Cut out the middle:** press **Split here** before it and after it, then remove that part.
4. **Join:** put the parts in order with the arrows. A part can be used twice.
5. Pick a shape if you need one: 9:16, 1:1, 16:9, 4:5 or your own crop. Drag the frame to choose what stays. **Turn** makes a sideways video upright.
6. Press **Make video**, watch it, and download it.

## Exact or fast
- **Exact** cuts at the picture you chose. The pictures are saved again in high quality, which takes some time.
- **Fast, no quality loss** copies the pictures untouched, usually in seconds. A copy can only begin at certain pictures, so it may start a little earlier than your cut; the app tells you by how much. It can end a few pictures early. It needs videos of the same kind and size, without cropping.
- The app picks Fast by itself when your cuts allow it.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file.
- The sound is always saved again (160 kbps), so it stays in step with the pictures. Joins get a very short fade, so they don't click.
- Videos with different sizes can be joined: fill the picture and cut the edges, or show everything with black bars.
- Phones note which way up a video goes; that is respected.
- Undo works for every change, also with Ctrl+Z.
- The arrow keys move the line, the ends and the crop frame.

## What it can't do
- No music, titles, transitions or speed changes yet.
- iPhone videos in HEVC only open where the browser can read them (Safari, and Chrome or Edge on many newer computers).
- Some browsers (Chrome on Linux, for example) can only make Opus sound, which QuickTime and some older players can't play. The app says so when it happens.
- The result is at most 4K. HDR video is saved with normal colours, except in Fast mode.
- The preview pauses briefly between parts. The finished video does not.
- Nothing is saved when you close the page. Large videos need free space on the device.
- Tested in Chromium on a computer. Not yet tested on real phones, in Safari or in Firefox.

## How it works
`cut.js` decides where to cut and how to frame; `join.js` makes the new video with the video tools built into the browser (WebCodecs). The other files are shared; edit them in `packages/media/`. No libraries and no network requests.
