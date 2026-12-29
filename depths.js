// What the enemies of the rift gain on the way down. After every boss floor all of them get one more modifier for the rest of the descent, on top of their higher level.
// The modifiers come from a shuffled set: none comes twice before all have come once. The order belongs to the descent, so a descent that starts further down begins with the ones it skipped.
export const DEPTHS = {
  on: true,
  grow: 0, // percent points a modifier adds more each time it comes again: with 5 it would add 5, then 10, then 15
  least: .2, open: .25, // however they add up, `armour` leaves at least the first part of a hit and `shade` the second (75% at most, Oki), unless something else already leaves less
  // by: percent each time. most: the most it can add up to, null for no end. One that is full leaves the set.
  set: {
    life: { by: 5, most: null, icon: 'life', says: n => `${n}% more life` },
    haste: { by: 5, most: 100, icon: 'maul', says: n => `attacks come ${n}% faster` },
    pace: { by: 5, most: 50, icon: 'move', says: n => `${n}% faster on their feet` },
    armour: { by: 5, most: 50, icon: 'defence', says: n => `weapons do ${n}% less` },
    shade: { by: 5, most: 75, icon: 'mod-ward', says: n => `fire, cold, storm and blight do ${n}% less` },
    calm: { by: 5, most: 50, icon: 'cripple', says: n => `${n}% of burns, chills, poison, wounds and stuns fail` },
  },
  // Once every modifier with a limit is full, each further boss adds these instead, in percent.
  after: { life: 2.5, harm: 2.5 }, harm: { icon: 'attack', says: n => `hits do ${n}% more` },
  quick: .75, // the most that `pace` and the "swift" trait add to an enemy's speed together
};
export const lookOf = k => DEPTHS.set[k] || DEPTHS[k];
// All that enemies have on floor d, as { life: 10, pace: 5 }, and `last`, the one that came last. boss: floors between two bosses. dice: makes a source of luck out of numbers (replay.js).
// `last` is 'after' once all are full.
export function gained(seed, d, boss, dice) {
  const out = {}, times = {}; let last = null; if (!DEPTHS.on) return { out, last }; const ids = Object.keys(DEPTHS.set); let left = Math.floor((d - 1) / boss);
  const ends = ids.some(k => DEPTHS.set[k].most != null);
  for (let round = 0; left > 0; round++) {
    const bag = ids.filter(k => DEPTHS.set[k].most == null || (out[k] || 0) < DEPTHS.set[k].most), r = dice(seed, round, 77);
    if (!bag.length || (ends && !bag.some(k => DEPTHS.set[k].most != null))) { for (const k in DEPTHS.after) out[k] = (out[k] || 0) + DEPTHS.after[k] * left; last = 'after'; break; }
    for (; bag.length && left > 0; left--) { const [k] = bag.splice(Math.floor(r() * bag.length), 1), s = DEPTHS.set[k]; out[k] = Math.min(s.most ?? Infinity, (out[k] || 0) + s.by + DEPTHS.grow * (times[k] || 0)); times[k] = (times[k] || 0) + 1; last = k; }
  }
  return { out, last };
}
// How fast an enemy is with `pace`, where `swift` is what the trait adds already, both as parts of its own speed.
export const quickened = (m, swift) => (1 + Math.max(swift, Math.min(DEPTHS.quick, swift + (m.sunk?.pace || 0) / 100))) / (1 + swift);
// What is left of a hit on an enemy after `s` got through everything else.
export const dulled = (m, el, s) => { const n = m?.sunk?.[el === 'phys' ? 'armour' : 'shade']; return n ? Math.max(Math.min(s, el === 'phys' ? DEPTHS.least : DEPTHS.open), s * (1 - n / 100)) : s; };
// Whether an enemy shakes off a burn, a chill, poison, a wound, a cripple or a stun. luck: a number from 0 to 1, only drawn when it matters.
export const shrugs = (m, luck) => !!m?.sunk?.calm && luck() * 100 < m.sunk.calm;
