// Hit rating rolls from before aimroll.js: the same quality with today's number. Items without one are left alone, so this can run on every load.
import { AFFIXES, HIGHER, UNIQUES as TABLE } from './numbers.js'; import { UNIQUES, BEYOND, spanAt, uniqueMake, uniqueStats, openTiers, affixOf } from './content.js'; import { OLD } from './aimroll.js';
const part = (v, [lo, hi]) => hi > lo ? Math.max(0, Math.min(1, (v - lo) / (hi - lo))) : 1, put = (x, [lo, hi]) => Math.round(lo + x * (hi - lo));
let all; const tiers = () => all ||= (() => { const out = [...OLD.tiers], top = out.at(-1)[2]; HIGHER.at.forEach((l, i) => { const lo = out.at(-1)[2] + 1; out.push([l, lo, Math.max(lo, Math.round(top * HIGHER.much[i]))]); }); return out; })();
const renamed = (o, v) => { const n = {}; for (const k in o) n[k === 'hit' ? 'acc' : k] = k === 'hit' ? v : o[k]; return n; };
export function refit(it) {
  if (!it.st || !('hit' in it.st)) return it; const v = it.st.hit, il = it.il || 1, x = il > BEYOND.from ? 1 + BEYOND.each * (il - BEYOND.from) : 1;
  if (it.rar === 3) { const u = UNIQUES.find(q => q[6] === it.u), was = OLD.uniques[it.u], m = u && uniqueMake(u, il), now = u && uniqueStats(u, m, il).acc, up = x * (m ? HIGHER.much[m - 1] : 1); it.st = renamed(it.st, was && now ? put(part(v, was.map(q => Math.round(q * up))), now) : il); return it; }
  // The newest tier that could roll then is the best one now, the one before it the second best, and so on.
  const l = tiers(), open = openTiers(l, il), i = Math.min(open.at(-1), it.ti?.hit ?? Math.max(0, l.findLastIndex(t => v >= Math.round(t[1] * x)))), a = affixOf(it, 'acc', it.slot), t = Math.max(0, 3 - (open.at(-1) - i));
  if (it.ti && 'hit' in it.ti) it.ti = renamed(it.ti, t);
  it.st = renamed(it.st, a ? put(part(v, [Math.round(l[i][1] * x), Math.round(l[i][2] * x)]), spanAt('acc', a[4][t], il)) : il); return it;
}
