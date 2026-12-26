// Calendar files (.ics) for any calendar app. Shared: edit only packages/office/ics.js.
const esc = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'), fold = l => { const out = []; let line = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 74) { out.push(line); line = ' '; n = 1; } line += c; n += b; } out.push(line); return out.join('\r\n'); };
const next = s => new Date(Date.parse(s) + 86400000).toISOString().slice(0, 10), bare = s => s.replace(/-/g, '');
/** events: [{ id, date: '2027-04-20', time: '14:30' or nothing for the whole day, minutes, text, note, every: { days } or { months }, ring: minutes before }]. */
export function toIcs(events, app, now = new Date()) {
  const utc = now.toISOString().replace(/[-:]|\.\d+/g, ''), out = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//SolversBoard Open//${app}//EN`, 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    out.push('BEGIN:VEVENT', `UID:${e.id}@${app}`, `DTSTAMP:${utc}`); if (e.time) { const end = new Date(Date.parse(`${e.date}T${e.time}:00Z`) + (e.minutes ?? 60) * 60000).toISOString(); out.push(`DTSTART:${bare(e.date)}T${e.time.replace(':', '')}00`, `DTEND:${bare(end.slice(0, 10))}T${end.slice(11, 13)}${end.slice(14, 16)}00`); } else out.push(`DTSTART;VALUE=DATE:${bare(e.date)}`, `DTEND;VALUE=DATE:${bare(next(e.date))}`, 'TRANSP:TRANSPARENT');
    out.push(`SUMMARY:${esc(e.text)}`); if (e.note) out.push(`DESCRIPTION:${esc(e.note)}`); if (e.every) out.push(e.every.months ? `RRULE:FREQ=MONTHLY;INTERVAL=${e.every.months}` : `RRULE:FREQ=DAILY;INTERVAL=${e.every.days}`); if (e.ring !== undefined) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.text)}`, `TRIGGER:${e.ring < 0 ? '' : '-'}PT${Math.abs(e.ring)}M`, 'END:VALARM'); out.push('END:VEVENT');
  }
  return [...out, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
