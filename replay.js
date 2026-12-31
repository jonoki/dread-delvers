// Numbers, names and switches of the replay features: endless rifts, bounties with target farming, and hardcore heroes.
// One switch for each. Hardcore stays off, and then nothing of it shows. With all of them off the game plays exactly as it did without these files.
export const REPLAY = { rifts: true, bounties: true, hard: false, nemesis: true };

// A rift run has `bosses` sets of `boss` floors, all at the level of the peril the player chose: an ordinary floor, a floor with champions or a leader for sure, a boss. Its enemies are as strong as those of that peril.
// from: the level of the first floor there used to be, for old saves and for when bounties ask for floors.
// packs: how many wait on a floor. least: the fewest enemies on one, more packs come until there are as many. kinds: how many kinds of monster it mixes, from all zones. things: the most chests and shrines on a floor.
// Before a run the player takes one of `offer` modifiers for all its enemies (depths.js). Each boss adds another by chance. Every modifier also gives `find` percent of magic find. Flasks are full at the start. Only bosses give one of each kind back.
// second: the share left of the chance of the second lowest tier on an item from the chest of the last boss. No chest item has the lowest tier (Oki, 30 Dec 2026).
// saved: how often the chest is saved when the hero falls or leaves in the middle of a floor. falls: after so many runs in a row that ended that way, a hero on rules goes back to its route.
export const RIFT = {
  from: 12, boss: 3, bosses: 5, packs: 7, least: 15, kinds: 3, things: 1, offer: 3, find: 20, saved: .5, second: .5, falls: 3, keep: 8,
  // Riftglass for an ordinary floor and for a guarded one. It is paid at once and never lost.
  glass: { floor: 2, guarded: 3 },
  // For each boss: its riftglass, and in percent what the chest holds if it is the last one beaten. full: a rare item with six modifiers. The last one can come with a God Shard too (ascend-data.js).
  pay: [{ glass: 10 }, { glass: 12, magic: 50 }, { glass: 15, rare: 20, magic: 80 }, { glass: 18, rare: 50, magic: 50 }, { glass: 20, unique: 1.5, full: 13.5, rare: 75, magic: 10 }],
  // What a shaped item costs, by the level it is made at, and its chances. It has the level of gambled items.
  shape: { cost: l => 15 + Math.round(l / 3), dear: { ring: 1.5, amulet: 1.5 }, unique: .01 },
};
export const RIFT_TEXT = {
  name: 'The Rift', floor: d => `Rift, floor ${d}`, gate: 'Deeper', out: 'Way home', glass: 'riftglass',
  // The daily dungeon still has floors where all enemies share a modifier.
  omens: { swift: 'Everything here is fast', burning: 'Everything here burns', stone: 'Everything here has a stone hide', leech: 'Everything here drains life', bell: 'Circles open under you here', frost: 'Everything here chills', ward: 'Spells do less here', grudge: 'Everything here bursts when it dies' },
};

// A small generator of its own, so looking ahead never changes the luck of the game itself.
export function dice(...seeds) {
  let x = 0x9e3779b9; for (const s of seeds) { x = Math.imul(x ^ (s >>> 0), 0x85ebca6b) >>> 0; x = (x ^ x >>> 13) >>> 0; }
  return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export const draw = (r, list) => list[Math.floor(r() * list.length)];

// Bounties: `most` jobs at a time. need: how many of each kind, from and to. weight: how often it is offered.
// gold: what a job pays, in prices of a rare item of its level. item: how often it pays a rare item of the wanted kind as well.
// reroll: the price of another job, in the same measure. rest: a job whose zone beat the hero twice waits for this many levels, or at the highest level for `pause` visits.
// old: a job can be swapped for nothing after this many minutes. stale: one without any progress for this long is replaced by itself.
export const BOUNTY = {
  from: 1, most: 3, gold: 1.35, item: .5, unique: .01, stone: .2, reroll: .95, rest: 1, pause: 10, old: 30, stale: 60,
  kinds: { kill: { need: [120, 200], weight: 4 }, elite: { need: [14, 20], weight: 2 }, leader: { need: [3, 5], weight: 2 }, clear: { need: [4, 6], weight: 3 }, open: { need: [8, 14], weight: 1 }, boss: { need: [1, 1], weight: 1 }, floors: { need: [8, 12], weight: 1 } },
  // Target farming. slot: how many percent of ordinary drops turn into the wanted kind. one: how many percent of uniques turn into the wanted one, where its level allows it.
  want: { slot: 30, one: 20 },
};
export const JOB_TEXT = {
  kill: (n, o) => `Kill ${n} ${o}`, elite: n => `Beat ${n} champions, leaders or named enemies`, leader: (n, o) => `Beat ${o}${n > 1 ? ` ${n} times` : ''}`, clear: (n, o) => `Clear ${o} ${n} times`,
  open: n => `Open or use ${n} chests and shrines`, boss: (n, o) => `Beat ${o}`, floors: n => `Clear ${n} floors of the Rift`,
};
export const PLURAL = { witch: 'Mire Witches' }; // all others just get an s

// Hardcore heroes. xp: how many percent more experience they get. careful: a hero on rules goes on only when its last visit never took it below `safe` percent of its life
// and it is `over` levels above the next zone (`boss` above a boss). A visit that took it below `scare` percent sends it somewhere easier until its next level. flask: it drinks at this life at the latest.
export const HARD = { xp: 15, safe: 45, scare: 25, over: 1, boss: 4, flask: 60, keep: 20 };

// The nemesis. from: the hero's level when the first one can appear. boss: how often a defeat by a boss makes one, common: the same for an ordinary monster. A champion, leader or named enemy that wins always does.
// share: the part of the gold it takes with each win, most: never more than this many rare items sell for. wins, zones, mins: it gives up after so many wins, cleared zones or minutes, and the gold comes back.
// rest: how many visits it stays away after a win, pause: after a visit where neither won, calm: cleared zones before a new one can appear. chance: how likely it comes on a visit, and that much more on every visit it didn't.
// at: how much of the zone is dead when it comes. wait: how many seconds it lets a fight go on first. far: how many steps away it starts. again: seconds until it finds a hero that was in town. close: it counts as the one who won from this far.
// over: it keeps up with the hero's level, but at most this far above the zone. reach: zones this many levels below its own are beneath it. leap: seconds between two rushes, from and to which distance, and their speed. power: life and damage against an ordinary monster, up: what each rank adds. mods: the most modifiers. gang: how many followers it has at rank 1, and at most. unique, uniqueUp: how often it drops one, and more per rank. second: the rank that carries two rare items.
export const NEMESIS = {
  from: 6, boss: .5, common: .5, share: .1, most: 4, wins: 4, zones: 30, mins: 120, rest: 2, pause: 1, calm: 6, chance: .4, at: [.3, .7], wait: 12, far: [13, 20], again: 4, close: 5,
  over: 5, reach: 6, speed: 2.8, leap: { every: 6, from: 2.5, to: 9, speed: 11 }, power: { life: 9, dmg: 2.3 }, up: { life: .1, dmg: .04 }, mods: 3, gang: [1, 4], unique: .03, uniqueUp: .02, second: 3, keep: 6,
};
export const NEMESIS_TEXT = {
  names: ['Skerrit', 'Old Pinch', 'Dregg', 'Mother Vetch', 'Hobb', 'Nan Thistle', 'Low Tam', 'Grask', 'Wen', 'Sallow Jem', 'Uncle Rusk', 'Brindle', 'Mags', 'Tolliver', 'Crake', 'Little Ode'],
  by: ['Purse-Cutter', 'the Magpie', 'Gravepicker', 'Coin-Eye', 'Quickfinger', 'the Bootless', 'Ringbiter', 'the Tax Man', 'Pocketful', 'the Debt'],
};
