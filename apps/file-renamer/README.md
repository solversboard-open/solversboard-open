# File Renamer and Double Finder

Give many files better names at once, and find files and photos you have twice. No account, nothing is uploaded.

## How to use

1. **Files:** press "Open a folder". In Chrome or Edge on a computer the files are then renamed right where they are. Every other browser, and most phones, get "Choose files" instead: you receive copies with new names in a zip, and your own files stay as they are. Untick what should be left alone. "Try it with made-up files" shows everything without touching anything of yours.
2. **New names:** press something ready-made ("Name with numbers", "Day in front", "Into folders by month", "Clean up names" …) or put steps together: find and replace, capital letters, cutting, spaces and accents, equal numbers of digits, names from an Excel list. You see every new name before anything happens. Steps can be saved for the next time.
3. **Doubles:** "Exactly the same files" compares what is in the files, whatever they are called. "Pictures that look alike" also finds photos that were made smaller or came back through a messenger. One file of each group always stays. Move the others into a folder "Doubles" and look through them, or delete them for good.
4. **Take back:** everything that was renamed or moved in a folder can be undone, also days later: open the same folder and press "Take back".

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- A file is never written over another one. When two would get the same name, the second becomes "name (2)".
- The day of a photo or video comes from inside the file. If it isn't there, a day in the name counts (as in `IMG-20260314-WA0003`), else the day of the file. The app tells you for how many files that was so.
- Signs that some computers don't accept, such as `:` or `?`, are replaced.
- Songs: artist, title, album and track come from MP3, M4A, FLAC and Ogg files, if they are written there.
- Leave folders of programs alone. Programs need their files under their own names.
- Work on a copy the first time, or have a backup, as with any program that changes many files.

## Limits

- Some browsers may open a folder but can't truly rename. The app then copies each file, compares the copy byte by byte, and only then removes the old one. That takes longer, needs room for one more file, and the day of the file becomes today. Days inside photos stay.
- Files deleted "for good" don't go into the bin.
- "Look alike" compares light and dark shapes by fixed rules. It misses photos that were cropped or turned, and it can put photos taken one after the other together. Pictures your browser can't show (often HEIC and raw files) are left out.
- Files that are the same are found exactly, but similar documents or songs are not.
- Up to 20,000 files at once, a zip up to 4 GB. Hidden files are left alone. Only names are changed, never the kind of a file.
- Tested in Chromium on Linux, also with a real folder on the disk (renamed and taken back, contents compared), and at phone size with a zip. Not yet tested by hand on Windows or Mac, on real phones, in Safari or in Firefox.
