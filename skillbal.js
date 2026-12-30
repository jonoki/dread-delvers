// The skill rebalance (Oki, 30 Dec 2026): 20 points a skill as in Diablo 2, bleeding as a small extra, and skills made for one enemy that are worth using on one.
// tuneSkills() runs once over the finished table of numbers.js, before anything reads it. A skill at 20 points is as strong as it was at 12, apart from the factors here.
export const FULL_RANK = 20, STEP = 12 / FULL_RANK; // one point now does the work of this many before
// Weapon skills and spells: times as much damage as before.
const STRONG = { heavy: 1.2, hurl: 1.3, brand: 1.7, rust: 1.8, lunge: 2.8, stitch: 1.6, stomp: 2.6, topple: 1.2, bead: 1.45, pin: 3.6, skewer: 1.9, fan: 1.2, needle: 1.45, bolt: 1.35, surge: 2.5, illwind: 1.6, devil: 1.6, front: 1.2 };
// Which skills raise which: [skill, percent more damage a point, before STEP]. Attacks on one enemy raise each other.
const RAISE = {
  heavy: [['hurl', 4], ['lunge', 4]], hurl: [['heavy', 4], ['lunge', 4]], lunge: [['heavy', 4], ['hurl', 4]], brand: [['roar', 5], ['heavy', 3]], rust: [['wound', 5], ['hurl', 3]], stitch: [['lunge', 5], ['heavy', 3]], arc: [['spin', 5]],
  fan: [['rain', 5]], skewer: [['fan', 5]], bead: [['pin', 9]], needle: [['drench', 9]], hail: [['surge', 5]], surge: [['hail', 6]], illwind: [['devil', 5], ['tail', 4]],
};
// Bleeding of the two passives: chance and percent of the hit. At most half of the hits, so it adds about a fifth to a hero who puts everything into it.
const BLEED = { ids: ['wound', 'barbs'], base: 26, each: .5, most: 50, raise: 1 };
const neat = n => typeof n !== 'number' || Number.isInteger(n) ? n : Math.abs(n) >= 20 ? Math.round(n) : Math.round(n * 10) / 10;
export function tuneSkills(SKILLS) {
  for (const k of BLEED.ids) if (SKILLS[k]) { SKILLS[k].v = l => ({ chance: l ? Math.min(BLEED.most, 14 + 3 * l) : 0, bleed: BLEED.base + BLEED.each * l, sec: 4 }); SKILLS[k].syn = SKILLS[k].syn.map(([q]) => [q, BLEED.raise]); }
  for (const k in SKILLS) {
    const s = SKILLS[k], v = s.v, x = STRONG[k] || 1; s.syn = (RAISE[k] || s.syn || []).map(([q, n]) => [q, Math.round(n * STEP * 100) / 100]);
    s.v = l => { const o = { ...v(l ? 1 + (l - 1) * STEP : 0) }; if (o.dmg) o.dmg *= x; if (o.hit) o.hit = o.hit.map(n => neat(n * x)); for (const q in o) o[q] = neat(o[q]); return o; };
  }
}
