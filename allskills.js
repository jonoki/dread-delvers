// Damage of all the hero's skills in one number, for choosing gear (Oki, 30 Dec 2026: "Yes, all skills"). Each skill counts by the damage it really did, as counted in tally.js.
// The number only says which gear is better and by how much. It is never damage a second, so the pages show its change in percent.
import * as S from './sim.js'; import { SKILLS, ZONES } from './content.js'; import { PARTS, eachOf, foeAt } from './godscore.js'; import { usedParts } from './tally.js';

// The way to say "all skills" where a skill is asked for: the main skill with a plus behind it, such as needle+.
export const ALL = '+', isAll = el => typeof el === 'string' && el.endsWith(ALL), mainOf = el => isAll(el) ? el.slice(0, -1) : el;
// What each skill counts for: [[skill, part]], together 1. Until enough visits are counted, or while the main skill is new, the parts are the ones measured for that build, and without those the main skill counts alone.
export function partsOf(g, main) {
  const own = id => id === 'basic' || (SKILLS[id]?.hero === g.hero.cls && g.hero.skills[id]), by = usedParts(g.tally), took = by && by[main] ? by : PARTS[main] || {};
  const l = Object.entries(took).filter(([id]) => id !== 'all' && id !== 'ref' && own(id) && (id === 'basic' || !SKILLS[id].passive)), sum = l.reduce((n, x) => n + x[1], 0); return l.some(x => x[0] === main) ? l.map(([id, n]) => [id, n / sum]) : [[main, 1]];
}
// Changes when the answer could change, for whoever keeps results.
export const partsKey = (g, el) => isAll(el) ? `${el}${g.peril}${partsOf(g, mainOf(el)).map(x => x[0] + x[1].toFixed(3))}` : el;
let last = { key: '' }, held = null;
// Runs f while nothing about the hero changes but the gear, so what the skills count for is looked up once.
export function hold(f) { const was = held; held = new Map(); try { return f(); } finally { held = was; } }
function frame(g, main) {
  const had = held?.get(main); if (had) return had; const f = framed(g, main); held?.set(main, f); return f;
}
function framed(g, main) {
  const key = JSON.stringify([main, g.hero.cls, g.hero.lvl, g.hero.attr, g.hero.skills, g.peril, usedParts(g.tally)]); if (last.key === key) return last;
  const l = partsOf(g, main), each = eachOf(l.map(x => x[0]), foeAt(S.zoneLevel(ZONES.length - 1, g.peril))), bare = eachOf(['basic'], foeAt(S.zoneLevel(ZONES.length - 1, g.peril)))(S.tested({ ...g, d: null }, {}, false))[0];
  return last = { key, l, each, least: Math.max(.01, bare) };
}
// Parts as powers, so a skill counts for the same share whatever its numbers are, and what is worn now never sways the answer: two outfits can't each look better from inside the other.
// A skill the weapon can't do counts like a blow with bare hands.
export function allDamage(g, gear, main) {
  const f = frame(g, main), d = f.each(S.tested({ ...g, d: null }, gear, false)); if (!d.some(n => n > 0)) return 0;
  return Math.exp(f.l.reduce((n, [, part], i) => n + part * Math.log(Math.max(d[i], f.least)), 0));
}
