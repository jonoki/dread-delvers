// The armor of an armor piece and the damage of a weapon as one roll (Oki, 29 Dec 2026): (final - worst) / (best - worst).
// Final is the base, which rolls by itself on armor pieces, times the item's own percent. Worst and best are what an item of this base, this tier and this rarity could have.
import { BASES, Own, affixOf, openTiers, spanAt, rawBase, spanOf, tierEndOf, AFFIXES, RETIRED, uniqueMake, uniqueStats, UNIQUES } from './content.js';
import { WORDS } from './numbers.js';
import { given } from './sockets.js';
export const WEIGHT = { base: .5, percent: 1 }; // in places of a modifier
const tagOf = it => it.slot !== 'weapon' ? it.slot : ['staff', 'wand'].includes(BASES.weapon[it.b][5]) ? 'spell' : BASES.weapon[it.b][5] === 'bow' ? 'bow' : 'weapon';
// The least and most of the item's own percent, or null when it has none that rolls.
function percent(it, k) {
  if (it.word) return WORDS.find(w => w.id === it.word)?.st[k] || null; if (!it.st || !(k in it.st)) return null;
  if (it.rar === 3) { const u = UNIQUES.find(x => x[6] === it.u || x[0] === it.name); return u ? uniqueStats(u, uniqueMake(u, it.il), it.il)[k] || null : null; }
  const a = affixOf(it, k, tagOf(it)); if (!a) return null; const open = openTiers(a[4], it.il), i = it.ti?.[k] ?? open[0]; return [spanAt(k, a[4][Math.min(i, open[0])], it.il)[0], Math.max(spanAt(k, a[4][open.at(-1)], it.il)[1], it.st[k])];
}
// The least and most of it that any item of the same kind can have, up to the last item level of the tier. A magic or rare one can also lack it.
function possible(it, k) {
  if (it.word || it.rar === 3) return percent(it, k); if (!it.rar) return null; const end = tierEndOf(it), rows = AFFIXES.filter((a, i) => a[0] === k && !RETIRED[i] && a[1].includes(tagOf(it))).map(a => a[4].filter(t => t[0] <= end).at(-1)).filter(Boolean);
  return rows.length ? [0, Math.max(it.st?.[k] || 0, ...rows.map(t => spanAt(k, t, it.il)[1]))] : null;
}
// { k, v, lo, hi, part, score, base, from, to, own, weight }: v, lo and hi are the final number, for a weapon as [least, most]. part: how far v got between them, for the item card.
// score: the same for the roll quality of the item, which asks how well it rolled for its own level, and doesn't count a missing percent, because another modifier has its place. base, from and to are of the bare base. Null for an item without armor or damage.
export function mainOf(it) {
  const raw = rawBase(it), span = spanOf(it), weapon = it.slot === 'weapon'; if (!raw[2]) return null; const k = weapon ? 'ownd' : 'owna', st = given(it), all = st[k] || 0, range = percent(it, k), any = possible(it, k), own = !!range, rest = all - (own ? it.word ? it.wordSt[k] : it.st[k] : 0);
  const at = (x, p) => { const b = Own.based(raw, span, x); return weapon ? Own.edge(b, { ownd: p }) : [Own.plate(b, { owna: p })]; }, bare = x => { const b = Own.based(raw, span, x); return weapon ? [b[2], b[3]] : [b[2]]; }, sum = l => l.reduce((a, b) => a + b);
  const v = at(it.br, all), ends = r => [at(0, rest + (r ? r[0] : 0)), at(100, rest + (r ? r[1] : 0))], far = ([a, b]) => sum(b) > sum(a) ? Math.max(0, Math.min(1, (sum(v) - sum(a)) / (sum(b) - sum(a)))) : 1, [lo, hi] = ends(any);
  return { k, v, lo, hi, part: far([lo, hi]), score: far(ends(range)), base: bare(it.br), from: bare(0), to: bare(100), own, weight: (weapon ? 0 : WEIGHT.base) + (own ? WEIGHT.percent : 0) };
}
// The roll quality of a unique or a rune word: 50, and up to 50 more for its numbers. `ranges`: what it can roll, `st`: what it has.
export function gradeSpecial(it, ranges, st) {
  const m = mainOf(it); let sum = m ? m.score * m.weight : 0, n = m ? m.weight : 0; for (const k in ranges) { const [lo, hi] = ranges[k]; if (hi > lo && !(m?.own && k === m.k) && k in st) { sum += (st[k] - lo) / (hi - lo); n++; } }
  return Math.round(50 + 50 * (n ? sum / n : 0));
}
// Any item's roll quality, from what it is now. Common items have none.
export const wordRanges = it => WORDS.find(w => w.id === it.word)?.st || {};
