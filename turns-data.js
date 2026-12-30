// Uniques that change how a skill works, so finding one can be the start of another build. All their numbers and texts are here; turns.js holds how they work and turns-draw.js how they look.
// While TURNS is false nothing in this file touches the game: the items are in no table and can't drop.
import './ranged-data.js'; // its rows come before these, whichever file is loaded first
import * as N from './numbers.js';
import * as T from './names.js';
import { FIRST_BOW } from './ranged-data.js'; // after the archer, whose skills some of them change
const local = () => typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('next') === 'turns';
export const ON = true; // the switch for everybody
export const TURNS = ON || globalThis.process?.env?.DD_TURNS === '1' || local(); // tests and a page on this computer can turn it on for themselves

// How often one of these is picked when a unique drops, compared with any other unique (1).
export const SHARE = 1 / 3;
// What each change needs besides its roll. Distances in paces, times in seconds, speeds in paces a second.
export const TURN = {
  hurl: { hand: .7 },                                   // the axe is caught this close to the hero
  spin: { sec: 4, speed: 3.4, sight: 7, every: .3, act: .45 }, // act: how long the cast takes now
  stomp: { after: [.5, 1], wider: 1 },                  // when the two aftershocks come, and how much wider each one is than the one before
  hail: { r: 3.5, throws: 7.5, blast: 1.8 },
  bolt: { most: 6 },                                    // sparks it strikes at most
  devil: { most: 15, size: .06 },                       // meals that count, and how much wider each one makes it
  wire: { speed: 2.2, sight: 6 },
  bead: { most: 3, sight: 5 },
  straw: { stand: 4, most: 4, sight: 5.5, sec: 4 },
};
// [id, slot, base, item level, stats, name, lore, effect]
const UNIQUES = [
  ['the-long-grudge', 'weapon', 12, 14, { dmgp: [35, 55], hit: [30, 50], might: [6, 10] }, 'The Long Grudge', 'Thrown once. It never let go of that.', 'comes-home'],
  ['nobodys-sunday-best', 'body', 2, 13, { defp: [50, 80], life: [20, 40], vigour: [6, 10] }, 'Nobody\'s Sunday Best', 'It went on dancing after he had left.', 'empty-sleeves'],
  ['the-tenant-below', 'feet', 2, 11, { move: [12, 20], storm: [6, 12], life: [15, 30] }, 'The Tenant Below', 'Stamp all you like. He knocks back.', 'knocks-back'],
  ['the-cold-shoulder', 'body', 0, 12, { pcold: [14, 22], defp: [50, 80], rcold: [15, 25] }, 'The Cold Shoulder', 'Nobody warm ever came this close.', 'own-weather'],
  ['the-wrong-steeple', 'amulet', 0, 15, { pstorm: [14, 22], spirit: [12, 24], rstorm: [15, 25] }, 'The Wrong Steeple', 'Lightning only has to be mistaken often enough.', 'every-steeple'],
  ['the-greedy-hearth', 'helm', 0, 12, { pfire: [14, 22], rfire: [15, 25], life: [15, 30] }, 'The Greedy Hearth', 'It ate the chair first.', 'second-helping'],
  ['the-poachers-debt', 'belt', 2, 11, { life: [20, 40], agility: [6, 12], rblight: [15, 25] }, 'The Poacher\'s Debt', 'At night his wires went out to look for him.', 'out-walking'],
  ['the-last-word', 'weapon', FIRST_BOW + 6, 16, { dmgp: [40, 60], ias: [8, 14], agility: [6, 10] }, 'The Last Word', 'An argument with four people at once.', 'and-another-thing'],
  ['hat-full-of-crows', 'helm', 1, 13, { pblight: [14, 22], life: [15, 30], spirit: [10, 20] }, 'Hat Full of Crows', 'They were only waiting for him to fall.', 'under-the-hat'],
];
// turn: the skill it changes. v: the roll, in percent. crowd: how much more a hero with that main skill does among several enemies, for whatever picks gear.
const EFFECTS = {
  'comes-home': [{ turn: 'hurl', v: [50, 75], crowd: .5 }, ['Always Comes Back', v => `Hurled Axe flies through everyone in its way and returns to your hand. On the way back it hits them again for ${v}% of its damage`]],
  'empty-sleeves': [{ turn: 'spin', v: [55, 75], crowd: .2 }, ['Empty Sleeves', v => `Reaping Spin is danced by an empty coat. It whirls after enemies for ${TURN.spin.sec} seconds, hitting for ${v}% of the damage, while you go on fighting`]],
  'knocks-back': [{ turn: 'stomp', v: [20, 30], crowd: .2 }, ['He Knocks Back', v => `Thunder Stomp is answered from below: two aftershocks follow, each one wider, for ${v}% of its damage`]],
  'own-weather': [{ turn: 'hail', v: [15, 30], crowd: .1 }, ['Weather of Your Own', v => `Hailfield circles you at ${TURN.hail.r} paces and goes where you go, for ${v}% more damage. With nobody inside, it throws its stones at the nearest enemy and whoever stands close to it`]],
  'every-steeple': [{ turn: 'bolt', v: [40, 60], crowd: .15 }, ['Every Steeple', v => `Skybreak also strikes at every spark on the ground, up to ${TURN.bolt.most}, for ${v}% of its damage. An enemy is hit by one of them at most`]],
  'second-helping': [{ turn: 'devil', v: [4, 6], crowd: .25 }, ['Second Helping', v => `Cinder Devil grows with every burn: ${v}% more damage and a little wider each time, up to ${TURN.devil.most} times`]],
  'out-walking': [{ turn: 'wire', v: [20, 35], crowd: .2 }, ['Out Walking', v => `Wire Snares get up and walk to the nearest enemy, and do ${v}% more damage`]],
  'and-another-thing': [{ turn: 'bead', v: [60, 80], crowd: .6 }, ['And Another Thing', v => `Drawn Bead's arrow glances off to the next enemy, up to ${TURN.bead.most} times. Each hit does ${v}% of the one before`]],
  'under-the-hat': [{ turn: 'straw', v: [150, 210], crowd: .3 }, ['Under the Hat', v => `Straw Man is full of crows. When it falls, or after ${TURN.straw.stand} seconds, they set upon up to ${TURN.straw.most} enemies close by for ${v}% of the damage of Set Upon`]],
};

let done = false;
export function install() {
  if (!TURNS || done) return; done = true;
  T.HIRED_FX.no.turn = 'who doesn\'t know that skill';
  for (const [id, slot, b, il, st, name, lore, fx] of UNIQUES) {
    N.UNIQUES.push([id, slot, b, il, st]); T.UNIQUES[id] = [name, lore];
    const [how, says] = EFFECTS[fx]; N.EFFECTS[fx] = { from: id, on: ['turn'], ...how }; T.EFFECTS[fx] = says; // nothing in a fight ever happens under the name 'turn', so these start nothing by themselves
  }
}
install();
export const IDS = new Set(UNIQUES.map(u => u[0]));
