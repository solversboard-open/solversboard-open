// Finds decisions, votes and actions inside ordinary notes, and reads transcript files. Fixed English phrases, no AI: everything found is only offered.
import { readEntry, whoIs } from './read.js';
import { sentences } from './short.js';
const SPEAKER = /^(@?\p{Lu}[\p{L}.'’-]*(?:\s+\p{Lu}[\p{L}.'’-]*){0,3})\s*:\s+(?=\S)/u, DECIDED = /\b(?:we(?:'ve|’ve)?|(?:the )?(?:meeting|committee|group|board|members?|council|team|everyone|everybody|all)|it was|motion was)\s+(?:have\s+|has\s+|all\s+|then\s+|also\s+|finally\s+|unanimously\s+)*(?:agreed|decided|resolved|approved|voted to|accepted|rejected)\b|\b(?:was|were)\s+(?:unanimously\s+)?(?:approved|adopted|rejected|agreed)\b|\blet[’']?s go with\b/i, UNSURE = /\?\s*$|\b(?:not|never|nobody|no one|hasn['’]t|haven['’]t|didn['’]t|if|unless|until|whether|might|before we)\b[^.]*\b(?:agree|decide|resolve|approve|accept)|\b(?:have|did|do) (?:we|you|they) (?:agree|decide)/i;
/** What the notes seem to hold: [{ item, from, whole, entry }]. whole: the note says nothing else, so it can become the entry itself. */
export function findIn(m, { date = m.date, mdy = false } = {}) {
  const out = [], key = s => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim(), have = new Set(m.items.flatMap(i => i.entries.filter(e => e.kind !== 'note').map(e => key(e.text)))), people = m.people;
  for (const i of m.items) for (const n of i.entries) { if (n.kind !== 'note') continue; const all = sentences(n.text); for (const one of all) {
    const sp = SPEAKER.exec(one) ?? SPEAKER.exec(n.text), said = sp && whoIs(sp[1], people), s = one.replace(said ? SPEAKER : /^$/, '').replace(/^(?:so|ok(?:ay)?|and|then|well|yes|right|alright)[,\s]+(?=\S)/i, '').trim(); let e = null;
    if (/\b\d{1,5} (?:votes? )?(?:for|in favou?r)\b/i.test(s) && /\b\d{1,5} (?:votes? )?against\b/i.test(s)) { e = readEntry(s, 'vote', { people, date, mdy }); if (!e.text) e = null; }
    else if (DECIDED.test(s) && !UNSURE.test(s)) e = { ...readEntry('x', 'decision'), text: s };
    else if (!/\?\s*$/.test(s)) { const me = said && /^I(?:['’]ll| will| can| shall)\s+(?!not\b|be\b|have\b|never\b|see\b|think\b)/i.exec(s), line = me ? `${said}: ${s.slice(me[0].length)}` : /^.{1,60}?\s(?:will|must|should|shall|to)\s+(?!not\b|be\b|have\b|never\b)/i.test(s) || /^@/.test(s) ? s : ''; if (line) { const a = readEntry(line, 'action', { people, date, mdy }); if (a.kind === 'action' && a.who && a.text && a.who.split(', ').every(w => people.some(p => p.name === w) || /^(All|Everyone|Everybody)/.test(w))) e = a; } }
    if (!e) continue; e.text = e.text.replace(/^\p{Ll}/u, c => c.toUpperCase()).slice(0, 4000); const k = key(e.text); if (have.has(k)) continue; have.add(k); out.push({ item: i.id, from: n.id, whole: all.length === 1 && !n.star, entry: e }); if (out.length >= 100) return out;
  } } return out;
}
const TIMES = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->/, plain = s => s.replace(/<v(?:\.[^\s>]*)?\s+([^>]+)>/g, '$1: ').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
/** Transcripts (.vtt, .srt) as { people: [names], lines: ['Ada Obi: what was said'] }, or null when it is something else. */
export function readTranscript(s) {
  const rows = s.replace(/^\uFEFF/, '').split(/\r?\n/), turns = []; let on = false, any = false, words = []; const end = () => { const x = plain(words.join(' ')); words = []; if (!x) return; const m = SPEAKER.exec(x), who = m ? m[1] : '', text = m ? x.slice(m[0].length) : x, last = turns.at(-1); if (last && last.text.length < 600 && (who === last.who || !who)) { if (last.text !== text) last.text += ' ' + text; } else turns.push({ who, text }); };
  for (const r of rows) { if (TIMES.test(r.trim())) { any = true; on = true; continue; } if (!r.trim()) { if (on) end(); on = false; continue; } if (on) words.push(r); } if (on) end(); if (!any || !turns.length) return null; return { people: [...new Set(turns.map(x => x.who).filter(Boolean))], lines: turns.map(x => (x.who ? `${x.who}: ` : '') + x.text) };
}
