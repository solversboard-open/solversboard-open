// The whole tool can be seen before a file is there. Shared: edit only packages/page/empty.js.
// While <main data-empty> is set, .sb-empty is shown, .sb-full is hidden, and pressing a tool that needs the file asks for one. Things with data-free (or inside it) work without a file.
const main = () => document.querySelector('main');
export const isEmpty = () => main().hasAttribute('data-empty');
export function setEmpty(on) { main().toggleAttribute('data-empty', on); }
/** work: the part with all the tools. ask: opens the file chooser. */
export function askFirst(work, ask) {
  const needs = e => isEmpty() && !e.target.closest('[data-free], .sb-empty, summary, a, dialog'), stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  work.addEventListener('click', e => { if (needs(e) && e.target.closest('button, label, input, select, textarea, canvas, [tabindex]')) { stop(e); ask(); } }, true);
  for (const kind of ['input', 'change']) work.addEventListener(kind, e => { if (needs(e) && e.target.type !== 'file') e.stopImmediatePropagation(); }, true);
  work.addEventListener('pointerdown', e => { if (needs(e)) e.stopImmediatePropagation(); }, true);
  work.addEventListener('keydown', e => { if (!needs(e) || e.key === 'Tab' || e.ctrlKey || e.metaKey || e.altKey || !e.target.matches('input, select, textarea, [tabindex]')) return; stop(e); if (e.key === 'Enter' || e.key === ' ') ask(); }, true);
}
