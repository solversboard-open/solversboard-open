// One backup file for the till and the stock book, and bringing it back into either page.
import { clean as cleanTill, news, readBackup } from './logic.js';
import { clean } from './stock/logic.js';
import { fitting, isJoined, loose, mirrorStock, mirrorTill } from './link.js';
import { makeZip, openZip } from './zip.js';

/** book: the stock book's Records. pictures: with its photos. */
export async function packBoth(till, book, pictures) {
  const json = (name, o) => ({ name, data: new TextEncoder().encode(JSON.stringify(o)) }), files = [json('stock.json', { app: 'stock-book', version: 1, records: [...book.map.values()] })]; if (till.length) files.push(json('till.json', { app: 'sales-register', version: 1, records: till }));
  if (pictures) for (const id of new Set(book.of('item').flatMap(x => x.pics))) { const b = await book.picture(id); if (b) files.push({ name: `photos/${id}.jpg`, data: b }); } return makeZip(files);
}
/** What is in a backup file of this app, of the Sales Register or of the Stock Book: { till, stock, zip }, each a list or null; null when it is another file. */
export async function openBoth(bytes) {
  try {
    if (bytes[0] !== 0x50) { const till = readBackup(JSON.parse(new TextDecoder().decode(bytes))); return till && { till, stock: null, zip: null }; }
    const zip = openZip(bytes), read = async name => { if (!zip.names.includes(name)) return null; return JSON.parse(await zip.text(name)); }, a = await read('till.json'), b = await read('stock.json'), out = { till: a && readBackup(a), stock: b?.app === 'stock-book' && Array.isArray(b.records) ? b.records.map(clean).filter(Boolean) : null, zip }; return out.till || out.stock ? out : null;
  } catch { return null; }
}
/**
 * Brings a backup in. till: the till's records, keep(put, drop) saves changes of them. Returns { n, room, money }: how many records are new or newer, whether photos found no room, or the other money the file counts in (then nothing was changed).
 * A side that only mirrors the other one gives way to an older backup of its own, and the two are undecided again.
 */
export async function bringBoth(got, { till, money, book, keep }) {
  const used = l => l.some(r => r.t !== 'x'), theirs = got.till?.find(r => r.t === 'x')?.currency; if (theirs && used(till) && theirs !== money) return { n: 0, money: theirs }; let mine = till, drop = [], n = 0, room = true; const ids = new Set(till.map(r => r.id));
  if (isJoined(book.map) && got.stock?.some(r => r.type === 'item' && !r.till) && mirrorStock(book.map)) { const l = loose(book.map); await book.change(l.filter(r => r.type === 'shop'), l.filter(r => r.type === 'item').map(r => r.id), { stamp: false }); }
  else if (isJoined(book.map) && !got.stock && got.till?.some(r => r.t === 'p' && !ids.has(r.id)) && mirrorTill(till, book.map)) { drop = till.filter(r => r.t === 'p').map(r => r.id); mine = []; await book.change(loose(book.map), [], { stamp: false }); }
  if (got.stock) { for (const name of got.zip.names) { const m = /^photos\/([\w-]{1,60})\.jpg$/.exec(name); if (m && !await book.picture(m[1]) && !await book.savePicture(m[1], new Blob([await got.zip.read(name)], { type: 'image/jpeg' }))) room = false; } n += await book.merge(fitting(got.stock, book.map)); }
  if (got.till) { const add = news(used(mine) ? mine : [], got.till).map(cleanTill), back = new Set(add.map(r => r.id)); n += add.length; if (add.length || drop.length) await keep(add, drop.filter(i => !back.has(i))); } return { n, room };
}
