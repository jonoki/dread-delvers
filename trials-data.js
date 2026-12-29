// Trials: fights in which only the skills of one talent branch work. Winning one unlocks another version of a skill for good, and the player switches it on or off.
// All numbers and texts are here. trials.js holds the rules of a trial, turns.js how the versions work, turns-draw.js how they look, trials-ui.js the page.
import { SKILLS } from './content.js';
const local = () => typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('next') === 'trials';
export const ON = true; // the switch for everybody
export const TRIALS_ON = ON || globalThis.process?.env?.DD_TRIALS === '1' || local(); // tests and a page on this computer can turn it on for themselves

// What a skill becomes. v: percent. The other numbers are paces, seconds and paces a second. crowd: how much more a hero with that main skill does among several enemies, for whatever picks gear.
export const FORM = {
  arc: { v: 75, far: 5, wide: 2.6, speed: 11, crowd: .3 },
  banner: { v: 30, r: 3.5, every: .5, crowd: .2 },
  lunge: { v: 80, most: 3, far: 5.5, crowd: .5 },
  burst: { v: 65, crowd: .1 },
  surge: { v: 60, far: 6, stun: .8, crowd: .1 },
  illwind: { v: 40, sec: 4, r: 2.4, drift: .9, most: 2, crowd: .2 },
  skewer: { v: 30, far: 4, stun: 1, crowd: .1 },
  deadfall: { v: 60, far: 6, wide: 2.6, speed: 7, crowd: .2 },
  swarm: { v: 20, sec: 4, sight: 6, most: 6, crowd: .5 },
};
export const FORM_TEXT = {
  arc: ['The Long Cut', f => `Cleaving Arc sends a cutting wave ${f.far} paces ahead. It goes through everyone for ${f.v}% of the skill's damage`],
  banner: ['The Banner Marches', f => `Ash Banner walks beside you and burns everyone within ${f.r} paces of it for ${f.v}% of your weapon damage twice a second`],
  lunge: ['Skipping Stone', f => `Lunging Strike leaps on to up to ${f.most} more enemies, each hit for ${f.v}% of the one before`],
  burst: ['Slow Fuse', f => `Short Circuit leaves the sparks lit, so they can go off again. Each blast does ${f.v}% of its damage`],
  surge: ['Undertow', f => `Pressure Wave turns round. It drags everyone within ${f.far} paces into one heap, stuns them for ${f.stun} seconds and does ${f.v}% more damage`],
  illwind: ['Bad Air', f => `Ill Wind stays for ${f.sec} seconds as a cloud that creeps after enemies, doing ${f.v}% of its damage twice a second. Up to ${f.most} clouds at a time`],
  skewer: ['All Aboard', f => `Skewer takes everyone it hits along for up to ${f.far} paces, leaves them in one heap, stunned for ${f.stun} second, and does ${f.v}% more damage`],
  deadfall: ['It Keeps Rolling', f => `Deadfall's log rolls on for ${f.far} paces and runs over everyone in its way for ${f.v}% of its damage`],
  swarm: ['Breeding Season', f => `When an enemy dies under Set Upon, the crows split into two flocks and both fly on, up to ${f.most} flocks. They do ${f.v}% more damage`],
};
// tree: the branch whose skills work. foe: a boss to beat, or a place full of enemies: its theme, their kinds and the number of packs. plain: the plain attack works too.
// lvl: the lowest level of the enemies. They are never below the hero's own. life and dmg: how strong they are against others of their level, and grow: how much `life` rises with each level, because heroes grow faster than enemies. pacts: handicaps from pact.js.
// dread: from this many wins over the boss on it is open. gives: the skill it unlocks another version of.
export const TRIALS = {
  fury: { cls: 'reaver', tree: 'Fury', foe: 'toll', plain: true, lvl: 14, life: 1.5, grow: 0.11, dmg: 1.2, pacts: ['alone'], gives: 'arc' },
  voice: { cls: 'reaver', tree: 'Voice', foe: { theme: 'crypt', mons: ['drowned', 'gnaw', 'husk'], packs: 6 }, plain: true, lvl: 14, life: 1, grow: 0.045, dmg: 3.4, pacts: ['alone'], gives: 'banner' },
  grit: { cls: 'reaver', tree: 'Grit', foe: 'founder', plain: true, lvl: 24, life: 1.5, grow: 0.05, dmg: 2.4, pacts: ['alone'], gives: 'lunge' },
  spark: { cls: 'gale', tree: 'Spark', foe: 'toll', lvl: 14, life: 2, grow: -0.012, dmg: 0.6, pacts: ['alone'], gives: 'burst' },
  rain: { cls: 'gale', tree: 'Rain', foe: { theme: 'heath', mons: ['ember', 'husk', 'cinder'], packs: 6 }, lvl: 14, life: 2.2, grow: 0, dmg: 2, pacts: ['alone'], gives: 'surge' },
  wind: { cls: 'gale', tree: 'Wind', foe: 'founder', lvl: 24, life: 1, grow: 0.01, dmg: 1.9, pacts: ['alone'], gives: 'illwind' },
  quill: { cls: 'rook', tree: 'Quill', foe: { theme: 'wood', mons: ['gnaw', 'husk', 'brute'], packs: 6 }, plain: true, lvl: 14, life: 1.3, grow: 0.055, dmg: 2.2, pacts: ['alone'], gives: 'skewer' },
  snare: { cls: 'rook', tree: 'Snare', foe: 'toll', lvl: 14, life: 0.3, grow: 0.005, dmg: 0.6, pacts: ['alone'], gives: 'deadfall' },
  murder: { cls: 'rook', tree: 'Murder', foe: 'founder', lvl: 24, life: 0.8, grow: 0, dmg: 1.6, pacts: ['alone'], gives: 'swarm' },
};
export const TRIAL_TEXT = {
  fury: ['Trial of Fury', 'The Sluicekeeper has never had to turn his wheel against so much shouting.'], voice: ['Trial of Voice', 'The crypt is full, and it is very quiet. Do something about that.'], grit: ['Trial of Grit', 'She has melted down better men. Stand there anyway.'],
  spark: ['Trial of Sparks', 'He is made of metal, and he is the tallest thing for miles.'], rain: ['Trial of Rain', 'The heath has been burning since spring. Nobody asked it to stop.'], wind: ['Trial of Wind', 'A furnace needs air. Give her more than she wanted.'],
  quill: ['Trial of Quills', 'Everything in this wood runs at you. That is all it does.'], snare: ['Trial of Snares', 'He walks the same round every night. You have all evening to prepare.'], murder: ['Trial of Crows', 'They remember whose smoke drove them from their nests.'],
};
// The skills that work in a trial. Skills that are always on count from every branch.
export const artsOf = t => Object.keys(SKILLS).filter(k => SKILLS[k].hero === t.cls && SKILLS[k].tree === t.tree && !SKILLS[k].passive);
