// Items from before own rolls (ownroll.js): the same modifier at the same quality, with today's number. An item without such a number is left alone, so this can run on every load. The roll quality of those from before is worked out again, because armor and damage count by the final number now.
import { BASES, fullName, oldName, UNIQUES, BEYOND, affixOf, spanAt, uniqueMake, uniqueStats } from './content.js';
import { HIGHER, WORDS, UNIQUES as TABLE } from './numbers.js';
import { OLD, keyOf } from './ownroll.js'; import { refit as aimfit } from './aimfit.js'; import { modern, NOW } from './rebalfit.js'; import { gradeOf } from './village.js';
const beyond = il => il > BEYOND.from ? 1 + BEYOND.each * (il - BEYOND.from) : 1;
const part = (v, [lo, hi]) => hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 1, put = (x, [lo, hi]) => Math.round(lo + x * (hi - lo));
const tiersOf = rows => { const out = [...rows], top = rows.at(-1)[2]; HIGHER.at.forEach((l, i) => { const lo = out.at(-1)[2] + 1; out.push([l, lo, Math.max(lo, Math.round(top * HIGHER.much[i]))]); }); return out; };
const full = {}; const old = k => full[k] ||= tiersOf(OLD.tiers[k]);
export function refit(it) {
  const slot = it.slot, k = slot === 'weapon' ? 'dmgp' : 'defp', n = keyOf(slot, k); if (n === k) return it;
  const change = (st, v) => { const o = {}; for (const x in st) o[x === k ? n : x] = x === k ? v : st[x]; return o; };
  if (it.wordSt && k in it.wordSt) { const w = WORDS.find(x => x.id === it.word), was = OLD.words[it.word]?.[k]; it.wordSt = change(it.wordSt, w && was ? put(part(it.wordSt[k], was), w.st[n]) : Math.round(it.wordSt[k] * .6)); }
  if (!it.st || !(k in it.st)) return it; const v = it.st[k], x = beyond(it.il || 1);
  if (it.rar === 3) {
    const u = UNIQUES.find(q => q[6] === it.u), was = OLD.uniques[it.u]?.[k], m = u && uniqueMake(u, it.il), now = u && uniqueStats(u, m, it.il)[n]; if (!was || !now) { it.st = change(it.st, Math.round(v / x * .3)); return it; }
    const up = x * (m ? HIGHER.much[m - 1] : 1); it.st = change(it.st, put(part(v, was.map(q => Math.round(q * up))), now)); return it;
  }
  const slow = it.ti?.slow === k, kind = slot === 'weapon' ? slow ? 'slowed' : 'weapon' : slot === 'offhand' ? 'shield' : 'armour', l = old(kind), i = Math.min(l.length - 1, it.ti?.[k] ?? Math.max(0, l.findLastIndex(q => v >= Math.round(q[1] * x))));
  if (it.ti) { it.ti = change(it.ti, i); if (slow) it.ti.slow = n; } const a = affixOf({ ...it, ti: it.ti }, n, slot === 'weapon' ? 'weapon' : slot);
  it.st = change(it.st, a ? put(part(v, [Math.round(l[i][1] * x), Math.round(l[i][2] * x)]), spanAt(n, a[4][i], it.il)) : Math.round(v / x * .3)); return it;
}
// Plain and magic items are named after their base, whose tiers have other names now.
function retitle(it) { if (!BASES[it.slot]?.[it.b]?.[1] || it.rar > 1 || it.word || !it.name) return; const n = fullName(it), o = oldName(it); if (!it.name.includes(n) && it.name.includes(o)) it.name = it.name.replace(o, n); }
// Everything in a save: items wherever they lie, and filters that ask for the old weapon roll.
export function refitAll(o, deep = 0) {
  if (!o || typeof o !== 'object' || deep > 14) return o;
  if (Array.isArray(o)) { if (typeof o[0] === 'number') return o; for (const x of o) refitAll(x, deep + 1); return o; }
  if (typeof o.slot === 'string' && o.st && typeof o.st === 'object' && !Array.isArray(o.st) && 'rar' in o) { const was = o.st, word = o.wordSt; aimfit(o); refit(o); retitle(o); if ((o.rar || o.word) && (o.st !== was || o.wordSt !== word || o.br == null && o.slot !== 'weapon' && BASES[o.slot]?.[o.b]?.[1])) try { o.gr = gradeOf(o); } catch { /* an item of a kind that is gone keeps its roll */ } modern(o); }
  if (o.c === 'trait' && o.el === 'dmgp') { o.el = 'ownd'; if (o.n > 0) o.n = Math.min(80, Math.round(o.n * .5)); }
  if (o.c === 'trait' && NOW[o.el] && o.el !== 'alld') o.el = NOW[o.el];
  if (o.c === 'trait' && o.el === 'hit') { o.el = 'acc'; if (o.n > 0) o.n = Math.max(1, Math.round(o.n * .5)); }
  for (const k in o) refitAll(o[k], deep + 1); return o;
}
