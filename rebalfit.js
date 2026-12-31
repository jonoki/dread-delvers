// Items from before the rebalance (rebal.js): the same modifiers at the same tier and quality, with today's numbers. ed says by which rules an item was made: 2 today's, 1 an older one that was changed here, none: not changed yet. So this can run on every load.
import { tagAt, UNIQUES, affixOf, openTiers, tiersOn, spanAt, uniqueMake, uniqueStats, baseName } from './content.js';
import { inName } from './affixnames.js'; import { WORDS } from './numbers.js'; import { wordOf, wordSpans } from './sockets.js'; import { grown } from './aimroll.js'; import { BEFORE, TENTHS } from './rebal.js'; import { gradeOf } from './village.js'; import { tuned } from './tunefit.js';
const part = (v, [lo, hi]) => hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 1, put = (k, x, [lo, hi]) => { const q = TENTHS.includes(k) ? 10 : 1; return Math.round((lo + x * (hi - lo)) * q) / q; };
// What a modifier that is gone became. Total damage turns into total armor, the one that jewelry and charms still have.
export const NOW = { spellp: 'spow', pstorm: 'tstorm', pcold: 'tcold', pblight: 'tblight', sunder: 'nphys', alld: 'armp', twin: 'armp' };
const tagOf = it => tagAt(it.slot, it.b);
// An old magic item keeps a modifier that no longer exists for its kind when it has nothing else. Its row from before, and what it can hold.
export const keptRow = (it, k, tag) => affixOf(it, k, tag) ? null : BEFORE.find(a => a[0] === k && a[1].includes(tag) && !a[5]) || null;
export const keptSpan = (k, t, il) => { const x = grown(k, il); return [Math.round(t[1] * x), Math.round(t[2] * x)]; };
// Total weapon damage no longer drops on charms. Those that had it become today's best damage charms, on Oki's word (30 Dec 2026): the top elite damage for their item level, and the top attack speed where the suffix is free.
export function charmed(it) {
  if (it.slot !== 'charm' || it.rar !== 1 || !it.st || !('dmgp' in it.st)) return it;
  const st = {}, ti = {}, named = {}, add = (k, v, t) => { const a = affixOf({}, k, 'charm'), i = t ?? tiersOn(a[4], it.il || 1).at(-1); st[k] = v ?? put(k, 1, spanAt(k, a[4][i], it.il || 1)); ti[k] = i; named[a[2]] = inName(a[3][i]); };
  for (const k in it.st) if (k === 'dmgp') add('big'); else if (affixOf({}, k, 'charm')) add(k, it.st[k], it.ti?.[k] ?? 0); else st[k] = it.st[k];
  if (!named.s && openTiers(affixOf({}, 'ias', 'charm')[4], it.il || 1).length) add('ias');
  it.st = st; it.ti = ti; it.name = `${named.p ? named.p + ' ' : ''}${baseName(it)}${named.s ? ' ' + named.s : ''}`; try { it.gr = gradeOf(it); } catch { /* keeps its roll */ }
  return it;
}
// Rune words from before they rolled in the tiers of their item level (31 Dec 2026): every number keeps its luck, and one the word didn't have before gets the average luck of the others. wt: done.
export function tiered(it) {
  const w = !it.wt && it.wordSt && wordOf(it.word); if (!w) return it; const old = WORDS.find(x => x.id === it.word).st, luck = {}, spans = wordSpans(w, it), st = {}; for (const k in old) if (k in it.wordSt) luck[k] = part(it.wordSt[k], old[k]);
  const all = Object.values(luck), mean = all.length ? all.reduce((a, b) => a + b) / all.length : .5, same = { spow: 'spellp', tcold: 'pcold', tstorm: 'pstorm' }; for (const k in spans) { const x = luck[k] ?? luck[same[k]] ?? mean, [lo, hi] = spans[k], q = TENTHS.includes(k) || !Number.isInteger(lo) || !Number.isInteger(hi) ? 10 : 1; st[k] = Math.round((lo + x * (hi - lo)) * q) / q; }
  it.wordSt = st; it.wt = 1; try { it.gr = gradeOf(it); } catch { /* keeps its roll */ } return it;
}
export const modern = it => tiered(charmed(renew(it)));
function renew(it) {
  if (it.ed) { if (it.tn !== 2) { tuned(it, it.tn); it.tn = 2; } return it; } it.ed = 1; it.tn = 2; const il = it.il || 1;
  if (it.word && it.wordSt) { const w = WORDS.find(x => x.id === it.word), was = BEFORE.words[it.word] || {}; for (const k in was) if (w && k in it.wordSt) it.wordSt[k] = put(k, part(it.wordSt[k], was[k]), w.st[k]); }
  if (it.rar === 3) { const u = UNIQUES.find(x => x[6] === it.u), was = BEFORE.uniques[it.u] || {}; for (const k in was) if (u && k in it.st) { const m = uniqueMake(u, il), old = uniqueStats([u[0], u[1], u[2], u[3], was], m, il)[k]; it.st[k] = put(k, part(it.st[k], old), uniqueStats(u, m, il)[k]); } }
  else if (it.rar && it.st) {
    const tag = tagOf(it), st = {}, ti = {}, named = {}, slow = it.ti?.slow;
    for (const k in it.st) {
      if (k === 'slow' && slow) continue; const v = it.st[k], slowed = slow === k, row = BEFORE.find(a => a[0] === k && a[1].includes(tag) && !!a[5] === slowed), n = NOW[k] || k; if (!row) { st[n] ??= v; continue; }
      const open = openTiers(row[4], il), x = grown(k, il), i = Math.min(row[4].length - 1, it.ti?.[k] ?? Math.max(0, row[4].findLastIndex(t => v >= Math.round(t[1] * x)))), q = part(v, [Math.round(row[4][i][1] * x), Math.round(row[4][i][2] * x)]);
      const a = (slowed && affixOf({ ti: { slow: n } }, n, tag)) || affixOf({}, n, tag), can = a ? tiersOn(a[4], il) : []; if (!can.length || n in st) continue;
      const t = Math.max(can[0], Math.min(can.at(-1), can.at(-1) - (open.at(-1) ?? 0) + i)); st[n] = n === 'holes' ? v : put(n, q, spanAt(n, a[4][t], il)); ti[n] = t; named[a[2]] ??= inName(a[3][t]); if (a[5] && slowed) { st.slow = put('slow', part(it.st.slow, row[5][i]), a[5][t]); ti.slow = n; }
    }
    if (Object.keys(st).length) { it.st = st; it.ti = ti; if (it.rar === 1 && !it.word) it.name = `${named.p ? named.p + ' ' : ''}${baseName(it)}${named.s ? ' ' + named.s : ''}`; }
  }
  if (it.rar || it.word) try { it.gr = gradeOf(it); } catch { /* an item of a kind that is gone keeps its roll */ }
  return it;
}
