// Words for how two people are related, in English: "great-grandmother", "second cousin once removed", "sister-in-law".
const great = n => (n > 3 ? `${n}× great-` : 'great-'.repeat(n)), by = (sex, m, f, x) => (sex === 'm' ? m : sex === 'f' ? f : x), NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
/** By blood. */
export function bloodWord({ k, n = 0, times = 0, half = false, sex }) {
  if (k === 'parent') return by(sex, 'father', 'mother', 'parent'); if (k === 'child') return by(sex, 'son', 'daughter', 'child'); if (k === 'grandparent') return great(n) + by(sex, 'grandfather', 'grandmother', 'grandparent'); if (k === 'grandchild') return great(n) + by(sex, 'grandson', 'granddaughter', 'grandchild');
  const h = half ? 'half-' : ''; if (k === 'sibling') return h + by(sex, 'brother', 'sister', 'brother or sister'); if (k === 'uncle') return h + great(n) + by(sex, 'uncle', 'aunt', 'uncle or aunt'); if (k === 'nephew') return h + great(n) + by(sex, 'nephew', 'niece', 'nephew or niece'); return `${h}${NTH[n] ?? n + 'th'} cousin${times ? ` ${times === 1 ? 'once' : times === 2 ? 'twice' : times + ' times'} removed` : ''}`;
}
export const partnerWord = (sex, end) => (end === 'divorced' || end === 'apart' ? 'former ' : '') + by(sex, 'husband', 'wife', 'partner');
/** What related() found, as { word, mid }: the word for b as seen from a; mid is set when it goes through somebody else ("wife of Ada, a first cousin"). */
export function kinWord(r) {
  if (r.partner) return { word: partnerWord(r.sex, r.end) + (r.both ? `, also ${bloodWord(r.both)}` : '') }; if (r.blood) return { word: bloodWord(r.blood) }; if (!r.of) return null; const { rel, sex } = r;
  if (r.of === 'their') { if (rel.k === 'sibling') return { word: by(sex, 'brother-in-law', 'sister-in-law', 'brother- or sister-in-law'), mid: r.mid }; if (rel.k === 'child') return { word: by(sex, 'son-in-law', 'daughter-in-law', 'son- or daughter-in-law'), mid: r.mid }; if (rel.k === 'parent') return { word: by(sex, 'stepfather', 'stepmother', 'step-parent'), mid: r.mid }; if (rel.k === 'uncle' && !rel.half) return { word: `${bloodWord({ ...rel, sex })} by marriage`, mid: r.mid }; return { word: `${partnerWord(sex)} of the ${bloodWord(rel)}`, mid: r.mid }; }
  if (rel.k === 'parent') return { word: by(rel.sex, 'father-in-law', 'mother-in-law', 'father- or mother-in-law'), mid: r.mid }; if (rel.k === 'sibling') return { word: by(rel.sex, 'brother-in-law', 'sister-in-law', 'brother- or sister-in-law'), mid: r.mid }; if (rel.k === 'child') return { word: by(rel.sex, 'stepson', 'stepdaughter', 'stepchild'), mid: r.mid }; return { word: `${bloodWord(rel)} of the ${partnerWord(sex)}`, mid: r.mid };
}
