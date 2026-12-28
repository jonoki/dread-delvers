// The second act, "Low Water". On since Oki's go-ahead of 2026-12-28. ?act2=0 in the address, or ACT2=0 for the tests, switches it off.
// Loaded by content.js before it joins the tables, so with the switch off nothing in the game changes.
import * as N from './numbers.js';
import * as T from './names.js';
const asked = () => { try { return globalThis.process?.env?.ACT2 !== '0' && new URLSearchParams(globalThis.location?.search || '').get('act2') !== '0'; } catch { return true; } };
export const ACT2 = { on: asked() };
// A boss of this act stands one act higher, so beating it opens the peril after the next one: its monsters are as strong as those of the first act one peril up.
export const actOf = z => z.act || 1;
// Two more pieces for open ground. Same letters as in maps.js.
export const PIECES = {
  quays: ['.........', '.##...##.', '....p....', '..?......', '.c.....s.', '......?..', '....p....', '.##...##.', '....u....'],
  wreck: ['.........', '..####...', '.....##..', '..p...#..', '....c....', '..?...p..', '.........', '.s....?..', '....u....'],
};
const ZONES = [
  [{ lvl: 13, theme: 'harbour', mons: ['hullback', 'netter', 'silt', 'drowned'], packs: 14, lead: 'harbourmaster-coyle', pits: 'tide' }, ['Dead Harbour', 'The bell held the sea back. Now the ships lie where they sank.']],
  [{ lvl: 16, theme: 'bone', mons: ['sexton', 'bonehusk', 'marrow', 'brute'], packs: 14, lead: 'orrick-the-bonemason' }, ['Ossuary Halls', 'The dead do not stay down here. Silence whoever rings for them.']],
  [{ lvl: 20, theme: 'cloister', mons: ['cinder', 'ladler', 'emberwisp', 'brute'], packs: 14, lead: 'abbot-sear', pits: 'bronze' }, ['Ember Cloister', 'Zealots throw fire, and Ladlers pour it where you wanted to stand.']],
  [{ lvl: 23, theme: 'foundry', mons: ['founder'], boss: true, packs: 1 }, ['The Casting Floor', 'Here the bell was poured, and here it can be poured again.']],
];
if (ACT2.on) {
  // Ossuary Halls and Ember Cloister were finished for the first act but left out. They move behind the tower, so saved zone numbers stay right.
  for (const id of ['bone', 'cloister']) { const i = N.ZONES.findIndex(z => z.theme === id); if (i >= 0) { N.ZONES.splice(i, 1); T.ZONES.splice(i, 1); } }
  for (const [z, words] of ZONES) { N.ZONES.push({ ...z, act: 2 }); T.ZONES.push(words); }
  // Dead Harbour touches three places. Its gate to the cloister opens from the far side.
  N.LINKS.push(['tower', 'harbour'], ['harbour', 'bone'], ['bone', 'cloister'], ['cloister', 'harbour', 'cloister'], ['cloister', 'foundry']);
  N.MAPS.harbour = { rooms: [12, 14], path: [6, 8], loops: [2, 4], door: 7, pieces: ['quays', 'wreck', 'field', 'hollow', 'wreck'], chests: [1, 3], shrines: [1, 2] };
  N.LEADERS.push({ id: 'harbourmaster-coyle', kind: 'netter', with: 'drowned', n: [3, 5], aura: 'haste', power: 'nets' }); T.LEADERS['harbourmaster-coyle'] = 'Harbourmaster Coyle';
  // The regular monsters. What their strong attacks do (`how`) is in act2-fight.js. The figures (`art`) are stand-ins until a sheet with the kind's own name is there.
  // skin: what a hit is worth while the shell is closed and while the monster is open. reach: paces further than other melee monsters. buried: hidden until it notices somebody.
  // rises: stands up once more with this part of its life. joins: kinds that make up the rest of its pack. No monster of this act is immune to anything: `half` is the most it shrugs off.
  Object.assign(N.MONSTERS, {
    hullback: { weak: 'storm', hp: 1.05, dmg: 1.25, spd: 1.5, r: .55, ai: 'melee', el: 'phys', xp: 2.6, pack: [1, 3], art: 'brute', cripple: 30, skin: [.5, 1], strong: { id: 'hull-rush', how: 'rush', every: 3, x: 1.5, r: .7, wait: 20, far: 7, stuck: 3 } },
    netter: { weak: 'fire', hp: 1.05, dmg: 1, spd: 1.8, r: .42, ai: 'melee', reach: .9, el: 'phys', xp: 1.3, pack: [2, 4], art: 'husk', strong: { id: 'netter-net', every: 3, x: .5, r: 1.3, wait: 20, at: 'you', net: 2.5 } },
    silt: { ...N.MONSTERS.gnaw, weak: 'storm', art: 'gnaw', tint: 'silt', buried: true, xp: .8, strong: { ...N.MONSTERS.gnaw.strong, id: 'silt-pounce' } },
    sexton: { weak: 'fire', hp: 1.3, dmg: .9, spd: 1.7, r: .42, ai: 'ranged', el: 'phys', xp: 2, pack: [1, 1], joins: ['bonehusk', 'marrow'], shot: 8, art: 'witch', strong: { id: 'sexton-bell', how: 'raise', every: 2, x: 0, r: .7, wait: 34, near: 9, life: .5 } },
    bonehusk: { ...N.MONSTERS.husk, hp: .75, xp: 1.2, art: 'husk', tint: 'bonehusk', rises: .3, strong: { ...N.MONSTERS.husk.strong, id: 'bonehusk-smash' } },
    marrow: { ...N.MONSTERS.thorn, art: 'archer', tint: 'marrow', strong: { id: 'marrow-fan', how: 'fan', every: 4, x: 1.3, r: .22, wait: 20, spread: .38 } },
    ladler: { weak: 'cold', hp: 1.8, dmg: 1.6, spd: 1.5, r: .5, ai: 'melee', reach: .4, el: 'fire', half: ['fire'], xp: 2.5, pack: [1, 3], art: 'brute', cripple: 20, strong: { id: 'ladler-pour', how: 'pour', every: 3, x: .22, r: .85, wait: 20, stay: 60, pools: 4 } },
    emberwisp: { ...N.MONSTERS.wisp, weak: 'cold', el: 'fire', half: ['fire'], art: 'wisp', tint: 'emberwisp', strong: { id: 'emberwisp-fall', how: 'twin', every: 4, x: 1.7, r: 1.1, wait: 20 } },
  });
  const zealot = N.MONSTERS.cinder; delete zealot.im; zealot.half = ['fire'];
  Object.assign(T.MONSTERS, { hullback: 'Hullback', netter: 'Netter', silt: 'Silt Gnawer', sexton: 'Bone Sexton', bonehusk: 'Bone Husk', marrow: 'Marrow Archer', ladler: 'Ladler', emberwisp: 'Ember Wisp' });
  Object.assign(N.TELLS, {
    'hullback-pinch': { kind: 'hullback' }, 'hull-rush': { kind: 'hullback', src: 'Hull rush' }, 'netter-hook': { kind: 'netter' }, 'netter-net': { kind: 'netter', src: 'Thrown net' }, 'silt-bite': { kind: 'silt' }, 'silt-pounce': { kind: 'silt', src: 'Silt pounce' },
    'sexton-bone': { kind: 'sexton' }, 'sexton-bell': { kind: 'sexton', src: 'Hand bell' }, 'bonehusk-claw': { kind: 'bonehusk' }, 'bonehusk-smash': { kind: 'bonehusk', src: 'Bone smash' }, 'marrow-arrow': { kind: 'marrow' }, 'marrow-fan': { kind: 'marrow', src: 'Arrow fan' },
    'ladler-shove': { kind: 'ladler' }, 'ladler-pour': { kind: 'ladler', src: 'Molten line' }, 'emberwisp-spark': { kind: 'emberwisp' }, 'emberwisp-fall': { kind: 'emberwisp', src: 'Twin flames' },
  });
  Object.assign(T.TELLS, {
    'hullback-pinch': 'pinch with a claw', 'hull-rush': 'rush in a straight line', 'netter-hook': 'jab with a boat hook', 'netter-net': 'throw a net', 'silt-bite': 'bite', 'silt-pounce': 'pounce', 'sexton-bone': 'hit you with a bone', 'sexton-bell': 'ring for the dead',
    'bonehusk-claw': 'claw', 'bonehusk-smash': 'smash down with both fists', 'marrow-arrow': 'hit you with a bone arrow', 'marrow-fan': 'loose three arrows in a fan', 'ladler-shove': 'shove with the ladle', 'ladler-pour': 'pour a line of molten bronze', 'emberwisp-spark': 'hit you with a spark of fire', 'emberwisp-fall': 'call down fire in two places',
  });
  Object.assign(T.HABITS, {
    hullback: ['Its hull halves all damage', 'Rushes in a straight line, then is stuck and open for a few seconds', 'Pinches with its big claw'], netter: ['Jabs from further away than other enemies', 'Throws a net that slows you'], silt: ['Lies buried until you come close', 'Runs in and bites', 'Pounces where you stand'],
    sexton: ['Throws bones from a distance', 'Rings a bell that raises a fallen enemy, once each'], bonehusk: ['Walks up and claws', 'Stands up once more after it falls', 'Winds up a heavy smash'], marrow: ['Shoots fast arrows from a distance', 'Looses three arrows in a fan'],
    ladler: ['Shoves with its ladle', 'Pours molten bronze that stays on the floor'], emberwisp: ['Throws sparks of fire from a distance', 'Calls down fire on you and behind you', 'Its hits can set you aflame'],
  });
  Object.assign(T.POWERS, { nets: 'throws three nets at once', twice: 'rushes twice in a row', shards: 'sends bone shards flying with every slam', triple: 'calls down fire in three places' });
  T.STATUS.net = ['Netted', () => 'You walk at about half speed. You can still attack and dodge.'];
  // The named ones. Those the first act had left over meet this act's monsters now.
  const change = (l, id, o) => Object.assign(l.find(x => x.id === id), o);
  change(N.LEADERS, 'orrick-the-bonemason', { with: 'bonehusk', power: 'shards' }); change(N.LEADERS, 'abbot-sear', { power: 'triple' });
  change(N.NAMED, 'marrowjack', { with: 'bonehusk' }); change(N.NAMED, 'the-quiet-one', { with: 'emberwisp' });
  N.NAMED.push({ id: 'barnacle-bess', zone: 'harbour', kind: 'hullback', with: 'hullback', n: [2, 3], aura: 'might', power: 'twice', loves: ['offhand', 'body'], chance: .3 });
  T.NAMED['barnacle-bess'] = ['Barnacle Bess', 'The ship went down. She simply moved in.'];
  // Unique items the named ones bring more often than anybody else: gives is the item, odds the extra chance for it.
  const UNIQUES = [
    ['harbourmaster-coyle', .025, ['coyles-last-rope', 'belt', 2, 14, { life: [25, 45], agility: [8, 14], cut: [4, 8] }], ['Coyle\'s Last Rope', 'He kept one end. The harbour kept the other.'], 'last-knot', { on: ['roll', 'leap'], v: [12, 20], sec: 4, cool: 6, give: ['less'] }, ['The Last Knot', (v, e) => `A dodge, Lunging Strike or Slipstream makes you take ${v}% less damage for ${e.sec} seconds`]],
    ['barnacle-bess', .06, ['the-figurehead', 'offhand', 2, 15, { block: [10, 15], life: [20, 40], rcold: [15, 25] }], ['The Figurehead', 'It still faces the open sea.'], 'bow-wave', { on: ['block'], v: [20, 30], cool: 5, blast: { r: 2.4, el: 'storm' } }, ['Bow Wave', (v, e) => `A block sends out a storm wave of ${e.blast.r} paces: ${v}% of a common enemy's life as damage`]],
    ['orrick-the-bonemason', .025, ['masons-grip', 'hands', 2, 16, { dmgp: [20, 32], might: [8, 14], ias: [8, 14] }], ['Mason\'s Grip', 'Every wall he built had somebody in it.'], 'course-by-course', { on: ['kill'], v: [3, 5], sec: 5, most: 4, give: ['more'] }, ['Course by Course', (v, e) => `Each kill makes you deal ${v}% more damage for ${e.sec} seconds, up to ${e.most} times`]],
    ['marrowjack', .06, ['leftover-crown', 'helm', 2, 16, { life: [25, 45], rall: [8, 14], vigour: [6, 12] }], ['Leftover Crown', 'It never quite fit any of his heads.'], 'spare-parts', { on: ['low'], below: 50, v: [16, 24], sec: 6, cool: 14, shield: 1 }, ['Spare Parts', (v, e) => `A hit that leaves you below ${e.below}% life puts up a shield that soaks up ${v}% of your life for ${e.sec} seconds`]],
    ['abbot-sear', .025, ['sears-censer', 'amulet', 0, 20, { fire: [10, 20], rfire: [20, 30], spellp: [15, 25] }], ['Sear\'s Censer', 'The smoke knows every prayer by heart.'], 'last-rites', { on: ['kill'], v: [14, 22], cool: 4, blast: { r: 2.2, el: 'fire' } }, ['Last Rites', (v, e) => `A kill bursts into flame: fire damage of ${v}% of a common enemy's life to everyone within ${e.blast.r} paces`]],
    ['brother-tinder', .06, ['the-unlit-candle', 'weapon', 25, 20, { spellp: [40, 60], cast: [10, 16], focus: [8, 14] }], ['The Unlit Candle', 'He was told to keep it lit. He did not say he had.'], 'held-breath', { on: ['still'], wait: 1, v: [14, 22], sec: 1, give: ['more'] }, ['Held Breath', v => `While you stand still you deal ${v}% more damage`]],
    ['the-quiet-one', .08, ['the-held-note', 'ring', 0, 20, { spirit: [15, 30], crit: [3, 6], storm: [8, 16] }], ['The Held Note', 'If you can hear it, it has already ended.'], 'rest-and-return', { on: ['evade', 'ace'], v: [14, 22], sec: 4, cool: 6, give: ['crit'] }, ['Rest and Return', (v, e) => `Dodging a blow or a shot, or a perfect dodge, gives +${v}% critical chance for ${e.sec} seconds`]],
  ];
  for (const [who, odds, row, words, fx, how, says] of UNIQUES) { N.UNIQUES.push(row); T.UNIQUES[row[0]] = words; N.EFFECTS[fx] = { from: row[0], ...how }; T.EFFECTS[fx] = says; Object.assign([...N.LEADERS, ...N.NAMED].find(n => n.id === who), { gives: row[0], odds }); }
  // The boss. Its fight is in act2-fight.js. The figure is Old Toll's until the new one is drawn.
  Object.assign(N.MONSTERS, {
    founder: { weak: 'cold', hp: 21, dmg: 2, spd: 1.8, r: 0.95, ai: 'boss', fight: 'founder', el: 'phys', im: [], xp: 60, art: 'toll', cripple: 75 },
    mould: { hp: 1.1, dmg: 0, spd: 0, r: 0.5, ai: 'still', fight: 'mould', el: 'fire', im: ['fire'], xp: .3, art: 'brute', cripple: 100 },
  });
  Object.assign(T.MONSTERS, { founder: 'The Bellfounder', mould: 'Bell Mould' });
  Object.assign(N.TELLS, { 'founder-sweep': { kind: 'founder', src: 'Ladle sweep' }, 'founder-pour': { kind: 'founder', src: 'Bronze pour' }, 'founder-cast': { kind: 'founder', src: 'Great casting' } });
  Object.assign(T.TELLS, { 'founder-sweep': 'sweep with the ladle', 'founder-pour': 'pour a line of bronze', 'founder-cast': 'begin the great casting' });
  Object.assign(T.HABITS, { founder: ['Her bronze skin halves all damage', 'After the great casting she is spent, and takes more damage for a while', 'Pours bronze that stays on the floor', 'Drops moulds that hatch zealots'], mould: ['Hatches a zealot unless it is broken in time'] });
  T.CONDITIONS.open = { t: 'Target is vulnerable' };
  // What may stand around in each place. How big it is and how often it comes is in the art's zones.json.
  Object.assign(N.SCENERY, { harbour: ['anchor', 'buoy', 'crabpots', 'mooring', 'nets', 'piles', 'rowboat', 'shipribs'], bone: ['bench', 'bonecandles', 'bonecart', 'bonepillar', 'bonestump', 'loosebones', 'niche', 'ribarch', 'skullpile'], cloister: ['bellows', 'brickpillar', 'coal', 'crucible', 'hoist', 'ingots', 'mould', 'saint'], foundry: ['crucible', 'hoist', 'ingots', 'mould'] });
}
