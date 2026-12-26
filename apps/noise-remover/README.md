# Audio and Video Background Noise Remover

Clean up voice recordings and videos: fans, traffic, wind, hiss and electrical hum. Everything happens on your own device and nothing is uploaded. No AI is used.

## How to use
1. Drop or choose a sound or video file. Cleaning starts by itself.
2. Press **Play** and switch between **Before** and **After** to compare.
3. Too much noise left? Choose **Strong**. Does the voice sound thin or watery? Choose **Light**.
4. If the automatic result misses the noise, choose **I'll show you** and mark a part where nobody speaks.
5. Download the video, a small sound file, or a full-quality WAV.

## Good to know
- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- It works on **steady** noise. Sudden or changing sounds, such as barking, keyboards, music, or other people talking, stay mostly as they are.
- It is made for speech. In music, long notes can be mistaken for noise.
- A voice that is buried in the noise can't be brought back.
- **Videos keep their picture exactly as it was.** Only the sound is replaced, with no quality loss in the picture. Subtitles, extra sound tracks and details such as the filming location are not kept.
- **Small files and video sound** use AAC where the browser can make it, usually Chrome and Edge on Windows and Mac. Elsewhere the app uses Opus, which some older players and QuickTime can't play. WAV works everywhere.
- Saving a video needs a recent browser. If yours can't do it, WAV still works.
- Opens MP4, MOV, WebM and MKV videos, and MP3, WAV, M4A, FLAC, OGG and other sound files your browser can play.
- Limit: 1 hour. Stereo recordings over 30 minutes become mono, so they fit in memory.
- Works offline after the first visit. Portable `.zip`: unzip and open `index.html`.

## How it works
- `clean.js` splits the sound into short overlapping pieces and looks at their frequencies. For each frequency it finds the level that the sound keeps falling back to, which is the noise, and follows it over time. Frequencies where speech is not clearly above the noise are turned down (log-spectral amplitude estimator, Ephraim and Malah 1985, with speech-presence weighting after Cohen 2002). Hum is found as thin steady lines at multiples of 50 or 60 Hz and cut out with narrow filters.
- `mp4.js` and `webm.js` read a video's index, copy its picture data as it is, and write a new file with the cleaned sound (`media.js`). Sound is compressed with the browser's own encoder (`encode.js`).

No libraries are used.

## Develop
Interface in `app.js`, small helpers in `logic.js`, tests in `app.test.mjs`.
