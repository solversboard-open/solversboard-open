# QR Code Maker and Scanner

Make QR codes for links, Wi-Fi, contacts and more, and read any QR code. Everything happens on your device.

## How to use
**Make a code:** pick what it should do (link, text, Wi-Fi, contact, WhatsApp, call, SMS, email, event or place), fill in the boxes, and download it as PNG (for screens and documents) or SVG (for print, sharp at any size). Under **Design** you can change colours and dots, add your logo and put words under the code. The app reads its own code back and warns you when a design may not scan.

**Read a code:** use the camera, choose a picture, drop one on the page, or paste a screenshot. A link is never opened by itself: you first see which site it really leads to, with a warning for common tricks.

**My codes:** save codes on this device to change or download them again. **Save backup** makes a file you can open on another device.

## Good to know
- The codes never expire, because everything is inside the code itself. There is no service in between that can stop, charge or track.
- For the same reason a printed code can't be changed later. If the address may change, use a page of your own that you can edit.
- Anyone who scans a Wi-Fi code can read the password. Use a guest network for visitors.
- Test a printed code with a real phone before you print many.
- Scanned codes are not saved. Saved codes, Wi-Fi passwords included, stay readable in this browser until you delete them.

## Limits
- Only normal QR codes: no barcodes, Micro QR, Data Matrix or Aztec codes.
- One code at a time: no batches from a list yet, and a picture with several codes gives only one of them.
- What a phone does with a code depends on the phone. Some older ones don't add events or open places.
- The site warnings catch common tricks, not every bad site.
- The camera needs permission, and the web or installed version; some browsers block it in the portable copy opened from a folder.
- Tested in Chromium only so far, not yet on Safari, Firefox or real phones.

## Built with
Making codes is our own code (`qr.js`). Reading them uses [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), kept unchanged in `vendor/`: finding a tilted, blurry code in a photo reliably takes a lot of careful work that this small library already does well. No AI is involved.
