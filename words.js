// Small words around names and numbers, so that every message says them the same way.
import { MONSTERS, RARITY, SLOTS, STATS } from './content.js';
// "a" or "an". Words such as unique, usual and one sound as if they began with a consonant.
const an = w => /^(?!uni|us|eu|one)[aeiou]/i.test(w) ? 'an' : 'a';
// A kind of item with its article: "a rare belt", "an amulet", "a pair of rare boots", "rare armor".
export const withA = w => /\b(boots|gloves)$/i.test(w) ? `a pair of ${w}` : /\barmor$/i.test(w) ? w : `${an(w)} ${w}`;
export const aFind = (rar, slot) => withA(`${RARITY[rar]} ${SLOTS[slot]}`.toLowerCase());
// A name inside a sentence: "the Sluicekeeper".
export const midName = n => String(n).replace(/^The /, 'the ');
// An enemy inside a sentence. Kinds get an article, bosses and enemies with a name of their own keep it: "a Thorn Archer", "the Bellfounder", "Sister Brine".
const kinds = Object.values(MONSTERS).filter(m => m.ai !== 'boss' && !/^The /.test(m.name)).map(m => m.name);
export const aFoe = n => { const base = String(n).replace(/'s aura$/, ''); return kinds.some(k => base === k || base.endsWith(' ' + k)) ? `${an(n)} ${n}` : midName(n); };
export const manyOf = n => `${n}${/(ch|sh|s|x)$/.test(n) ? 'es' : 's'}`;
// "1 minute", "2 minutes". The number can come written out, such as 1,200.
export const counted = (n, one, many = one + 's', text = n) => `${text} ${n === 1 ? one : many}`;
// A line of an item that goes away: "Lose 12 life", "Lose the +40% to your total armor", "No longer: Your dodge is ready 12% sooner".
export const loss = (k, v, by = 'Lose') => {
  const t = STATS[k](v); if (/^\+.* to | total armor| of this item/.test(t)) return `${by} the ${t}`;
  return /^(\+|Adds )?\d/.test(t) ? `${by} ${t.replace(/^(\+|Adds )/, '').replace(' to weapon hits', ' on weapon hits')}` : `No longer: ${t}`;
};
// The name of a trait without its number.
export const traitName = k => STATS[k](1).replace(/^(Adds )?[+\d.%\s]*/, '').replace(/^(to your )?total /, '').replace(/ (to weapon hits|of this item)$/, '');
// Lines about "your" armor or damage on the gear of a mercenary.
export const forMerc = (t, name) => name ? t.replace('to your total', `to ${name}'s total`) : t;
