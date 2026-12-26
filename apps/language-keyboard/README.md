# Language Keyboard

Type the letters and tone marks your keyboard doesn't have, in more than 60 languages and scripts, and hear how words sound. Free, private, and it works without internet.

## How to use
1. **Choose the language.** The ones you used last stand at the top.
2. **Write in the box** with your own keyboard, and press a key on the page for the letters you lack: ẹ ọ ṣ ị ụ ɓ ɗ ƙ ɛ ɔ ŋ and so on.
3. **Change the last letter:** after an "o", the page offers ọ ó ò ọ́ ọ̀. Press one and it takes the place of the "o". On a computer, press the ` key again and again to go through them without the mouse.
4. **Tone marks** go on the letter before the cursor. A new tone takes the place of the old one, the dot below stays. Press the same mark twice to take it off.
5. **Copy**, send, keep the text in the app, or save it as a text file.

Words with special letters are remembered on your device when you copy, send or keep a text. Next time, type "ola" and Ọlá is offered. You can also add words from a list or a text of your own.

## Pronunciation
- **Hear it** reads the text, the marked part, or a word, also slowly. It uses the best thing there is, in this order:
  1. your own recordings;
  2. a voice of your device for this language, if it works without internet;
  3. for Yoruba, Igbo, Hausa, Edo, Efik, Akan, Ga and Ewe: a reader inside the app, which turns the spelling into sounds by rule, with the tones you wrote.
- **How the letters sound** describes the special letters of 23 languages or groups with English examples.
- **Record** a word or a letter yourself, or let somebody who speaks the language do it. Save the recordings as a file and give it to your class or family: they open it in the same app.

The reader inside the app is a simple machine voice, not a person. The marks decide the tone, so in Igbo, Hausa or Akan without marks everything is on one level. Use it to hear the difference between e and ẹ or between tones, not as a model for good speech. It has not yet been judged by speakers of these languages: please tell us what is wrong.

## Languages
- **Africa:** Yoruba, Igbo, Hausa, Edo, Urhobo, Isoko, Efik, Fulfulde, Kanuri, Akan (Twi, Fante), Ga, Ewe, Dagbani, Fon, Mooré, Bambara, Dyula, Wolof, Zarma, Lingala, languages of Cameroon, Kikuyu, Kamba, Luganda, Acholi, Dinka, Northern Sotho, Tswana, Venda, Afrikaans, Tamazight.
- **Europe and Turkey:** French, Spanish, Portuguese, German, Italian, Catalan, Dutch, Nordic and Baltic languages, Polish, Czech, Slovak, Hungarian, Romanian, Croatian, Bosnian, Serbian, Slovene, Turkish, Azerbaijani, Kurdish, Albanian, Maltese, Welsh, Irish, Gaelic, Esperanto.
- **Asia and Pacific in Latin letters:** Vietnamese, Pinyin, Filipino, Hawaiian, Māori, Samoan, Tongan, Sanskrit and Arabic in Latin letters.
- **Other scripts, whole boards:** Arabic, Persian, Urdu, Hebrew, Amharic and Tigrinya, Russian, Ukrainian, Greek, Hindi, Marathi, Nepali, Georgian, Armenian.

For Arabic, Hebrew, Russian, Ukrainian and Greek, your own keyboard also writes by place: the key where a Russian keyboard has "й" writes "й", whatever is printed on it. This can be switched off.

## More
- **Other signs:** money (₦ ₵ € £), maths, punctuation, arrows and small pictures, and phonetic letters, with a search.
- **My own keys:** up to 60 words, greetings, names or signs with a key of their own.
- **Change the whole text:** take all marks away (Ẹ̀kọ́ becomes Eko) for forms that don't accept them, write the same letter in one way so that a search finds it, all capitals, all small.

## Good to know
- Texts, words and keys stay in this browser. Save a backup under Settings to bring them to another device.
- For everyday typing, look at the keyboards your phone or computer can add in its own settings. This app helps where that is missing, on borrowed devices, or for a few letters.
- If a letter shows as an empty box, the device has no font for it. The letter itself is right.

## What it can't do
- It writes only in its own box. It can't put keys into other apps or websites: copy the text and paste it there.
- Many devices have no voice for African languages. Where there is also no reader in the app, only recordings can be heard.
- It doesn't translate, check spelling or put tones on by itself. It knows no words until you write or add some.
- The letters for each language were put together by us from their usual alphabets. If one is missing, make a key of your own and please tell us.
- Not yet: Bengali, Tamil and other Indian scripts, Thai, N'Ko, Vai, Chinese, Japanese and Korean, dead keys such as on a typewriter.

## Technical
Plain HTML, CSS and JavaScript, no libraries. `langs.js` has the languages and signs as data, `logic.js` letters with marks (`before`, `stampOn`, `turns`), plain letters and learned words, `robot.js` turns spelling into sounds (`sounds`) and sounds into a voice (`make`: a buzz and a hiss through resonances, no AI, no recordings inside), `sounds.js` describes the letters, `voice.js` plays and records, `words.js` every word on the page. `records.js` and `desk.js` are shared files from `packages/`. Licence: MIT.
