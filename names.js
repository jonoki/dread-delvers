// Every name and line of text the rules and the page show. Numbers are in numbers.js.
export const TITLE = 'Dread Delvers';
export const ELEMENTS = { phys: 'Physical', fire: 'Fire', cold: 'Cold', storm: 'Storm', blight: 'Blight' };
export const ATTRS = {
  might: ['Might', 'Cripples enemies with weapon hits, and strengthens axes and greatswords'],
  agility: ['Agility', 'Dodges attacks, adds armor and strengthens thrusting swords'],
  vigour: ['Vigour', 'More life and recovery, and shorter, weaker statuses'],
  focus: ['Focus', 'More spirit, faster spirit recovery and critical hits with spells'],
};
export const TREES = {
  reaver: { Fury: 'Blades and brute force', Voice: 'Shouts that shape the fight', Grit: 'Staying alive and closing in' },
  gale: { Spark: 'Lightning that lies in wait', Rain: 'Soak them, then break the storm', Wind: 'Room to breathe' },
};
// Rules are read from the top. The first one that applies and can be done right now is done.
// n: [lowest, highest, step, starting value, unit]. el: the rule names a damage type.
export const CONDITIONS = {
  always: { t: 'Always' },
  life: { t: 'My life is below', n: [5, 95, 5, 50, '%'], flat: [10, 2000, 10, 50, ''], op: 'under' },
  dry: { t: 'No flasks left and life below', n: [10, 95, 5, 30, '%'] },
  flasks: { t: 'Flasks left, fewer than', n: [1, 5, 1, 1, ''] },
  vials: { t: 'Spirit flasks left, fewer than', n: [1, 5, 1, 1, ''] },
  modded: { t: 'Target has the modifier', mod: true },
  bag: { t: 'Bag holds at least', n: [5, 40, 5, 35, 'items'] },
  crowd: { t: 'Enemies close to me, at least', n: [1, 12, 1, 3, ''], r: [1, 8, 1, 3], op: 'over' },
  few: { t: 'Enemies close to me, fewer than', n: [2, 12, 1, 6, ''] },
  far: { t: 'Target is further than', n: [1, 9, 1, 3, 'paces'], op: 'over' },
  immune: { t: 'Target is immune to', el: 'phys' },
  ranged: { t: 'Target attacks from range' },
  alone: { t: 'Enemies still awake, at most', n: [1, 12, 1, 1, ''], op: 'under' },
  tough: { t: 'Target is a champion or boss' },
  hurt: { t: 'Target life is below', n: [5, 95, 5, 40, '%'], flat: [10, 5000, 10, 100, ''], op: 'under' },
  quick: { t: 'Target would die within', n: [1, 10, 1, 2, 'seconds'] },
  fresh: { t: 'The effect has worn off' },
  mlife: { t: 'Mercenary life is below', n: [10, 95, 5, 40, '%'] },
  mdown: { t: 'Mercenary has fallen' },
  chest: { t: 'A chest is within', n: [5, 60, 5, 20, 'steps'] },
  shrine: { t: 'A shrine is within', n: [5, 60, 5, 20, 'steps'] },
  spirit: { t: 'My spirit is above', n: [5, 95, 5, 40, '%'], flat: [5, 1000, 5, 20, ''], op: 'over' },
  group: { t: 'Enemies around the target, at least', n: [2, 12, 1, 3, ''] },
  soaked: { t: 'Target is soaked' },
  sick: { t: 'I am', st: 'any' },
  ailing: { t: 'Target is', st: 'any' },
  resist: { t: 'Target resistance', el: 'fire', n: [5, 95, 5, 30, '%'], op: 'over' },
  blow: { t: 'One hit from the target takes', n: [5, 95, 5, 20, '%'], flat: [5, 1000, 5, 20, ''], op: 'over' },
  style: { t: 'Target fights with', st: 'melee' },
  speed: { t: 'Target moves', st: 'faster', n: [1, 9, .5, 3, 'paces a second'] },
  doing: { t: 'Target is trying to', st: 'aim' },
  cornered: { t: 'I am cornered' },
  spared: { t: 'Narrow Escape, the protection from one-hit deaths, is ready' },
  pinned: { t: 'Target is cornered' },
  kind: { t: 'Target is a', el: 'husk' },
  weakto: { t: 'Target is weak to', el: 'fire' },
  tell: { t: 'An enemy is about to', el: 'brute-slam' },
  zone: { t: 'Zone is', el: '0' },
  route: { t: 'Route is', st: 'push' },
  edge: { t: 'Unexplored ground is within', n: [1, 12, 1, 4, 'paces'] },
  exit: { t: 'A way out is within', n: [1, 40, 1, 10, 'paces'] },
};
// What can stay on somebody: the name, what it does to the hero, and how to be rid of it.
export const STATES = {
  fire: ['Aflame', 'Burns fast and jumps to whoever stands close.', 'Dodge or get soaked to put it out.'],
  blight: ['Poisoned', 'Each dose adds damage, and all healing is halved.', 'Drink a life flask to clear it.'],
  cold: ['Chilled', 'Moves and strikes slower. A soaked enemy freezes solid.', 'Fire thaws it.'],
  cripple: ['Crippled', 'Walks a quarter slower, and attacks and winds up a sixth slower.'],
  bleed: ['Bleeding', 'Loses life twice a second. Every new wound adds to it.'],
};
export const TARGETS = { near: 'nearest', weak: 'lowest life', strong: 'highest life', shooter: 'ranged first', packed: 'most surrounded', minion: 'followers first', leader: 'leader first', soon: 'dies soonest', late: 'takes longest to kill' };
// How the rule "avoid hazards" uses the dodge. The usual way, walk or roll, has no entry.
export const ROLL_USE = { walk: ['Walk only', 'Never dodges by itself, so it keeps attacking more. Waves and quick blows hit'], first: ['Dodge first', 'Keeps attacking and dodges at the last moment. Walks while the dodge is not ready'] };
export const ACTIONS = { attack: 'Plain attack', best: 'Highest damage, any skill', best1: 'Highest damage, single target', bestn: 'Highest damage, AoE', chase: 'Run the target down without resting', flee: 'Run away and recover', gather: 'Round up more enemies', back: 'Step back to keep distance', town: 'Open a portal to town', aid: 'Give the mercenary a flask', visit: 'Go to the chest or shrine', roll: 'Dodge', avoid: 'Avoid hazards and area attacks' };
// How each class dodges.
export const DODGES = { roll: ['Roll', 'Rolls out of the way.'], blink: ['Gust Step', 'Vanishes into the wind and lands a little farther away. It takes slightly longer to come back.'] };
// Where a dodge set by a rule goes, seen from the attack or the target.
export const ROLLS = { away: 'away from it', through: 'past it', toward: 'up to it' };
// What a special enemy and its followers can have.
export const MODS = {
  swift: ['Restless', 'Moves much faster.'], burning: ['Kiln-Hot', 'Its hits burn as well.'], stone: ['Slab-Backed', 'Takes less damage. Soak or stun it to crack the shell.'],
  leech: ['Thirsting', 'Heals with every hit and drains your spirit.'], bell: ['Doom-Marked', 'Marks a circle under its target. Step out before it lands.'], frost: ['Rimebound', 'Its hits slow you.'],
  ward: ['Oil-Skinned', 'Fire, cold and storm slide off. Weapons work best.'], grudge: ['Grudging', 'Bursts a moment after it dies. Step away from the body.'],
};
// Offhand items by kind, with the names of their bases. The page of finds and modifiers uses `all`.
export const HELD = { offhand: { name: 'Shield', all: 'Shields' }, lamp: { name: 'Lamp', all: 'Lamps', bases: ['Rushlight', 'Storm Lantern', "Miner's Lamp", 'Lighthouse Glass'] }, relic: { name: 'Reliquary', all: 'Reliquaries', bases: ['Keepsake Box', 'Bone Casket', "Saint's Jaw", 'Drowned Reliquary'] } };
export const VESPER = 'Vesper Shield'; // the shield for casters
export const SLOTS = { weapon: 'Weapon', offhand: 'Offhand', helm: 'Helm', body: 'Armor', hands: 'Gloves', belt: 'Belt', feet: 'Boots', amulet: 'Amulet', ring: 'Ring', ring2: 'Second ring', charm: 'Charm', charm2: 'Second charm', charm3: 'Third charm' };
export const RARE_A = ['Grief', 'Raven', 'Hollow', 'Gallow', 'Marrow', 'Storm', 'Widow', 'Cinder', 'Dusk', 'Thistle', 'Wolf', 'Pale'];
export const RARE_B = { offhand: ['Wall', 'Gate', 'Rampart'], lamp: ['Glow', 'Beacon', 'Wick'], relic: ['Vow', 'Casket', 'Vigil'], weapon: ['Bite', 'Edge', 'Verdict', 'Song'], helm: ['Brow', 'Crown', 'Gaze'], body: ['Shell', 'Mantle', 'Ward'], hands: ['Grasp', 'Clutch', 'Knuckle'], belt: ['Coil', 'Strap', 'Knot'], feet: ['Tread', 'Stride', 'Path'], ring: ['Loop', 'Band', 'Eye'], amulet: ['Charm', 'Token', 'Heart'] };
export const RARITY = ['Common', 'Magic', 'Rare', 'Unique'];
export const HEROES = {
  reaver: { name: 'Reaver', role: 'Front-line fighter. Wades into the crowd and gets stronger with every enemy in reach.', trait: t => `Each enemy in reach, up to ${t.crowd.most}, adds ${t.crowd.dmg}% damage and ${t.crowd.def}% armor. Champions and bosses take ${t.big}% more damage.` },
  gale: { name: 'Galewright', role: 'Weather caster. Weak, busy spells soak and spark the ground until the storm front is ready.', trait: t => `Spells do ${t.calm.dmg}% more damage while no enemy is within ${t.calm.reach} paces.` },
};
export const WEAPONS = { axe: ['Greataxe', '+10% damage. It needs both hands'], thrust: ['Thrusting sword', 'Fast, and reaches far in a narrow line. It needs Agility'], great: ['Two-handed greatsword', '+10% damage and 10% less damage taken. Slow and heavy, with wide swipes that push enemies back a little. It needs Might'], staff: ['Two-handed staff', 'The most spell power'], wand: ['Wand', 'A quarter less spell power than a staff, +8% casting speed, and a hand free for a shield'] };

const hits = v => v.share ? `${v.share}% of your spell power as` : `${Math.round(v.hit[0])} to ${Math.round(v.hit[1])}`; // share: see shareOf in sim.js
// v holds the numbers of the skill at the level shown.
export const SKILLS = {
  heavy: ['Heavy Blow', v => `One crushing hit for ${v.dmg}% damage.`],
  arc: ['Cleaving Arc', v => `Hits everything in front for ${v.dmg}% damage.`],
  hurl: ['Hurled Axe', v => `Throw a spinning axe for ${v.dmg}% damage. It flies straight, so a moving enemy can step aside.`],
  spin: ['Reaping Spin', v => `Spin through the pack for 2 seconds, hitting all around for ${v.dmg}% every third of a second.`],
  roar: ['Rallying Roar', v => `+${v.dmg}% damage and +${v.def}% armor for ${v.sec} seconds.`],
  dread: ['Dread Shout', v => `Nearby enemies deal ${v.weak}% less damage and move ${v.slow}% slower for ${v.sec} seconds.`],
  brand: ['Ember Brand', v => `One hit for ${v.dmg}%, dealt as fire. The answer to enemies that shrug off steel.`],
  stomp: ['Thunder Stomp', v => `${v.dmg}% storm damage around you and a ${v.stun} second stun.`],
  lunge: ['Lunging Strike', v => `Leap to an enemy up to 6 paces away for ${v.dmg}% damage.`],
  rust: ['Rusted Edge', v => `One dirty hit for ${v.dmg}%, dealt as blight. It leaves ${v.stacks} doses of poison.`],
  sear: ['Sear Shut', v => `Burn your wounds closed: clears poison and chill, and heals ${v.heal.toFixed(0)}% of your life, plus ${v.each}% for each burning enemy close by, up to ${v.most}. Enemies near you catch fire.`],
  craft: ['Weapon Craft', v => `Always on: +${v.dmg}% damage and +${v.crit}% critical chance.`],
  hide: ['Iron Hide', v => `Always on: +${v.def}% armor and +${v.res}% to all resistances.`],
  wound: ['Open Wounds', v => `Always on: ${v.chance}% chance for a hit to leave a wound that bleeds for ${v.bleed}% of its damage over ${v.sec} seconds.`],
  banner: ['Ash Banner', v => `Plant a banner for ${v.sec} seconds. Near it you deal ${v.dmg}% more damage and recover ${v.heal.toFixed(1)}% of your life a second.`],
  stand: ['Last Stand', v => `Always on: ${v.less}% less damage taken while below ${v.below}% life.`],
  seeds: ['Spark Seeds', v => `Scatter ${v.n} sparks that stay for ${v.sec} seconds. Sparks close to each other join up, and anything touching a spark or a join takes ${hits(v)} storm damage twice a second.`],
  live: ['Live Wire', v => `Always on: sparks do ${v.dmg}% more damage and last ${v.sec} seconds longer.`],
  burst: ['Short Circuit', v => `Every spark on the ground explodes for ${hits(v)} storm damage around it.`],
  charge: ['Gathering Charge', v => `Always on: each hit with a small spell stores a charge, up to ${v.most}. The next Skybreak or Storm Front uses them all for ${v.each.toFixed(1)}% more damage each.`],
  bolt: ['Skybreak', v => `One great stroke on a spot for ${hits(v)} storm damage.`],
  needle: ['Needle Rain', v => `A fast dart of rain for ${hits(v)} cold damage. It soaks the enemy for ${v.wet} seconds, and soaked enemies take more storm damage.`],
  surge: ['Pressure Wave', v => `Throws everyone close to you ${v.push} paces back for ${hits(v)} cold damage and soaks them.`],
  drench: ['Drenched', v => `Always on: soaked enemies take ${v.dmg}% more storm damage instead of 25%, and stay soaked ${v.sec.toFixed(1)} seconds longer.`],
  hail: ['Hailfield', v => `Hail falls on a spot for ${v.sec} seconds, doing ${hits(v)} cold damage twice a second and slowing.`],
  front: ['Storm Front', v => `A wall of storm rolls away from you, dragging enemies along for ${hits(v)} storm damage twice a second. Soaked enemies take ${v.wet}% more on top.`],
  rinse: ['Clean Rain', v => `A short rain around you. It washes every ailment off you and your companions, heals ${v.heal.toFixed(0)}% of life, and soaks enemies for ${v.wet} seconds.`],
  illwind: ['Ill Wind', v => `A foul gust on a spot for ${hits(v)} blight damage. It poisons, and whatever ails one enemy there passes to all the others.`],
  devil: ['Cinder Devil', v => `A small whirlwind of embers walks to a spot and then after whoever is nearest, for ${v.sec} seconds. It does ${hits(v)} fire damage twice a second to all it touches and sets them aflame. Soaked enemies don't catch fire.`],
  tail: ['Tailwind', v => `Always on: +${v.move}% movement speed and ${v.regen}% faster spirit recovery.`],
  step: ['Slipstream', v => `Ride the wind ${v.far.toFixed(1)} paces, through enemies and blows. Whoever stood near you is soaked.`],
  coat: ['Cloudcoat', v => `A coat of cloud takes the next ${v.soak} damage for you, for up to ${v.sec} seconds. Whoever strikes it is soaked and slowed.`],
  clear: ['Eye of the Storm', v => `Always on: +${v.cast}% casting speed, and spells do ${v.calm}% more damage while nobody is close.`],
  kite: ['Storm Kite', v => `A kite follows you for ${v.sec} seconds and strikes the nearest enemy for ${hits(v)} storm damage.`],
  wind: ['Second Wind', v => `Always on: ${v.kill} life for each kill and flasks heal ${v.flask}% more.`],
};
export const MONSTERS = {
  husk: 'Husk',
  gnaw: 'Gnawer',
  cinder: 'Cinder Zealot',
  thorn: 'Thorn Archer',
  brute: 'Grave Brute',
  witch: 'Mire Witch',
  wisp: 'Chapel Wisp',
  drowned: 'Drowned Husk',
  ember: 'Emberling',
  toll: 'The Sluicekeeper',
};
// Levels of mastery over a kind of enemy or a modifier: a name and what it gives.
export const LEVELS = {
  life: ['Life', 'Shows how much life they have.'], weak: ['Weakness', 'Shows what they are weak and immune to.'], hit: ['Damage', 'Shows how hard one hit is.'], speed: ['Speed', 'Shows how fast they move.'], skills: ['Attacks', 'Shows how they fight.'],
  guard: ['Hardened', 'They deal 10% less damage to you.'], edge: ['Slayer', 'Every hit deals 25% of its damage again, as the type they are weak to. This gets past immunities.'], teach: ['Learned rule', 'Teaches your hero a trick against them. It takes no rule slot and goes before your own rules.'], tells: ['Mastery', 'Their own attacks can set off your rules, such as a dodge.'],
  what: ['Nature', 'Shows what the modifier does.'], much: ['Strength', 'Shows how strong it is.'], rule: ['Marked', 'Rules can look for enemies that have it.'], ease: ['Shrugged off', 'Its effects are 20% weaker.'],
};
// The attacks a rule can name: "The enemy is about to ...".
export const TELLS = {
  'husk-claw': 'claw', 'gnaw-bite': 'bite', 'cinder-fire': 'hit you with fire', 'thorn-arrow': 'hit you with an arrow', 'brute-slam': 'slam the ground', 'witch-pool': 'drop a pool of blight', 'wisp-spark': 'hit you with a spark',
  'drowned-claw': 'claw', 'ember-bite': 'bite', 'ember-burst': 'burst into flames', 'toll-slam': 'slam the ground', 'toll-coffin': 'send coffins down the current', 'toll-burst': 'burst a drain',
  'husk-smash': 'smash down with both fists', 'gnaw-pounce': 'pounce', 'cinder-fall': 'call down fire', 'thorn-rain': 'rain arrows', 'wisp-clap': 'call down lightning', 'drowned-grip': 'strike with a wave of cold', 'ember-pounce': 'pounce in flames', 'brute-cuff': 'strike with a fist', 'witch-hex': 'hit you with a hex',
};
// What each kind can do, shown once enough of them have fallen.
export const HABITS = {
  husk: ['Walks up and claws', 'Winds up a heavy smash'], gnaw: ['Runs in and bites', 'Pounces where you stand', 'Comes in large packs'], cinder: ['Throws fire from a distance', 'Calls down fire where you stand', 'Its hits can set you aflame'], thorn: ['Shoots fast arrows from a distance', 'Rains arrows on where you stand'],
  brute: ['Strikes with its fists', 'Marks the ground, then slams it'], witch: ['Throws hexes from a distance', 'Leaves pools of blight on the ground', 'Its hits can poison you'], wisp: ['Throws sparks from a distance', 'Calls down lightning where you stand', 'Blades and arrows do half damage to it'],
  drowned: ['Walks up and claws', 'Winds up a heavy blow', 'Its hits chill you'], ember: ['Runs in and bites', 'Pounces where you stand', 'Bursts into flames when it dies'], toll: ['His current pushes everybody but him, and turns when he works his wheel', 'Sends coffins down the current. One that hits him stops there and hurts him', 'Slams the ground in front of him', 'Bursts the drains under you', 'Calls four of the drowned at two thirds and at one third of his life'],
};
export const LEADERS = {
  'maud-kindle': 'Maud Kindle',
  'the-ninth-hanged-man': 'The Ninth Hanged Man',
  'sister-brine': 'Sister Brine',
  'orrick-the-bonemason': 'Orrick the Bonemason',
  'abbot-sear': 'Abbot Sear',
};
export const ZONES = [
  ['Cinder Heath', 'Burnt fields where the first husks woke.'],
  ['Gallows Wood', 'Archers wait between the hanging trees, and something is always owed here.'],
  ['Flooded Crypt', 'The water carries blight. Do not stand in it.'],
  ['Ossuary Halls', 'Grave Brutes mark the ground before they strike.'],
  ['Ember Cloister', 'Zealots throw fire. Wisps cannot be cut, so bring another kind of damage.'],
  ['The Great Sluice', 'The Sluicekeeper keeps the crypts under water. Every turn of his wheel wakes the drowned.'],
];
export const BASES = {
  weapon: ['Notched Hatchet', 'Ditch Axe', 'Reaping Axe', 'Felling Axe', 'Gravedigger Axe', 'Hooked Axe', 'Pit Cleaver', 'Rope-Cutter Axe', 'Boar Axe', 'Ferry Axe', 'Salt Axe', 'Headsman Axe', 'Watch Axe', 'Quarry Axe', 'Ossuary Axe', 'Anchor Axe', 'Widowmaker Axe', 'Gate Axe', 'Weathervane', 'Tuning Fork', 'Lightning Rod', 'Glass Reed', 'Mast of the Lost Ship', 'Copper Quill', 'Steeple Spike', 'Thunderhead Fork'],
  helm: ['Sackcloth Hood', 'Kettle Cap', 'Barred Helm', 'Warden Visor'],
  offhand: ['Plank Shield', 'Rider Shield', 'Barred Shield', 'Church Door'],
  body: ['Quilted Coat', 'Ring Hauberk', 'Warden Plate', 'Cast-Bronze Plate'],
  hands: ['Rag Wraps', 'Studded Mitts', 'Splint Gauntlets', 'Warden Gauntlets'],
  belt: ['Rope Sash', 'Hide Girdle', 'Plated Belt', 'Chain Girdle'],
  feet: ['Peat Shoes', 'Riding Boots', 'Iron Greaves', 'Warden Greaves'],
  ring: ['Ring'],
  amulet: ['Amulet'],
  charm: ['Bone Charm'],
};
// What attributes give, by name.
export const GIVES = { cripple: 'Chance to cripple', dodge: 'Dodge chance', defence: 'Armor', life: 'Life', lifep: 'Maximum life', regen: 'Life back a second', ailment: 'Shorter and weaker statuses', spirit: 'Spirit', spellpower: 'Spell damage', spellcrit: 'Spell critical chance', spellcritd: 'Spell critical damage' };
// The kinds of staves, by the damage they strengthen.
export const STAVES = { fire: 'Ashen', cold: 'Rimed', storm: 'Electrified', blight: 'Blighted' };
export const SWORDS = ['Drain Spike', 'Duelling Needle', 'Vestry Estoc', 'Gravewire Rapier', 'Fencepost Blade', 'Barge Greatsword', 'Lychgate Greatsword', 'Mourner\'s Greatsword'];
// What some axes were called when there were blades, mauls and polearms. Saved items still carry the old names.
export const RENAMED = {'Ditch Spade': 'Ditch Axe', 'Reaping Hook': 'Reaping Axe', 'Gravedigger Maul': 'Gravedigger Axe', 'Hooked Falchion': 'Hooked Axe', 'Bell Hammer': 'Rope-Cutter Axe', 'Boar Spear': 'Boar Axe', 'Ferry Hook': 'Ferry Axe', 'Salt Cutlass': 'Salt Axe', 'Watch Halberd': 'Watch Axe', 'Quarry Maul': 'Quarry Axe', 'Grave Saw': 'Ossuary Axe', 'Anchor Maul': 'Anchor Axe', 'Gate Pike': 'Gate Axe',
  // Bells belong to the Bellfounder only. The plate comes before the prefix, which had the same name.
  'Bell-Cutter Axe': 'Rope-Cutter Axe', 'Bell-Bronze Plate': 'Cast-Bronze Plate', 'Bell-Bronze': 'Bronze-Bound', 'Tollbreaker': 'Stormsplitter'};
// The three better makes of every base, and the three higher tiers of every modifier.
export const MAKES = ['Tempered', 'Dread', 'Sovereign', 'Ageless'];
export const HIGHER = ['Elder', 'Fabled', 'Undying', 'Abyssal', 'Eternal'];
// In the same order as the tiers in numbers.js.
export const AFFIXES = [
  ['dmgp', ['Hacking', 'Butchering', 'Pitiless', 'Red-Handed']],
  ['fire', ['Ember', 'Kiln-Fired', 'Pyre-Lit', 'Sunken Sun']],
  ['cold', ['Chill', 'Hoarfrost', 'Winter-Locked', 'Dead of Winter']],
  ['storm', ['Humming', 'Sparking', 'Thunderous', 'Storm-Drowned']],
  ['hit', ['Steady', 'Sharp-Eyed', 'Never-Missing', 'Fated Aim']],
  ['skills', ['Mentor\'s', 'Old Master\'s']],
  ['defp', ['Stout', 'Thick-Walled', 'Unyielding', 'Keep-Built']],
  ['rall', ['Warded', 'Hallowed', 'Twice-Blessed']],
  ['spirit', ['Quiet', 'Deep']],
  ['find', ['Magpie\'s', 'Jackdaw\'s', 'Fated']],
  ['ias', ['of Quick Hands', 'of the Frenzy']],
  ['leech', ['of the Tick', 'of the Red Cup']],
  ['crit', ['of the Needle', 'of Ruin']],
  ['life', ['of the Ox', 'of the Boar', 'of the Bear', 'of the Aurochs']],
  ['rfire', ['of Ash', 'of the Kiln', 'of the Salamander']],
  ['rcold', ['of Wool', 'of the Hearth', 'of the Long Night']],
  ['rstorm', ['of Clay', 'of the Rod', 'of the Deep Root']],
  ['rblight', ['of Herbs', 'of the Physic', 'of the Saltmarsh']],
  ['move', ['of Pace', 'of the Hare']],
  ['move', ['of Pace', 'of the Hare']],
  ['life', ['of the Ox', 'of the Bear']],
  ['rall', ['Warded', 'Hallowed']],
  ['find', ['Magpie\'s', 'Jackdaw\'s', 'Fated']],
  ['dmgp', ['Hacking', 'Butchering']],
  ['might', ['of the Smith', 'of the Ogre']],
  ['agility', ['of the Dancer', 'of the Cat']],
  ['vigour', ['of the Ploughman', 'of the Oak']],
  ['regen', ['of Mending', 'of Renewal']],
  ['block', ['of the Gate', 'of the Drawbridge']],
  ['cut', ['Padded', 'Iron-Bound', 'Bronze-Bound']],
  ['thorns', ['of Nettles', 'of Briars', 'of the Gibbet']],
  ['defp', ['Stout', 'Unyielding']],
  ['life', ['of the Ox', 'of the Bear']],
  ['rall', ['Warded', 'Hallowed']],
  ['stunp', ['of the Knock', 'of the Anvil']],
  ['big', ['Bold', 'Giant-Felling']],
  ['spkill', ['of the Second Verse', 'of the Chorus']],
  ['learn', ['of the Pupil', 'of the Scribe']],
  ['gold', ['of Coin', 'of the Vault']],
  ['spellp', ['Murmuring', 'Chanting', 'Far-Heard', 'World-Bending']],
  ['cast', ['of Haste', 'of the Quick Tongue']],
  ['pstorm', ['Cloudy', 'Thunderhead', 'Tempest-Born']],
  ['pcold', ['Drizzling', 'Sleeting', 'Flood-Born']],
  ['focus', ['of the Reader', 'of the Hermit']],
  ['spregen', ['of the Spring', 'of the Tide']],
  ['critd', ['Grim', 'Merciless', 'Doom-Struck']],
  ['aceDmg', ['of the Riposte', 'of the Last Moment']],
  ['aceLife', ['of the Close Call', 'of the Second Breath']],
  ['aceSp', ['of the Held Breath', 'of the Still Pool']],
  ['aceCd', ['of the Eel', 'of the Swallow']],
  ['dmgp', ['Leaden', 'Ponderous', 'Millstone', 'Landslide']],
  ['big', ['Ox-Felling', 'Giant-Felling']],
  ['stunp', ['of the Anvil', 'of the Quarry']],
  ['holes', ['of the Setting', 'of the Jeweler']],
  ['dodge', ['of the Swallow', 'of the Weasel']],
  ['cripple', ['Hobbling', 'Hamstringing']],
  ['pblight', ['Mouldy', 'Festering', 'Plague-Fed']],
];
export const UNIQUES = {
  tollbreaker: ['Stormsplitter', 'Lightning struck it once. It has been striking back since.'],
  'the-millers-regret': ['The Miller\'s Regret', 'He only meant to clear the wheat.'],
  quickthorn: ['Quickthorn', 'Small cuts, and so many of them.'],
  'lantern-of-the-ninth-step': ['Lantern of the Ninth Step', 'Eight steps down, the light still held.'],
  'gallowsmans-hood': ['Gallowsman\'s Hood', 'Nobody ever asked his name.'],
  peatwalkers: ['Peatwalkers', 'The marsh gives back what it likes.'],
  'drowned-saints-plate': ['Drowned Saint\'s Plate', 'He walked in under his own weight.'],
  'leapfrog-straps': ['Leapfrog Straps', 'Undignified, but the archer never complained twice.'],
  'last-orders': ['Last Orders', 'The tavern closed. The fight did not.'],
  'ferrymans-due': ['Ferryman\'s Due', 'He took the coin, then the hand that held it.'],
  'the-shut-door': ['The Shut Door', 'It was never locked. Nobody dared to push.'],
  'widows-whorl': ['Widow\'s Whorl', 'Turn it three times and do not stop.'],
  'the-long-rain': ['The Long Rain', 'It started on a Tuesday. Nobody remembers which.'],
  kitestring: ['Kitestring', 'Held too tightly, it leads up instead of down.'],
  barometer: ['Barometer', 'It has only ever been wrong once.'],
  'the-near-miss': ['The Near Miss', 'The arrow is still out there somewhere.'],
  'the-empty-setting': ['The Empty Setting', 'Someone took the stones and left the armor.'],
  'beggars-reliquary': ['Beggar\'s Reliquary', 'It holds whatever you can spare.'],
  'three-toothed-widow': ['Three-Toothed Widow', 'Each gap was once worth a village.'],
  'the-pierced-moon': ['The Pierced Moon', 'You can see the storm through it.'],
};
export const AURAS = {
  might: ['Warlike', 'its followers hit 35% harder', '#ff6a4d'],
  haste: ['Quickening', 'its followers move 35% faster', '#7fd4ff'],
  mend: ['Mending', 'its followers heal', '#a9d65c'],
  chill: ['Chilling', 'you move 30% slower near it', '#c4e6ff'],
  burn: ['Searing', 'you burn when close to it', '#ff9a3d'],
};
export const GEMS = { tiers: ['Cracked', 'Dull', 'Clear', 'Radiant', 'Peerless'], types: { garnet: 'Garnet', rimestone: 'Rimestone', stormglass: 'Stormglass', bloodjasper: 'Bloodjasper', moonpearl: 'Moonpearl', catseye: 'Cat\'s-Eye' } };
export const RUNES = ['Tallow Rune', 'Wick Rune', 'Briar Rune', 'Brine Rune', 'Cairn Rune', 'Marrow Rune', 'Vigil Rune', 'Hollow Rune', 'Wrath Rune', 'Eclipse Rune', 'Dirge Rune', 'Gallows Rune', 'Throne Rune', 'Abyss Rune'];
export const WORDS = { due: 'Gravedigger\'s Due', vow: 'Ashen Vow', choir: 'Drowned Choir', oath: 'Old Oath', wake: 'Winter Wake', deep: 'Marrowdeep', watch: 'Nightwatch', gale: 'Weathercock', light: 'Last Light', crown: 'Crown of the Eclipse' };
// The special effects of uniques and rune words: a name, and what it does. v is the number that rolls, e the row in numbers.js. The cooldown is added behind it.
export const EFFECTS = {
  'second-bell': ['Second Thunder', (v, e) => `A critical hit lets out a thunderclap: storm damage of ${v}% of a common enemy's life to everyone within ${e.blast.r} paces, and a stun of ${e.blast.stun} seconds`],
  threshing: ['Threshing', (v, e) => `Each kill gives ${v}% attack speed for ${e.sec} seconds, up to ${e.most} times`],
  'many-cuts': ['So Many Cuts', (v, e) => `Critical hits increase attack speed by ${v}% for ${e.sec} seconds`],
  'ninth-step': ['The Ninth Step', (v, e) => `A hit that leaves you below ${e.below}% life lights the lantern: you take ${v}% less damage for ${e.sec} seconds`],
  'short-drop': ['Short Drop', (v, e) => `A kill gives +${v}% critical chance for ${e.sec} seconds`],
  marshgift: ['What the Marsh Returns', (v, e) => `Being hit poisons everyone within ${e.blast.r} paces for ${v}% of a common enemy's life`],
  'own-weight': ['Under His Own Weight', v => `While you stand still you take ${v}% less damage`],
  leapfrog: ['Over You Go', (v, e) => `A dodge, Lunging Strike or Slipstream makes you deal ${v}% more damage for ${e.sec} seconds`],
  'one-more-round': ['One More Round', (v, e) => `Drinking a flask gives ${v}% attack and casting speed for ${e.sec} seconds`],
  'both-hands': ['Paid by Hand', (v, e) => `Crippling an enemy makes you deal ${v}% more damage for ${e.sec} seconds`],
  'nobody-pushed': ['Nobody Pushed', (v, e) => `A block puts up a shield that soaks up ${v}% of your life for ${e.sec} seconds`],
  'third-turn': ['The Third Turn', (v, e) => `Every third skill you use gives ${v}% attack and casting speed for ${e.sec} seconds`],
  tuesday: ['A Tuesday\'s Rain', (v, e) => `Soaking an enemy brings a cloudburst: cold damage of ${v}% of a common enemy's life to everyone within ${e.blast.r} paces of it`],
  'slack-line': ['Slack in the Line', (v, e) => `A kill gives ${v}% casting and movement speed for ${e.sec} seconds`],
  'falling-glass': ['Falling Glass', (v, e) => `Critical hits give +${v}% storm damage for ${e.sec} seconds`],
  'stray-arrow': ['Still Out There', (v, e) => `Dodging a blow or a shot, or a perfect dodge, gives ${v}% attack and casting speed for ${e.sec} seconds`],
  'empty-seat': ['Nothing Left to Take', (v, e) => `Each hit you take gives ${v}% armor for ${e.sec} seconds, up to ${e.most} times`],
  alms: ['Alms', (v, e) => `Drinking a flask also gives back ${v}% of your life a second for ${e.sec} seconds`],
  'three-gaps': ['Three Gaps', (v, e) => `A critical hit opens wounds within ${e.blast.r} paces of the target, which bleed for ${v}% of a common enemy's life`],
  'through-the-moon': ['Eye of the Moon', v => `While you stand still you deal ${v}% more damage`],
  'grave-share': ['The Digger\'s Share', (v, e) => `A kill has a ${e.chance}% chance to give back ${v}% of your life and spirit`],
  'ash-promise': ['Promised to Ash', (v, e) => `Setting an enemy on fire makes you deal ${v}% more damage for ${e.sec} seconds`],
  'fourth-voice': ['The Fourth Voice', (v, e) => `Every fourth skill you use is joined by a cold wave around its target: ${v}% of a common enemy's life as damage, and a chill`],
  'sworn-ground': ['Sworn Ground', (v, e) => `A hit that leaves you below ${e.below}% life puts up a shield that soaks up ${v}% of your life for ${e.sec} seconds`],
  'cold-company': ['Cold Company', (v, e) => `A block sends out a cold wave of ${e.blast.r} paces: ${v}% of a common enemy's life as damage, and a chill`],
  'to-the-marrow': ['Down to the Marrow', (v, e) => `A kill lets ${v}% more of your damage return as life for ${e.sec} seconds`],
  'second-watch': ['Second Watch', (v, e) => `Your dodge move, or a blow or shot that misses you, makes you take ${v}% less damage for ${e.sec} seconds`],
  'wind-turns': ['The Wind Turns', v => `Critical hits bring every skill ${v} seconds closer to ready`],
  'last-of-the-light': ['Last of the Light', (v, e) => `Drinking a flask, or a hit that leaves you below ${e.below}% life, makes you deal ${v}% more damage for ${e.sec} seconds`],
  'dark-noon': ['Noon Goes Dark', (v, e) => `Critical hits darken everyone within ${e.weak.r} paces: they deal ${v}% less damage for ${e.sec} seconds`],
};
// What the card of an item adds when a mercenary would wear it. no: why an effect does nothing there, by what should set it off or what it should add.
export const HIRED_FX = {
  no: { roll: 'who has no dodge move', leap: 'who has no dodge move', evade: 'who never dodges', ace: 'who never dodges', block: 'who carries no shield', cripple: 'who can\'t cripple enemies', wet: 'who can\'t soak enemies', fire: 'who sets nothing on fire', blight: 'who poisons nobody', cold: 'who chills nobody', bleed: 'who opens no wounds', pstorm: 'who deals no storm damage', other: 'who has no use for it' },
  none: (name, why) => `Does nothing on ${name}, ${why}.`, cast: name => `Every attack of ${name} counts as a skill.`, flask: name => `Counts the flasks you give to ${name}.`, spirit: name => `Gives back life only, ${name} has no spirit.`, move: name => `Only the movement speed counts for ${name}.`,
};
export const COOLDOWN = n => ` (${n} second cooldown)`;
// Everything else the status bar can show. The numbers come from the hero, see effectText in sim.js.
export const STATUS = {
  escape: ['Narrow Escape', v => `A single hit that would kill you while you have more than ${v.above}% life leaves you with ${v.leave}%. Nothing can hurt you for ${v.unhurt} second, and no status can reach you for ${v.clean} seconds. It can happen again ${v.rest} seconds after the hit.`],
  wet: ['Soaked', v => `Takes ${v.storm}% more storm damage, and can't burn.`], weak: ['Weakened', v => v.dmg ? `Deals ${v.dmg}% less damage.` : 'Deals less damage.'], slow: ['Slowed', () => 'Walks at two thirds of its speed.'], stun: ['Stunned', () => 'Can\'t move or attack.'],
  taunt: ['Taunted', () => 'Goes for the mercenary.'], mark: ['Marked', v => `Takes ${v.dmg}% more damage from you.`], keen: ['Perfect dodge', v => `You deal ${v.dmg}% more damage.`], safe: ['Safe', () => 'Nothing can hurt you for a moment after you come back.'],
  roar: ['Rallying Roar', v => `+${v.dmg}% damage and +${v.def}% armor.`], coat: ['Cloudcoat', v => `Soaks up the next ${v.left} damage. Whoever strikes it is soaked and slowed.`], banner: ['Ash Banner', v => `Near the banner you deal ${v.dmg}% more damage and recover ${v.heal}% of your life a second.`],
  kite: ['Storm Kite', () => 'Strikes the nearest enemy with storm.'], charge: ['Gathering Charge', v => `The next great spell does ${v.each}% more damage for each charge.`],
};
export const STATS = {
  holes: v => `${v} socket${v > 1 ? 's' : ''}`,
  kindle: v => `${v}% chance to set enemies on fire`, gash: v => `${v}% chance to make enemies bleed`, chillp: v => `${v}% chance to chill enemies`,
  backfire: v => `A block has a ${v}% chance to set the attacker on fire`, backgash: v => `A block has a ${v}% chance to make the attacker bleed`, backchill: v => `A block has a ${v}% chance to chill the attacker`,
  spcrit: v => `+${v}% critical chance with spells`, spcritd: v => `+${v}% critical damage with spells`, iframe: v => `Your dodge keeps you safe ${v / 20} seconds longer`,
  lifep: v => `+${v}% maximum life`, rollCd: v => `Your dodge is ready ${v}% sooner`, cull: v => `+${v}% damage to enemies below 35% life`,
  elite: v => `Champions, leaders and bosses strike you for ${v}% less`, cap: v => `+${v}% to the highest possible resistances`, capfire: v => `+${v}% to the highest possible fire resistance`, capcold: v => `+${v}% to the highest possible cold resistance`, capstorm: v => `+${v}% to the highest possible storm resistance`, capblight: v => `+${v}% to the highest possible blight resistance`, capphys: v => `+${v}% to the most physical damage you can keep out`,
  ward: v => `You take ${v}% less damage, physical up to the usual limit`, sip: v => `Life flasks restore ${v}% more of your life`, dmgp: v => `+${v}% to your total weapon damage`, more: v => `${v}% more damage`, less: v => `You take ${v}% less damage`,
  fire: v => `Adds ${v} fire damage to weapon hits`,
  cold: v => `Adds ${v} cold damage to weapon hits`,
  storm: v => `Adds ${v} storm damage to weapon hits`,
  ias: v => `+${v}% attack speed`,
  slow: v => `${v}% slower attacks`,
  leech: v => `${v}% of damage returned as life`,
  crit: v => `+${v}% critical chance`,
  critd: v => `+${v}% critical damage`,
  aceDmg: v => `+${v}% damage for a few seconds after a perfect dodge`,
  aceLife: v => `A perfect dodge restores ${v}% of your life`,
  aceSp: v => `A perfect dodge restores ${v} spirit`,
  aceCd: v => `After a perfect dodge the next dodge is ready ${v}% sooner`,
  hit: v => `+${v} hit rating`,
  skills: v => `+${v} to all skills`,
  defp: v => `+${v}% armor`,
  life: v => `+${v} life`,
  spirit: v => `+${v} spirit`,
  rfire: v => `+${v}% fire resistance`,
  rcold: v => `+${v}% cold resistance`,
  rstorm: v => `+${v}% storm resistance`,
  rblight: v => `+${v}% blight resistance`,
  rall: v => `+${v}% to all resistances`,
  move: v => `+${v}% movement speed`,
  might: v => `+${v} Might`,
  agility: v => `+${v} Agility`,
  vigour: v => `+${v} Vigour`,
  focus: v => `+${v} Focus`,
  find: v => `+${v}% magic find`,
  gold: v => `+${v}% gold found`,
  kill: v => `+${v} life for each kill`,
  regen: v => `Recover ${v}% of your life a second`,
  stompR: v => `Thunder Stomp reaches ${v}% further`,
  arcFull: () => 'Cleaving Arc hits all around you',
  lungeCd: v => `Lunging Strike recovers ${v}% faster`,
  slamRes: v => `${v}% less damage from marked ground attacks`,
  block: v => `+${v}% chance to block`, cut: v => `Physical hits taken are reduced by ${v}`, thorns: v => `Attackers take ${v} damage`, stunp: v => `${v}% chance to stun with a hit`,
  big: v => `+${v}% damage to champions, leaders and bosses`, spkill: v => `A kill restores ${v}% of your spirit`, sleech: v => `${v}% of spell damage returned as life`, oflat: v => `+${v} damage of this weapon`, spow: v => `+${v}% spell power of this item`, wel: v => `${v}% less elemental damage taken`,
  ...Object.fromEntries(Object.entries({ fire: 'fire', cold: 'cold', storm: 'storm', blight: 'blight', phys: 'physical' }).flatMap(([e, n]) => [['t' + e, v => `+${v}% total ${n} damage`], ['n' + e, v => `−${v}% to the ${n} resistance of enemies you hit`], ...(e === 'phys' ? [] : [['i' + e, v => `Your hits ignore ${v}% of ${n} resistance`]])])), learn: v => `+${v}% experience`,
  spellp: v => `+${v}% spell damage`, cast: v => `+${v}% casting speed`, pstorm: v => `+${v}% storm damage`, pcold: v => `+${v}% cold damage`, pfire: v => `+${v}% fire damage`, pblight: v => `+${v}% blight damage`, dodge: v => `+${v}% dodge chance`, cripple: v => `+${v}% chance to cripple`, spregen: v => `${v}% faster spirit recovery`,
  hailLong: v => `Hailfield lasts ${v}% longer`, kites: v => `Storm Kite flies with ${v} more`, frontCd: v => `Storm Front is ready ${v}% sooner`,
  spinLong: v => `Reaping Spin lasts ${v}% longer`,
};

export const MERCS = {
  hesper: ['Hesper Oxgate', 'Doorwarden', 'Carries a church door as a shield. Shouts enemies away from you and takes the blows.'],
  ilse: ['Ilse Farrow', 'Reed scout', 'Shoots from afar and marks a target. Marked enemies take 15% more damage from you.'],
  corvin: ['Old Corvin', 'Lamplighter', 'Throws burning lamp oil into groups and keeps a light burning beside you.'],
};
export const LIGHTS = {
  shelter: ['Shelter', v => `You take ${v}% less damage`, '#d9c9a0'], nettles: ['Nettles', v => `Whoever strikes you or the mercenary is hurt for ${v}% of the life of a common enemy`, '#a9d65c'],
  keen: ['Keen Eye', v => `${v}% more magic find`, '#ffd75e'], road: ['Open Road', v => `You move ${v}% faster`, '#8fe0c8'],
  lamp: ['Warm Lamp', v => `${v}% faster spirit recovery`, '#ffb45a'], hearth: ['Hearth', v => `You recover ${v}% of your life a second`, '#ff8a6a'],
};

export const OPTIMIZE = { damage: 'Damage', survival: 'Survival', balanced: 'Balanced' };
export const SHRINES = {
  bell: ['Weeping Saint', () => 'Life, spirit and your mercenary are whole again', '#8fe0c8'], ember: ['Ember Font', v => `You deal ${v}% more damage`, '#ff9a4d'],
  salt: ['Salt Stone', v => `You take ${v}% less damage`, '#e8eef0'], magpie: ['Magpie Cairn', v => `${v}% more magic find`, '#ffd75e'],
  post: ['Traveller\'s Post', v => `You move and strike ${v}% faster`, '#8fbcff'], candle: ['Scholar\'s Candle', v => `${v}% more experience`, '#cdb8ff'],
};
export const POWERS = { slip: 'slips away when hurt', pools: 'brews three pools at once', split: 'falls apart into a swarm', flare: 'throws fire in every direction' };
export const NAMED = {
  'cousin-rook': ['Cousin Rook', 'Owes everyone in the wood money, and arrows.'], 'widow-tansy': ['Widow Tansy', 'Her garden does well. Nobody asks what she feeds it.'],
  marrowjack: ['Marrowjack', 'Built from whatever was left over.'], 'brother-tinder': ['Brother Tinder', 'He was told to keep the candles lit.'], 'the-quiet-one': ['The Quiet One', 'It sang, once. The choir never found the tune again.'],
};

// The people of the village, by the screen they open.
export const TOWNSFOLK = { merchant: 'Odo Pell', stash: 'Sister Wenna', hire: 'Captain Brack', lost: 'Maud the Gleaner', portal: 'Back to the fight', road: 'To Cinder Heath' };
export const PLACES = { gate: name => `To ${name}`, town: 'To the village', way: 'Waypoint', shut: { clear: name => `Clear this zone to open the way to ${name}`, rest: name => `The boss of ${name} is gone for now. Clear zones to bring it back sooner`, far: name => `Locked from the other side. Reach ${name} first`, fight: () => 'Not while enemies are on you', host: name => `The host decides. You suggested ${name}`, party: name => `The party moves on together` } };
