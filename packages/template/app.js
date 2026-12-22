// Pure logic lives in exported functions so it can be unit tested in Node.
export function run(text) {
  return String(text).trim().toUpperCase();
}

if (typeof document !== 'undefined') {
  const $ = id => document.getElementById(id);
  $('go').addEventListener('click', () => { $('out').textContent = run($('input').value); });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(() => { $('offline-note').hidden = false; }).catch(() => {});
  }
}
