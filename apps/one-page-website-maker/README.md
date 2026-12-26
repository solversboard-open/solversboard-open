# One-Page Website Maker

Makes a simple website of one page for a small business, a person, an event, or a school, church or club, and a matching e-mail signature. You get finished files to put on any host. It works without an account and without the internet, and nothing is uploaded.

**We don't host your page.** The app makes the files; you choose where they go.

## How to use

1. Choose what the page is about, type a name and tap **Make my page**. You get a finished page with words in [brackets] to replace. **Show an example** opens a filled one.
2. **Contents**: change the top, your contact details and the parts of the page. There are eleven kinds of part: text, services with prices, photos, programme or steps, customers' words, people, questions, opening hours, date and place, links, contact. Parts can be added, moved, hidden and removed. **Paste a list** fills a part from lines you already have.
3. **Look**: five looks, any colour, three kinds of letters, the language of the page and how times are written.
4. The preview shows the page on a phone or a computer. Tap a part in it to change that part.
5. **Save** lists what is still missing, then saves the page **as a folder (zip)**, best for putting it online, or **as one file**. The steps for putting it online are explained there. When you know the address, the app also makes a QR code.
6. **Signature**: a signature for your e-mail program in three looks, copied with one tap.

## Good to know

- While nothing is saved yet, the start page shows the app at work with a made-up example. You can press anything in it: nothing is kept, and your own work starts empty.
- **Keep the file from "Save to edit later".** Your page is only in this browser, and a finished page can't be opened in the app again.
- The finished page loads nothing from other companies, sets no cookies and doesn't count visitors. Your host may keep its own records.
- Links to WhatsApp, a map or social media open those services only when a visitor taps them.
- The message box doesn't send anything by itself. It opens the visitor's own WhatsApp or e-mail with the words filled in.
- "Open now" and the days until an event are worked out on the visitor's device, for the time zone of the place.
- Colours are made darker or lighter by themselves where words would be hard to read.
- Photos are made smaller (up to 1,600 pixels) and saved again, so hidden details such as the place are gone. In the folder, phones load a smaller copy.
- A shared link shows a picture only when the address of the page was filled in before saving, and only from the folder, not from the single file.
- The page's own words are ready in English, French, Spanish, Portuguese, German, Swahili and Arabic. They are not checked by native speakers yet; every one can be changed. For Hausa, Igbo and Yoruba you type them yourself. Your own text is never translated.
- E-mail programs show a logo in a signature only if the picture is online. Until then the signature has your initials.
- Use customers' words only if they really said them, and ask first. Ask people before you show their photo.

## Limits

- Up to 40 pages, 30 parts on a page, 60 entries in a part and 80 photos on a page.
- One page only: no blog, no shop with payment, no booking, no visitor counter. The Menu Maker makes a price list with a WhatsApp basket.
- Not yet: several pages, moving things freely, videos, one page in several languages, signatures for a whole team at once.

## Files

`logic.js` has the page as plain data, links, opening hours, dates and checks; `page.js` turns it into HTML (`live` and `stage` are written into the finished page and the preview, so they use nothing from outside themselves); `sign.js` makes the signature; `tongues.js` has the words of finished pages; `starters.js` the ready-made pages; `words.js` every word of the app; `store.js` keeps photos. Shared code: `keep.js`, `type.js`, `zip.js`, `qr.js`. No vendored files.
