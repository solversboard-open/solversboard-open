# Video Editor

Cut, join and crop videos, and make them small enough to send. Free, no watermark, no account. It runs on your device, nothing is uploaded, and it works offline after the first visit.

The bar at the top has the two tools. A video goes along from one to the other, so you can cut a video and then make it smaller.

## Cut and join
1. Choose one or more videos (MP4, MOV, WebM or MKV). Each one becomes a part of your new video.
2. **Trim:** drag the purple ends, press **Start here** or **End here**, or type a time. The ‹ and › buttons move one picture at a time.
3. **Cut out the middle:** press **Split here** before it and after it, then remove that part.
4. **Join:** put the parts in order with the arrows. A part can be used twice.
5. Pick a shape if you need one: 9:16, 1:1, 16:9, 4:5 or your own crop. Drag the frame to choose what stays. **Turn** makes a sideways video upright.
6. Press **Make video**, watch it, and download it.

### Exact or fast
- **Exact** cuts at the picture you chose. The pictures are saved again in high quality, which takes some time.
- **Fast, no quality loss** copies the pictures untouched, usually in seconds. A copy can only begin at certain pictures, so it may start a little earlier than your cut; the app tells you by how much. It can end a few pictures early. It needs videos of the same kind and size, without cropping.
- The app picks Fast by itself when your cuts allow it.

### Good to know
- The sound is always saved again (160 kbps), so it stays in step with the pictures. Joins get a very short fade, so they don't click.
- Videos with different sizes can be joined: fill the picture and cut the edges, or show everything with black bars.
- Phones note which way up a video goes; that is respected.
- Undo works for every change, also with Ctrl+Z.
- The arrow keys move the line, the ends and the crop frame.

## Make smaller
1. Drop or choose a video: MP4, MOV, WebM or MKV.
2. Pick **Best quality**, **Balanced** or **Small file**. Or pick **Fit a size** and type the largest size in MB; the app adjusts until the video fits.
3. **More choices** has picture size, pictures per second, file type and removing the sound.
4. Watch the result, then download it. If you don't like it, choose **Try other settings**.

### Good to know
- **Compressing always loses a little quality.** With Best quality or Balanced it is usually hard to see. When a long video must fit a small size, the picture gets softer, and the app warns you.
- Videos that are already well compressed, such as ones downloaded from the web or received in a chat app, may not get much smaller. The app says so.
- **MP4** plays almost anywhere. **WebM** is often smaller, but some phones, TVs and video editors can't open it.
- **Speed depends on your device.** Long or 4K videos can take a while. Keep the tab open; the app shows the time left.
- **iPhone videos** are often in HEVC, which not every browser can read. The app tells you when that happens. Safari can, and so can Chrome and Edge on many newer computers.
- HDR videos become normal (SDR) videos.
- Subtitles, extra sound tracks and details such as the filming location are not kept.
- Sound is copied as it is when it is already small. Otherwise it becomes AAC, or Opus in browsers that can't make AAC; QuickTime and some older players can't play Opus in MP4.
- One video at a time for now.

## What it can't do
- No music, titles, transitions or speed changes yet.
- iPhone videos in HEVC only open where the browser can read them (Safari, and Chrome or Edge on many newer computers).
- Some browsers (Chrome on Linux, for example) can only make Opus sound, which QuickTime and some older players can't play. The app says so when it happens.
- The result is at most 4K. HDR video is saved with normal colours, except in Fast mode.
- The preview pauses briefly between parts. The finished video does not.
- Nothing is saved when you close the page. Large videos need free space on the device.

## In general
- All tools can be seen before you open a file. Pressing one asks for the file.
- Needs a browser with WebCodecs: recent versions of Chrome, Edge, Safari or Firefox.
- Portable `.zip`: unzip and open `index.html`.
- Tested in Chromium on a computer. Not yet tested on real phones, in Safari or in Firefox.

## How it works
The first page is Cut and join: `cut.js` decides where to cut and how to frame, `join.js` makes the new video with the video tools built into the browser (WebCodecs). `compress/` makes videos smaller: `compress.js` reads the video piece by piece, opens each picture, makes it smaller if needed and encodes it again; `plan.js` decides the size and data rate. `tools.js` takes the video from tool to tool. The media files are shared; edit them in `packages/media/`. No libraries and no network requests.
