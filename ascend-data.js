// Reforging, God-Chosen items, ascension, the Celestial, Divine and Eternal tiers and their blessings: EVERY number, name and switch.
// This is the only file to change for tuning. The rules are in ascend.js, the screens in ascend-ui.js.
// Items save as little as possible (a rank, a blessing's id and its roll from 0 to 100), so new numbers here also reach items players already have.
// After a change: `node tools/ascend-table.mjs` prints what the numbers mean, and `node --test tools/ascend.test.mjs` checks them.

import { TENTHS } from './rebal.js';

export const ASCEND = {
  on: true,        // everything in this file. Off: nothing drops, nothing shows, nothing changes
  reforge: true,   // the parts, one by one, while `on` is true
  god: true,
  tiers: true,
  fragments: true, // ascension, refinement, shards and breaking God-Chosen items down
};

// ---------- reforging: an item goes up in level and keeps how well it rolled ----------
export const REFORGE = {
  from: 40,        // the lowest item level that can be reforged
  room: 15,        // how many levels a reforge adds to the higher level of the item and of what is used up (Oki). For items that keep their rolls: what they can gain before an ascension
  above: 15,       // how far above the highest item level the hero has found a reforge goes at most (Oki)
  steps: 1,        // for items that keep their rolls: in how many equal reforges. 1 is +15 at once, 3 is +5, +5, +5
  smithy: 1,       // the level the village smithy needs. 0: none
  // What one reforge costs. gold: times (5 + item level). iron: from the village.
  // donor: how many items are used up. They need the same rarity and kind (a unique: the same unique) and `fine` percent roll quality, at any item level.
  // Only what has a row here can be reforged and can ascend: no magic items and no rune words (Oki, 30 Dec 2026). They would be `magic` and `word`.
  // runes: how many times the runes of the rune word are used up again.
  cost: {
    rare: { gold: 60, iron: 10, donor: 1, fine: 50 },
    unique: { gold: 90, iron: 15, donor: 1, fine: 70 },
  },
  again: .5,       // each earlier reforge of the same item adds this share to the gold and the iron
};

// Rune words roll in the tiers of their item level now (WORD_ROLLS in numbers.js), so nothing is added on top. This was for the fixed numbers they had before. each: the share for every level past `from`.
export const WORDS_GROW = { on: false, from: 100, each: .006 };

// ---------- God-Chosen: every number at its best ----------
export const GOD = {
  name: 'God-Chosen', col: '#fff1b8',
  // Every item that drops is checked for this first, before unique, rare and magic. The chance is that item's chance to be a unique divided by `per`,
  // so whatever brings more uniques, like magic find or a better source, brings more of these. A boss multiplies it by its modifiers (EXTRA.chosen in numbers.js). 0: none.
  per: 200,
  from: 100,       // the lowest level of an enemy, a chest or a map that can drop one
  rares: .5,       // this part of them is rare, the others are uniques. 0: only uniques
  above: 10,       // item levels above the enemy that dropped it
  full: true,      // a God-Chosen rare always has all its modifiers
  picks: 10,       // this many perfect rares are made, and the best one for the finder falls. 1: any combination, which is usually worse than a good ordinary rare
  gives: 1,        // God Fragments for breaking one down
};

// ---------- God Fragments ----------
export const FRAGMENT = {
  name: 'God Fragment', shard: 'God Shard',
  reach: 25,       // a fragment works on items up to this many levels above its own, so easy zones don't pay for deep items
  shards: 50,      // this many shards become one fragment, with their average level
  from: 150, to: 300, // the lowest enemy level that gives shards, and the level from which the chance grows no more
  // Shards for one win over each kind of enemy. 0: none. odds: the chance in percent at level `from` and at level `to`, rising evenly between them. rift: for the chest of the last boss of a Rift run. Its other bosses give none.
  gives: { boss: 1, nemesis: 0, named: 0, leader: 0, champion: 0, normal: 0 }, odds: { boss: [5, 15], rift: [7.5, 30] },
  bossEvery: 120,  // seconds of play after a boss that gave a shard before the next one can, so repeating one easy boss is no shortcut. 0: no limit
  // Whole fragments for beating the last boss of every so many perils for the first time.
  peril: { every: 50, n: 1 },
};
export const ASCENSION = {
  room: 20,        // the item's highest level becomes its level now plus this, and its reforges start over
  cost: 5, more: 3, // fragments for the first one, and how many more each later one costs
};
export const REFINE = { cost: 5, more: 2 }; // the weakest number of an item rolls again between where it is and its best, so it never gets worse

// ---------- tiers ----------
export const TIERS = {
  // An item can be of a rank from this item level on. `at` lists ranks one by one if they should not be evenly spaced: at: [140, 160, 185]. After the list, or without one, it goes on by `every`.
  start: 150, every: 25, at: [],
  // The part of the drops that have a tier, once the first rank is open. plain: only common items with sockets, for rune words.
  chance: { plain: .03, magic: 0, rare: .02, unique: .1 },
  older: 0,        // how many ranks below the newest one can still drop
  // ranks: how many there are. Without it there is no end, and they count in Roman numerals. slots: how many blessings.
  // base: percent more base damage and spell power (weapons, lamps) or base armor than the same item without a tier. The same for every rank. 0: none.
  names: [
    { id: 'celestial', name: 'Celestial', ranks: 10, slots: 1, base: 10, col: '#9fd0ff' },
    { id: 'divine', name: 'Divine', ranks: 10, slots: 1, base: 10, col: '#ffd977' },
    { id: 'eternal', name: 'Eternal', slots: 1, base: 10, col: '#c79bff' },
  ],
  // How much stronger blessings are at higher ranks: half of `most` is reached `half` ranks after the first, and all of it never. .5 is up to 50% stronger.
  strength: { most: 1, half: 20 },
  // The least a blessing can roll, from 0 to 100, rising in the same way.
  floor: { most: 70, half: 25 },
};

// ---------- blessings ----------
// on: the slots, with the least and the most at the first rank. k: the numbers it adds, from STATS in names.js. flat: does not get stronger with the rank.
// weight: how often it comes up next to the others (1 without it). A new one is one more line here, nothing else.
export const BLESSINGS = {
  wrath: { name: 'Wrath', k: ['more'], on: { weapon: [4, 8] } },
  giants: { name: 'Fall of Giants', k: ['big'], on: { weapon: [10, 18], amulet: [5, 9] } },
  haste: { name: 'Quickened Hand', k: ['ias', 'cast'], on: { weapon: [6, 12], hands: [4, 8] } },
  edge: { name: 'Merciless Edge', k: ['critd'], on: { weapon: [18, 32], hands: [9, 16], ring: [6, 11] } },
  insight: { name: 'Second Sight', k: ['skills'], on: { helm: [1, 1], amulet: [1, 1] }, flat: true },
  ward: { name: 'Folded Wings', k: ['ward'], on: { body: [3, 6], offhand: [3, 6] } },
  heart: { name: 'Unbroken Heart', k: ['lifep'], on: { body: [6, 11], belt: [4, 7] } },
  crown: { name: 'Bowed Crowns', k: ['elite'], on: { helm: [6, 10], offhand: [6, 10] } },
  draught: { name: 'Deep Draught', k: ['sip'], on: { belt: [10, 20] } },
  stride: { name: 'Light Step', k: ['rollCd'], on: { feet: [8, 14] } },
  fortune: { name: 'Open Palm', k: ['find'], on: { feet: [12, 20], ring: [10, 16] } },
  clarity: { name: 'Still Water', k: ['spregen'], on: { ring: [12, 22], amulet: [15, 28] } },
};

// ---------- what the numbers mean. Nothing to tune below ----------
const rise = ({ most, half }, rank) => most * (rank - 1) / (rank - 1 + half || 1);
export const tierLevel = rank => { const l = TIERS.at; return rank <= l.length ? l[rank - 1] : l.length ? l.at(-1) + TIERS.every * (rank - l.length) : TIERS.start + TIERS.every * (rank - 1); };
// The highest rank an item level is good for, 0 for none.
export function rankAt(il) { let r = 0; while (r < TIERS.at.length && tierLevel(r + 1) <= il) r++; return r < TIERS.at.length ? r : Math.max(r, r + Math.floor((il - tierLevel(r + 1)) / TIERS.every) + 1); }
export function roman(n) { if (n > 3999) return String(n); let s = ''; for (const [v, t] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += t; n -= v; } return s; }
// { id, name: 'Divine 3', short: '3', n, slots, col } for a rank.
export function tierOf(rank) { let n = rank; for (const t of TIERS.names) { if (!t.ranks || n <= t.ranks) { const short = t.ranks ? String(n) : roman(n); return { id: t.id, kind: t.name, name: `${t.name} ${short}`, short, n, slots: t.slots, base: t.base || 0, col: t.col }; } n -= t.ranks; } return tierOf(TIERS.names.reduce((s, t) => s + (t.ranks || 0), 0)); }
// How many percent the base of an item is better for its tier.
export const baseMore = it => ASCEND.on && it?.asc?.tier > 0 ? tierOf(it.asc.tier).base : 0;
// A base of content.js, [name, level, damage or armor, most damage or block, speed, class], with that added, and the spell power that comes with it.
export function betterBase(it, b) { const p = baseMore(it); if (!p) return b; const c = [...b]; for (const i of it.slot === 'weapon' ? [2, 3] : [2]) if (c[i]) c[i] = Math.round(c[i] * (1 + p / 100)); return c; }
export const betterPower = (it, n) => { const p = baseMore(it); return p ? Math.round(n * (1 + p / 100)) : n; };
export const blessFloor = rank => Math.round(rise(TIERS.floor, rank));
export const blessingsFor = slot => Object.keys(BLESSINGS).filter(id => BLESSINGS[id].on[slot]);
// What a blessing gives at a roll q from 0 to 100.
export function blessValue(id, slot, rank, q) { const b = BLESSINGS[id], [lo, hi] = b.on[slot], x = b.flat ? 1 : 1 + rise(TIERS.strength, rank); return Math.max(1, Math.round((lo + (hi - lo) * q / 100) * x)); }
// The blessings of an item: [{ id, name, k, v, lo, hi, q }]. One that is no longer in the table gives nothing.
export function blessingsOf(it) {
  const a = it?.asc; if (!ASCEND.on || !a?.bless || !(a.tier > 0)) return [];
  return a.bless.filter(b => BLESSINGS[b.id]?.on[it.slot]).map(({ id, q }) => ({ id, name: BLESSINGS[id].name, k: BLESSINGS[id].k, q, v: blessValue(id, it.slot, a.tier, q), lo: blessValue(id, it.slot, a.tier, blessFloor(a.tier)), hi: blessValue(id, it.slot, a.tier, 100) }));
}
export const wordGrowth = il => ASCEND.on && WORDS_GROW.on ? 1 + WORDS_GROW.each * Math.max(0, il - WORDS_GROW.from) : 1;
export const grownTo = (k, v, x) => { const q = TENTHS.includes(k) ? 10 : 1; return Math.round(v * x * q) / q; };
// What a rune word gives in an item of this level. The rolls themselves stay as they were made.
export function wordGives(it, grows) { const x = wordGrowth(it.il), st = it.wordSt; if (x === 1 || !st) return st; const o = {}; for (const k in st) o[k] = grows.includes(k) ? grownTo(k, st[k], x) : st[k]; return o; }
// Whether an item has anything from this file. Nothing sells, uses up or gives away such an item by itself.
export const exalted = it => !!it?.asc;
