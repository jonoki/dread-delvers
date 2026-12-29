// Armor and elemental resistance, one rule for both sides. Armor takes a share off physical damage, resistance a share off its element. Neither can take everything.
// While ARMOUR.on is false nothing here touches the game.
import './act2.js';
import * as N from './numbers.js';
import * as T from './names.js';
import './ranged-data.js';

export const ARMOUR = {
  on: true,
  rating: [60, 23], // how well weapons get through armor: so much, and so much for each level of the hero. Hit rating has no part in it (Oki, 29 Dec 2026)
  cap: 50, // percent of a physical weapon hit that enemy armor takes off at most
  rend: 50, // percent of that which gear can make weapon hits ignore at most
  top: 75, // percent of an element that an enemy resists at most, unless it is immune
  usual: 10, // resistance of a kind to an element that isn't named for it
  // What keeps fights as long as they were when armor made blows miss instead. plain: the share of its damage that a blow of another element than physical does now that armor can't stop it, on both sides, and how much of the extras of a blow count (fire, life drain, wear) now that every blow lands. shot: physical shots at the hero, which armor didn't stop before. spells: spells against the new resistances, and because weapon builds gain from never missing. hired: the same for a mercenary's fire.
  plain: .65, shot: 1.5, spells: 1.4, hired: 1.1,
  // How heavily a kind is armored next to F.monDefence of its level. A kind that isn't named has 1. Wisps have no armor, but half of a physical blow goes through them.
  kinds: { husk: .9, gnaw: .6, cinder: .8, thorn: .8, brute: 1.6, witch: .7, wisp: 0, drowned: 1, ember: .6, toll: 1.2, hullback: 1.5, netter: 1, silt: .7, sexton: .8, bonehusk: 1.1, marrow: .9, ladler: 1.4, emberwisp: 0, founder: 1.2, mould: 1.2, pikeman: 1.2, drifthound: .7, hangfrost: 1.4, piper: .7, snowgnaw: .6, palehusk: .9, rimearcher: .8, gravebound: 1.7, stag: 1.1 },
  // Resistances in percent: fire, cold, storm, blight. Below 0 is a weakness. What a kind is immune to stays with its row in MONSTERS. Kinds that aren't named get them from their weakness and from what they halve.
  res: {
    husk: [-50, 20, 0, 15], gnaw: [10, -50, 0, 10], cinder: [60, -50, 15, 10], thorn: [-50, 10, 15, 10], brute: [15, 20, 25, -50], witch: [-50, 15, 10, 75], wisp: [10, 15, 50, -50], drowned: [20, 60, -50, 15], ember: [75, -50, 10, 15], toll: [15, 15, -50, 15],
    hullback: [20, 25, -50, 10], netter: [-50, 15, 10, 15], silt: [15, 10, -50, 5], sexton: [-50, 15, 10, 15], bonehusk: [-50, 25, 5, 20], marrow: [-50, 20, 10, 10], ladler: [60, -50, 10, 15], emberwisp: [60, -50, 20, 0], founder: [30, -50, 15, 10], mould: [75, 0, 10, 25],
    pikeman: [-50, 30, 10, 10], drifthound: [-50, 30, 10, 10], hangfrost: [-50, 60, 10, 15], piper: [-50, 60, 5, 20], snowgnaw: [-50, 30, 0, 15], palehusk: [-50, 30, 0, 25], gravebound: [-50, 60, 15, 20], rimearcher: [-50, 30, 10, 5], stag: [-50, 40, 15, 15],
  },
};
// Two modifiers that work against armor, on weapons that strike and on bows, and the first one on gloves too. sunder: points taken from the armor of whoever is hit. rend: percent of what armor keeps out that comes through all the same.
const ROWS = [
  [['sunder', ['weapon', 'bow'], 'p', [[1, 4, 10], [5, 11, 22], [10, 23, 40], [16, 41, 65]]], ['Denting', 'Rivet-Cutting', 'Mail-Splitting', 'Breach-Making']],
  [['rend', ['weapon', 'bow'], 's', [[4, 4, 6], [12, 7, 10], [18, 11, 14]]], ['of the Loose Strap', 'of the Open Seam', 'of the Parted Mail']],
  [['sunder', ['hands'], 'p', [[3, 2, 6], [9, 7, 14], [16, 15, 24]]], ['Prying', 'Buckle-Breaking', 'Plate-Tearing']],
];
function install() {
  for (const [row, names] of ROWS) { N.AFFIXES.push(row); T.AFFIXES.push([row[0], names]); }
  N.HIGHER.kinds.much.push('sunder'); N.BEYOND.grows.push('sunder'); Object.assign(N.ODDS.rare, { sunder: 7, rend: 5 });
  T.STATS.sunder = v => `Enemies you hit have ${v} less armor`; T.STATS.rend = v => `Weapon hits ignore ${v}% of enemy armor`;
}
if (ARMOUR.on) install();

// ---------- the rule ----------
// land: the chance that a blow lands, `through`: the share of a landed one that gets in, before the limit. low: points the armor loses. cap: the most it keeps out. rend: percent of what is kept out that comes in all the same.
// The answer is the share of an average blow that gets in.
export const getsIn = (land, through, cap, low = 0, rend = 0) => { const n = Math.min(1, Math.max(1 - cap / 100, land * through + low / 100)); return rend ? 1 - (1 - n) * (1 - rend / 100) : n; };
// To reach that share, a blow that would have missed lands with this chance, and one that lands does this share of its damage.
export const slipsIn = (share, land, through) => { const more = Math.max(land, share >= through ? 1 : share / through) - land; return more > 0 ? more / (1 - land) : 0; };
export const landed = (share, through) => Math.max(through, share);

// What an enemy's armor does to a physical weapon hit of a hero with the stats s. share: the part of the hit that gets in. m: { kind, lvl }, and `sunk.armour`: points of percent that a rift adds to what its armor takes off. The limit holds for all of it together.
// The level of the hero against armor decides the share, sunder lowers the armor first, rend takes its percent off what is left.
// chance: whether the hit lands at all, see F.lands. Armor makes nothing miss. An enemy of a lower level than the hero lets more of a hit in, `level`.
export const pushes = lvl => ARMOUR.rating[0] + ARMOUR.rating[1] * lvl;
export function against(s, lvl, m, el = 'phys') {
  const points = Math.max(0, N.F.monDefence(m.lvl) * (ARMOUR.on ? ARMOUR.kinds[m.kind] ?? 1 : 1) - (s.sunder || 0));
  if (!ARMOUR.on) return { points, chance: N.F.lands(s, m.lvl) * Math.min(1, N.F.hit(pushes(lvl), lvl, points, m.lvl)), share: 1 };
  const level = 2 * N.F.hit(1, lvl, 1, m.lvl), chance = N.F.lands(s, m.lvl), rating = pushes(lvl);
  if (el !== 'phys') return { points: 0, chance, share: ARMOUR.plain };
  return { points, chance, share: getsIn(Math.min(1, rating / (rating + points) * Math.max(1, level)), N.MONSTERS[m.kind]?.half?.includes('phys') ? N.F.half : 1, ARMOUR.cap, -(m.sunk?.armour || 0), Math.min(ARMOUR.rend, s.rend || 0)) };
}
// What is left of an element after the resistance of an enemy that isn't immune. ward: the share a shield of its own takes off. `sunk.shade`: points that a rift adds. The limit holds for all of it together.
const ELS = ['fire', 'cold', 'storm', 'blight'];
export const resOf = (kind, el) => { const t = N.MONSTERS[kind], own = ARMOUR.res[kind]?.[ELS.indexOf(el)]; return t.im?.includes(el) ? 100 : own ?? (t.weak === el ? -50 : t.half?.includes(el) ? 60 : ARMOUR.usual); };
export const open = (m, el, ward = 0) => 1 - Math.min(ARMOUR.top / 100, 1 - (1 - Math.min(ARMOUR.top, resOf(m.kind, el)) / 100) * (1 - ward) + (m.sunk?.shade || 0) / 100);
// What a rift's added armor leaves of a physical blow, whoever strikes it, for the rules that ask about resistance. The half that some hulls take off is counted before this, and both together keep to the limit.
export const sturdy = m => { const n = N.MONSTERS[m.kind]?.half?.includes('phys') ? N.F.half : 1; return ARMOUR.on ? Math.max(1 - ARMOUR.cap / 100, n - (m.sunk?.armour || 0) / 100) / n : 1; };
// A mercenary has no hit rating and never misses. Its hits meet a heavily armored enemy worse and a lightly armored one better than a usual one.
export const hired = (s, m, el, ward) => { if (el !== 'phys') return open(m, el, ward) * ARMOUR.hired; const r = pushes(m.lvl), d = N.F.monDefence(m.lvl), of = r / (r + d), own = against(s, m.lvl, m).share; return own / Math.max(1 - ARMOUR.cap / 100, of); };
// How much of its usual damage an ordinary blow or shot of a kind does to the hero, before armor or resistance.
export const force = t => !ARMOUR.on || (t.ai === 'pool') ? 1 : t.ai === 'ranged' ? t.el === 'phys' ? ARMOUR.shot : 1 : t.el === 'phys' ? 1 : ARMOUR.plain;
