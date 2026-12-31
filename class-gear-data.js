// Gear only one class can wear: each piece raises one random skill of that class. Its uniques and rune words change how that skill is used.
// All numbers and texts are here; class-gear.js holds how the changes work. While CLASSGEAR is false nothing in this file touches the game.
import './turns-data.js'; // its rows come before these, whichever file is loaded first
import * as N from './numbers.js';
import * as T from './names.js';
const local = () => typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname) && (new URLSearchParams(location.search).get('next') || '').split(',').includes('classgear');
export const ON = true; // the switch for everybody
export const CLASSGEAR = (ON && globalThis.process?.env?.DD_CLASSGEAR !== '0') || globalThis.process?.env?.DD_CLASSGEAR === '1' || local(); // tests and a page on this computer can turn it on for themselves

export const GEAR = {
  from: 10,         // the lowest item level
  share: 25,        // percent of the helms, body armors, greataxes, staffs and longbows that are the class version (Oki, 29 Dec 2026)
  mine: 75,         // percent of those helms and body armors that are for the hero's own class (Oki asked for a higher chance, the number is Claude's)
  most: 3,          // the most one item adds to a skill (Oki). A hero can add up any number of them
  // [item level, chance of +1, of +2, of +3]. Oki: about 20% for +3 past 150. The steps before are Claude's.
  odds: [[10, 60, 30, 10], [60, 55, 33, 12], [100, 50, 35, 15], [150, 40, 40, 20]],
  unique: [2, 3],   // what the uniques add to their skill
  often: 1 / 3,     // how often one of these uniques is picked, compared with any other one, on average over the classes
  each: 4,          // percent of damage that one level of a skill is taken to be worth when gear is judged roughly
};
// The names of the bases. They have the numbers and tiers of the ordinary base below them. arm: the weapon class, slow: only bows slower than this many attacks a second, which are the longbows.
export const PIECES = {
  reaver: { helm: 'Wake Mask', body: 'Hookmail', weapon: 'Feud Axe', arm: 'axe' },
  gale: { helm: 'Storm Hood', body: 'Oilskin Coat', weapon: 'Weather Staff', arm: 'staff' },
  rook: { helm: 'Feathered Hood', body: 'Fowler\'s Coat', weapon: 'Poaching Bow', arm: 'bow', slow: 1.2 },
};
// What the changes need besides their roll. Distances in paces, times in seconds.
export const KIT = {
  crier: { r: 4, every: 4 },
  grudge: { skills: ['brand', 'rust', 'stomp'], sec: 10 },
  umbrella: { r: 2.5, times: 3 },
  thunder: { every: 1, most: 6 },
  errand: { every: 1 },
  loose: { every: 4, more: 1, r: 1.2 },
  five: { wide: .5 },
};
// [id, slot, base, item level, stats, name, lore, class, skill, effects]. The other stats are Claude's and wait for the rebalance.
const UNIQUES = [
  ['town-crier', 'helm', 2, 18, { defp: [50, 80], might: [8, 14], life: [25, 45] }, 'Town Crier', 'All is well, he shouted. It was not a report.', 'reaver', 'roar', ['hear-ye']],
  ['the-red-ledger', 'body', 2, 20, { defp: [60, 90], might: [8, 14], rall: [8, 14] }, 'The Red Ledger', 'Every debt entered, every debt collected.', 'reaver', 'wound', ['paid-in-red']],
  ['the-inside-out-umbrella', 'helm', 0, 18, { pcold: [14, 22], focus: [8, 14], life: [25, 45] }, 'The Inside-Out Umbrella', 'Most useful in the middle of the storm.', 'gale', 'surge', ['inside-out', 'under-the-ribs']],
  ['sick-day', 'body', 0, 20, { defp: [60, 90], focus: [8, 14], spirit: [15, 30] }, 'Sick Day', 'He sent his excuses, and then the cough.', 'gale', 'illwind', ['going-round']],
  ['rooks-errand', 'helm', 1, 18, { defp: [50, 80], agility: [8, 14], life: [25, 45] }, 'Rook\'s Errand', 'Fetch, he said, and pointed with an arrow.', 'rook', 'swarm', ['fetch']],
  ['coat-of-loose-ends', 'body', 1, 20, { defp: [60, 90], agility: [8, 14], rblight: [15, 25] }, 'Coat of Loose Ends', 'Never the same coat when he left as when he came.', 'rook', 'wire', ['left-behind']],
];
// [id, runes, weapon, stats, name, class, skill, effect]
const WORDS = [
  ['grudges', ['r5', 'r8', 'r6'], 'axe', { ownd: [30, 45], might: [10, 16], leech: [2, 4] }, 'Three Grudges', 'reaver', null, 'one-more-thing'],
  ['thunder', ['r9', 'r8', 'r12'], 'staff', { spellp: [30, 45], cast: [8, 14], focus: [10, 16] }, 'First Thunder', 'gale', 'needle', 'first-thunder'],
  ['five', ['r7', 'r9', 'r10'], 'bow', { ownd: [30, 45], ias: [8, 14], agility: [10, 16] }, 'Five of a Kind', 'rook', 'fan', 'close-friends'],
];
// v: the roll, in percent. worth: how much more a hero does with it who has all points of the best of `by`, for whatever picks gear roughly.
const EFFECTS = {
  'hear-ye': [{ v: [300, 350], by: ['roar', 'dread'], worth: .15 }, ['Hear Ye', v => `Rallying Roar and Dread Shout also hit everyone within ${KIT.crier.r} paces for ${v}% weapon damage, at most once every ${KIT.crier.every} seconds`]],
  'paid-in-red': [{ v: [55, 65], by: ['wound'], worth: 0 }, ['Paid in Red', v => `Every hit opens a wound. Your hits themselves do only ${v}% of their damage, but the wounds bleed for three times as much`]],
  'one-more-thing': [{ v: [15, 20], by: ['brand', 'rust', 'stomp'], worth: .3 }, ['One More Thing', v => `Ember Brand, Rusted Edge and Thunder Stomp each do ${v}% more damage for each of the other two you used in the last ${KIT.grudge.sec} seconds`]],
  'inside-out': [{ v: [40, 60], by: ['surge'], worth: .3 }, ['Inside Out', v => `Your calling turns around: spells do three times its extra damage while an enemy is within ${KIT.umbrella.r} paces, and none from afar. Pressure Wave no longer pushes, and does ${v}% more damage`]],
  'under-the-ribs': [{ v: [10, 15], by: [], worth: 0 }, ['Under the Ribs', v => `You take ${v}% less damage while an enemy is within ${KIT.umbrella.r} paces`]],
  'going-round': [{ v: [7, 9], by: ['illwind'], worth: .2, all: true }, ['Going Round', v => `Enemies take ${v}% more damage from you while poisoned, and ${v}% more while soaked or burning`]],
  'first-thunder': [{ v: [80, 100], by: ['needle'], worth: .25 }, ['First Thunder', v => `Needle Rain leaves a spark under a soaked enemy, at most one a second and ${KIT.thunder.most} at a time. These sparks do ${v}% of the damage of Spark Seeds`]],
  'fetch': [{ v: [50, 70], by: ['swarm'], worth: .25 }, ['Fetch', v => `The flocks of Set Upon fly to the enemy your arrow hits, and each strikes once more for ${v}% of its damage, at most once a second`]],
  'left-behind': [{ v: [170, 200], by: ['wire'], worth: .3 }, ['Left Behind', v => `Your hop leaves a free Wire Snare where you stood, for ${v}% of its damage, that catches whoever comes within ${KIT.loose.r} paces, at most every ${KIT.loose.every} seconds. One more snare can lie at a time. A free snare can't hold an enemy again that one has held in the last ${KIT.loose.every} seconds`]],
  'close-friends': [{ v: [70, 80], by: ['fan'], worth: .5 }, ['Close Friends', v => `Loose Handful spreads half as wide, and all its arrows can hit the same enemy. Each one after the first does ${v}% of its damage`]],
};

export const UNIQUE = {}, WORD = {}; // { id: { cls, skill } }
let done = false;
export function install() {
  if (!CLASSGEAR || done) return; done = true;
  T.HIRED_FX.no.cls = 'who can\'t wear this';
  const effect = (from, fx) => { const [how, says] = EFFECTS[fx]; N.EFFECTS[fx] = { from, on: ['cls'], ...how }; T.EFFECTS[fx] = says; }; // nothing in a fight ever happens under the name 'cls', so these start nothing by themselves
  for (const [id, slot, b, il, st, name, lore, cls, skill, fx] of UNIQUES) { N.UNIQUES.push([id, slot, b, il, st]); T.UNIQUES[id] = [name, lore]; UNIQUE[id] = { cls, skill }; for (const f of fx) effect(id, f); }
  for (const [id, runes, on, st, name, cls, skill, fx] of WORDS) { N.WORDS.push({ id, runes, on: [on], cls, st }); T.WORDS[id] = name; WORD[id] = { cls, skill }; effect(id, fx); }
}
install();
// The attribute of each class. Its helms and armor always ask for that one, so the class can wear them.
export const MAIN = { reaver: 'might', gale: 'focus', rook: 'agility' };
export const pieceOf = (cls, what) => PIECES[cls]?.[what];
// Whether the class has its own version of this base. b: the row in BASES.
export const armOk = (cls, slot, b) => slot !== 'weapon' ? slot === 'helm' || slot === 'body' : b[5] === PIECES[cls].arm && (!PIECES[cls].slow || b[4] < PIECES[cls].slow);
