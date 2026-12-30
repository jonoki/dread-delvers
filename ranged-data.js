// Bows, attack skills that ask for a kind of weapon, and a ranged class (its id is 'rook', its shown name stands only in install below). All its numbers and texts are here.
// While RANGED is false nothing in this file touches the game. Turning it on adds rows to the tables of numbers.js and names.js before content.js joins them.
import './act2.js'; import './act3.js'; import './act3-stag-data.js'; // their rows come before these, whichever file is loaded first
import * as N from './numbers.js';
import * as T from './names.js';
const local = () => typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('next') === 'ranged';
export const ON = true; // the switch for everybody
export const RANGED = ON || globalThis.process?.env?.DD_RANGED === '1' || local(); // tests and a page on this computer can turn it on for themselves

const MELEE = ['axe', 'thrust', 'great'];
// The weapon types each older skill needs from now on. Shouts and spells work with anything.
export const ARMS = { heavy: MELEE, arc: MELEE, brand: MELEE, rust: MELEE, lunge: MELEE, stomp: MELEE, hurl: ['axe'], spin: ['axe', 'great'] };
// [level, min, max, attacks a second, type]. Four quick short bows, then four slow longbows. They follow the swords in the list of weapons.
export const BOWS = [
  [1, 3, 5, 1.45, 'bow'], [6, 6, 11, 1.45, 'bow'], [12, 10, 18, 1.45, 'bow'], [18, 15, 26, 1.45, 'bow'],
  [4, 5, 12, 1.05, 'bow'], [9, 11, 20, 1.05, 'bow'], [15, 17, 31, 1.05, 'bow'], [21, 24, 42, 1.05, 'bow'],
];
export const BOW_NAMES = ['Poacher\'s Bow', 'Hedge Bow', 'Sexton\'s Bow', 'Rookery Bow', 'Yew Longbow', 'Gibbet Longbow', 'Lychwood Longbow', 'Steeple Longbow'];
export const FIRST_BOW = (N.BASES.weapon.length + N.SWORDS.length) * (N.MAKES.count + 1); // where bows start in BASES.weapon

export const CLASS = {
  // far: percent more damage for each pace an arrow has flown, up to `most` paces. bare: what the class fights like with empty hands.
  // nock: seconds after a hop in which the next bow attack takes `quick` of its usual time.
  dodge: { id: 'hop', ticks: 5, far: 2.6, every: 2, nock: 1.5, quick: .6 }, res: { blight: 10, cold: 5 }, attr: { might: 10, agility: 26, vigour: 16, focus: 13 }, weapon: FIRST_BOW, likes: ['bow'], bare: 'bow', guard: 0,
  far: { each: 3, most: 8, usual: 5 },
  life: (vigour, l) => 26 + vigour * 2.4 + l * 4.8, spirit: (focus, l) => 18 + focus * 1.5 + l * 1.5,
  lifeRegen: maxLife => .4 + maxLife * .004, spiritRegen: (focus, maxSpirit) => .7 + focus * .02 + maxSpirit * .008,
  defence: agility => agility * .4 + 5, spell: a => Math.max(0, a.agility * .7 - 15),
};
// Skills with `spell` have damage of their own, never miss and take the casting time. Those with `arms` need one of these weapons.
export const SKILLS = {
  bead: { hero: 'rook', tree: 'Quill', at: [1, 0], arms: ['bow'], aim: 'shot', cost: 3, cd: 0, range: 8, speed: 18, lame: 10, syn: [['pin', 5]], v: l => ({ dmg: 175 + 14 * l }) },
  fan: { hero: 'rook', tree: 'Quill', at: [1, 2], arms: ['bow'], aim: 'shot', cost: 4, cd: 0, range: 6.5, speed: 16, syn: [['bead', 5]], v: l => ({ dmg: 86 + 8 * l, n: 5 }) },
  pin: { hero: 'rook', tree: 'Quill', at: [3, 0], needs: ['bead'], arms: ['bow'], aim: 'shot', cost: 4, cd: 3, range: 8, speed: 18, lame: 100, syn: [['bead', 5]], v: l => ({ dmg: 95 + 10 * l, sec: .6 }) },
  barbs: { hero: 'rook', tree: 'Quill', at: [6, 1], needs: ['fan'], passive: true, syn: [['skewer', 4], ['fan', 4]], grow: ['bleed'], v: l => ({ chance: l ? 14 + 3 * l : 0, bleed: 80 + 8 * l, sec: 4 }) },
  skewer: { hero: 'rook', tree: 'Quill', at: [9, 0], needs: ['pin'], arms: ['bow'], aim: 'shot', cost: 6, cd: 3, range: 9, speed: 20, syn: [['pin', 5]], v: l => ({ dmg: 130 + 13 * l }) },
  rain: { hero: 'rook', tree: 'Quill', at: [12, 1], needs: ['barbs', 'skewer'], arms: ['bow'], aim: 'point', cost: 11, cd: 7, range: 8, blast: 2.2, pulse: .5, beats: 6, syn: [['fan', 6]], v: l => ({ dmg: 48 + 6 * l, sec: 3 }) },
  wire: { hero: 'rook', tree: 'Snare', at: [1, 1], spell: 1, aim: 'point', cost: 4, cd: 1.5, range: 6, el: 'phys', most: 3, life: 15, syn: [['deadfall', 5]], v: l => ({ hit: [6 + 2.9 * l, 10 + 4.4 * l], sec: 1.2 + .05 * l }) },
  pitch: { hero: 'rook', tree: 'Snare', at: [3, 0], needs: ['wire'], spell: 1, aim: 'point', cost: 5, cd: 2, range: 6.5, el: 'fire', blast: 1.9, syn: [['wire', 5]], v: l => ({ hit: [5 + 2.4 * l, 9 + 3.7 * l] }) },
  lime: { hero: 'rook', tree: 'Snare', at: [6, 2], needs: ['wire'], passive: true, syn: [['wire', 3]], grow: ['dmg'], v: l => ({ dmg: l ? 8 + 3 * l : 0, sec: .06 * l }) },
  straw: { hero: 'rook', tree: 'Snare', at: [6, 0], needs: ['pitch'], spell: 1, aim: 'point', cost: 8, cd: 12, range: 5, reach: 5, syn: [['lime', 4]], grow: ['life'], v: l => ({ life: 40 + 16 * l, sec: 5 + .3 * l }) },
  deadfall: { hero: 'rook', tree: 'Snare', at: [12, 1], needs: ['lime', 'straw'], spell: 1, aim: 'point', cost: 12, cd: 6, range: 6.5, el: 'phys', blast: 2, wait: .7, syn: [['wire', 5], ['pitch', 4]], v: l => ({ hit: [50 + 23 * l, 92 + 37 * l], stun: 1.5 }) },
  eye: { hero: 'rook', tree: 'Murder', at: [1, 1], passive: true, syn: [['swarm', 3]], grow: ['move'], v: l => ({ crit: l, move: 1.2 * l }) },
  swarm: { hero: 'rook', tree: 'Murder', at: [3, 0], needs: ['eye'], spell: 1, aim: 'point', cost: 5, cd: 1.5, range: 8, el: 'blight', pulse: .5, most: 2, syn: [['wings', 5]], v: l => ({ hit: [2 + 1.3 * l, 4 + 2 * l], sec: 4 }) },
  feast: { hero: 'rook', tree: 'Murder', at: [6, 2], needs: ['eye'], passive: true, syn: [['swarm', 4]], grow: ['kill', 'spirit'], v: l => ({ kill: 1.2 * l, spirit: .3 * l }) },
  wings: { hero: 'rook', tree: 'Murder', at: [9, 1], needs: ['swarm', 'feast'], spell: 1, aim: 'self', cost: 10, cd: 14, range: 2.8, el: 'blight', pulse: .5, syn: [['swarm', 5]], v: l => ({ hit: [3 + 1.6 * l, 6 + 2.5 * l], dodge: Math.min(12, 5 + .6 * l), sec: 14 }) },
  murder: { hero: 'rook', tree: 'Murder', at: [12, 1], needs: ['wings'], spell: 1, aim: 'point', cost: 18, cd: 9, range: 7, el: 'blight', wide: 5, far: 10, speed: 6, pulse: .5, hits: 2, syn: [['swarm', 6], ['wings', 4]], v: l => ({ hit: [18 + 8 * l, 32 + 12.5 * l], weak: 20, sec: 4 }) },
  // One skill of its own for each kind of sword.
  stitch: { hero: 'reaver', tree: 'Grit', at: [6, 0], needs: ['lunge'], arms: ['thrust'], aim: 'melee', cost: 5, cd: 3, range: 1.7, syn: [['lunge', 5]], hits: 4, v: l => ({ dmg: 115 + 8 * l }) },
  topple: { hero: 'reaver', tree: 'Fury', at: [9, 2], needs: ['wound'], arms: ['great'], aim: 'melee', cost: 7, cd: 4, range: 2.4, lame: 20, syn: [['arc', 5]], v: l => ({ dmg: 125 + 13 * l, push: 1.6, stun: .5 }) },
};
const hits = v => v.share ? `${v.share}%` : `${Math.round(v.hit[0])} to ${Math.round(v.hit[1])}`; // of weapon damage: see shareOf in sim.js
export const TEXTS = {
  bead: ['Drawn Bead', v => `One careful arrow for ${v.dmg}% damage.`],
  fan: ['Loose Handful', v => `${v.n} arrows at once in a wide spread, each for ${v.dmg}% damage. An enemy can only be hit by one of them.`],
  pin: ['Pinning Shot', v => `An arrow through the foot for ${v.dmg}% damage. It stops the enemy for ${v.sec} seconds and cripples it.`],
  barbs: ['Barbed Heads', v => `Always on: ${v.chance}% chance for a hit to leave a wound that bleeds for ${v.bleed}% of its damage over ${v.sec} seconds.`],
  skewer: ['Skewer', v => `A heavy arrow that goes through everyone in its way for ${v.dmg}% damage each.`],
  rain: ['Black Rain', v => `Arrows fall on a spot for ${v.sec} seconds, doing ${v.dmg}% damage twice a second to everyone there.`],
  wire: ['Wire Snare', v => `Lay a snare. The first enemy to step in takes ${hits(v)} damage and is held for ${v.sec.toFixed(1)} seconds. Up to 3 at a time.`],
  pitch: ['Pitch Pot', v => `Throw a pot of burning pitch for ${hits(v)} fire damage around the spot. It sets enemies on fire.`],
  lime: ['Birdlime', v => `Always on: snares hold ${v.sec.toFixed(1)} seconds longer, and enemies caught in a snare or under a deadfall take ${v.dmg}% more damage from you.`],
  straw: ['Straw Man', v => `Set up a straw man that enemies close by attack instead of you. It lasts ${v.sec.toFixed(1)} seconds or until it has taken ${Math.round(v.life)} damage. Bosses aren't fooled.`],
  deadfall: ['Deadfall', v => `A great log drops on a spot after a moment for ${hits(v)} damage and stuns for ${v.stun} seconds.`],
  eye: ['Keen Eye', v => `Always on: +${v.crit}% critical chance and +${v.move.toFixed(1)}% movement speed.`],
  swarm: ['Set Upon', v => `Crows tear at an enemy for ${v.sec} seconds, doing ${hits(v)} blight damage twice a second. When it dies they move on to the next. Up to 2 flocks at a time.`],
  feast: ['Leavings', v => `Always on: ${v.kill.toFixed(1)} life and ${v.spirit.toFixed(1)} spirit for each kill.`],
  wings: ['Black Wings', v => `Crows circle you for ${v.sec} seconds. Twice a second they strike an enemy close by for ${hits(v)} blight damage, and you dodge ${v.dodge.toFixed(1)}% more attacks.`],
  murder: ['The Murder', v => `A great flock sweeps out from you for ${hits(v)} blight damage twice a second. Whoever it passes deals ${v.weak}% less damage for ${v.sec} seconds.`],
  stitch: ['Needlework', v => `Four quick stabs along the blade's line for ${v.dmg}% damage each.`],
  topple: ['Toppling Swing', v => `A full swing for ${v.dmg}% damage to everyone in front. It throws them ${v.push} paces back and staggers them.`],
};
export const SUGGESTED = {
  wings: { c: 'fresh', a: 'wings', t: 'near' }, straw: { c: 'crowd', n: 3, r: 4, a: 'straw', t: 'near' }, murder: { c: 'group', n: 3, a: 'murder', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, deadfall: { c: 'group', n: 2, a: 'deadfall', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, rain: { c: 'group', n: 2, a: 'rain', t: 'packed', more: [{ j: 'or', c: 'tough' }] },
  pin: { c: 'crowd', n: 1, r: 4, a: 'pin', t: 'near' }, skewer: { c: 'group', n: 2, a: 'skewer', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, pitch: { c: 'group', n: 2, a: 'pitch', t: 'packed', more: [{ j: 'or', c: 'immune', el: 'phys' }] }, swarm: { c: 'tough', a: 'swarm', t: 'strong', more: [{ j: 'or', c: 'immune', el: 'phys' }] }, wire: { c: 'crowd', n: 1, r: 4, a: 'wire', t: 'near', more: [{ j: 'or', c: 'tough' }] }, fan: { c: 'group', n: 2, a: 'fan', t: 'packed' }, bead: { c: 'always', a: 'bead', t: 'near' },
  stitch: { c: 'crowd', n: 1, a: 'stitch', t: 'near' }, topple: { c: 'crowd', n: 2, a: 'topple', t: 'near' },
};
// [id, slot, base, item level, stats]. The bases of bows count from FIRST_BOW.
const UNIQUES = [
  ['the-ninth-string', 'weapon', FIRST_BOW + 1, 6, { dmgp: [40, 60], ias: [12, 20], pierce: [20, 30] }, 'The Ninth String', 'Eight broke. Nobody has asked this one to.', 'crows-due'],
  ['corpse-candle', 'weapon', FIRST_BOW + 5, 9, { dmgp: [45, 70], fire: [10, 16], agility: [6, 10] }, 'Corpse Candle', 'Follow the light, and mind where you step.', 'marsh-light'],
];
const EFFECTS = {
  'crows-due': [{ from: 'the-ninth-string', on: ['kill'], v: [16, 24], sec: 4, cool: 6, give: ['ias', 'move'] }, ['First Come', (v, e) => `A kill gives ${v}% attack and movement speed for ${e.sec} seconds`]],
  'marsh-light': [{ from: 'corpse-candle', on: ['crit'], v: [16, 26], cool: 5, blast: { r: 2, el: 'fire', put: 1 } }, ['Light on the Marsh', (v, e) => `A critical hit flares up: fire damage of ${v}% of a common enemy's life to everyone within ${e.blast.r} paces, and sets them on fire`]],
  'long-memory': [{ from: 'quarry', on: ['still'], wait: 1, v: [16, 24], sec: 1, give: ['more'] }, ['Long Patience', v => `While you stand still you deal ${v}% more damage`]],
};
const WORD = { id: 'quarry', runes: ['r5', 'r7', 'r6'], on: ['bow'], st: { dmgp: [90, 130], pierce: [20, 30], agility: [8, 14] } };
// [stat, slots, prefix or suffix, tiers], and the names of the tiers.
const AFFIXES = [[['pierce', ['bow'], 's', [[3, 10, 18], [10, 19, 32]]], ['of the Awl', 'of the Bodkin']], [['agility', ['bow'], 's', [[1, 2, 5], [7, 6, 12]]], ['of the Dancer', 'of the Cat']]];

let done = false;
export function install() {
  if (!RANGED || done) return; done = true;
  N.HEROES.rook = CLASS; N.AVOID.usual.rook = { c: 'always' }; T.HEROES.rook = { name: 'Blackfletch', role: 'Hunter with bow, snares and crows. Hits hardest from far away, and breaks quickly when caught.', trait: t => `Arrows do ${t.far.each}% more damage for each pace they have flown, up to ${t.far.each * t.far.most}%.` };
  N.HERO.vials.rook = 2; T.TREES.rook = { Quill: 'Arrows for every distance', Snare: 'Ground they should not have crossed', Murder: 'Crows that know your whistle' };
  T.DODGES.hop = ['Hop', 'A short spring out of the way. It is ready again sooner than a roll, and the next bow shot after it is faster.'];
  N.WEAPONS.bow = { two: 1, aps: 1.25, added: .95, shot: { range: 7.5, speed: 17 }, needs: ['agility', 14, .9] }; T.WEAPONS.bow = ['Two-handed bow', 'Turns the plain attack into a shot. It needs Agility'];
  N.SCALES.bow = { agility: 1 }; T.ATTRS.agility[1] = 'Dodges attacks, adds armor and strengthens thrusting swords and bows';
  for (const k in ARMS) N.SKILLS[k].arms = ARMS[k];
  Object.assign(N.SKILLS, SKILLS); Object.assign(T.SKILLS, TEXTS);
  const old = { ...N.SUGGESTED }, add = { ...SUGGESTED }; for (const k in old) delete N.SUGGESTED[k]; // the attack for every enemy stays last
  const { stitch, topple, ...own } = add; for (const k in old) { if (k === 'arc') N.SUGGESTED.topple = topple; if (k === 'heavy') N.SUGGESTED.stitch = stitch; N.SUGGESTED[k] = old[k]; } Object.assign(N.SUGGESTED, own);
  for (const a of N.AFFIXES) if (a[1].includes('weapon') && a[0] !== 'might') a[1].push('bow');
  for (const [row, names] of AFFIXES) { N.AFFIXES.push(row); T.AFFIXES.push([row[0], names]); } N.ODDS.rare.pierce = 7;
  for (const [id, slot, b, il, st, name, lore] of UNIQUES) { N.UNIQUES.push([id, slot, b, il, st]); T.UNIQUES[id] = [name, lore]; }
  for (const id in EFFECTS) { N.EFFECTS[id] = EFFECTS[id][0]; T.EFFECTS[id] = EFFECTS[id][1]; }
  N.SOCKETS.most.bow = 3; N.WORDS.push(WORD); T.WORDS.quarry = 'Patient Quarry'; N.WORDS.find(w => w.id === 'vow').on.push('bow');
  N.MERCS.ilse.arms.push('bow'); T.STATUS.wings = ['Black Wings', v => `You dodge ${v.dodge}% more attacks.`]; T.STATS.pierce = v => `${v}% chance for arrows to fly on through an enemy`;
}
install();
