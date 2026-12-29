// Hit rating (Oki, 29 Dec 2026): only the weapon's item level and rolls on gear give it. No class, no attribute, and armor has nothing to do with it.
// The stat of a roll is `acc`. It replaces `hit`, whose rolls hardly grew past item level 100. Its tiers are written for item level 100 and grow evenly with the item level, so the best roll is 3 times the item level on weapons and gloves, 2 times on rings and amulets.
import * as N from './numbers.js'; import * as T from './names.js'; import { RETIRED } from './ownroll.js';
export const ROLLS = { big: [[1, 90, 135], [1, 136, 186], [1, 187, 243], [1, 244, 300]], small: [[1, 60, 90], [1, 91, 124], [1, 125, 162], [1, 163, 200]] };
export const OLD = { tiers: null, uniques: {} }; // the ranges before, for items from then
const NAMES = ['Steady', 'Sharp-Eyed', 'Never-Missing', 'Fated Aim'], UNIQUE = 5; // what uniques have grows by this, for item level 100
let done = false;
export function install() {
  if (done) return; done = true; const row = N.AFFIXES.find(a => a[0] === 'hit'); OLD.tiers = row[3]; RETIRED.push(row);
  for (const [slots, tiers] of [[['weapon', 'hands'], ROLLS.big], [['ring', 'amulet'], ROLLS.small]]) { N.AFFIXES.push(['acc', slots, 'p', tiers]); T.AFFIXES.push(['acc', NAMES]); }
  N.HIGHER.never.push('acc'); T.STATS.acc = v => `+${v} hit rating`;
  for (const u of N.UNIQUES) if (u[4].hit) { OLD.uniques[u[0]] = u[4].hit; const st = {}; for (const k in u[4]) st[k === 'hit' ? 'acc' : k] = k === 'hit' ? u[4].hit.map(v => v * UNIQUE) : u[4][k]; u[4] = st; }
}
// How much the numbers of the table are worth at an item level.
export const grown = (stat, il) => stat === 'acc' ? il / 100 : N.BEYOND.grows.includes(stat) ? N.beyond(il) : 1;
export const least = (stat, l) => stat === 'acc' ? l.map(v => Math.max(1, v)) : l;
