# File Locker

Put a password on any file, or on a whole folder, before you send or store it. Nothing is uploaded: the locking happens in your browser.

## How to use

- **Lock:** choose files, type a password (or let the app make a strong one), and pick what to make:
  - **Locked file** (`.locked`): for keeping things on a memory stick, in cloud storage or in email. Open it again with this app.
  - **Page that opens itself** (`.html`): for sending to someone. They open the page in a browser on a computer and type the password. They need no app and no internet.
- **Unlock:** choose a locked file or such a page, type the password, and save what is inside, one by one or as a zip.
- **Message:** turn text into a block that only the password opens, to send by chat or email.

After locking, the app opens the result once with your password to be sure that it works.

## Good to know

- **A forgotten password can't be recovered.** There is no back door and no reset. Write the password down somewhere safe.
- **Your original files stay where they are, unlocked.** Delete them yourself after you have saved the locked file and opened it once. A deleted file can sometimes be brought back with special tools.
- Send the password another way than the file, for example by phone call.
- The names of the files inside are hidden. The name of the locked file, its size and the password reminder can be read by anyone.
- Spaces before and after a password are ignored. Capital letters matter.

## Limits

- A weak password makes a weak lock: someone who has the file can try as many passwords as they like. The meter is only an estimate.
- It does not protect against programs on your device that record what you type.
- Pages that open themselves can hold up to 100 MB. Some email services refuse `.html` attachments, and phones often show such a page without letting it work. On a phone, open it with this app under Unlock.
- Very big files need free memory and disk space. On phones, lock a few hundred MB at a time.
- It does not make password-protected zip or PDF files.
- The method is standard, but this app has not been checked by an outside security company.

No account, no internet needed after the first visit, no AI. The app keeps no files, passwords or history.

## The format

Everyone can write a program that opens these files:

1. 8 bytes `SBLOCK1` and a line feed, 4 bytes length (big-endian), then JSON: `r` rounds, `s` salt, `n` 7 random bytes, `p` piece size, `h` reminder (`s` and `n` in base64).
2. The key: PBKDF2 with SHA-256 from the password (trimmed, Unicode NFC, UTF-8), the salt and `r` rounds (600,000), 256 bits.
3. Then pieces of `p` bytes, each locked with AES-256-GCM and followed by its 16-byte tag. The nonce is `n`, the piece number (4 bytes, big-endian, from 0) and 1 byte that is 1 for the last piece and 0 otherwise. Everything from step 1 is the additional data, so nothing can be changed, moved or cut off unnoticed.
4. Inside: 4 bytes length, JSON with `kind` and the names and sizes of the files, then the files one after another.

A page holds the same data in base64, in the element `locked`. A message is `SBLOCK1:`, the same data in base64, and a full stop.

## Development

`locker.js` locks and opens, `page.js` makes the pages, `logic.js` holds passwords, names and messages. All have tests in `app.test.mjs`. `words.js` holds every word shown. `locker.js` is a copy from `packages/lock` and `zip.js` from `packages/office`; edit them there.
