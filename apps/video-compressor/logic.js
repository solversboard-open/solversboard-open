// Small helpers for the interface. The decisions about video are in plan.js.
export function formatBytes(n) { return n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB' : (n / 1e9).toFixed(2) + ' GB'; }
export function formatTime(s) { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return (h ? h + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60); }
export function outputName(name, ext) { return (name.replace(/\.[^.]*$/, '') || 'video') + '-small.' + ext; }
