// Keyboards: what each key writes, alone and with Shift. Rows from the top; on `iso` keyboards the bottom row starts with the extra key beside Shift.
// dead: accents that wait for the next letter. alt: what AltGr (right Alt) writes, as pairs "key, sign".
const L = (name, iso, base, shift, more = {}) => ({ name, iso, base, shift, dead: more.dead ?? '', alt: more.alt ?? '' });
export const LAYOUTS = {
  us: L('QWERTY (United States)', false, ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'], ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?']),
  uk: L('QWERTY (United Kingdom)', true, ['`1234567890-=', 'qwertyuiop[]', "asdfghjkl;'#", '\\zxcvbnm,./'], ['¬!"£$%^&*()_+', 'QWERTYUIOP{}', 'ASDFGHJKL:@~', '|ZXCVBNM<>?'], { alt: '4€' }),
  de: L('QWERTZ (Germany, Austria)', true, ['^1234567890ß´', 'qwertzuiopü+', 'asdfghjklöä#', '<yxcvbnm,.-'], ['°!"§$%&/()=?`', 'QWERTZUIOPÜ*', "ASDFGHJKLÖÄ'", '>YXCVBNM;:_'], { dead: '^´`', alt: '2²3³7{8[9]0}ß\\q@e€+~<|mµ' }),
  fr: L('AZERTY (France)', true, ['²&é"\'(-è_çà)=', 'azertyuiop^$', 'qsdfghjklmù*', '<wxcvbn,;:!'], ['\u00001234567890°+', 'AZERTYUIOP¨£', 'QSDFGHJKLM%µ', '>WXCVBN?./§'], { dead: '^¨', alt: '"#\'{([-|_\\à@)]=}e€' }),
  es: L('QWERTY (Spain)', true, ["º1234567890'¡", 'qwertyuiop`+', 'asdfghjklñ´ç', '<zxcvbnm,.-'], ['ª!"·$%&/()=?¿', 'QWERTYUIOP^*', 'ASDFGHJKLÑ¨Ç', '>ZXCVBNM;:_'], { dead: '`^´¨', alt: 'º\\1|2@3#e€`[+]´{ç}' }),
  br: L('QWERTY (Brazil, ABNT2)', true, ["'1234567890-=", 'qwertyuiop´[', 'asdfghjklç~]', '\\zxcvbnm,.;/'], ['"!@#$%¨&*()_+', 'QWERTYUIOP`{', 'ASDFGHJKLÇ^}', '|ZXCVBNM<>:?'], { dead: '´`~^¨' }),
  pt: L('QWERTY (Portugal)', true, ["\\1234567890'«", 'qwertyuiop+´', 'asdfghjklçº~', '<zxcvbnm,.-'], ['|!"#$%&/()=?»', 'QWERTYUIOP*`', 'ASDFGHJKLÇª^', '>ZXCVBNM;:_'], { dead: '´`~^', alt: '2@3£4§7{8[9]0}e€' }),
  it: L('QWERTY (Italy)', true, ["\\1234567890'ì", 'qwertyuiopè+', 'asdfghjklòàù', '<zxcvbnm,.-'], ['|!"£$%&/()=?^', 'QWERTYUIOPé*', 'ASDFGHJKLç°§', '>ZXCVBNM;:_'], { alt: 'e€è[+]ò@à#' }),
  dvorak: L('Dvorak', false, ['`1234567890[]', "',.pyfgcrl/=\\", 'aoeuidhtns-', ';qjkxbmwvz'], ['~!@#$%^&*(){}', '"<>PYFGCRL?+|', 'AOEUIDHTNS_', ':QJKXBMWVZ']),
  colemak: L('Colemak', false, ['`1234567890-=', 'qwfpgjluy;[]\\', "arstdhneio'", 'zxcvbkm,./'], ['~!@#$%^&*()_+', 'QWFPGJLUY:{}|', 'ARSTDHNEIO"', 'ZXCVBKM<>?']),
};
/** The names browsers give the keys, by row. */
export const codes = l => ['Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal', 'KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight' + (l.iso ? '' : ' Backslash'), 'KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote' + (l.iso ? ' Backslash' : ''), (l.iso ? 'IntlBackslash ' : '') + 'KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash' + (l.base[3].length > 11 ? ' IntlRo' : '')].map(s => s.split(' '));
/** Which finger: 0 left little to 3 left index, 4 right index to 7 right little, 8 thumb. */
export const finger = (l, row, col) => { const c = row === 0 ? col - 1 : row === 3 && l.iso ? col - 1 : col; return c <= 0 ? 0 : c < 3 ? c : c < 5 ? 3 : c < 7 ? 4 : c < 9 ? c - 2 : 7; };
const MARKS = { '\u0301': '´', '\u0300': '`', '\u0302': '^', '\u0308': '¨', '\u0303': '~' }, maps = new Map();
/** Every sign a keyboard can write: sign → the presses, [{ row, col, shift, alt }], two for an accent and its letter. */
export function signs(id) {
  if (maps.has(id)) return maps.get(id); const l = LAYOUTS[id], one = new Map([[' ', [{ row: 4, col: 0 }]], ['\n', [{ row: 2, col: -1 }]]]); const plain = (list, more) => list.forEach((s, row) => [...s].forEach((c, col) => { if (c !== '\0' && !one.has(c)) one.set(c, [{ row, col, ...more }]); })); plain(l.base, {}); plain(l.shift, { shift: true }); const alt = [...l.alt]; for (let i = 0; i < alt.length; i += 2) if (!one.has(alt[i + 1])) one.set(alt[i + 1], [{ ...one.get(alt[i])[0], alt: true }]);
  const all = new Map(one); for (const c of l.dead) all.set(c, [...one.get(c), ...one.get(' ')]); for (const [mark, dead] of Object.entries(MARKS)) if (l.dead.includes(dead)) for (const v of 'aeiounycAEIOUNYC') { const c = (v + mark).normalize('NFC'); if ([...c].length === 1 && !all.has(c) && one.has(v)) all.set(c, [...one.get(dead), ...one.get(v)]); } maps.set(id, all); return all;
}
/** What a key press writes on this keyboard, by the browser's name for the key: a sign, { dead: accent } or null. */
export function write(id, code, shift, caps = false) { const l = LAYOUTS[id]; if (code === 'Space') return ' '; const row = codes(l).findIndex(r => r.includes(code)); if (row < 0) return null; const col = codes(l)[row].indexOf(code); let c = [...(shift ? l.shift : l.base)[row]][col]; if (!c || c === '\0') return null; if (caps && /\p{L}/u.test(c)) c = shift ? c.toLowerCase() : c.toUpperCase().length === 1 ? c.toUpperCase() : c; return l.dead.includes(c) ? { dead: c } : c; }
/** An accent followed by a letter. */
export const compose = (dead, c) => { if (c === ' ') return dead; const mark = Object.keys(MARKS).find(m => MARKS[m] === dead), x = mark && (c + mark).normalize('NFC'); return x && [...x].length === 1 ? x : dead + c; };
/** The keyboard that fits what was pressed: pressed is a list of [code, sign]. Returns another layout only when it fits everything and the present one does not. */
export function detect(pressed, now) { const wrong = id => pressed.filter(([code, c]) => { const w = [write(id, code, false), write(id, code, true)]; return !w.includes(c) && !w.some(x => x?.dead === c); }).length; if (new Set(pressed.map(p => p[0])).size < 5 || wrong(now) < 2) return null; return Object.keys(LAYOUTS).find(id => id !== now && wrong(id) === 0) ?? null; }
