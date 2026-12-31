// What the enemies of the rift gain. They start with one of these, and after every boss they get one more for the rest of the run.
export const DEPTHS = {
  least: .2, open: .25, // however they add up, `armour` leaves at least the first part of a hit and `shade` the second (75% at most, Oki), unless something else already leaves less
  // by: how much, in percent or points.
  set: {
    life: { by: 50, name: 'Life', icon: 'life', says: n => `${n}% more life` },
    harm: { by: 25, name: 'Damage', icon: 'attack', says: n => `hits do ${n}% more damage` },
    calm: { by: 50, name: 'Status resistance', icon: 'cripple', says: n => `${n}% of burns, chills, poison, wounds and stuns fail` },
    haste: { by: 25, name: 'Attack speed', icon: 'maul', says: n => `attacks come ${n}% faster` },
    pace: { by: 25, name: 'Movement speed', icon: 'move', says: n => `${n}% faster on their feet` },
    armour: { by: 25, name: 'Armor', icon: 'defence', says: n => `armor stops ${n}% more of each weapon hit` },
    shade: { by: 25, name: 'Resistances', icon: 'mod-ward', says: n => `${n}% more resistance to fire, cold, storm and blight` },
  },
  quick: .75, // the most that `pace` and the "swift" trait add to an enemy's speed together
};
export const lookOf = k => DEPTHS.set[k];
// How fast an enemy is with `pace`, where `swift` is what the trait adds already, both as parts of its own speed.
export const quickened = (m, swift) => (1 + Math.max(swift, Math.min(DEPTHS.quick, swift + (m.sunk?.pace || 0) / 100))) / (1 + swift);
// What is left of a hit on an enemy after `s` got through everything else.
export const dulled = (m, el, s) => { const n = m?.sunk?.[el === 'phys' ? 'armour' : 'shade']; return n ? Math.max(Math.min(s, el === 'phys' ? DEPTHS.least : DEPTHS.open), s * (1 - n / 100)) : s; };
// Whether an enemy shakes off a burn, a chill, poison, a wound, a cripple or a stun. luck: a number from 0 to 1, only drawn when it matters.
export const shrugs = (m, luck) => !!m?.sunk?.calm && luck() * 100 < m.sunk.calm;
