# Audio Cutter and Joiner

Record, cut and join sound, and save it as MP3, M4A or WAV. For voice notes, sermons, lessons, ringtones and podcasts. No account, nothing is uploaded, works offline after the first visit.

## How to use

1. **Open** one or more files, or **Record** with the microphone. MP3, WAV, M4A, AAC, OGG (WhatsApp voice notes), FLAC and WebM usually work, and the sound of MP4, MOV, WebM and MKV videos.
2. **Listen:** tap the picture of the sound to set the line, then press **Play**.
3. **Select a part:** drag over the sound, or press **Start here** and **End here** while it plays, or type the times. Pull the purple handles to correct it.
4. **Change it:** remove the part, keep only the part, silence it, copy or move it, fade in or out, louder or quieter, faster or slower. **Undo** takes back any step.
5. **Join:** every file or recording becomes a part in the list. Put them in order with the arrows. **Split here** makes two parts out of one.
6. **Save sound:** type a title, choose the kind of file and press the button. Then listen to the result or share it.

## Good to know

- All tools can be seen before you open a file. Pressing one asks for the file, and “Try an example” opens a made-up one.
- Without a selection, fades work on the first or last 3 seconds, and louder, quieter and speed change everything.
- **Speed** keeps the pitch of the voice.
- **Same loudness** brings all parts to about -16 LUFS, the usual loudness of podcasts. Loud moments are held back so nothing crackles.
- **Shorten pauses** makes silences longer than one second half a second long. Very noisy recordings may have none it can find.
- **Music under it** plays quietly under everything, repeats, and fades out at the end. Use music you are allowed to use.
- **Voice, small** makes MP3 files of about 0.4 MB a minute: good for messages and little data.
- Your files are never changed. Quality is lost only once, when you save as MP3 or M4A.
- Your work is kept in this browser when you close the page. A recording is kept every few seconds, so a crash loses only the last ones. **Start over** clears the page, and the files are deleted the next time you open the app.
- Keys: space plays, arrow keys move the line, Shift and arrow keys select, Delete removes.

## Limits

- Long recordings are opened in pieces, so a two-hour MP3 works on a normal computer (about half a minute to open). Phones with little memory take less; the app says so when it is too much.
- Making an MP3 takes time: about 4 minutes for an hour of good quality on a normal computer, longer on a phone. M4A is much faster where the browser can make it.
- FLAC and OGG files longer than an hour can't be opened. AMR voice notes from old phones and protected music can't be opened at all.
- Parts follow each other. They can't overlap, except for the music under everything.
- iPhone ringtones need another step on a computer.
- It does not remove noise: use the Background Noise Remover first. It does not write down what is said.
- Not yet: more than one track, an equaliser, picking the microphone.

## Files

- `logic.js`: the edit list, loudness, pauses; `tape.js`: opens files piece by piece; `render.js`: makes the sound, speed change and limiter
- `save.js`: MP3, M4A and WAV; `player.js`, `record.js`, `store.js` (keeps work in the browser); `app.js`: the page; `words.js`: every word it shows
- Shared: `mp4.js`, `webm.js`, `media.js`, `encode.js`, `bytes.js`
- `vendor/lame.min.js`: lamejs (LGPL-3.0), makes MP3 files. No browser can do this itself. It is a separate, unchanged file; its licence is next to it.
