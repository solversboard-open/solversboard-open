# Music Practice Kit

A tuner, a metronome, songs with chords in any key, chord pictures and a book of practice time. For singers, choirs, church bands, students and everybody who plays. Free, private, and it works without internet.

## How to use
1. **Tuner**: choose your instrument, press Listen and play one note. The app names the string and says whether to tighten or loosen it. Guitar (also drop D, DADGAD, open G), bass, ukulele, violin, viola, cello, double bass, mandolin, banjo, a tuning of your own, or any instrument and voice. Press a string to hear its tone and tune by ear, without the microphone. The concert pitch (A4) can be changed from 440. For trumpet, saxophone and horn the written note can be shown.
2. **Metronome**: 20 to 320 beats a minute, typed, with the slider, or by tapping. Press a box to make a beat strong, normal, soft or silent. Ready-made rhythms from 2/4 to 12/8, swing, the 12/8 bell pattern and the son clave. **Train with it**: get faster bit by bit, or leave bars silent to test your own time. Settings can be kept with a name.
3. **Songs**: paste the words with the chords in the line above them, or in [brackets]. ChordPro files (.cho, .pro) and text files can be opened. Then:
   - ♭ and ♯ move the whole song to another key, with the right names for the chords;
   - the capo shows the shapes to play, and the app says which fret is easiest;
   - show chords, numbers (1 4 5) or only the words, with pictures of the chords for guitar, ukulele or piano;
   - **Play view** fills the screen and scrolls by itself, in the time you typed for the song;
   - save as PDF in one or two columns, copy, send, or save as a ChordPro file.
4. **Chords and keys**: more than 30 kinds of chord on every note, with several ways to play them on guitar or ukulele, also left-handed. The notes and chords of all 24 keys with do re mi. Press piano keys to find out which chord it is.
5. **Practice**: start the clock, or add time by hand. See the last seven days, days in a row and a goal for the week. Keep a list of pieces with the speed you play now and the speed you want.

## Good to know
- The microphone is used only in the tuner. No sound is saved or sent.
- Songs, settings and practice time stay in this browser. Save a backup under Practice when you change devices.
- The key of a song is guessed from its chords. If it is wrong, set it under Change.
- A piece of music may belong to somebody. Copies for others may need permission from the owner of the rights. The example, Amazing Grace, is free for everybody.
- In a minor key the numbers follow the major key with the same notes, so Am in A minor is 6m.

## What it can't do
- The tuner hears one note at a time, no chords. In a loud room, hold the device close to the instrument. How well it hears depends on the microphone: very low notes are hard for small phones. We tested it with made-up tones, not with every instrument.
- It doesn't find the chords of a recording.
- The finger positions are worked out by rules. They are right notes and can be held, but a teacher may prefer another one.
- The metronome needs the page to stay open. Some phones stop sound when the screen goes off; the app asks the phone to keep it on.
- Not yet: written music (notes on lines), ear training, song lists for a service or show, chords in German names (H), other tunings for the chord pictures, sharing live with a band.

## Technical
Plain HTML, CSS and JavaScript. `notes.js` has keys, spelling, chords, numbers and finger positions; `song.js` reads and writes songs; `pitch.js` finds the pitch by comparing the sound with itself (McLeod's method); `beat.js` the metronome and its sounds; `draw.js` chord pictures for page and paper; `sheet.js` the PDF; `words.js` every word on the page. `paper.js`, `font.js`, `type.js`, `bytes.js`, `records.js` and `desk.js` are shared files from `packages/`.

The PDF carries its own font, a cut-down Noto Sans (OFL-1.1, see `vendor/`), because the fonts built into PDF readers lack many letters. Licence of the app: MIT.
