// Ready-made rules to start from. Everything can be changed. The Nigerian ones follow the Nigeria Tax Act 2025 (in force since January 2026) and common practice: check them each January.
import { newItem, ONE } from './logic.js';
export const STARTS = ['ng', 'own', 'simple'];
const pc = n => Math.round(n * ONE);
export const NIGERIA = [[800000, 0], [3000000, 15], [12000000, 18], [25000000, 21], [50000000, 23], [null, 25]];
/** Items and settings for a new business. t gives the names, newId the ids. */
export function startWith(kind, t, newId) {
  const items = [], add = (name, more) => { const i = newItem(newId(), { name: t(name), ...more }); items.push(i); return i; };
  if (kind === 'ng') {
    const h = add('i_housing', { how: 'share', value: pc(30) }), r = add('i_transport', { how: 'share', value: pc(20) }), three = ['basic', h.id, r.id]; add('i_overtime', { how: 'times', value: pc(1.5), of: ['basic'] }); add('i_bonus', { how: 'free', once: true });
    add('i_pension', { side: 'cut', how: 'percent', value: pc(8), of: three, before: true, to: t('to_pension'), num: 'pen' }); add('i_nhf', { side: 'cut', how: 'percent', value: pc(2.5), of: ['basic'], before: true, to: t('i_nhf'), num: 'ref', off: true }); add('i_nhia', { side: 'cut', how: 'percent', value: pc(5), of: ['basic'], before: true, to: t('to_health'), num: 'ref', off: true });
    add('i_paye', { side: 'cut', how: 'bands', of: ['tax'], bands: NIGERIA.map(([to, rate]) => ({ to: to && to * 100, rate: pc(rate) })), to: t('to_tax'), num: 'tin' }); add('i_other', { side: 'cut', how: 'free' });
    add('i_pensionFirm', { side: 'firm', how: 'percent', value: pc(10), of: three, to: t('to_pension'), num: 'pen' }); add('i_nhiaFirm', { side: 'firm', how: 'percent', value: pc(10), of: ['basic'], to: t('to_health'), num: 'ref', off: true }); add('i_nsitf', { side: 'firm', how: 'percent', value: pc(1), of: ['gross'], to: t('to_nsitf') }); return { items, least: 7000000, year: '01-01' };
  }
  add('i_allowance', { how: 'sum', who: 'some' }); add('i_overtime', { how: 'times', value: pc(1.5), of: ['basic'] }); add('i_bonus', { how: 'free', once: true });
  if (kind === 'own') { add('i_social', { side: 'cut', how: 'percent', of: ['gross'], before: true, to: t('i_social'), num: 'pen' }); add('i_tax', { side: 'cut', how: 'bands', of: ['tax'], to: t('to_tax'), num: 'tin' }); }
  add('i_other', { side: 'cut', how: 'free' }); if (kind === 'own') add('i_socialFirm', { side: 'firm', how: 'percent', of: ['gross'], to: t('i_social'), num: 'pen' }); return { items };
}
