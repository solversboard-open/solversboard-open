// What each paper says, as a list of blocks: the PDF, the Word file, the message and the copied page all come from this.
// Blocks are those of docs.js, with extras for print: tone (a pale box), cols (widths of a table), tall (height of its rows), small.
import { quorum, outcome, clockOf, came, entriesOf, byPerson, planned, length } from './logic.js';
export const PAPERSOF = ['minutes', 'agenda', 'actions', 'sign'];
export const canMake = (which, m) => (which === 'minutes' ? m.items.length > 0 || m.people.length > 0 : which === 'agenda' ? m.items.length > 0 : which === 'actions' ? entriesOf(m).some(e => e.kind === 'action') || m.before.some(b => !b.done) : true);
/** o: { t, day, short, time, num, table, signatures, absent, bullets } */
export function compose(which, m, o) {
  const { t, day, short, time, num } = o, out = [], b = s => ({ text: s, b: true }), p = (...c) => ({ t: 'p', c: c.map(x => (typeof x === 'string' ? { text: x } : x)) }), h = (level, s) => out.push({ t: 'h', level, c: [{ text: s }] }), lines = s => s.split('\n').flatMap((x, i) => [...(i ? [{ br: true }] : []), { text: x }]), cell = s => (s ? lines(s) : []), table = (head, rows, cols, more = {}) => out.push({ t: 'table', head: true, cols, rows: [head, ...rows].map(r => r.map(cell)), ...more }), title = m.title.trim() || t('noTitle');
  const facts = list => { const l = list.filter(x => x[1]); if (l.length) out.push({ t: 'p', c: l.flatMap(([k, v], i) => [...(i ? [{ br: true }] : []), b(t(k) + ': '), { text: v }]) }); }, span = m.from ? time(m.from) + (which === 'minutes' && m.to ? ' – ' + time(m.to) : '') : '';
  h(1, which === 'minutes' ? title : `${t(which === 'agenda' ? 'agenda' : which === 'sign' ? 'signTitle' : 'actionsTitle')}: ${title}`); if (m.group.trim()) out.push(p(b(m.group.trim())));
  if (which === 'minutes') out.push({ ...p({ text: m.state === 'approved' ? (m.approved ? t('approvedOn', { d: day(m.approved) }) : t('approvedWord')) : t('draftNote'), i: true }), small: true });
  facts([['date', m.date && day(m.date)], ['timeWord', span], ['place', m.place], ...(which === 'sign' ? [] : [['chair', m.chair], ['secretary', which === 'minutes' ? m.secretary : '']])]);
  const status = a => (a.done ? t('doneWord') : t('openWord')), task = a => [a.text, a.who, a.due ? short(a.due) : ''];
  if (which === 'minutes') {
    const who = p2 => p2.name + ([p2.role, p2.note].filter(Boolean).length ? ` (${[p2.role, p2.note].filter(Boolean).join(', ')})` : ''), q = quorum(m), group = (k, states) => { const l = m.people.filter(x => states.includes(x.state)); if (l.length) out.push(p(b(`${t(k)} (${num(l.length)}): `), l.map(who).join('; '))); };
    if (m.people.some(x => x.state)) { h(2, t('whoCame')); group('s_present', ['present']); group('s_late', ['late']); group('s_online', ['online']); group('s_guest', ['guest']); group('s_apologies', ['apologies']); if (o.absent) group('s_absent', ['absent']); if (m.quorum) out.push(p(t(q.ok ? 'quorumYes' : 'quorumNo', { n: num(q.here), all: num(q.all), need: num(q.need) }))); }
    if (m.before.length) { h(2, t('beforeTitle')); table([t('task'), t('who'), t('due'), t('status')], m.before.map(x => [...task(x), status(x)]), [5, 2.4, 1.6, 1.3]); }
    m.items.forEach((i, n) => {
      h(2, `${num(n + 1)}. ${i.title}`); if (i.lead) out.push({ ...p({ text: t('ledBy', { n: i.lead }), i: true }), small: true });
      for (const e of i.entries) {
        if (e.kind === 'private') continue; if (e.kind === 'note') { out.push(o.bullets ? { t: 'li', level: 0, ordered: false, c: lines(e.text) } : { t: 'p', c: lines(e.text) }); continue; } const c = [b(t('k_' + e.kind) + ': '), ...lines(e.text)];
        if (e.kind === 'action') { const more = [e.who, e.due ? t('byDay', { d: short(e.due) }) : ''].filter(Boolean).join(', '); if (more) c.push(b(` (${more})`)); }
        if (e.kind === 'vote') { const r = outcome(e, came(m).length), end = /[.!?]$/.test(e.text) || !e.text ? ' ' : '. ', by = [e.mover && t('movedBy', { n: e.mover }), e.second && t('secondedBy', { n: e.second })].filter(Boolean).join(', '); if (by) c.push({ text: end + by + '.' }); if (e.yes !== null && e.no !== null) c.push({ text: (by ? ' ' : end) + t('counts', { a: num(e.yes), b: num(e.no), c: num(e.away ?? 0) }) + (e.rule === 'most' ? '' : ` ${t('r_' + e.rule)}.`) }); if (r) c.push(b(' ' + t(r) + '.')); }
        out.push({ t: 'p', c, tone: true });
      }
      if (i.later) out.push(p({ text: t('laterNote'), i: true }));
    });
    const acts = entriesOf(m).filter(e => e.kind === 'action'); if (o.table && acts.length) { h(2, t('actionsTitle')); table([t('task'), t('who'), t('due')], acts.map(task), [5, 2.6, 1.7]); }
    if (m.end.trim()) { h(2, t('closing')); out.push({ t: 'p', c: lines(m.end.trim()) }); } if (m.to) out.push(p(t('ended', { h: time(m.to) }) + (length(m) ? ` ${t('took', { n: num(length(m)) })}` : ''))); if (m.next.date) out.push(p(b(t('nextMeeting') + ': '), [day(m.next.date), m.next.time && time(m.next.time), m.next.place].filter(Boolean).join(', ')));
    if (o.signatures) out.push({ t: 'table', plain: true, sign: true, tall: 46, cols: [1, 1], rows: [[lines(`\n____________________________\n${m.chair || t('chair')}\n${t('chair')}, ${t('dateLine')}`), lines(`\n____________________________\n${m.secretary || t('secretary')}\n${t('secretary')}, ${t('dateLine')}`)]] });
  }
  if (which === 'agenda') { const at = clockOf(m), clock = at.some(Boolean), led = m.items.some(i => i.lead), mins = m.items.some(i => i.minutes); table([t('no'), t('point'), ...(clock ? [t('timeWord')] : []), ...(mins ? [t('minutesWord')] : []), ...(led ? [t('lead')] : [])], m.items.map((i, n) => [num(n + 1), i.title, ...(clock ? [at[n] && time(at[n])] : []), ...(mins ? [i.minutes ? num(i.minutes) : ''] : []), ...(led ? [i.lead] : [])]), [0.6, 5, ...(clock ? [1.2] : []), ...(mins ? [1.2] : []), ...(led ? [2.2] : [])]); if (planned(m)) out.push(p(t('plannedAll', { n: num(planned(m)) }))); const open = m.before.filter(x => !x.done); if (open.length) { h(2, t('beforeTitle')); table([t('task'), t('who'), t('due')], open.map(task), [5, 2.6, 1.7]); } if (m.people.length) { h(2, t('invited')); out.push(p(m.people.map(x => x.name).join(', '))); } }
  if (which === 'actions') for (const g of byPerson([...m.before.filter(x => !x.done), ...entriesOf(m).filter(e => e.kind === 'action')])) { h(2, g.name || t('nobody')); for (const a of g.list) out.push({ t: 'li', level: 0, ordered: false, c: [...lines(a.text), ...(a.due ? [b(` (${t('byDay', { d: short(a.due) })})`)] : []), ...(a.done ? [{ text: ` ${t('doneWord')}`, i: true }] : [])] }); }
  if (which === 'sign') { const rows = m.people.map((x, n) => [num(n + 1), x.name, x.role, '', '']), blank = Math.max(3, 18 - rows.length); for (let k = 0; k < blank; k++) rows.push([num(rows.length + 1), '', '', '', '']); table([t('no'), t('name'), t('role'), t('arrived'), t('signature')], rows, [0.6, 3.4, 2.2, 1.2, 2.8], { tall: 25 }); }
  return out;
}
/** Text for a message: bold words between stars, as WhatsApp shows them. */
export function toMessage(blocks) { const flat = c => c.map(x => (x.br ? '\n' : x.text)).join(''), star = c => c.map(x => { if (x.br) return '\n'; const m = x.b && /^(\s*)(.*?)(\s*)$/s.exec(x.text); return m && m[2] ? `${m[1]}*${m[2]}*${m[3]}` : x.text; }).join(''); let last = ''; const out = []; for (const k of blocks) { if (k.sign) continue; const s = k.t === 'h' ? `*${flat(k.c)}*` : k.t === 'table' ? k.rows.slice(1).map(r => '- ' + r.map(flat).filter(Boolean).join(' · ')).join('\n') : (k.t === 'li' ? '- ' : '') + star(k.c); if (out.length) out.push(k.t === 'li' && last === 'li' ? '\n' : (last === 'h' ? '\n' : '\n\n')); out.push(s); last = k.t; } return out.join('') + '\n'; }
/** For Word: signature lines and tables without the extras it does not know. */
export const forWord = blocks => blocks.flatMap(k => (k.sign ? k.rows[0].map(c => ({ t: 'p', c })) : [k]));
