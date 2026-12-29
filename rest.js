// How long enemies rest between attacks, and how attack speed changes that. All numbers of it are in REST.
// A rest starts when the attack is over, so an enemy never spends it while still striking. `m.cd` is what is left of it, in moments of 20 a second.
import { MONSTERS } from './numbers.js';
const TPS = 20;
export const REST = {
  // Seconds. swing: from the start of a normal attack to its hit. usual: rest after a normal attack. strong: rest after a strong one, about half as long again.
  pace: {
    quick:  { swing: .35, usual: .75, strong: 1.1 },
    steady: { swing: .4,  usual: .9,  strong: 1.35 },
    slow:   { swing: .5,  usual: 1.1, strong: 1.7 },
    heavy:  { swing: .55, usual: 1.25, strong: 1.9 },
    archer: { swing: .5,  usual: 1.6, strong: 2.4 },
    spark:  { swing: .4,  usual: 1.25, strong: 1.9 },
    caster: { swing: .6,  usual: 1.65, strong: 2.5 },
  },
  // Who has which pace. A kind without a row goes by the way it fights.
  of: {
    gnaw: 'quick', ember: 'quick', silt: 'quick', snowgnaw: 'quick', drifthound: 'quick', drowned: 'slow', netter: 'slow', pikeman: 'steady',
    brute: 'heavy', hullback: 'heavy', ladler: 'heavy', gravebound: 'heavy', hangfrost: 'heavy', wisp: 'spark', emberwisp: 'spark', witch: 'caster', sexton: 'caster', piper: 'caster',
  },
  by: { melee: 'steady', slam: 'heavy', ranged: 'archer', pool: 'caster' },
  // Bosses, in the order of the stages of a fight where there are three.
  toll: [.8, .65, .5],
  founder: { sweep: [1.1, .85, .6], pour: [1.5, 1.2, .9], cast: .4 },
  stag: { rake: 1.6, icicle: 1.4, leap: 1.1, stamp: 1.1, kick: .8 },
  // What attack speed never goes below: the swing of a normal attack, and the rest after a normal attack, a strong one, and any attack of a boss.
  least: { swing: .25, usual: .5, strong: .75, boss: .4 },
  tune: 50, // percent of attack speed from a Piper's tune
};
export const paceFor = kind => REST.pace[REST.of[kind] || REST.by[MONSTERS[kind].ai] || 'steady'];
// How many times faster it attacks: a rift's modifier and a Piper's tune, added up.
export const speedOf = m => 1 + ((m.sunk?.haste || 0) + (m.brisk > 0 ? REST.tune : 0)) / 100;
// Moments of rest: `sec` seconds, shortened by attack speed down to the least. A rest that is shorter by itself stays as it is.
export const rest = (m, sec, least = REST.least.boss) => Math.round(Math.max(Math.min(sec, least), sec / speedOf(m)) * TPS);
export const usual = m => rest(m, paceFor(m.kind).usual, REST.least.usual);
export const strong = m => rest(m, paceFor(m.kind).strong, REST.least.strong);
// Moments until a normal attack hits. Strong attacks keep their full warning instead.
export const swing = m => Math.round(Math.max(REST.least.swing, paceFor(m.kind).swing / speedOf(m)) * TPS);
