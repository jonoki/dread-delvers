// Every number in the game. Names and descriptions are in names.js, and the rules that use both are in sim.js.
// Change a value here, then run `npm run pace` to see what it does.
export const TPS = 20; // simulation steps per second
export const MAX_SKILL = 20; // as in Diablo 2 (Oki, 30 Dec 2026), see skillbal.js
export const MAX_RULES = 12;
export const DEFAULTS = 8; // the most rules a hero gets without the player adding any
export const MAX_JOINED = 4; // conditions in one rule
export const ruleSlots = lvl => Math.min(MAX_RULES, 4 + Math.floor(lvl / 2)); // four at first, one more every second level

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// l is a level, p is how many steps Peril is above 1.
export const F = {
  hit: (rating, l, defence, dl) => clamp(2 * rating / (rating + defence) * l / (l + dl), .1, .95),
  // Whether a weapon hit of a hero lands on an enemy of level dl, from 0 to 1. s.rating: all hit rating, s.armLvl: the item level of the weapon.
  lands: (s, dl) => s.sure ? 1 : clamp(HIT.least + HIT.gives * Math.min(1, s.rating / (HIT.full * s.armLvl)) + HIT.level * (s.armLvl - dl) + (s.early || 0), HIT.least, 100) / 100,
  xpNeed: l => Math.round(150 * Math.pow(l, 1.55) * quick(l) * (1 + SLOWER.most * Math.pow(Math.max(0, l - SLOWER.from) / (HERO.maxLevel - SLOWER.from), SLOWER.curve))),
  // How much stronger all enemies of a peril are than their level says.
  perilMight: p => { const n = Math.max(0, p - PERIL.steep.from); return { life: Math.pow(PERIL.steep.life, n), dmg: Math.pow(PERIL.steep.dmg, n) }; },
  // capMost: uniques can raise a cap no further than this. perilRes: points each resistance loses at a peril, from the full total before the cap, so anything over the cap makes up for it. Slower from PERIL.worn on, since there is no last peril.
  capMost: { el: 85, phys: 60 }, perilRes: p => { const n = Math.min(p, PERIL.worn) - 1, more = Math.max(0, p - PERIL.worn); return { el: 5 * n + more, phys: 2.5 * n + .25 * Math.min(more, PERIL.bare) }; },
  // cutMost: the most that counts of what gear, stones, corruption, the codex, family and effects add up to, in percent. leastHit: the share of a hit that gets through whatever protects the hero. Only shields that soak damage can take that too.
  cutMost: { less: 60, elite: 50, slamRes: 50 }, leastHit: .1,
  resistCap: 75, physCap: 50, blockCap: 75, // physCap: the most of a physical blow that armor and flat reduction keep out. Block is rolled first, apart from it, and keeps a whole ordinary blow out
  speedCap: 75, weak: 1.5, immuneLeft: .05, half: .5,
  // Past OVER.from each level adds the same percent to the level before (Oki, 30 Dec 2026: 2% life, 1% damage).
  monLife: l => { const n = Math.min(l, OVER.from); return (9 + n * 5.2 + n * n * .62) * OVER.life ** Math.max(0, l - OVER.from); },
  monDamage: l => (3.4 + Math.min(l, OVER.from) * 1.55) * OVER.dmg ** Math.max(0, l - OVER.from),
  monDefence: l => 14 + l * 9,
  monRating: l => 40 + l * 16,
  monXp: l => 7 + l * 5.5,
  // Experience by how far the monster's level is above (+) or below (-) the hero's. Up to two levels below costs nothing,
  // then a sixth less for each level. Above, 6% more for each level, and never more than 30%.
  levelGap: (gap, hero = 1) => gap >= 0 ? 1 + (hero < HERO.maxLevel ? Math.min(.3, gap * .06) : 0) : Math.max(.05, 1 - Math.max(0, -gap - 2) / 6),
  oneKill: .35, // no single kill gives more than this share of a level
};
// Perils have no end. At Peril 1 the zones have the levels of their table. After that the zones go on from the last boss of the peril below, each
// `steps` levels above the one before it: the first number is for Peril 2, and past the list it is 1. `full` is the first peril with a zone past `cap`: there all zones stand at `cap`, and
// from there every peril adds one level everywhere. content.js works `full` out from the number of zones, and holds perilLevel.
// steep: after Peril `from`, each peril multiplies the life and the damage of all enemies by these, on top of the higher level. 1 since enemies grow by OVER: perils don't change the growth (Oki, 29 Dec 2026).
export const OVER = { from: 100, life: 1.02, dmg: 1.01 };
export const PERIL = { full: 10, worn: 10, bare: 80, steps: [2, 1.5], cap: 100, steep: { from: 100, life: 1, dmg: 1 } };
// From level `from` on, a level takes longer than the curve in xpNeed says: `most` times as long again at the highest one.
// Up to level `to` a level needs only this share of the curve, so heroes keep up with the big steps of the first perils. From there it rises to the whole at `until`.
export const QUICK = { least: .25, to: 20, until: 50 };
const quick = l => QUICK.least + (1 - QUICK.least) * Math.max(0, Math.min(1, (l - QUICK.to) / (QUICK.until - QUICK.to)));
export const SLOWER = { from: 20, most: 5, curve: 1.3 };
// Past `from`, items get better by `each` of their strength at that level for every item level more. They have no end, but monsters grow a little faster.
// grows: the modifiers that go on growing. What is capped or strong by itself, such as attack speed, critical hits and skill levels, stays.
export const BEYOND = { from: 100, each: .006, grows: ['dmgp', 'hit', 'defp', 'life', 'spirit', 'might', 'agility', 'vigour', 'focus', 'spellp', 'cut', 'fire', 'cold', 'storm', 'thorns', 'pfire', 'pcold', 'pstorm', 'pblight', 'rall', 'rfire', 'rcold', 'rstorm', 'rblight'] };
export const beyond = il => 1 + BEYOND.each * Math.max(0, il - BEYOND.from);
// How much stronger the special ones are than their kind.
// lvl: levels above the normal enemies of the zone (Oki, 30 Dec 2026). They count for finds, experience, hits and armor. Life and damage go by the zone. set: the same in the puzzles, whose fights are tuned one by one.
// Stronger enemies (Oki, 30 Dec 2026), so that good gear wins about 93%. Times the life and damage of ordinary enemies and of bosses; `rank` is times more damage for champions, leaders and named uniques.
// Puzzles, the daily dungeon and class trials keep their own strength.
export const HARD = { life: 1.5, dmg: 1.5, rank: 1.5, boss: { life: 1.5, dmg: 2 },
  // On top of that, life and damage of all of them grow by `more` between these two levels and keep it from there on (Oki, 30 Dec 2026): heroes with great gear were far ahead at level 100.
  late: { from: 60, to: 100, more: .25 } };
export const RANK = { champion: { life: 2.6, dmg: 1.25, xp: 2.5, lvl: 2, set: 1, chance: .13 }, leader: { life: 5, dmg: 1.25, xp: 6, lvl: 3, set: 2 }, boss: { lvl: 5 } };
// What every hero shares. crit is the chance in percent, critDmg what a critical hit adds: 100 makes it 200%.
export const HERO = { perLevel: { attr: 5, skill: 1 }, maxLevel: 100, crit: 5, critDmg: 100, speed: 4, flask: 45, flasks: { least: 1, usual: 3, most: 7 }, vial: 50, vials: { reaver: 2, gale: 3 } };
// Each kind of flask refills by itself over this many seconds. Every kill takes some seconds off.
export const REFILL = { secs: 120, kill: 3 };
// Whether gear, flasks and mercenary gear change only in town, and whether items in the stash can be worn from anywhere. Moving them to the bag and back takes a visit. Rules that change gear by themselves wait `pause` seconds between two changes.
export const GEAR = { townOnly: false, stash: true, pause: 4 };
// How rules measure a way out: somebody is cornered when no floor `out` steps away can be reached past whoever stands within `body` paces.
export const CORNER = { out: 4, body: .85, foe: 5, every: 5 };
// A dodge roll lasts this many moments of 20 and covers `v` paces in each. An escape needs `gap` paces of free floor around its end.
export const ROLL = { gap: .35 };
// What a rule does when its portal or slow cast is broken off: how often it tries `again` at once, how many seconds it then rests ('calm': until nobody is awake nearby), and the life in percent below which it stops trying.
export const CUT = { again: 0, rest: 5, life: 0 };
// A drop is picked up this close by. An automatic hero walks up to `seek` steps for one, and gives up on the last ones after `wait` seconds.
export const PICK = { reach: 1.5, seek: 40, wait: 60 };
// What champions, pack leaders and uniques can roll. Their followers have the same at `half` strength. from: the lowest zone level it appears at.
export const MODS = {
  half: .3, swift: { speed: .5, from: 1 }, burning: { hit: .5, from: 1 }, stone: { cut: .4, from: 1 }, leech: { heal: .06, spirit: 4, from: 4 },
  bell: { every: 6, wait: 1.1, r: 1.5, dmg: 1.1, from: 1 }, frost: { chill: 2, from: 4 }, ward: { cut: .45, from: 4 }, grudge: { wait: 1.1, r: 1.4, dmg: 1, from: 1 },
  never: [['stone', 'ward'], ['swift', 'frost'], ['swift', 'bell'], ['swift', 'ward'], ['leech', 'stone'], ['leech', 'ward']], // together these would leave no answer: too little gets through, too fast to get away from, or healing faster than it can be hurt. Any choice still leaves room for four
  count: (rank, lvl) => (rank === 'champion' ? 1 : rank === 'leader' ? 1 : 2) + (lvl >= 9 && rank !== 'champion' ? 1 : 0),
};
// Further modifiers on top of `count`, for high levels. Each step is one more: its chance starts at the first number and climbs evenly, and from the second number on it always comes.
// level: by the level of the enemy, for champions, pack leaders and uniques, never more than `most` in all. peril: the same for bosses, by peril, which have none before.
// boss: what a boss can have. The others would heal it too much, or do nothing. not: what would undo a boss's own fight, here the bronze skin that already halves every hit, and more speed, which would leave her too few to reach three.
// finds: percent added to an enemy's chance of a rare and of a unique for each further modifier. chosen: percent added to a boss's chance of a God-Chosen item for each of its modifiers.
export const EXTRA = {
  level: [[50, 75], [100, 150], [200, 250]], most: 4,
  peril: [[100, 200], [200, 300], [300, 400]], boss: ['swift', 'burning', 'stone', 'bell', 'frost', 'ward'], not: { founder: ['stone', 'ward', 'swift'] },
  finds: 50, chosen: 50,
};
export const stepChance = ([from, to], at) => at < from ? 0 : at >= to ? 1 : (at - from + 1) / (to - from + 1);
// crowd: each enemy in reach, up to `most`, adds percent. calm: percent more spell damage while nobody is in reach.
// likes: the weapon types that most weapon drops are picked from. basic: a plain attack thrown over a distance.
export const HEROES = {
  reaver: {
    // The class's way to dodge: nothing can hurt the hero for `ticks` moments, in which it gets `far` paces. every: seconds until the next. blink: it is there at once instead of running through.
    dodge: { id: 'roll', ticks: 7, far: 3.36, every: 2.5 }, guard: 32, big: 30, res: { fire: 10, blight: 5 }, attr: { might: 20, agility: 15, vigour: 20, focus: 10 }, weapon: 0, likes: ['axe', 'thrust', 'great'], crowd: { reach: 2.5, dmg: 3, def: 4, most: 5 },
    life: (vigour, l) => 40 + vigour * 3 + l * 5, spirit: (focus, l) => 15 + focus * 1.5 + l,
    lifeRegen: maxLife => .4 + maxLife * .004, spiritRegen: (focus, maxSpirit) => .9 + focus * .02 + maxSpirit * .011,
    defence: agility => agility * .4 + 5, spell: () => 0,
  },
  gale: {
    dodge: { id: 'blink', ticks: 7, far: 4.2, every: 3, blink: 1 }, res: { storm: 10, cold: 5 }, attr: { might: 8, agility: 14, vigour: 15, focus: 28 }, weapon: 18, likes: ['staff', 'wand'], calm: { reach: 2.5, dmg: 20 }, basic: { range: 6.5, speed: 13, el: 'storm' },
    life: (vigour, l) => 14 + vigour * 2 + l * 4.6, spirit: (focus, l) => 20 + focus * 1.4 + l * 2,
    lifeRegen: maxLife => .4 + maxLife * .004, spiritRegen: (focus, maxSpirit) => .6 + focus * .015 + maxSpirit * .008,
    defence: agility => agility * .4 + 5, spell: a => Math.max(0, a.focus * .95 - 31),
  },
};
// The weapon classes. two: needs both hands. reach adds paces to weapon attacks. aps: the usual attacks a second, `steady` skills that keep their own time hit
// harder or softer by it, so no class gains from them. added: how much added fire, cold and storm damage counts for each hit, for the same reason.
// Shape of the hit: cone is the cosine of half the angle of Cleaving Arc, spin the reach of Reaping Spin. A plain attack hits one enemy, unless the class has
// `wide` (cosine of half the angle) or `line` (half its width in paces): then everyone in there is hit, all but the first for `rest` percent.
// bolt: the plain attack flies, in the kind of damage of that staff or wand, and costs no spirit: how far, how fast in paces a second, and whether it is drawn small.
// push: paces a hit moves an enemy back. needs: the attribute asked for, a start and so much for each level of the base.
export const WEAPONS = {
  axe: { two: 1, dmgp: 10, aps: 1.32, cone: .1, spin: 1.8 },
  thrust: { dmgp: 42, reach: .9, aps: 1.65, added: .73, cone: .85, spin: 1.7, line: .35, rest: 20, needs: ['agility', 14, .9] },
  great: { dmgp: 20, guard: 10, two: 1, reach: .6, aps: .95, added: 1.41, cone: -.1, spin: 2.1, wide: .26, rest: 40, push: .3, needs: ['might', 18, 1] },
  staff: { two: 1, bolt: { range: 6.5, speed: 13 } },
  wand: { cast: 8, bolt: { range: 6.5, speed: 16, small: 1 } },
};
// How much each class gains from an attribute, as shares of the numbers in SCALING, which are for one point: percent damage, percent critical chance.
// GRADES are the letters for those shares, with the least share for each.
export const SCALES = { axe: { might: 1 }, thrust: { agility: 1 }, great: { might: .8, agility: .2 }, staff: { focus: .8 }, wand: { focus: .8 } };
export const SCALING = { dmg: 1 }, GRADES = [['S', .95], ['A', .75], ['B', .55], ['C', .35], ['D', .15], ['E', 0]];
// What attributes give besides. Each grows evenly up to this much, reached with `each` points for every level, and never with fewer than `least`. Starting points and gear count.
// In percent: cripple and dodge chance, regen as life a second, ailment how much shorter and weaker statuses get, and the chance and damage of critical hits with spells.
export const GAINS = { each: 4, least: 30, might: { cripple: 25 }, agility: { dodge: 25 }, vigour: { regen: .8, ailment: 33 }, focus: { spellcrit: 10, spellcritd: 50 }, lifep: .05 };
// The chance to dodge a blow or a shot: each level of difference changes it by `level` percent, `gap` at most. Then mastery over its kind adds up to `mastery` points, the same for every hero, which nothing lowers. Never above `cap`.
// Those points alone also count against strong attacks marked on the ground.
export const EVADE = { mastery: 10, level: 5, gap: 50, cap: 66 };
// A wand has a kind of damage too, for its plain attack, but `wand` percent of a staff's bonus. A staff has one bonus of its own, which also sets the element of its plain attack: percent more damage of that kind, from `lo` to `hi`, by item level, and never above `top`.
export const STAVES = { fire: 'pfire', cold: 'pcold', storm: 'pstorm', blight: 'pblight' }, STAFF = { lo: l => 4 + .4 * l, hi: l => 8 + .9 * l, top: [24, 40], wand: 0 };
// The least and most that modifiers can change the speed of attacks, in percent.
export const PACE = { least: -30, most: 100 };
// Items. Each source drops `items`: a number, a chance, or [least, most]. rare and unique: the share of those items at peril 1 without magic find. plain: the share without modifiers. The rest is magic.
// behind: a leader or named enemy this many levels above the worn weapon drops a weapon of the same kind, so nobody is stuck with an old one by bad luck. The number of items stays the same.
// sure: how many of the boss's items are rare at least. The number of items is the same at every peril: a higher one only turns magic items into rare and unique ones.
export const DROPS = { flask: 1 / 18, fits: .75, behind: 5, held: { caster: 2 / 3, other: .2 }, /* the share of offhand finds that are a lamp or a reliquary */ vesper: { caster: .5, other: .2 }, /* the share of shields that ask for Focus */ normal: { items: .045, rare: .04, unique: .0018, plain: .6 }, champion: { items: .5, rare: .21, unique: .012, plain: 0 }, leader: { items: 2, rare: .125, unique: .0085, plain: 0 }, named: { items: 2, rare: .2, unique: .023, plain: 0 },
  boss: { items: 4, sure: 2, rare: .1, unique: .025, plain: 0 }, chest: { items: [1, 2], rare: .084, unique: .0028, plain: .3 }, firstRareAt: 45, coin: .35, shard: { leader: .08, boss: .5, sure: 14, bossWorth: 3 } };
// Monsters give up a chase `far` paces from home, or when the hero stays out of sight. They walk back and heal a little on the way.
// One hit within the last `sore` seconds never gives up and doesn't heal.
// While the hero is in town, everything left behind gets back the share `rest` of its life.
// Seconds before a hero on rules gives a zone up: without a kill in a normal zone, without one against the boss, and in all.
export const STUCK = [180, 600, 720];
export const CHASE = { far: 16, sight: 11, patience: 3, back: 1.4, heal: .02, sore: 4, rest: .4 };
// The portal is free but slow. A hit pushes the cast back by push times the share of life it took: 10% of life costs a third
// of the cast, 30% all of it. The automatic hero gives up after `patience` seconds and tries again later. Prices follow the hero's level.
export const TOWN = { cast: 4, push: 3.5, patience: 12, retry: 4, trip: 2, walk: 4.6, near: 1.9, stay: 45 };
// The automatic hero's dodge.
// A dodge is perfect when the roll starts within `window` seconds before the blow lands. It teaches more than stepping out of the way in time.
// fall and byHand are lessons: what a defeat and a perfect dodge by hand teach. hit, byRules (a perfect dodge by the automatic hero) and plain are shares of byHand.
// The automatic hero practises each attack by itself, from 0 to 100%. It notices the share `least` of such attacks in time without practice and `most` with full practice.
// Practice comes in two parts: `share` of it is learned quickly (`quick` lessons for the first two thirds), the rest slowly (`slow` lessons). full: a little over 1, so that 100% is really reached.
// clear: like hit, for getting out of the marked ground in time while the rules fight, on foot or with a roll.
export const DODGE = { least: .25, most: .8, share: .7, quick: 4, slow: 40, full: 1.01, fall: 1, byHand: .24, hit: .2, clear: .1, byRules: .25, plain: .25, window: .2, every: 2.5,
  // A perfect dodge finds `back` of the wait for the next roll already over, with gear never more than `mostBack`. `boost`: seconds that added damage lasts.
  // ace: the automatic hero's chance of a perfect dodge, in percent, against an attack it has fully learned. It grows from 0.
  back: .25, mostBack: .75, boost: 4, ace: 10,
  // least of a hit, in percent of the hero's life, that is worth a roll. A rule "avoid hazards" can set its own, one of `sizes`.
  size: 0, sizes: [0, 5, 10, 15, 20, 30] };
// Puzzles and the daily dungeon keep their own numbers, so that a change above never changes their fights.
DODGE.fixed = { ...DODGE, least: 0, most: 2 / 3, share: 1, quick: 5, full: 1.05, hit: .05, clear: 0, size: 0 };
// Kills teach what a kind of enemy is like: one level at so many points, facts first and perks at the end. A kill by hand counts `byHand` times.
// The boss is rare, so its levels (`few`) come sooner, and losing to it counts too. Perks: `guard` percent less damage from it, `edge` percent more damage to it, and its attacks as triggers for rules (`tells`).
// react: the lowest chance in percent that the hero notices such an attack in time. Practice in dodging it raises that to the usual limit.
export const LORE = { kill: 1, champion: 3, leader: 5, boss: 3, fall: 1, byHand: 3, guard: 10, edge: 25, react: 45,
  steps: { life: 2, weak: 6, hit: 12, teach: 15, speed: 20, skills: 30, guard: 100, edge: 200, tells: 300 }, few: { life: 1, teach: 1, weak: 2, hit: 3, speed: 4, skills: 5, guard: 10, edge: 20, tells: 30 } };
// The rule "avoid hazards". blink: moments before the hero reacts. least: a hit that takes a smaller share of its life is not worth a step (half of it for ground that hurts again and again).
// breaks: a blow or spell not yet landed is dropped only for a hit of this share. patience: seconds it waits at the edge of dangerous ground before it goes through, for `brave` seconds.
export const AVOID = { blink: 4, least: .03, breaks: .12, patience: 1, brave: 2,
  // The rule each class starts with. A Reaver at nearly full life fights on: stepping out would cost it more than the hit.
  usual: { reaver: { c: 'life', op: '<', n: 90 }, gale: { c: 'always' } } };
// The same for each modifier, by champions and leaders that had it: what it does, how strong it is, rules that look for it, and at last `ease` percent less of its effect.
export const TRAITS = { champion: 1, leader: 3, ease: 20, steps: { what: 1, much: 5, rule: 12, ease: 30 } };

const ARMOUR = ['helm', 'body', 'hands', 'belt', 'feet'];

// Every hero has three branches of five. at: [the hero level that opens it, column in the branch]. needs: skills that must be learned first.
// v(l) returns the numbers used at skill level l. syn: [skill, percent more damage for each point in it].
// aim: melee walks up to the target; leap jumps at it; shot flies; point lands on a spot; around, self and away need no target.
// Weapon skills have dmg, a percent of weapon damage. Spells have hit [lowest, highest] and never miss.
// syn: every point spent in a related skill adds this many percent. It counts for damage, or for the values named in `grow`, which `tops` can hold down. Levels from gear don't count.
export const SKILLS = {
  heavy: { hero: 'reaver', tree: 'Fury', at: [1, 0], aim: 'melee', cost: 3, cd: 0, range: 1.7, lame: 10, syn: [['arc', 6]], v: l => ({ dmg: 160 + 17 * l }) },
  arc: { hero: 'reaver', tree: 'Fury', at: [1, 2], aim: 'melee', cost: 3, cd: 0, range: 2.2, syn: [['heavy', 5]], v: l => ({ dmg: 80 + 8 * l }) },
  hurl: { hero: 'reaver', tree: 'Fury', at: [3, 0], needs: ['heavy'], aim: 'shot', cost: 4, cd: 0, range: 7.5, speed: 11, syn: [['heavy', 5]], v: l => ({ dmg: 165 + 14 * l }) },
  wound: { hero: 'reaver', tree: 'Fury', at: [6, 1], needs: ['arc'], passive: true, syn: [['rust', 4], ['spin', 4]], grow: ['bleed'], v: l => ({ chance: l ? 14 + 3 * l : 0, bleed: 80 + 8 * l, sec: 4 }) },
  spin: { hero: 'reaver', tree: 'Fury', at: [12, 1], needs: ['wound'], aim: 'around', cost: 10, cd: 5, range: 2.2, syn: [['arc', 6]], v: l => ({ dmg: 50 + 6 * l }) },
  roar: { hero: 'reaver', tree: 'Voice', at: [1, 1], aim: 'self', cost: 6, cd: 1, range: 9, syn: [['dread', 4]], grow: ['dmg', 'def'], v: l => ({ dmg: 14 + 4 * l, def: 20 + 6 * l, sec: 20 }) },
  brand: { hero: 'reaver', tree: 'Voice', at: [3, 0], needs: ['roar'], aim: 'melee', cost: 4, cd: 2, range: 1.7, el: 'fire', syn: [['roar', 5]], v: l => ({ dmg: 155 + 19 * l }) },
  dread: { hero: 'reaver', tree: 'Voice', at: [3, 2], needs: ['roar'], aim: 'around', cost: 6, cd: 8, range: 4, syn: [['roar', 4]], grow: ['sec'], v: l => ({ weak: Math.min(50, 14 + 2 * l), slow: 35, sec: 6 }) },
  stomp: { hero: 'reaver', tree: 'Voice', at: [6, 0], needs: ['brand'], aim: 'around', cost: 7, cd: 6, range: 2.7, lame: 20, el: 'storm', syn: [['roar', 6]], v: l => ({ dmg: 110 + 13 * l, stun: 1.2 }) },
  banner: { hero: 'reaver', tree: 'Voice', at: [12, 1], needs: ['dread', 'stomp'], aim: 'self', cost: 10, cd: 16, range: 5, syn: [['roar', 4], ['sear', 4]], grow: ['dmg', 'heal'], v: l => ({ dmg: 10 + 3 * l, heal: .8 + .15 * l, sec: 14 }) },
  rust: { hero: 'reaver', tree: 'Fury', at: [9, 0], needs: ['hurl'], aim: 'melee', cost: 4, cd: 2, range: 1.7, el: 'blight', syn: [['wound', 5]], v: l => ({ dmg: 140 + 15 * l, stacks: 2 }) },
  sear: { hero: 'reaver', tree: 'Voice', at: [9, 1], needs: ['brand'], aim: 'self', cost: 8, cd: 14, range: 3, syn: [['wind', 5], ['brand', 3]], grow: ['heal'], v: l => ({ heal: 10 + 1.5 * l, each: 3, most: 5 }) },
  craft: { hero: 'reaver', tree: 'Grit', at: [1, 0], passive: true, syn: [['heavy', 3]], grow: ['dmg'], v: l => ({ dmg: 6 * l, crit: l }) },
  hide: { hero: 'reaver', tree: 'Grit', at: [1, 2], passive: true, syn: [['stand', 4]], grow: ['def'], v: l => ({ def: 3 * l, res: 2 * l }) },
  lunge: { hero: 'reaver', tree: 'Grit', at: [3, 0], needs: ['craft'], aim: 'leap', cost: 4, cd: 4, range: 6.5, lame: 10, syn: [['heavy', 6]], v: l => ({ dmg: 120 + 12 * l }) },
  wind: { hero: 'reaver', tree: 'Grit', at: [6, 2], needs: ['hide'], passive: true, syn: [['hide', 4]], grow: ['kill', 'flask'], v: l => ({ kill: 1.5 * l, flask: 5 * l }) },
  stand: { hero: 'reaver', tree: 'Grit', at: [9, 1], needs: ['wind'], passive: true, syn: [['hide', 3]], grow: ['less'], tops: { less: 55 }, v: l => ({ less: l ? Math.min(45, 12 + 3 * l) : 0, below: 40 }) },

  // Sparks stay where they land and join up. An enemy touching a spark or a join is hit once every half second.
  seeds: { hero: 'gale', tree: 'Spark', at: [1, 1], aim: 'point', cost: 5, cd: 0, range: 6, el: 'storm', syn: [['burst', 6]], pulse: .5, v: l => ({ hit: [2 + .7 * l, 3 + 1.2 * l], n: 3, sec: 5 }) },
  live: { hero: 'gale', tree: 'Spark', at: [3, 0], needs: ['seeds'], passive: true, syn: [['burst', 4]], grow: ['dmg'], v: l => ({ dmg: 6 * l, sec: .25 * l }) },
  burst: { hero: 'gale', tree: 'Spark', at: [6, 1], needs: ['seeds'], aim: 'sparks', cost: 6, cd: 3, range: 9, el: 'storm', syn: [['seeds', 6]], blast: 1.7, hits: 3, v: l => ({ hit: [4 + 2.2 * l, 8 + 3.6 * l] }) },
  charge: { hero: 'gale', tree: 'Spark', at: [9, 2], needs: ['burst'], passive: true, syn: [['bolt', 4]], grow: ['each'], v: l => ({ each: l ? 3 + .6 * l : 0, most: 10 }) },
  bolt: { hero: 'gale', tree: 'Spark', at: [12, 1], needs: ['live', 'charge'], aim: 'point', cost: 12, cd: 5, range: 8, el: 'storm', syn: [['burst', 5], ['needle', 4]], blast: 1.1, big: true, v: l => ({ hit: [30 + 13 * l, 60 + 21 * l] }) },
  needle: { hero: 'gale', tree: 'Rain', at: [1, 1], aim: 'shot', cost: 3, cd: 0, range: 7, speed: 14, el: 'cold', syn: [['drench', 5]], v: l => ({ hit: [3.5 + 2.4 * l, 6 + 3.7 * l], wet: 4 }) },
  surge: { hero: 'gale', tree: 'Rain', at: [3, 2], needs: ['needle'], aim: 'around', cost: 7, cd: 5, range: 3.4, el: 'cold', syn: [['needle', 6]], v: l => ({ hit: [4 + 1.5 * l, 7 + 2.3 * l], push: 2.6, wet: 6 }) },
  drench: { hero: 'gale', tree: 'Rain', at: [6, 1], needs: ['needle'], passive: true, syn: [['surge', 3]], grow: ['dmg'], v: l => ({ dmg: 25 + 3 * l, sec: .4 * l }) },
  hail: { hero: 'gale', tree: 'Rain', at: [9, 0], needs: ['drench'], aim: 'point', cost: 9, cd: 4, range: 7, el: 'cold', syn: [['needle', 5]], blast: 2.3, pulse: .5, v: l => ({ hit: [2 + 1.2 * l, 4 + 2 * l], sec: 4 }) },
  front: { hero: 'gale', tree: 'Rain', at: [12, 1], needs: ['surge', 'hail'], aim: 'point', cost: 22, cd: 10, range: 7, el: 'storm', syn: [['surge', 6], ['seeds', 4]], big: true, wide: 5.5, far: 10, speed: 4, pulse: .5, hits: 3, v: l => ({ hit: [18 + 8 * l, 30 + 12.5 * l], wet: 50 }) },
  rinse: { hero: 'gale', tree: 'Rain', at: [3, 0], needs: ['needle'], aim: 'self', cost: 10, cd: 14, range: 3.4, syn: [['drench', 5]], grow: ['heal'], v: l => ({ heal: 8 + 1.4 * l, wet: 5 }) },
  illwind: { hero: 'gale', tree: 'Wind', at: [6, 0], needs: ['step'], aim: 'point', cost: 6, cd: 3, range: 7, el: 'blight', syn: [['needle', 5], ['devil', 4]], blast: 2.4, v: l => ({ hit: [4 + 1.6 * l, 7 + 2.6 * l] }) },
  // walk: paces a second on the way to its spot. drift: paces a second towards the nearest enemy within `seek` once it is there. It touches whoever stands within `blast`.
  devil: { hero: 'gale', tree: 'Wind', at: [3, 2], needs: ['tail'], aim: 'point', cost: 13, cd: 4, range: 7, el: 'fire', syn: [['illwind', 5], ['tail', 3]], blast: 1.1, pulse: .5, walk: 7, drift: 2.4, seek: 5, v: l => ({ hit: [2 + 1.3 * l, 4 + 2.1 * l], sec: 6 }) },
  tail: { hero: 'gale', tree: 'Wind', at: [1, 1], passive: true, syn: [['step', 4]], grow: ['move'], v: l => ({ move: 2 * l, regen: 5 * l }) },
  step: { hero: 'gale', tree: 'Wind', at: [3, 0], needs: ['tail'], aim: 'away', cost: 5, cd: 6, range: 2.5, syn: [['tail', 3]], grow: ['far'], v: l => ({ far: 3.6 + .15 * l, wet: 5 }) },
  coat: { hero: 'gale', tree: 'Wind', at: [6, 2], needs: ['tail'], aim: 'self', cost: 9, cd: 12, range: 9, syn: [['step', 5], ['clear', 4]], grow: ['soak'], v: l => ({ soak: 20 + 12 * l, sec: 30 }) },
  clear: { hero: 'gale', tree: 'Wind', at: [9, 1], needs: ['step', 'coat'], passive: true, syn: [['tail', 3], ['devil', 3]], grow: ['calm'], v: l => ({ cast: 3 * l, calm: 2 * l }) },
  kite: { hero: 'gale', tree: 'Wind', at: [12, 1], needs: ['clear'], aim: 'self', cost: 12, cd: 14, range: 6.5, el: 'storm', syn: [['seeds', 4]], pulse: .8, v: l => ({ hit: [4 + 2 * l, 8 + 3.2 * l], sec: 14 }) },
};
export const COST = .03; // each level after the first makes a skill this much dearer
export const RESPEC = { free: true }; // off: the first one is free, then each costs a shard or a level
export const TIERS = [1, 3, 6, 9, 12];
// What stays on somebody after a hit. Named by the damage that causes it. part: of the hit, dealt again over `secs`. Resistance shortens every one of them.
// fire burns fast, jumps to a neighbour, and goes out in rain or with a dodge roll. blight piles up, and halves all healing until a life flask clears it. cold slows, and a soaked enemy freezes solid.
export const STATES = {
  fire: { secs: 3, part: .5, chance: .3, reach: 1.7, jump: .5 },
  blight: { secs: 6, part: .18, most: 5, gap: .8, heal: .5 },
  cold: { secs: 3, walk: .75, boss: .9, beat: 4, freeze: .9, again: 8 },
  cripple: { secs: 3 },
  bleed: { secs: 4, most: 9 }, // most: the highest count shown. The damage itself has no limit, a new wound adds the rest of the old one
};
export const WET = { storm: 25, most: 12 }; // percent more storm damage to a soaked enemy, and the most sparks on the ground
// A weapon hit can cripple. walk, slower and windup in percent: how much slower it walks, waits longer between attacks and takes to wind up. `ranks` resist part of that, on top of what a kind resists.
export const CRIPPLE = { walk: 25, slower: 17, windup: 17, ranks: { champion: 20, leader: 40, unique: 40 } };
// Points from quests: the first time each zone leader falls, and the first broken bell.
export const QUEST = { leader: 1, boss: 2 };
// Life, damage and experience multiply the curves above. pack: how many come together. shot: projectile speed in paces a second.
// ai: melee closes in; ranged keeps shooting; slam hits hard up close; pool throws hexes and leaves blight behind.
// strong: every so many attacks it winds up a stronger one, marked on the ground: `x` times the damage, `wait` moments of 20 to get away or roll. at: 'front' strikes before it, 'you' lands where you stand, and `leap` takes it there.
// cripple: percent of that effect it shrugs off.
export const MONSTERS = {
  husk: { weak: 'fire', hp: 1, dmg: 1, spd: 1.7, r: 0.42, ai: 'melee', el: 'phys', xp: 1, pack: [3, 6], art: 'husk', strong: { id: 'husk-smash', every: 4, x: 1.9, r: 1.15, wait: 18, at: 'front' } },
  gnaw: { weak: 'cold', hp: 0.5, dmg: 0.6, spd: 3.6, r: 0.32, ai: 'melee', el: 'phys', xp: 0.7, pack: [5, 8], art: 'gnaw', strong: { id: 'gnaw-pounce', every: 5, x: 2, r: .85, wait: 14, at: 'you', leap: 1 } },
  cinder: { weak: 'cold', hp: 0.75, dmg: 1.05, spd: 2, r: 0.38, ai: 'ranged', el: 'fire', xp: 1.1, pack: [3, 5], shot: 6.5, im: ['fire'], art: 'zealot', strong: { id: 'cinder-fall', every: 4, x: 1.7, r: 1.35, wait: 22, at: 'you' } },
  thorn: { weak: 'fire', hp: 0.7, dmg: 0.95, spd: 2.2, r: 0.38, ai: 'ranged', el: 'phys', xp: 1.1, pack: [3, 5], shot: 12, art: 'archer', strong: { id: 'thorn-rain', every: 4, x: 1.7, r: 1.3, wait: 22, at: 'you' } },
  brute: { weak: 'blight', hp: 2.9, dmg: 2.3, spd: 1.6, r: 0.62, ai: 'slam', el: 'phys', xp: 2.6, pack: [1, 3], art: 'brute', cripple: 40, strong: { id: 'brute-slam', every: 2, x: 1.15, r: 1.5, wait: 20, at: 'front' } },
  witch: { weak: 'fire', hp: 0.9, dmg: 0.9, spd: 1.8, r: 0.38, ai: 'pool', el: 'blight', xp: 1.4, pack: [1, 3], im: ['blight'], art: 'witch', shot: 8, strong: { id: 'witch-pool', every: 2, x: .32, r: 1.2, wait: 16, stay: 60, at: 'you' } },
  wisp: { weak: 'blight', hp: 0.5, dmg: 1.05, spd: 2.8, r: 0.3, ai: 'ranged', el: 'storm', xp: 1.3, pack: [3, 4], shot: 9, half: ['phys'], art: 'wisp', cripple: 100, strong: { id: 'wisp-clap', every: 4, x: 1.7, r: 1.15, wait: 18, at: 'you' } },
  // Recoloured kin that fight differently: the drowned chill whoever they hit, embers burst into fire when they die.
  drowned: { weak: 'storm', hp: 1.35, dmg: 1, spd: 1.35, r: 0.42, ai: 'melee', el: 'cold', xp: 1.3, pack: [3, 5], half: ['cold'], chill: 1.5, art: 'husk', tint: 'drowned', strong: { id: 'drowned-grip', every: 4, x: 1.9, r: 1.2, wait: 22, at: 'front' } },
  ember: { weak: 'cold', hp: 0.45, dmg: 0.6, spd: 3.3, r: 0.32, ai: 'melee', el: 'fire', xp: 0.8, pack: [3, 6], im: ['fire'], bursts: 1.4, art: 'gnaw', tint: 'ember', strong: { id: 'ember-pounce', every: 5, x: 2, r: .9, wait: 14, at: 'you', leap: 1 } },
  toll: { weak: 'storm', hp: 29, dmg: 3.1, spd: 1.9, r: 0.95, ai: 'boss', fight: 'sluice', el: 'phys', xp: 60, art: 'toll', cripple: 75 },
};
// Ordinary attacks do `usual` times a monster's damage, now that every few of them a stronger one comes. Two strong ones never start within `gap` seconds of each other, whoever makes them.
// least: seconds of warning every strong attack gives, also from bosses, traits and the rift. Attack speed never shortens it (rest.js).
export const STRONG = { usual: .85, cuff: .55, gap: 1.2, least: .7 };
// The attacks a rule can name, by kind. `src` is the lesson that practice in dodging it counts towards, where that isn't the monster's own name.
export const TELLS = {
  'husk-claw': { kind: 'husk' }, 'gnaw-bite': { kind: 'gnaw' }, 'cinder-fire': { kind: 'cinder' }, 'thorn-arrow': { kind: 'thorn' }, 'brute-slam': { kind: 'brute' }, 'witch-pool': { kind: 'witch' }, 'wisp-spark': { kind: 'wisp' },
  'drowned-claw': { kind: 'drowned' }, 'ember-bite': { kind: 'ember' }, 'ember-burst': { kind: 'ember', src: 'Emberling burst' },
  'toll-slam': { kind: 'toll', src: 'Gate slam' }, 'toll-coffin': { kind: 'toll', src: 'Drifting coffin' }, 'toll-burst': { kind: 'toll', src: 'Burst drain' },
  'husk-smash': { kind: 'husk', src: 'Grave smash' }, 'gnaw-pounce': { kind: 'gnaw', src: 'Gnawer pounce' }, 'cinder-fall': { kind: 'cinder', src: 'Falling cinder' }, 'thorn-rain': { kind: 'thorn', src: 'Arrow rain' }, 'wisp-clap': { kind: 'wisp', src: 'Thunderclap' },
  'drowned-grip': { kind: 'drowned', src: 'Drowning blow' }, 'ember-pounce': { kind: 'ember', src: 'Burning pounce' }, 'brute-cuff': { kind: 'brute' }, 'witch-hex': { kind: 'witch' },
};
export const LEADERS = [
  { id: 'maud-kindle', kind: 'husk', with: 'husk', n: [4, 6], aura: 'might' },
  { id: 'the-ninth-hanged-man', kind: 'thorn', with: 'gnaw', n: [4, 6], aura: 'haste' },
  { id: 'sister-brine', kind: 'witch', with: 'drowned', n: [4, 5], aura: 'mend' },
  { id: 'orrick-the-bonemason', kind: 'brute', with: 'husk', n: [3, 5], aura: 'chill' },
  { id: 'abbot-sear', kind: 'cinder', with: 'cinder', n: [2, 4], aura: 'burn' },
];
// The demo has three zones and the boss. Zones marked later are finished but left out of it; content.js skips them.
// lvl: big steps at first, because heroes grow fast early (QUICK). Measure again with tools/climb.mjs after changes to experience or the number of enemies.
export const ZONES = [
  { lvl: 1, theme: 'heath', mons: ['husk', 'gnaw', 'husk', 'ember'], packs: 14, lead: 'maud-kindle' },
  { lvl: 5, theme: 'wood', mons: ['gnaw', 'thorn', 'husk', 'thorn', 'brute'], packs: 15, lead: 'the-ninth-hanged-man' },
  { lvl: 9, theme: 'crypt', mons: ['drowned', 'witch', 'gnaw', 'drowned', 'wisp'], packs: 16, lead: 'sister-brine' },
  { lvl: 8, theme: 'bone', mons: ['husk', 'brute', 'thorn'], packs: 14, lead: 'orrick-the-bonemason', later: true },
  { lvl: 11, theme: 'cloister', mons: ['cinder', 'brute', 'wisp'], packs: 14, lead: 'abbot-sear', later: true },
  { lvl: 12, theme: 'tower', mons: ['toll'], boss: true, packs: 1 },
];
// Which zones touch, always the same. A third name closes the way until that zone has been visited: a gate that opens from the far side.
export const LINKS = [['town', 'heath'], ['heath', 'wood'], ['wood', 'crypt'], ['crypt', 'heath', 'crypt'], ['crypt', 'tower']];
// How far a hero reveals the map, and how close to a gate counts as walking through it.
// What walking does to the hero: `avoid` percent of plain projectiles (arrows, not spells) miss, but blows meet `armour` percent less defence.
export const MOVING = { avoid: 20, armour: 25 };
// Packs that haven't noticed anyone stroll around their spot together, now and then into somebody's fight.
// far: paces from their spot. rest: seconds between walks, from and to. speed: part of their usual one. door: paces they keep from the entrance.
// Which art the game shows: 'pixel' or 'ink'. ?art=ink or ?art=pixel in the address changes it for one browser.
export const LOOK = 'ink';
export const ROAM = { far: 7, rest: [2, 8], speed: .4, door: 11 };
export const WALK = { sight: 9, gate: .95, off: 2.2, leave: 25 };
// The only scenery each zone may show. The art is checked against this list when it is packed, and the tests check finished maps.
export const SCENERY = {
  heath: ['tomb', 'banner', 'bones', 'brazier', 'bush', 'heap', 'log', 'rubble', 'stone', 'stump', 'tree', 'wheel'],
  wood: ['bones', 'boulder', 'cage', 'deadlog', 'fern', 'gravepost', 'hangtree', 'logs', 'oakstump', 'pine'],
  crypt: ['basin', 'blocks', 'candles', 'coffin', 'mourner', 'pillar', 'sarcophagus', 'skulls', 'urn'],
  tower: ['gear', 'rope', 'tripod'],
};
// Weapon: [level, min, max, attacks a second, type, percent spell damage]. Shield: [level, defence, block chance]. Armour: [level, defence].
// Saved items point at a row by its place, so add new rows at the end.
export const BASES = {
  weapon: [
    [1, 3, 6, 1.485, 'axe'], [1, 4, 8, 1.32, 'axe'], [4, 6, 11, 1.32, 'axe'], [5, 7, 14, 1.265, 'axe'], [8, 9, 17, 1.32, 'axe'], [8, 10, 18, 1.32, 'axe'], [12, 13, 24, 1.32, 'axe'], [13, 13, 26, 1.32, 'axe'],
    [4, 5, 12, 1.32, 'axe'], [9, 10, 20, 1.32, 'axe'], [13, 16, 25, 1.32, 'axe'], [16, 17, 31, 1.298, 'axe'], [15, 14, 30, 1.32, 'axe'], [4, 6, 12, 1.32, 'axe'], [18, 21, 31, 1.32, 'axe'], [18, 18, 35, 1.32, 'axe'], [21, 23, 40, 1.298, 'axe'], [21, 19, 39, 1.32, 'axe'],
    [1, 2, 5, 1.2, 'staff', 14], [1, 2, 4, 1.4, 'wand', 6], [5, 4, 9, 1.15, 'staff', 24], [6, 3, 7, 1.4, 'wand', 12], [10, 7, 15, 1.15, 'staff', 36], [11, 6, 11, 1.4, 'wand', 19], [16, 11, 23, 1.15, 'staff', 50], [17, 9, 17, 1.4, 'wand', 27],
  ],
  offhand: [[1, 6, 10], [6, 14, 14], [12, 26, 18], [18, 40, 22]],
  helm: [[1, 4], [5, 9], [11, 16], [11, 16]],
  body: [[1, 10], [5, 22], [11, 40], [11, 40]],
  hands: [[1, 3], [5, 6], [11, 11], [11, 11]],
  belt: [[1, 2], [5, 5], [11, 9], [17, 15]],
  feet: [[1, 3], [5, 6], [11, 11], [11, 11]],
  ring: [[1, 0]],
  amulet: [[1, 0]],
  charm: [[1, 0]],
};
// Swords came later. content.js puts them, with their better makes, behind everything above, so saved items keep their rows.
export const SWORDS = [
  [2, 3, 6, 1.65, 'thrust'], [7, 6, 11, 1.65, 'thrust'], [13, 10, 17, 1.65, 'thrust'], [19, 14, 24, 1.65, 'thrust'],
  [3, 7, 15, .95, 'great'], [8, 14, 27, .95, 'great'], [14, 21, 43, .95, 'great'], [20, 30, 59, .95, 'great'],
];
// Every base comes back in three better makes, `up` levels higher. Their damage and armour grow with the level they ask for, and `block` is added for each make.
// They follow the rows above in every list, and saves point at rows, so a new row above would shift them: add new ones behind the makes, in content.js.
// `last` is one more make on top. Its rows stand behind all others, because items are saved with the number of their row.
// Offhand items besides shields: [level, defence]. lamp: its spell power as a share of a staff's. wel: percent less elemental damage a reliquary gives, by the level of its base.
export const HELD = { rows: { lamp: [[1, 0], [6, 0], [12, 0], [18, 0]], relic: [[1, 2], [6, 5], [12, 9], [18, 13]] }, lamp: .1, wel: l => Math.round(4.7 + .053 * Math.min(100, l)) };
// The shield for casters asks for Focus. It has the levels and the block of one plain shield, by its row, and `armor` times its armor.
export const VESPER = { like: 1, armor: .85 };
export const MAKES = { up: 20, count: 3, last: 4, weapon: l => 3 + 1.45 * l, armour: l => 9 + 3 * l, block: 3 };
// Past its last tier every modifier has five higher ones, from these levels. The numbers say how far each one goes compared with the last tier:
// what has to keep up with the monsters' life and damage grows a lot, what is capped or strong by itself grows a little. `step` ones gain whole points.
export const HIGHER = { at: [24, 42, 62, 82, 100], recent: 4, much: [1.5, 2.1, 2.9, 3.8, 4.7], most: [2, 3.5, 5.5, 8, 10.5], some: [1.2, 1.4, 1.6, 1.75, 1.9], step: [0, 1, 2, 2, 3],
  never: ['holes', 'dodge', 'cripple'], kinds: { much: ['dmgp', 'hit', 'defp', 'life', 'spirit', 'might', 'agility', 'vigour', 'focus', 'spellp', 'cut', 'gold'], most: ['fire', 'cold', 'storm', 'thorns'], step: ['skills', 'regen', 'spkill'] } };
// Uniques roll these in the better makes as well. Everything else on them is special and stays as it is.
export const GROWS = ['dmgp', 'hit', 'defp', 'life', 'spirit', 'might', 'agility', 'vigour', 'focus', 'spellp', 'cut', 'fire', 'cold', 'storm', 'thorns', 'pcold', 'pstorm', 'rall', 'rfire', 'rcold', 'rstorm', 'rblight', 'crit', 'aceDmg', 'pfire', 'pblight'];
// 'weapon' means weapons that strike, 'spell' means staves and wands.
// [stat, slots, prefix or suffix, tiers as [item level, min, max]]. Names sit in the same order in names.js.
export const AFFIXES = [
  ['dmgp', ['weapon'], 'p', [[1, 10, 25], [5, 26, 50], [10, 51, 85], [16, 86, 130]]],
  ['fire', ['weapon', 'ring'], 'p', [[1, 1, 3], [5, 3, 7], [10, 7, 13], [16, 14, 24]]],
  ['cold', ['weapon', 'ring'], 'p', [[1, 1, 3], [5, 3, 6], [10, 6, 11], [16, 12, 20]]],
  ['storm', ['weapon', 'amulet'], 'p', [[1, 1, 4], [5, 4, 8], [10, 8, 15], [16, 16, 28]]],
  ['hit', ['weapon', 'hands', 'ring', 'amulet'], 'p', [[1, 10, 25], [5, 26, 55], [10, 56, 100], [16, 101, 160]]],
  ['skills', ['weapon', 'spell', 'amulet', 'helm'], 'p', [[9, 1, 1], [18, 2, 2]]],
  ['defp', ARMOUR, 'p', [[1, 10, 25], [5, 26, 50], [10, 51, 80], [16, 81, 120]]],
  ['rall', ['amulet', 'body'], 'p', [[4, 4, 8], [10, 9, 15], [17, 16, 22]]],
  ['spirit', ['spell', 'ring', 'amulet', 'helm', 'belt'], 'p', [[1, 4, 9], [7, 10, 20]]],
  ['find', ['ring', 'amulet', 'feet', 'helm'], 'p', [[2, 6, 14], [8, 15, 28], [16, 29, 40]]],
  ['ias', ['weapon', 'hands'], 's', [[2, 6, 10], [8, 11, 20]]],
  ['leech', ['weapon', 'ring'], 's', [[3, 2, 3], [9, 4, 6]]],
  ['crit', ['weapon', 'spell', 'hands', 'amulet'], 's', [[2, 2, 4], [8, 5, 8]]],
  ['life', [...ARMOUR, 'ring', 'amulet'], 's', [[1, 4, 10], [5, 11, 22], [10, 23, 38], [16, 39, 60]]],
  ['rfire', [...ARMOUR, 'ring', 'amulet'], 's', [[1, 6, 14], [8, 15, 28], [16, 29, 40]]],
  ['rcold', [...ARMOUR, 'ring', 'amulet'], 's', [[1, 6, 14], [8, 15, 28], [16, 29, 40]]],
  ['rstorm', [...ARMOUR, 'ring', 'amulet'], 's', [[1, 6, 14], [8, 15, 28], [16, 29, 40]]],
  ['rblight', [...ARMOUR, 'ring', 'amulet'], 's', [[1, 6, 14], [8, 15, 28], [16, 29, 40]]],
  ['move', ['feet'], 's', [[1, 8, 12], [7, 13, 22]]],
  ['move', ['charm'], 's', [[1, 2, 4], [7, 5, 7]]],
  ['life', ['charm'], 's', [[1, 3, 8], [7, 9, 18]]],
  ['rall', ['charm'], 'p', [[2, 2, 4], [9, 5, 7]]],
  ['find', ['charm'], 'p', [[1, 3, 6], [8, 7, 12]]],
  ['dmgp', ['charm'], 'p', [[1, 3, 6], [8, 7, 12]]],
  ['might', ['weapon', 'hands', 'belt', 'ring', 'amulet'], 's', [[1, 2, 5], [7, 6, 12]]],
  ['agility', ['hands', 'feet', 'ring', 'amulet'], 's', [[1, 2, 5], [7, 6, 12]]],
  ['vigour', ['body', 'belt', 'helm'], 's', [[1, 2, 5], [7, 6, 12]]],
  ['regen', ['belt', 'ring', 'body'], 's', [[3, 1, 1], [9, 2, 3]]],
  ['block', ['offhand'], 's', [[1, 3, 6], [9, 7, 12]]],
  ['cut', ['offhand', 'body', 'helm'], 'p', [[4, 1, 3], [11, 4, 8], [17, 9, 14]]],
  ['thorns', ['offhand', 'body', 'belt'], 's', [[2, 3, 8], [9, 9, 22], [16, 23, 45]]],
  ['defp', ['offhand'], 'p', [[1, 10, 25], [8, 26, 60]]],
  ['life', ['offhand'], 's', [[1, 5, 12], [9, 13, 30]]],
  ['rall', ['offhand'], 'p', [[5, 5, 9], [12, 10, 18]]],
  ['stunp', ['weapon', 'hands'], 's', [[6, 3, 5], [13, 6, 10]]],
  ['big', ['weapon', 'spell', 'amulet', 'charm'], 'p', [[5, 8, 18], [13, 19, 35]]],
  ['spkill', ['spell', 'ring', 'helm', 'hands'], 's', [[4, 1, 1], [12, 2, 3]]],
  ['learn', ['amulet', 'helm', 'charm'], 's', [[3, 2, 4], [12, 5, 8]]],
  ['gold', ['belt', 'feet', 'ring', 'amulet'], 's', [[1, 10, 25], [6, 26, 60]]],
  ['spellp', ['spell'], 'p', [[1, 8, 18], [5, 19, 34], [10, 35, 56], [16, 57, 85]]],
  ['cast', ['spell', 'hands', 'ring', 'amulet'], 's', [[2, 5, 8], [9, 9, 16]]],
  ['pstorm', ['spell', 'amulet', 'helm'], 'p', [[3, 5, 10], [10, 11, 20], [17, 21, 32]]],
  ['pcold', ['spell', 'amulet', 'helm'], 'p', [[3, 5, 10], [10, 11, 20], [17, 21, 32]]],
  ['focus', ['spell', 'helm', 'belt', 'ring', 'amulet'], 's', [[1, 2, 5], [7, 6, 12]]],
  ['spregen', ['spell', 'belt', 'amulet', 'body'], 's', [[2, 8, 16], [10, 17, 32]]],
  ['critd', ['weapon', 'spell', 'ring', 'hands'], 'p', [[2, 8, 15], [8, 16, 28], [15, 29, 45]]],
  ['aceDmg', ['weapon', 'spell', 'hands', 'ring'], 's', [[3, 10, 18], [10, 19, 32]]],
  ['aceLife', ['feet', 'belt', 'body'], 's', [[3, 3, 5], [10, 6, 9]]],
  ['aceSp', ['spell', 'feet', 'amulet'], 's', [[3, 4, 8], [10, 9, 15]]],
  ['aceCd', ['feet', 'charm'], 's', [[4, 5, 10], [11, 11, 18]]],
  // Two-sided ones: more of something for slower attacks. The last part is the slowing, one range for each tier.
  ['dmgp', ['weapon'], 'p', [[1, 25, 40], [5, 50, 75], [10, 85, 120], [16, 130, 175]], [[5, 8], [6, 10], [8, 12], [10, 14]]],
  ['big', ['weapon'], 'p', [[5, 25, 40], [13, 41, 65]], [[6, 10], [8, 12]]],
  ['stunp', ['weapon'], 's', [[6, 8, 12], [13, 13, 18]], [[5, 8], [6, 10]]],
  ['holes', ['weapon', 'spell', 'body', 'helm', 'offhand'], 's', [[4, 1, 1], [12, 1, 2]]],
  ['dodge', ['feet', 'body', 'offhand', 'charm'], 's', [[3, 1, 2], [12, 2, 4]]],
  ['cripple', ['weapon', 'hands'], 'p', [[3, 3, 5], [12, 6, 10]]],
  ['pblight', ['spell', 'amulet', 'helm'], 'p', [[3, 5, 10], [10, 11, 20], [17, 21, 32]]],
];
// How often each modifier turns up compared with the usual 10, and how often each better tier does compared with the one below it.
export const ODDS = { usual: 10, slowing: .5, tier: .55, rare: { dodge: 6, cripple: 6, pblight: 7, skills: 3, holes: 3, rall: 4, move: 6, leech: 6, find: 7, learn: 6, big: 6, stunp: 6, cast: 7, pstorm: 7, pcold: 7, might: 8, agility: 8, vigour: 8, focus: 8, aceDmg: 6, aceLife: 6, aceSp: 6, aceCd: 6 } };
// What the optimize buttons look for: how much damage and toughness each count.
export const OPTIMIZE = { damage: [1, .15], survival: [.15, 1], balanced: [1, 1] };
// Up to `most` players. Each one after the first adds this share to the monsters' life and damage. Everyone finds their own loot.
// Loot left on the ground: how many finds the scavenger holds, for how many cleared zones, the price against the sell value, and the extra a teammate pays.
export const LOST = { most: 30, zones: 3, price: .4, mate: 1.5 };
// The hit chance of weapons (Oki, 29 Dec 2026), in percent: never below `least`. Hit rating adds up to `gives`, all of it with `full` points for each item level of the weapon, which gives `arm` of them itself. Each level between weapon and enemy changes it by `level`.
export const HIT = { least: 67, gives: 43, full: 16, arm: 4, level: 1,
  // PROVISIONAL (Oki, 29 Dec 2026: "it might be removed later"): heroes of a low level hit more often, by `by` percent at level 1, less with every level and nothing from level `until` on. To remove it, set early to null. The line on the Hero page goes with it.
  early: { by: 15, until: 40 } };
export const earlyHit = lvl => HIT.early ? Math.max(0, HIT.early.by * (HIT.early.until - lvl) / (HIT.early.until - 1)) : 0;
export const COOP = { v: 58, most: 4, life: .7, dmg: .08, offer: 12, better: .01, wait: 6, loot: 20, guard: 2.5,
  pace: { all: [1, 2], slow: 450, fine: 300, strikes: 3, rest: 10, longest: 80 } }; // the speeds a host can choose. A player who answers later than `slow` ms `strikes` times in a row slows the room for `rest` seconds, longer each time
// The stash is shared by all heroes. A merchant's goods change every `every` seconds of play, not with each visit.
export const STASH = { tabs: 4, start: 2, size: 48, copies: 5 }; // copies: how many of one unique the tab for uniques can hold at most
// Gold. Prices are (base + item level) times the number for common, magic, rare and unique. roll: how much the best and the worst roll move that.
// coin: gold from enemies and chests, a start and so much for each of their levels.
// What a hero starts with once "Buy for me" is switched on: gold that always stays, the most for one item, how many purchases are remembered, and the highest number to enter.
export const BUYER = { keep: 500, most: 5000, log: 10, top: 999999, fine: 90, times: [1, 20] }; // fine: the quality of the "excellent" rare that prices are compared with. times: how many of it a growing reserve can hold
export const PRICES = { base: 5, sell: [1.2, 1.8, 6, 13], buy: [6, 18, 80, 400], roll: .3, coin: [2.3, .23] };
// Gambling for one kind of item: its level against the gambling level, the chances in percent and the price by that level. Charms are always magic, so they cost less.
// The gambling level is the lower of the highest item level that fell for the hero and the highest it could wear (gambleLevel in sim.js). Nothing is above it.
// An hour of gold buys about 25 pieces of armor at any level from 50 on. high: high stakes, from the highest level on: `price` times the gold and one gem of level `gem`, a Radiant one, for better chances.
export const GAMBLE = { below: 5, unique: .5, rare: 10, price: l => 80 + 96 * l, exact: 1.5, high: { gem: 4, price: 1.5, unique: 1.25, rare: 25 }, weapon: { of: ['weapon'], price: 1.2 }, armour: { of: ['offhand', 'helm', 'body', 'hands', 'belt', 'feet'], price: 1 }, jewelry: { of: ['ring', 'amulet'], price: 1.5 }, charm: { of: ['charm'], price: .6 } };
// How much more often rare and unique items drop. higher: what perils add. It is half of `most` at `half` perils above the first and never reaches `most`, so perils without end are fine.
// find: magic find counts at `part` of its worth, and less the more there is: at `half` percent, half of that. It can never add more than part x half percent.
export const LUCK = { higher: { most: .5, half: 8 }, find: { rare: { part: .8, half: 200 }, unique: { part: .4, half: 150 } } };
export const SHOP = { every: 600, goods: 10, above: 2, rar: [0, 78, 21, 1] };
// [id, slot, base, item level, stats as [min, max]]
export const UNIQUES = [
  ['tollbreaker', 'weapon', 4, 8, { dmgp: [60, 90], stompR: [40, 40], might: [5, 10] }],
  ['the-millers-regret', 'weapon', 3, 5, { dmgp: [45, 70], arcFull: [1, 1], hit: [30, 50] }],
  ['quickthorn', 'weapon', 2, 4, { dmgp: [30, 50], ias: [20, 30], leech: [3, 5] }],
  ['lantern-of-the-ninth-step', 'amulet', 0, 7, { rall: [10, 18], fire: [4, 8], find: [15, 30], capfire: [3, 5] }],
  ['gallowsmans-hood', 'helm', 1, 5, { crit: [6, 10], life: [15, 30], rcold: [15, 25], capcold: [3, 5] }],
  ['peatwalkers', 'feet', 1, 4, { move: [20, 30], rblight: [25, 40], life: [10, 20], capblight: [3, 5] }],
  ['drowned-saints-plate', 'body', 2, 11, { defp: [60, 90], slamRes: [35, 50], vigour: [8, 14], capphys: [3, 5] }],
  ['leapfrog-straps', 'belt', 1, 5, { lungeCd: [40, 60], agility: [6, 10], life: [12, 24] }],
  ['last-orders', 'hands', 1, 6, { ias: [12, 18], dmgp: [15, 25], kill: [2, 4] }],
  ['ferrymans-due', 'weapon', 9, 9, { dmgp: [50, 75], stunp: [8, 14], spkill: [2, 3] }],
  ['the-shut-door', 'offhand', 1, 7, { block: [10, 16], cut: [4, 7], thorns: [12, 20], capphys: [3, 5] }],
  ['widows-whorl', 'ring', 0, 8, { spinLong: [40, 60], leech: [3, 5], might: [5, 9] }],
  ['the-long-rain', 'weapon', 20, 6, { spellp: [35, 55], pcold: [10, 18], hailLong: [40, 60] }],
  ['kitestring', 'weapon', 21, 8, { cast: [12, 18], pstorm: [12, 20], kites: [1, 1] }],
  ['barometer', 'amulet', 0, 9, { focus: [6, 10], frontCd: [20, 35], rstorm: [15, 25], capstorm: [3, 5] }],
  ['the-near-miss', 'feet', 1, 6, { aceDmg: [30, 45], aceCd: [20, 30], move: [10, 16] }],
  ['the-empty-setting', 'body', 1, 5, { holes: [2, 3], defp: [40, 60], life: [10, 20] }],
  ['beggars-reliquary', 'helm', 2, 11, { holes: [1, 2], find: [12, 22], rall: [8, 14] }],
  ['three-toothed-widow', 'weapon', 3, 7, { holes: [1, 3], dmgp: [35, 55], crit: [3, 6] }],
  ['the-pierced-moon', 'weapon', 20, 8, { holes: [2, 3], spellp: [20, 35], spirit: [12, 20] }],
];

// ---------- gems, runes and rune words ----------
// at: the item level of each socket. most: sockets an item can hold. cost: what each socket costs, gems of every Radiant kind, runes and riftglass. The level of the item changes nothing about it (Oki, 30 Dec 2026).
// gift: how many first sockets the first broken bell pays for on one item. pry: gold for taking a stone out, by hero level. gemMerge, runeMerge: how many make the next one. keep: "Combine all" leaves gems from this level on alone, because sockets cost them.
// drop: chance for each weight of a kill (`weight`), chest and bounty: the chance from a chest, and the share of runes among the stones a bounty pays. sure: so much weight without one always brings the next.
// Gems: gemFrom is the lowest monster that drops each level, null is only made by combining. gemShare: percent of each level, by how many are open. gemTop: with all of them open the best one gets from `lo` to `hi` percent between two monster levels, and the others share the rest.
// Runes fall in groups, like the treasure classes of old. runeFrom: the lowest monster for each group. A roll starts at the highest open group, which keeps its share in `runeKeep` and hands the rest down. runeIn: the odds inside a group.
export const SOCKETS = { at: [30, 60, 100, 150], most: { axe: 3, thrust: 3, great: 4, staff: 4, wand: 2, body: 4, helm: 3, offhand: 3, hands: 2, belt: 2, feet: 2 }, gift: 2, gemMerge: 3, runeMerge: 2, keep: 4,
  cost: [{ gems: 1 }, { gems: 2, rune: 'r3' }, { gems: 3, rune: 'r7', glass: 75 }, { gems: 4, rune: 'r9', glass: 200 }],
  gemFrom: [1, 12, 25, 45, null], gemNeed: [1, 8, 18, 28, 40], gemShare: [[100], [40, 60], [20, 20, 60]], gemTop: { from: 45, to: 150, lo: 40, hi: 66 },
  runeFrom: [1, 10, 25, 45, 70, 100, 140], runeKeep: [1, .55, .35, .2, .09, .035, .01], runeIn: [3, 2],
  drop: { gem: .0018, rune: .0004 }, sure: { gem: 840, rune: 6000 }, weight: { gem: { champion: 3, leader: 8, boss: 25 }, rune: { champion: 3, leader: 8, boss: 8 } }, chest: { gem: .022, rune: .005 }, bounty: .1, pry: l => 40 + 20 * l };
// Each kind does related things in a weapon, in armour and in a shield, for its five levels.
export const GEMS = {
  garnet: { col: '#d8433b', weapon: { fire: [3, 8, 16, 30, 50] }, armour: { rfire: [6, 10, 15, 20, 25] }, shield: { thorns: [4, 10, 22, 45, 80] } },
  rimestone: { col: '#8fd4ee', weapon: { cold: [2, 6, 12, 22, 36], pcold: [4, 8, 12, 18, 24] }, armour: { rcold: [6, 10, 15, 20, 25] }, shield: { cut: [1, 3, 6, 12, 20] } },
  stormglass: { col: '#5d8cff', weapon: { storm: [4, 10, 20, 36, 60], pstorm: [4, 8, 12, 18, 24] }, armour: { rstorm: [6, 10, 15, 20, 25] }, shield: { spregen: [6, 12, 18, 26, 34] } },
  bloodjasper: { col: '#a8323c', weapon: { leech: [1, 2, 3, 4, 5] }, armour: { life: [6, 14, 26, 45, 75] }, shield: { regen: [1, 2, 3, 5, 5], lifep: [0, 0, 0, 0, 6] } },
  moonpearl: { col: '#d9cdf2', weapon: { spellp: [6, 12, 20, 30, 40] }, armour: { spirit: [4, 9, 15, 24, 36] }, shield: { focus: [2, 4, 7, 11, 16] } },
  catseye: { col: '#d6b13c', weapon: { crit: [2, 3, 5, 7, 9] }, armour: { find: [4, 7, 11, 16, 22] }, shield: { block: [1, 2, 3, 4, 5] } },
};
// up: the gems it also takes to combine two of them into the next rune.
export const RUNES = [
  { id: 'r1', need: 1, weapon: { gold: 20 }, armour: { find: 8 }, shield: { learn: 4 } },
  { id: 'r2', need: 1, weapon: { kindle: 8 }, armour: { rfire: 14 }, shield: { backfire: 25 } },
  { id: 'r3', need: 3, weapon: { gash: 10 }, armour: { thorns: 8 }, shield: { backgash: 30 } },
  { id: 'r4', need: 5, weapon: { chillp: 14 }, armour: { rcold: 14 }, shield: { backchill: 40 } },
  { id: 'r5', need: 8, weapon: { stunp: 5 }, armour: { cut: 5 }, shield: { block: 6 } },
  { id: 'r6', need: 11, weapon: { leech: 4 }, armour: { lifep: 6 }, shield: { kill: 5 } },
  { id: 'r7', need: 14, weapon: { ias: 12, cast: 12 }, armour: { move: 6 }, shield: { rollCd: 15 }, up: { garnet3: 1 } },
  { id: 'r8', need: 17, weapon: { cull: 25 }, armour: { elite: 8 }, shield: { spkill: 3 }, up: { rimestone3: 1 } },
  { id: 'r9', need: 20, weapon: { dmgp: 40, spellp: 28 }, armour: { dmgp: 10, spellp: 10 }, shield: { big: 18 }, up: { stormglass3: 1 } },
  { id: 'r10', need: 24, weapon: { skills: 1 }, armour: { rall: 12 }, shield: { rall: 10, cap: 5 }, up: { bloodjasper4: 1 } },
  { id: 'r11', need: 40, weapon: { critd: 40 }, armour: { elite: 10 }, shield: { slamRes: 15 }, up: { moonpearl4: 2 } },
  { id: 'r12', need: 50, weapon: { big: 30 }, armour: { ward: 4 }, shield: { ward: 6 }, up: { catseye5: 1 } },
  { id: 'r13', need: 60, weapon: { skills: 1, big: 15 }, armour: { lifep: 12 }, shield: { lifep: 12 }, up: { garnet5: 2 } },
  { id: 'r14', need: 70, weapon: { skills: 2 }, armour: { skills: 1 }, shield: { skills: 1 } },
];
// runes in the order they go in. on: slots, or weapon, armour and shield. st: what the word added before 31 Dec 2026, only to know how well an old one rolled. WORD_ROLLS below has what it adds now.
export const WORDS = [
  { id: 'due', runes: ['r3', 'r1'], on: ['helm', 'hands', 'belt', 'feet'], st: { find: [15, 25], gold: [40, 70], life: [8, 16] } },
  { id: 'vow', runes: ['r2', 'r4', 'r3'], on: ['axe', 'thrust', 'great'], st: { dmgp: [45, 70], kindle: [8, 12], gash: [8, 12] } },
  { id: 'choir', runes: ['r4', 'r2'], on: ['staff', 'wand'], st: { spellp: [30, 45], cast: [8, 14], spirit: [12, 24] } },
  { id: 'oath', runes: ['r3', 'r5', 'r4'], on: ['body'], st: { defp: [50, 80], life: [25, 45], rall: [8, 14] } },
  { id: 'wake', runes: ['r4', 'r6', 'r3'], on: ['shield'], st: { block: [6, 10], backchill: [20, 30], cut: [6, 12], life: [20, 35] } },
  { id: 'deep', runes: ['r6', 'r5', 'r7'], on: ['axe', 'thrust', 'great'], st: { dmgp: [90, 130], leech: [3, 5], might: [8, 14] } },
  { id: 'watch', runes: ['r8', 'r6', 'r7', 'r9'], on: ['body'], st: { move: [8, 12], lifep: [8, 12], aceCd: [15, 25], defp: [80, 120] } },
  { id: 'gale', runes: ['r8', 'r10', 'r11'], on: ['staff'], st: { spellp: [80, 115], pstorm: [15, 25], pcold: [15, 25], spregen: [25, 40] } },
  { id: 'light', runes: ['r11', 'r9', 'r10', 'r13'], on: ['great'], st: { dmgp: [160, 220], ias: [12, 20], cull: [15, 25] } },
  { id: 'crown', runes: ['r14', 'r12', 'r10'], on: ['helm'], st: { skills: [1, 2], rall: [12, 20], crit: [5, 9] } },
];
// What each word adds (Oki, 30 Dec 2026: a word is always relevant for its item level). roll: modifiers in the newest tier an item of this level could roll, from the least to the most of that tier. keep: numbers that are the same at every level.
export const WORD_ROLLS = {
  due: { roll: ['find', 'life', 'owna'], keep: { gold: [40, 70] } },
  vow: { roll: ['ownd', 'fire', 'critd'], keep: { kindle: [8, 12], gash: [8, 12] } },
  choir: { roll: ['spow', 'cast', 'ncold', 'spirit'] },
  oath: { roll: ['owna', 'life', 'rall', 'vigour'] },
  wake: { roll: ['block', 'cut', 'life', 'owna'], keep: { backchill: [20, 30] } },
  deep: { roll: ['ownd', 'leech', 'might', 'ias'] },
  grudges: { roll: ['ownd', 'leech', 'might', 'ias'] },
  quarry: { roll: ['ownd', 'agility', 'ias'], keep: { pierce: [20, 30] } },
  watch: { roll: ['owna', 'life', 'vigour', 'cut'], keep: { move: [8, 12], lifep: [8, 12], aceCd: [15, 25] } },
  five: { roll: ['ownd', 'ias', 'agility', 'critd', 'nphys'] },
  gale: { roll: ['spow', 'cast', 'tcold', 'tstorm', 'ncold', 'nstorm', 'spregen'] },
  thunder: { roll: ['spow', 'cast', 'focus', 'ncold', 'nstorm', 'crit'] },
  light: { roll: ['ownd', 'ias', 'might', 'critd', 'nphys'], keep: { cull: [15, 25] } },
  crown: { roll: ['skills', 'rall', 'life', 'owna', 'vigour'], keep: { crit: [5, 9] } },
};

// ---------- special effects ----------
// What only uniques and rune words can do. Each row belongs to one item (`from`), and `v` is the least and the most of the one number that rolls.
// on: what sets it off, any of these: crit, kill, ace (a perfect dodge), roll (any dodge roll), leap (Lunging Strike or Slipstream), evade (a blow that misses by dodge chance), block, hurt, low (hurt, and left below `below` percent life),
//   cast (a skill, not the plain attack), flask, still (standing for `wait` seconds), or putting a status on an enemy: fire, blight, cold, bleed, cripple, wet.
// chance in percent, every: only each so-many-th time, cool: seconds from one start to the next. sec: how long it lasts, most: how often it adds up when it starts again.
// What it does with v: give adds it to these stats (`more` is percent more damage of all kinds, `less` percent less taken, `renew` percent of life back a second), scale makes a stat count v in tenths,
//   shield soaks up v percent of life, heal and spirit give back percent, haste takes v tenths of a second off every wait for a skill,
//   blast hits everyone within r for v percent of a common enemy's life at the hero's level, with el its element. It can also `put` a status or stun for so many seconds. weak: enemies within r deal v percent less.
// Anything that happens at once needs a cooldown, so effects that set each other off always come to an end.
export const EFFECTS = {
  'second-bell': { from: 'tollbreaker', on: ['crit'], v: [14, 22], cool: 5, blast: { r: 2.2, el: 'storm', stun: .6 } },
  threshing: { from: 'the-millers-regret', on: ['kill'], v: [3, 5], sec: 6, most: 4, give: ['ias'] },
  'many-cuts': { from: 'quickthorn', on: ['crit'], v: [20, 30], sec: 2, cool: 5, give: ['ias'] },
  'ninth-step': { from: 'lantern-of-the-ninth-step', on: ['low'], below: 50, v: [32, 44], sec: 6, cool: 15, give: ['less'] },
  'short-drop': { from: 'gallowsmans-hood', on: ['kill'], v: [14, 22], sec: 4, cool: 7, give: ['crit'] },
  marshgift: { from: 'peatwalkers', on: ['hurt'], v: [40, 64], cool: 6, blast: { r: 2.5, el: 'blight', put: 1 } },
  'own-weight': { from: 'drowned-saints-plate', on: ['still'], wait: 1, v: [16, 24], sec: 1, give: ['less'] },
  leapfrog: { from: 'leapfrog-straps', on: ['roll', 'leap'], v: [16, 24], sec: 4, cool: 6, give: ['more'] },
  'one-more-round': { from: 'last-orders', on: ['flask'], v: [18, 28], sec: 8, cool: 10, give: ['ias', 'cast'] },
  'both-hands': { from: 'ferrymans-due', on: ['cripple'], v: [12, 20], sec: 4, cool: 7, give: ['more'] },
  'nobody-pushed': { from: 'the-shut-door', on: ['block'], v: [6, 10], sec: 5, cool: 8, shield: 1 },
  'third-turn': { from: 'widows-whorl', on: ['cast'], every: 3, v: [14, 22], sec: 3, cool: 5, give: ['ias', 'cast'] },
  tuesday: { from: 'the-long-rain', on: ['wet'], v: [16, 26], cool: 4, blast: { r: 2.4, el: 'cold' } },
  'slack-line': { from: 'kitestring', on: ['kill'], v: [18, 28], sec: 3, cool: 6, give: ['cast', 'move'] },
  'falling-glass': { from: 'barometer', on: ['crit'], v: [40, 60], sec: 4, cool: 7, give: ['pstorm'] },
  'stray-arrow': { from: 'the-near-miss', on: ['evade', 'ace'], v: [20, 30], sec: 5, cool: 6, give: ['ias', 'cast'] },
  'empty-seat': { from: 'the-empty-setting', on: ['hurt'], v: [16, 24], sec: 4, most: 5, give: ['defp'] },
  alms: { from: 'beggars-reliquary', on: ['flask'], v: [3, 5], sec: 6, cool: 10, give: ['renew'] },
  'three-gaps': { from: 'three-toothed-widow', on: ['crit'], v: [14, 22], cool: 5, blast: { r: 1.6, el: 'phys', bleed: 1 } },
  'through-the-moon': { from: 'the-pierced-moon', on: ['still'], wait: 1, v: [14, 22], sec: 1, give: ['more'] },
  'grave-share': { from: 'due', on: ['kill'], chance: 30, v: [3, 5], cool: 3, heal: 1, spirit: 1 },
  'ash-promise': { from: 'vow', on: ['fire'], v: [14, 22], sec: 4, cool: 7, give: ['more'] },
  'fourth-voice': { from: 'choir', on: ['cast'], every: 4, v: [12, 20], cool: 3, blast: { r: 2, el: 'cold', put: 1 } },
  'sworn-ground': { from: 'oath', on: ['low'], below: 60, v: [18, 26], sec: 6, cool: 14, shield: 1 },
  'cold-company': { from: 'wake', on: ['block'], v: [22, 34], cool: 5, blast: { r: 2.6, el: 'cold', put: 1 } },
  'to-the-marrow': { from: 'deep', on: ['kill'], v: [4, 6], sec: 4, cool: 6, give: ['leech'] },
  'second-watch': { from: 'watch', on: ['roll', 'evade'], v: [22, 32], sec: 5, cool: 6, give: ['less'] },
  'wind-turns': { from: 'gale', on: ['crit'], v: [10, 16], cool: 4, haste: 1 },
  'last-of-the-light': { from: 'light', on: ['low', 'flask'], below: 75, v: [18, 26], sec: 8, cool: 14, give: ['more'] },
  'dark-noon': { from: 'crown', on: ['crit'], v: [18, 26], sec: 4, cool: 7, weak: { r: 4 } },
};
// How often things happen in an ordinary fight, to weigh an effect without playing it out. Seconds between two of them, where the hero's own numbers don't say.
// swings: enemies hit by one attack. crowd: enemies caught by a blast, near a fighter and where a caster aims. blows: attacks on the hero a second that can be blocked or dodged. still: the share of a fight spent standing.
// soak: seconds between two soakings, for who has such spells. clutch: how much more protection counts when it comes in need. slow: the part of a slow blast that an enemy lives to feel.
export const PULSE = { swings: 1.5, crowd: [1.5, 2.5], blows: .5, still: .33, soak: 1.2, blight: 8, clutch: 2.5, slow: .5, each: { kill: 2.5, ace: 90, roll: 30, leap: 9, hurt: 1.2, low: 45, cast: 1, flask: 20 } };
// The same for a mercenary: seconds between two of its own kills and so on, blows it takes a second, and the share of those a shield can catch.
// does: what can set an effect off, for everyone and for each of them. gives: the stats an effect can add to one, next to the damage of its own element.
export const HIRED = { blows: .7, caught: .7, less: 60, each: { kill: 7, hurt: 1.5, low: 40, flask: 90 }, does: { all: ['crit', 'kill', 'low', 'hurt', 'still', 'flask', 'cast'], hesper: ['block'], ilse: ['blight'], corvin: ['fire'] }, gives: ['ias', 'crit', 'more', 'less', 'renew', 'leech', 'defp', 'move'] };

// The rule each skill gets when it is first learned, in the order they should be read.
export const SUGGESTED = {
  sear: { c: 'sick', st: 'any', a: 'sear', t: 'near', more: [{ j: 'or', c: 'life', n: 45 }] }, rinse: { c: 'sick', st: 'any', a: 'rinse', t: 'near', more: [{ j: 'or', c: 'life', n: 50 }] },
  roar: { c: 'fresh', a: 'roar', t: 'near' }, brand: { c: 'immune', el: 'phys', a: 'brand', t: 'near' }, lunge: { c: 'far', n: 3, a: 'lunge', t: 'near' }, hurl: { c: 'far', n: 3, a: 'hurl', t: 'shooter' },
  stomp: { c: 'crowd', n: 3, a: 'stomp', t: 'near', more: [{ j: 'or', c: 'tough' }] }, spin: { c: 'crowd', n: 3, a: 'spin', t: 'near', more: [{ j: 'or', c: 'tough' }] }, arc: { c: 'crowd', n: 2, a: 'arc', t: 'near' }, dread: { c: 'tough', a: 'dread', t: 'near' }, rust: { c: 'tough', a: 'rust', t: 'near' }, heavy: { c: 'always', a: 'heavy', t: 'near' }, banner: { c: 'crowd', n: 3, a: 'banner', t: 'near' },
  coat: { c: 'fresh', a: 'coat', t: 'near' }, step: { c: 'crowd', n: 2, a: 'step', t: 'near' }, front: { c: 'group', n: 3, a: 'front', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, bolt: { c: 'group', n: 3, a: 'bolt', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, kite: { c: 'fresh', a: 'kite', t: 'near' },
  surge: { c: 'crowd', n: 2, a: 'surge', t: 'near' }, hail: { c: 'group', n: 3, a: 'hail', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, devil: { c: 'group', n: 2, a: 'devil', t: 'packed', more: [{ j: 'and', c: 'immune', el: 'fire', not: true }, { j: 'or', c: 'tough' }, { j: 'and', c: 'immune', el: 'fire', not: true }] }, illwind: { c: 'group', n: 2, a: 'illwind', t: 'packed', more: [{ j: 'or', c: 'immune', el: 'fire' }] }, burst: { c: 'group', n: 2, a: 'burst', t: 'packed' }, seeds: { c: 'group', n: 2, a: 'seeds', t: 'packed', more: [{ j: 'and', c: 'spirit', n: 35 }, { j: 'or', c: 'immune', el: 'cold' }] }, needle: { c: 'always', a: 'needle', t: 'near' },
};

// One mercenary at a time. pull: how strongly enemies are drawn to it compared with the hero. sturdy: percent less damage taken.
// Each light (aura) works while the mercenary is alive and within `near` paces. The second one opens at level `second`.
export const MERCS = {
  // Hesper's shout also clears one ailment from the hero. Every third arrow of Ilse's is poisoned. Corvin's oil sets fire to what it hits.
  hesper: { clears: true, life: l => 50 + 18 * l, dmg: l => 2 + 1 * l, every: 1.1, range: 1.4, speed: 4.1, pull: 2.2, sturdy: 30, taunt: { every: 8, reach: 4, sec: 3 }, auras: ['shelter', 'nettles'], arms: ['axe', 'great', 'thrust'], shield: true },
  ilse: { venom: 3, life: l => 40 + 14 * l, dmg: l => 2 + 1.1 * l, every: 1.2, range: 6.5, speed: 4.4, pull: .7, sturdy: 10, shot: 14, tag: 4, auras: ['keen', 'road'], arms: ['axe', 'thrust'] },
  corvin: { kindles: .5, life: l => 45 + 16 * l, dmg: l => 2 + 1.4 * l, every: 1.6, range: 5, speed: 4, pull: 1, sturdy: 15, blast: 1.6, el: 'fire', auras: ['lamp', 'hearth'], arms: ['staff', 'wand'] },
};
export const LIGHTS = { shelter: 12, nettles: 12, keen: 25, road: 12, lamp: 60, hearth: 1.2 };
export const HIRE = { second: 8, near: 7, tag: 15, slots: ['weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'amulet', 'ring'], change: l => 20 + 12 * l, revive: l => 8 + 6 * l, regen: .012, rest: .08, share: 50 };

// How each zone's map is put together. rooms and path count pieces of 11 by 11 tiles, path being the way from entrance to exit.
// door is how wide the openings are. chests and shrines: the least and most in one visit.
// quiet: no pack this close to the entrance. apart: packs try to stand this far from each other, picking from this many places. elbow: room between members of a pack.
export const MAPS = {
  // Objects that block: at most this many in a map, with this many free cells to the next one and to a wall.
  objects: 9, gap: { object: 3, wall: 2 },
  quiet: 11, apart: 11, tries: 40, elbow: 1.5,
  heath: { rooms: [11, 13], path: [6, 8], loops: [2, 4], door: 7, pieces: ['field', 'field', 'grove', 'hollow', 'yard'], chests: [1, 2], shrines: [1, 2] },
  wood: { rooms: [11, 13], path: [7, 9], loops: [1, 3], door: 5, pieces: ['grove', 'grove', 'hollow', 'field', 'bend'], chests: [1, 3], shrines: [0, 2] },
  crypt: { rooms: [11, 13], path: [7, 10], loops: [0, 1], door: 3, pieces: ['cells', 'burial', 'cross', 'bend', 'aisle'], chests: [1, 3], shrines: [0, 1] },
  bone: { rooms: [12, 14], path: [7, 9], loops: [1, 2], door: 3, pieces: ['burial', 'pillars', 'hall', 'ring', 'cross'], chests: [2, 3], shrines: [0, 2] },
  cloister: { rooms: [11, 13], path: [6, 9], loops: [1, 3], door: 3, pieces: ['chapel', 'pillars', 'hall', 'aisle', 'yard'], chests: [2, 4], shrines: [1, 2] },
};
export const CHEST = { reach: 1.1, gold: 6, flask: .35, detour: 14 };
// Shrines: how long the blessing lasts in seconds, and its size in percent.
export const SHRINES = { bell: { sec: 0, n: 100 }, ember: { sec: 45, n: 30 }, salt: { sec: 45, n: 25 }, magpie: { sec: 60, n: 60 }, post: { sec: 45, n: 25 }, candle: { sec: 60, n: 40 } };
// Named monsters live in some zones only. chance: how often one is there on a visit. loves: the kinds of item it drops more of.
export const NAMED = [
  { id: 'cousin-rook', zone: 'wood', kind: 'thorn', with: 'gnaw', n: [3, 5], aura: 'haste', power: 'slip', loves: ['feet', 'hands'], chance: .3 },
  { id: 'widow-tansy', zone: 'wood', kind: 'witch', with: 'thorn', n: [2, 3], aura: 'mend', power: 'pools', loves: ['amulet', 'ring'], chance: .25 },
  { id: 'marrowjack', zone: 'bone', kind: 'brute', with: 'husk', n: [3, 5], aura: 'might', power: 'split', loves: ['body', 'helm'], chance: .35 },
  { id: 'brother-tinder', zone: 'cloister', kind: 'cinder', with: 'cinder', n: [2, 3], aura: 'burn', power: 'flare', loves: ['weapon', 'belt'], chance: .3 },
  { id: 'the-quiet-one', zone: 'cloister', kind: 'wisp', with: 'wisp', n: [2, 3], aura: 'chill', power: 'slip', loves: ['charm', 'offhand'], chance: .2 },
];
export const NAMED_RANK = { life: 6.5, dmg: 1.3, xp: 9, lvl: 4, set: 2 };
// Leaving zones off the route. usual: the limits a new hero has, 0 is off: least gold an hour, longest average visit in seconds, defeats among the visits that count, visits before a zone is judged,
// and after how many zones a dropped one is tried again (0: never). better: how much better a dropped zone must be to change places with the last one left. fits: the suggested limits, as a part of the middle zone.
export const WATCH = { perils: 12,  usual: { gold: 0, secs: 0, deaths: 0, visits: 3, again: 20 }, span: { gold: [0, 1e6], secs: [0, 720], deaths: [0, 5], visits: [1, 5], again: [0, 100] }, step: { secs: 15, deaths: 1, visits: 1, again: 5 }, gold: [[1000, 50], [5000, 250], [20000, 1000], [Infinity, 5000]], better: 1.1, fits: { gold: .7, secs: 1.5 }, keep: 5 };
// Gambling by itself: the gold it starts at, the most items on one visit, bag places it leaves free, and how many it remembers. GAMBLE.exact is how much dearer one exact slot is than its group.
export const AUTOGAMBLE = { above: 10000, most: 30, free: 5, log: 10 };
