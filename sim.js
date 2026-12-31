// The rules of the game. No screen, clock or storage code: the same functions run
// live play, time away and the automated players in tools/. All chance comes from
// the generators saved in the game, so one seed and one set of choices always
// gives the same result.
import { manyOf } from './words.js';
import * as Rest from './rest.js';
import { freshWatch, tidyWatch, watching, isOpen, judgeZone } from './routewatch.js';
import { WATCH } from './numbers.js';
import { DEFAULTS } from './numbers.js';
import * as Armour from './armour.js'; import { Kinds, rootOf, HIT, earlyHit, RETIRED, fullName, dropRows } from './content.js'; import * as Own from './ownroll.js'; import { refitAll } from './ownfit.js'; import { mainOf, gradeSpecial, WEIGHT } from './itemscore.js'; export { mainOf };
import { spellBase, lampBase, tagAt, offhandKind, EXTRA, stepChance, RANGED, perilLevel, baseOf, spanAt, AVOID, SCALES, SCALING, GRADES, GAINS, EVADE, STAVES, CRIPPLE, STRONG, staffEl, staffRange, baseName, CASTER, GIVES, MOVING, ROAM, ROLL, CUT, GEAR, PRICES, GAMBLE, CORNER, SOCKETS, COST, STATES, RESPEC, MAPS, F, RANK, HARD, HERO, HEROES, WET, QUEST, MERCS, LIGHTS, HIRE, HIRED, WEAPONS, WEAPON_TEXT, ATTRS, PACE, DROPS, LUCK, LOST, CHASE, STUCK, DODGE, LORE, TRAITS, TELLS, LEVELS, HABITS, TOWN, MAX_JOINED, PERIL, openTiers, tiersOn, affixOf, worthOf, renamed, uniqueMake, uniqueBase, uniqueStats, TPS, SKILLS, MAX_SKILL, CONDITIONS, ruleSlots, SUGGESTED, MONSTERS, MODS, MOD_IDS, REFILL, PICK, LEADERS, ZONES, BASES, AFFIXES, UNIQUES, EFFECTS, STATUS, STATE_TEXT, SHRINE_TEXT, RARE_A, RARE_B, ELEMENTS, bossy, COOP, WALK, OPTIMIZE, ODDS, STASH, SHOP, CHEST, SHRINES, NAMED, NAMED_RANK } from './content.js';
import { seedRng, rnd, int, pick, clamp, dist, weighted, emit } from './dice.js';
import { solid, open, move, sees, flies, clear, reflow, steps, stepDown, onFloor } from './ground.js';
import { ranged, rangedNumbers } from './ranged.js';
import * as Road from './road.js'; import * as Climb from './climb.js'; import { winKind, zoneOpen, waits, wayTo, worth } from './climb.js'; const { mode } = Road; // whether the route pushes to new zones or farms
import { CLASSGEAR } from './class-gear-data.js'; import * as Kit from './class-gear.js'; import { armOk, WORD, KIT } from './class-gear-data.js'; import { HERO_TEXT } from './content.js'; import { TURNS } from './turns-data.js'; import { turns, turnNumbers, turnsOf, formSays, worthOf as turnWorth, oddsOf, RULES as TURN_RULES } from './turns.js'; // uniques that change a skill
import { bestow, rollFx, carried, special, mean, effectSays } from './effects.js'; export { special };
import { hiredMean, hiredSpecial, hiredWorth } from './mercfx.js'; export { hiredSpecial };
import { village, standing, SIZE, layout } from './maps.js';
import { lessons, wide, LESSONS } from './lessons.js'; import { noteFall } from './falls.js';
import { avoiding } from './avoid.js';
import { bests, BEST, kindOf } from './best.js'; export { BEST, kindOf };
import { count, closeTally, freshTally, used, did } from './tally.js';
let by = null; // the skill whose hit lands right now, for the counts
import { inName } from './affixnames.js'; import { POWER, BOLT, SHARES, TRAPS, CROWS, MOST, FULL, STUN, plateShare } from './rebal.js'; import { STONES, WORDS, stoneGives, stoneText, stoneOf, wordOf, given, maxHoles, openHoles, noSet, wordFits, spelled, withStone, withWord, wordSpans, makes, holeCost, finish as finishWord, pickStone } from './sockets.js'; export { STONES, WORDS, stoneGives, stoneText, given, maxHoles, openHoles, withStone, withWord, wordSpans, makes, holeCost };
import { fights, ways, skin, soft, HITS, PITS, pits, wading, flares } from './act2-fight.js';
import { stagFights, stagTricks, bared, taken, aims, stopped, broken, whole } from './act3-stag.js'; import { hush, cover, stirs, PITS as PITS3, SHOTS as SHOTS3, CLAWS as CLAWS3 } from './act3-ways.js'; import { moveIn, ACT3 } from './act3.js';
Object.assign(PITS, PITS3);
import { unworn } from './unworn.js'; import { sluice, current, oldTells, SLUICE_HITS } from './sluice.js';
import * as Village from './village.js'; import * as Corrupt from './corrupt.js'; import * as Ascend from './ascend.js'; import * as Trial from './trials.js'; export { trialsOpen, trialOf, inTrial, trialWhy, enterTrial, leaveTrial, trialArts, setForm, trialPlan } from './trials.js';
export { newVillage, villageOn, villageOpen, villageOf, buildings, levelOf, matOf, haulOf, give, costOf, lacks, canBuild, build, shelves, restockPrice, canOrder, restock, temperable, temperNo, temperCost, moving, temper, anvil, takeTemper, lamps, lampPrice, lampOpen, lightLamp, setLamps, hooks, trophies, hang } from './village.js';
export { tripsOn, tripPlaces, tripOpen, canRepeat, trips, tripOf, tripHaul, tripAt, sendTrip, setRepeat, recallTrip, landTrips } from './trips.js';
import * as Rift from './rift.js'; import { dulled, shrugs, quickened } from './depths.js'; import { CODEX, codexStats } from './codex.js'; import { renownOf } from './renown.js'; import * as Bounty from './bounty.js'; import * as Hard from './hard.js'; import * as Nemesis from './nemesis.js'; import { RENOWN, renownStats, climb, atTop, recost } from './renown.js'; import * as Pact from './pact.js'; import * as Odd from './odd.js'; import * as Chart from './charts.js'; export { inChart, openChart, leaveChart } from './charts.js'; export { resPeril, riftOpen, riftBoss, riftOf, inRift, setRift, enterRift, leaveRift, riftLevel, riftPeril, riftKind, riftFind, riftOffers, riftFirst, along, openChest, openChests, floorPay, shapes, shapeCost, shapeLevel, shape } from './rift.js';
export { bountiesOpen, bountiesOf, jobText, jobGold, reroll, rerollPrice, setFollow, wants, setWant, wantFrom, wantPlace } from './bounty.js'; export { harden, setCareful, isHard, isOver } from './hard.js'; export { nemesisOpen, nemesisOf, nemesisFrom, titleOf, hunter, callOut } from './nemesis.js';
import * as Favor from './favor.js'; import * as Prog from './progress.js'; import * as Family from './family.js'; import { tallyOf } from './known.js'; export { farewell, inherit, fallen as joinFallen, joinFolk, tidyFamily } from './family.js';
import { ONEHIT, clean, escapeReady, escapeTimes, escapes, spared, unhurt } from './onehit.js';
import * as Puzzle from './puzzles.js'; // fixed fights that only rules decide. A game of its own has g.puzzle, and no other game is touched by it
// How many rules this hero may have. A puzzle can allow fewer.
export const rulePlaces = g => g.puzzle?.places || ruleSlots(g.hero.lvl);
// The daily dungeon is a puzzle whose g.puzzle.day is its date. daily.js hands over its part when it is loaded, because it needs this file first.
let Daily = null; export const plugDaily = o => { Daily = o; }, daily = g => g.puzzle?.day != null, enterDaily = g => startRun(g);
export { SIZE }; import { sources as sourcesOf, GOODS, see, seeItem, seeAll } from './compendium.js'; export { GOODS }; export const sources = (kind, id) => sourcesOf(kind, id, { stones: STONES, words: WORDS });

export const BAG = 50;
// Places for loot: a worn charm keeps its place in the bag. An older save can hold a few items more than that, which stay until they are used or sold.
export const bagSize = g => BAG - Object.values(g.hero.gear).filter(i => i?.slot === 'charm').length;
const N = SIZE * SIZE;
// The numbers of the class this hero belongs to.
export const kind = g => HEROES[g.hero.cls];

// ---------- new game ----------
export function newGame(seed, cls = 'reaver', bare = false) { // bare: only a normal weapon, for puzzles and the daily dungeon, which bring their own gear
  const g = {
    v: 1, demo: 1, ranks: MAX_SKILL, seed, rng: { map: seedRng(seed, 0), fight: seedRng(seed, 1), loot: seedRng(seed, 2), shop: seedRng(seed, 3) },
    tick: 0, nextId: 1, found: 0, gold: 0, kills: 0, runs: 0, uniques: {}, champs: 0, bossKills: 0, deaths: 0,
    hero: { cls, lvl: 1, xp: 0, attr: { ...HEROES[cls].attr }, attrPts: 0, skillPts: 1, skills: {}, gear: {}, hp: 1, sp: 1, flasks: HERO.flasks.usual, vials: HERO.vials[cls], refill: { life: 0, spirit: 0 } },
    rules: [], route: [], restAt: 60, sellBelow: 2,
    flaskAt: 45, vialAt: 20, vials: HERO.vials[cls], bag: [], filter: { min: 1, below: 0 }, peril: 1, perils: 1, whole: 1, trail: {}, rests: {}, recost: 1, zone: 0, unlocked: 0, policy: 'advance', losses: 0, road: null,
    manual: false, report: null, cleared: false, lastRun: null,
    freeReset: 0, shards: 0, shardLuck: 0, leaders: {}, lessons: {}, know: {}, book: {}, traits: {}, marks: {}, records: {}, way: {}, merc: null, mercs: {}, met: {}, detour: CHEST.detour,
    goals: {}, elites: {}, wait: {}, stash: newStash(), shop: null, called: false, auto: null, watch: freshWatch(), stops: null, runes14: 1, ...(ACT3.on ? { acts: 3 } : {}),
  };
  // A weapon of the class, a helm and body armor, all magic and of item level 1, so only with what level 1 can roll (Oki, 30 Dec 2026). The first spell is a cold one.
  const start = (bare ? ['weapon'] : ['weapon', 'helm', 'body']).map(slot => { let it; if (bare) { it = makeItem(g, 1, 0, slot, HEROES[cls].weapon); delete it.br; if (it.own) { it.name = BASES.weapon[it.b][0]; typed(it, 'cold', .5); } g.bag.push(it); return it; } for (let i = 0; i < 80; i++) { it = makePlain(g, 1, 1, slot, slot === 'weapon' ? HEROES[cls].weapon : undefined); if (slot === 'weapon' ? !it.own || staffEl(it) === 'cold' : !canWear(g, it)) break; } it.hid = false; g.bag.push(it); return it; });
  g.rules = startRules(g);
  for (const it of start) equip(g, it.id);
  fill(g);
  return attach(g);
}
// A flee rule, then one suggested rule for each skill already learned, as far as the slots go.
export const avoidRule = g => ({ ...(AVOID.usual[g.hero.cls] || { c: 'always' }), a: 'avoid', t: 'near' });
export function startRules(g) { const r = [{ c: 'dry', n: 30, a: 'flee', t: 'near' }, avoidRule(g)]; if (keepsAway(g)) r.push({ c: 'crowd', n: 1, a: 'back', t: 'near' }); for (const id in SUGGESTED) if (g.hero.skills[id] && r.length < ruleSlots(g.hero.lvl)) r.push(structuredClone(SUGGESTED[id])); return r; }
// The usual rule for a fallen mercenary: once nobody is awake nearby, fetch them from town. It joins the ruleset with the first mercenary, and players can change or remove it.
export const reviveRule = () => ({ c: 'mdown', n: 0, more: [{ j: 'and', c: 'alone', n: 1, op: '<' }], a: 'town', t: 'near' });
const keepsAway = g => !!(kind(g).calm || kind(g).far) && !(CLASSGEAR && stats(g).fx?.['inside-out']);
const strikes = r => ['attack', 'chase', 'best', 'best1', 'bestn', ''].includes(r.a) || !!SKILLS[r.a] && SKILLS[r.a].aim !== 'self';
function addRevive(g) {
  if (g.fetch) return; g.fetch = 1; if (g.revival?.on === false || g.rules.some(r => r.a === 'town' && wantsBack(r))) return;
  const at = g.rules.findIndex(strikes); g.rules.splice(at < 0 ? g.rules.length : at, 0, reviveRule()); // after what saves the hero, before the attacks
}
// A fresh set of rules around the player's three attacks, for starting over: at most DEFAULTS of them, good for general use, with room for the player to do better.
// hits: skill names or 'attack', any of them can be missing or not learned. Rules for an attack carry `as`, its place among the three, so they follow when the player picks another one.
export function classRules(g, hits = [], most = DEFAULTS) {
  const h = g.hero, calm = keepsAway(g), knows = k => !!SKILLS[k] && !SKILLS[k].passive && knowsSkill(g, k), own = hits.map((k, i) => k && hits.indexOf(k) === i && knows(k) ? k : null);
  // need: the lowest are kept when there are too few places. The player's own attacks come right after what every hero needs.
  const harms = k => !!k && SKILLS[k].aim !== 'self' && (SKILLS[k].v(1).dmg !== undefined || !!SKILLS[k].v(1).hit), el = k => SKILLS[k].el || 'phys';
  const all = Object.keys(SUGGESTED).filter(k => knows(k) && (!SKILLS[k].arms || SKILLS[k].arms.includes(armIn(g)))).sort((a, b) => (h.skills[b] || 0) - (h.skills[a] || 0)), list = [], add = (need, r) => list.push({ need, r }), place = k => .5 + own.indexOf(k) / 10, as = k => own.includes(k) && own.indexOf(k) < 3 ? { as: own.indexOf(k) } : {}; // a fourth one, the utility skill, has no place on the page
  const dps = k => k === 'basic' || knowsSkill(g, k) ? skillDamage(g, k)?.dps || 0 : 0; // on one enemy
  // The attack for every moment: the first one chosen, or else the best known one, if possible one without a wait.
  const main = harms(own[0]) ? own[0] : hits[0] === 'attack' ? null : all.find(k => harms(k) && !SKILLS[k].cd) || all.find(harms);
  add(0, { c: 'dry', n: 30, a: 'flee', t: 'near' }); add(2, avoidRule(g)); if (g.merc) add(3, reviveRule());
  const cure = ['sear', 'rinse'].find(knows); if (cure) add(own.includes(cure) ? place(cure) : 7, { ...SUGGESTED[cure], ...as(cure) });
  if (calm) add(4, { c: 'crowd', n: 1, a: 'back', t: 'near' });
  const boon = own.find(k => k && SUGGESTED[k].c === 'fresh') || all.find(k => SUGGESTED[k].c === 'fresh'); if (boon) add(own.includes(boon) ? place(boon) : 5, { ...SUGGESTED[boon], ...as(boon) });
  // Something else for enemies the main attack can't hurt.
  const spare = main && [...own, ...all].filter(k => harms(k) && el(k) !== el(main)).sort((a, b) => !!SKILLS[a].cd - !!SKILLS[b].cd)[0]; if (spare) add(6, { c: 'immune', el: el(main), a: spare, t: 'near', ...as(spare) });
  const jump = knows('lunge') && main !== 'lunge'; if (jump) add(own.includes('lunge') ? place('lunge') : 5, { ...SUGGESTED.lunge, ...as('lunge') });
  // A lone enemy gets the strongest attack there is (Oki: the default rules are the ones that win most). Only the stomp build wins more by going on stunning it.
  const picks = main && best.rank(g, 'best').some(x => x.id !== 'basic' && x.id !== main); if (picks && main !== 'stomp') add(1, { c: 'alone', n: 1, a: 'best', t: 'near' });
  // From how many enemies on a wide attack does more in all than a main attack made for one.
  const might = main && !wide(main) ? Object.fromEntries(best.rank(g, 'best').map(x => [x.id, x.n])) : null, enough = k => might?.[main] && might[k] ? Math.min(8, Math.ceil(might[main] / might[k])) : 0;
  // Two more attacks: wide ones for groups, the others for champions and bosses if they hit those harder. The first wide one that has to wait is for both.
  [...own.slice(1), ...all].filter((k, i, l) => harms(k) && k !== main && k !== 'lunge' && l.indexOf(k) === i && (wide(k) || SKILLS[k].cd || dps(k) > dps(main) || (own.includes(k) && k !== spare)) && (own.includes(k) || h.skills[k] > 3 || SKILLS[k].cd)).slice(0, Math.max(2, own.slice(1).filter(k => harms(k) && k !== main && k !== 'lunge').length)).forEach((k, i) => {
    const cd = SKILLS[k].cd, near = ['around', 'melee'].includes(SKILLS[k].aim); add(own.includes(k) ? place(k) : 4 + i * 2, { ...(wide(k) ? { c: near ? 'crowd' : 'group', n: Math.max(cd ? 3 : 2, enough(k)), a: k, t: near ? 'near' : 'packed', ...(cd && !i ? { more: [{ j: 'or', c: 'tough' }] } : {}) } : { c: 'tough', a: k, t: 'near' }), ...as(k) });
  });
  // Anything else the player chose as an attack, such as a skill that weakens.
  for (const k of own) if (k && !harms(k) && k !== boon && k !== cure) add(place(k), { ...(TURNS && stats(g).turn?.[k] && TURN_RULES[k] || SUGGESTED[k]), ...as(k) });
  // Measured in fights: a Galewright wins more bosses and clears a fifth more zones by the highest damage at any time. The other classes don't.
  if (picks && h.cls === 'gale') { add(1.1, { c: 'group', n: 2, a: 'bestn', t: 'packed' }); add(1, { c: 'always', a: 'best', t: 'near' }); }
  add(0, main ? { c: 'always', a: main, t: SUGGESTED[main].t === 'packed' ? 'packed' : 'near', ...as(main) } : { c: 'always', a: 'attack', t: 'near', ...(hits[0] === 'attack' ? { as: 0 } : {}) });
  // While the main attack waits, an attack without a wait may beat the plain one. That rule takes the place of its rule for champions and bosses.
  const fill = main && SKILLS[main].cd && [...own, ...all].find(k => harms(k) && k !== main && !SKILLS[k].cd && dps(k) > dps('basic')); if (fill) { const i = list.findIndex(x => x.r.a === fill && x.r.c !== 'immune'); if (i >= 0) list.splice(i, 1); add(own.includes(fill) ? place(fill) : 1, { c: 'always', a: fill, t: SUGGESTED[fill].t === 'packed' ? 'packed' : 'near', ...as(fill) }); }
  const kept = new Set([...list].sort((a, b) => a.need - b.need).slice(0, Math.min(most, ruleSlots(h.lvl))));
  return structuredClone(list.filter(x => kept.has(x)).map(x => x.r));
}
// Parts that are rebuilt rather than saved.
export function attach(g) {
  g.run = null; g.town = null; g.input = freshInput(); g.ev = null; g.d = null; g.stones ||= {}; g.stoneLuck ||= {}; g.stoneMin ||= { gem: 1, rune: 1 }; g.freeHoles ??= 0; g.freePair ??= 0; g.watch = tidyWatch(g.watch); seeAll(g); Prog.check(g, true);
  return g;
}
export function pack(g) {
  const { run, town, input, ev, d, mates, guest, with: others, alone, pick, hint, own, ...keep } = g;
  if (guest && own) Object.assign(keep, own); // a guest is saved where its own game stands, not at the host's zone and peril
  if (run?.items?.some(i => !i.got)) Object.assign(keep, landed(g)); // what lies on the ground now would be gone after a reload
  return JSON.stringify(keep);
}
// Axes became two-handed, so a shield worn with one goes to the bag, even a full one, for heroes and mercenaries.
function freeHands(g) { for (const gear of [g.hero.gear, ...Object.values(g.mercs || {}).map(m => m.gear || {})]) if (twoHanded(gear.weapon) && gear.offhand) { g.bag.push(gear.offhand); delete gear.offhand; } }
// Saves from before the highest found item level was kept: what the hero wears and carries, or the level of the last peril or rift floor it finished.
const everFound = g => Math.max(0, g.perils > 1 ? zoneLevel(ZONES.length - 1, g.perils - 1) : g.kills ? zoneLevel(g.unlocked, 1) : 0, g.rift?.beat || (g.rift?.deep > 0 ? Rift.oldLevel(g.rift.deep) : 0), ...[...g.bag, ...Object.values(g.hero.gear)].map(it => it?.il || 0));
// Runes are much rarer since there are 14 of them, so four that were saved up before become one, rounded up (Oki, 31 Dec 2026). Those in items stay.
export const fewerRunes = stones => Object.fromEntries(Object.entries(stones || {}).map(([id, n]) => [id, stoneOf(id)?.kind === 'rune' ? Math.ceil(n / 4) : n]));
export function unpack(text) {
  const g = JSON.parse(oldTells(text)); if (text.includes('"wear"')) unworn(g); if (g?.hero) delete g.hero.wear;
  if (g?.v !== 1 || !g.hero || !g.rng) throw new Error('Not a save from this game');
  g.ranks ??= 12; // points a skill could have; the page places the points of such a hero again
  g.freeHoles ??= g.bossKills ? 3 : 0; if (!g.runes14) { g.runes14 = 1; g.stones = fewerRunes(g.stones); } // the gift for the first broken bell, also for whoever broke it before there were sockets
  g.rng.shop ||= seedRng(g.seed, 3); g.wait ||= {}; g.stash ||= newStash(); g.called = false; g.auto ??= null;
  if (!g.demo) { // saves from before the demo had six zones
    const to = [0, 1, 2, 2, 2, 3], at = z => to[z] ?? 0; g.demo = 1; g.zone = at(g.zone); g.unlocked = at(g.unlocked); g.route = [...new Set((g.route || []).map(at))]; g.report = null; g.lastRun = null;
    g.records = Object.fromEntries(Object.entries(g.records || {}).filter(([z]) => z < 3 || z == 5).map(([z, l]) => [at(z), l.map(r => ({ ...r, z: at(z) }))]));
  }
  const id = Object.fromEntries([...UNIQUES.map(u => [u[0], u[6]]), ...LEADERS.map(l => [l.name, l.id])]), keys = o => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [id[renamed(k)] || k, v]));
  g.uniques = keys(g.uniques); g.leaders = keys(g.leaders);
  for (const it of [...g.bag, ...Object.values(g.hero.gear)]) if (it.rar === 3 && !it.u) it.u = id[renamed(it.name)];
  for (const it of [...g.bag, ...Object.values(g.hero.gear), ...g.stash.flatMap(t => t.items), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {})), ...(g.lost || []).map(l => l.it), ...(g.shop?.items || []), ...Object.values(g.held || {}).flatMap(h => [...(h.items || []), ...(h.get?.items || [])])].map(bestow)) if (it) { if (it.rar !== 2) it.name = renamed(it.name); if (it.slot === 'weapon' && CASTER.includes(armOf(it)) && !it.own) typed(it, armOf(it) === 'wand' ? 'storm' : Object.keys(STAVES)[it.id % 4], .5); const two = !it.own && Kinds.pair(it.slot, rootOf(it)); if (two) it.own = { ...two[it.id % 2] }; }
  for (const it of [...(g.family?.chest?.items || []), ...(g.prog?.finds || []).map(f => f.it)]) if (it && it.rar !== 2) it.name = renamed(it.name);
  // Rules could look for modifiers before they had levels of their own. Heroes from then keep that.
  if (!g.traits && g.kills > 0) g.traits = Object.fromEntries(MOD_IDS.map(k => [k, TRAITS.steps.rule]));
  refitAll(g); freeHands(g); const n = newGame(1, g.hero.cls);
  const out = Family.tidyFamily(attach({ ...n, ...g, hero: { ...n.hero, ...g.hero } })); out.hero.flasks = Math.min(out.hero.flasks, places(out)); if (out.bossKills && out.unlocked === ZONES.findIndex(z => z.boss)) out.unlocked++; out.unlocked = Math.min(out.unlocked, ZONES.length - 1); out.zone = Math.min(out.zone, out.unlocked); out.route = (out.route || []).filter(z => z < ZONES.length); /* saved as a guest in a zone of the host */ if (out.merc) addRevive(out); for (const l of Object.values(out.met)) l[0] = Math.max(l[0], l[1]); /* a first hit from afar used to win a fight without a meeting */ out.perils = Math.max(g.perils || 1, out.peril, g.perils == null && out.bossKills ? 2 : 1); /* perils used to be free to choose */ out.acts = g.acts; if (g.found == null) out.found = everFound(out); moveIn(out, zoneLevel); Climb.tidyClimb(out, g.acts == null ? {} : g); if (!g.recost) recost(out); out.recost = 1; if (out.road) Road.tidyRoad(out); Rift.renew(out); return out; // a save from an older build gets the newer fields
}

// ---------- hero numbers ----------
export function skillLevel(g, id) {
  const s = stats(g), l = (g.hero.skills[id] || 0) + (s.plus?.[id] || 0); // gear can bring a skill that is not learned
  return l ? l + (s.skills || 0) : 0;
}
// Levels that gear adds to one skill, and whether the hero can use a skill, learned or from gear.
export const skillPlus = (g, id) => skillLevel(g, id) - (g.hero.skills[id] || 0), kitPlus = (g, id) => stats(g).plus?.[id] || 0, knowsSkill = (g, id) => !!g.hero.skills[id] || !!stats(g).plus?.[id];
export function stats(g) { return g.d && g.d.foe === foeLvl(g) ? g.d : (g.d = lifted(g, boosts(g.hero))); }
const lifted = (g, more) => more ? derive(g, g.hero.gear, null, more) : bare(g, g.hero.gear);
// While gear is measured (gear.js), what comes up again for the same hero is worked out once. `all` lasts as long as nothing about the hero changes: what each item gives, the codex, the family and Renown.
// `own` belongs to one set of gear: its numbers bare, and with its special effects. Nothing may change the hero, the gear or an item inside.
let shared = null; export function sharing(all, own, f) { const was = shared; shared = { all, own }; try { return f(); } finally { shared = was; } }
const once = (o, k, f) => { let v = o.get(k); if (v === undefined) o.set(k, v = f()); return v; };
const bare = (g, gear) => { if (!shared) return derive(g, gear); const o = once(shared.own, gear, () => ({ attr: g.hero.attr, skills: g.hero.skills })); if (o.attr !== g.hero.attr || o.skills !== g.hero.skills) return derive(g, gear); return o.bare ||= derive(g, gear); };
const gives = it => shared ? once(shared.all, it, () => given(it)) : given(it), baseFor = it => { if (!shared) return baseOf(it); const l = once(shared.all, 'bases', () => new Map()); return once(l, it, () => baseOf(it)); };
const talent = (h, id, l) => { if (!shared) return valuesOf(h, id, l); const o = once(shared.all, 'talents', () => new Map()); return once(o, id + l, () => valuesOf(h, id, l)); };
const asksFor = it => { if (!shared) return needsAttr(it); const l = once(shared.all, 'asks', () => new Map()); return once(l, it, () => needsAttr(it)); };
// What the hero has on average with this gear, its special effects counted by how often they work.
const usual = (g, gear, apart = false) => {
  const s = bare(g, gear); if (!s.fx && (!s.plus || apart)) return s; const m = mean(s, g.hero.lvl, { cast: castRate(s), spells: !!kind(g).calm, leaps: !!(g.hero.skills.lunge || g.hero.skills.step) });
  const turn = s.turn && !apart ? turnWorth(s.turn, g.hero.skills) : 0, kit = CLASSGEAR && !apart ? Kit.worthOf(s, g.hero.skills) : 0; if (turn) m.more = (m.more || 0) + turn; if (kit) m.more = (m.more || 0) + kit;
  const o = shared?.own.get(gear); if (!o || o.bare !== s) return derive(g, gear, null, m); return turn || kit ? o.whole ||= derive(g, gear, null, m) : o.apart ||= derive(g, gear, null, m);
};
// How good a set of gear is for one skill, without whatever happens to work right now. For everything that picks gear.
export function judged(g, gear, skill) { const m = { ...g, hero: { ...g.hero, gear, boons: null }, d: usual(g, gear) }; return { dps: (armed(m, skill) ? skillDamage(m, skill)?.dps || 0 : 0) + m.d.blast, tough: power(m, gear).tough, life: m.d.maxHp }; }
// The same against a certain enemy, with everything the item score needs.
export function tested(g, gear, tough = true) { const m = { ...g, hero: { ...g.hero, gear, boons: null }, d: usual(g, gear, true) }; return { m, tough: tough ? power(m, gear, m.d).tough : 1, s: m.d }; }
// Where the critical hits come from: [source, percent] for the chance and for the added damage.
export function critParts(g) {
  const s = stats(g), craft = valuesOf(g.hero, 'craft', skillLevel(g, 'craft')).crit, own = s.up.crit, few = (l, n = .004) => l.filter(([, v]) => v > n), gear = s.crit - HERO.crit - own - craft;
  return { spell: { crit: few([['base', HERO.crit], ['attributes', s.at.spellcrit], ['skills', craft], ['gear', gear]]), critd: few([['base', HERO.critDmg], ['attributes', s.at.spellcritd], ['gear', s.critd - HERO.critDmg]]) }, crit: [['base', HERO.crit], ['attributes', own], ['skills', craft], ['gear', s.crit - HERO.crit - own - craft]].filter(([, n]) => n > .004), critd: [['base', HERO.critDmg], ['gear', s.critd - HERO.critDmg]].filter(([, n]) => n > 0) };
}
export const armOf = it => it?.slot === 'weapon' ? BASES.weapon[it.b][5] : 'axe'; // a hero without a weapon swings like one with an axe
// The weapon type a hero fights with. Without a weapon it is the usual one of the class.
const armIn = (g, gear = g.hero.gear) => gear.weapon ? armOf(gear.weapon) : kind(g).bare || 'axe';
// The attack thrown or shot over a distance, or null for one that strikes: { range, speed, el }. A bow turns the plain attack of every class into a shot.
const thrown = (g, gear = g.hero.gear) => WEAPONS[armIn(g, gear)].shot || WEAPONS[armIn(g, gear)].bolt || kind(g).basic || null;
// Whether a skill works with the weapon in hand, and the types it asks for.
export const armed = (g, id, gear = g.hero.gear) => !SKILLS[id]?.arms || SKILLS[id].arms.includes(armIn(g, gear));
// Whether a weapon is of a kind the class uses, or one the hero holds already. Always true until skills ask for certain weapons.
export const suits = (g, it) => (!CLASSGEAR || Kit.mine(it, g.hero.cls)) && (!RANGED || it.slot !== 'weapon' || kind(g).likes.includes(armOf(it)) || (!!g.hero.gear.weapon && armOf(g.hero.gear.weapon) === armOf(it)));
export const twoHanded = it => !!it && it.slot === 'weapon' && !!WEAPONS[BASES.weapon[it.b][5]].two;
// `only` leaves out part of what gear gives, to show where a number comes from: 'flat' keeps the weapon and added damage, 'plus' keeps those and +skills.
const FLAT = ['fire', 'cold', 'storm'];
// `plus` are stats that come from outside the gear for now, such as effects that are working.
// Everything gear and skills can add, at nothing. more, less, ward, renew and blast come only from special effects.
const ZEROS = { spellp: 0, cast: 0, pstorm: 0, pcold: 0, spregen: 0, hailLong: 0, kites: 0, frontCd: 0, dmgp: 0, fire: 0, cold: 0, storm: 0, ias: 0, leech: 0, aceDmg: 0, aceLife: 0, aceSp: 0, aceCd: 0, acc: 0, skills: 0, defp: 0, life: 0, spirit: 0, rfire: 0, rcold: 0, rstorm: 0, rblight: 0, rall: 0, move: 0, might: 0, agility: 0, vigour: 0, focus: 0, find: 0, gold: 0, kill: 0, regen: 0, block: 0, cut: 0, thorns: 0, stunp: 0, big: 0, spkill: 0, learn: 0, reach: 0, stompR: 0, arcFull: 0, lungeCd: 0, slamRes: 0, spinLong: 0, sip: 0, holes: 0, kindle: 0, gash: 0, chillp: 0, backfire: 0, backgash: 0, backchill: 0, lifep: 0, rollCd: 0, cull: 0, elite: 0, cap: 0, capfire: 0, capcold: 0, capstorm: 0, capblight: 0, capphys: 0, nfire: 0, ifire: 0, ncold: 0, icold: 0, nstorm: 0, istorm: 0, nblight: 0, iblight: 0, nphys: 0, iphys: 0, oflat: 0, tphys: 0, tfire: 0, tcold: 0, tstorm: 0, tblight: 0, sleech: 0, spow: 0, spbase: 0, splamp: 0, wel: 0, spflat: 0, ownd: 0, owna: 0, alld: 0, armp: 0, twin: 0, pfire: 0, pblight: 0, dodge: 0, cripple: 0, nerve: 0, foot: 0, more: 0, less: 0, ward: 0, renew: 0, blast: 0, slow: 0, pierce: 0, sunder: 0, rend: 0, crit: 0, critd: 0 };
export function derive(g, gear, only = null, plus = null) {
  const h = g.hero, K = kind(g), s = { ...ZEROS, crit: HERO.crit, critd: HERO.critDmg };
  let min = 1, max = 3, aps = 1.2, def = 0;
  s.arm = WEAPONS[armIn(g, gear)]; s.guard = K.guard || 0;
  if (RENOWN.on && h.attr !== K.attr) { const { def: hard = 0, ...r } = shared ? once(shared.all, 'renown', () => renownStats(g.renown)) : renownStats(g.renown); def += hard; for (const x in r) s[x] += r[x]; }
  if (Family.FAMILY.on && g.family && h.attr !== K.attr) { const r = shared ? once(shared.all, 'kin', () => Family.kinStats(g)) : Family.kinStats(g); for (const x in r) s[x] += r[x]; }
  const both = twoHanded(gear.weapon), off = h.attr !== K.attr ? idleGear(g, gear) : null; s.spcrit = s.spcritd = s.iframe = 0;
  if (CODEX.on && h.attr !== K.attr) { const c = shared ? once(shared.all, 'codex', () => codexStats(g.codex)) : codexStats(g.codex); for (const x in c) s[x] += c[x]; }
  for (const k in gear) {
    const it = gear[k]; if (!it || off?.has(k) || (both && k === 'offhand')) continue; // no hand left for a shield
    const st = gives(it); for (const x in st) if (!only || FLAT.includes(x) || (only === 'plus' && x === 'skills')) s[x] += st[x];
    const b = baseFor(it);
    if (it.slot === 'weapon') { [min, max] = only ? [b[2], b[3]] : Own.edge(b, st); aps = b[4]; if (!only) { const w = WEAPONS[b[5]]; for (const x in w) if (x in s) s[x] += w[x]; } s.spbase = spellBase(it); } else if (b[2]) def += Own.plate(b, st);
    if (it.slot === 'offhand') { s.block += b[3]; s.wel += b[5] || 0; if (b[4] === 'lamp') { s.splamp = lampBase(it) * (1 + (only ? 0 : st.spow || 0) / 100); if (!only) s.spow -= st.spow || 0; } } // a lamp's percent counts for its own spell power only
  }
  if (!only) Village.honours(g, s); Own.pooled(s);
  const live = off ? Object.fromEntries(Object.entries(gear).filter(([k]) => !off.has(k))) : gear; s.fx = only ? null : carried(live, both); if (TURNS) s.turn = turnsOf(s.fx, h.forms); if (CLASSGEAR && (!only || only === 'plus')) s.plus = Kit.plusOf(live, both, h.cls); for (const x in plus) s[x] += plus[x];
  const lv = id => { const l = (h.skills[id] || 0) + (s.plus?.[id] || 0); return l ? l + s.skills : 0; }, a = {};
  for (const k in h.attr) a[k] = h.attr[k] + s[k];
  // Always-on skills. A class that lacks one gets its level 0 numbers, which add nothing.
  const on = id => talent(h, id, lv(id)), craft = on('craft'), hide = on('hide'), wind = on('wind'), tail = on('tail'), clear = on('clear');
  // What the attributes give: `up` through the weapon, `at` by themselves.
  const foe = s.foe = foeLvl(g), up = s.up = scaled(a, armIn(g, gear), foe), at = s.at = gains(a, h.lvl, foe); s.dodge += at.dodge; s.cripple += at.cripple;
  s.dmgp += up.dmg + craft.dmg; s.big += K.big || 0; s.spellp += K.spell(a); s.crit += craft.crit; s.scrit = s.crit + at.spellcrit + s.spcrit; s.scritd = s.critd + at.spellcritd + s.spcritd; s.crit += up.crit; s.kill += wind.kill; s.move += tail.move; s.spregen += tail.regen; s.cast += clear.cast;
  s.wound = on('wound'); s.stand = on('stand'); s.live = on('live'); s.charge = on('charge'); s.drench = lv('drench') ? on('drench') : { dmg: WET.storm, sec: 0 }; s.calm = K.calm ? K.calm.dmg + clear.calm : 0;
  if (CLASSGEAR && s.fx?.['paid-in-red']) { const v = s.fx['paid-in-red'] / 100, w = { ...s.wound, bleed: s.wound.bleed * 3 }, b = w.bleed / 100 * .9; s.ledger = v; s.ledgerUp = (v + b) / (1 + w.chance / 100 * b / 3); s.wound = { ...w, chance: 100 }; }
  if (RANGED) Rn.derive(s, on);
  s.min = min; s.max = max; s.aps = aps * tempo(s.ias - s.slow);
  s.def = (def + K.defence(a.agility)) * (1 + (s.defp + hide.def) / 100);
  s.armLvl = Math.max(1, gear.weapon?.il || h.lvl); s.rating = HIT.arm * s.armLvl + s.acc; s.sure = h.sure || 0; s.early = earlyHit(h.lvl); s.block = Math.min(F.blockCap, s.block);
  s.maxHp = Math.round((K.life(a.vigour, h.lvl) + s.life) * (1 + s.lifep / 100) * (1 + GAINS.lifep * a.vigour / 100) * (1 - (Pact.bound(g, 'thin')?.life || 0) / 100)); s.maxSp = Math.round(K.spirit(a.focus, h.lvl) + s.spirit);
  s.spRegen = K.spiritRegen(a.focus, s.maxSp) * (1 + s.spregen / 100); s.hpRegen = K.lifeRegen(s.maxHp) + s.maxHp * Math.min(MOST.regen, s.regen) / 100 + s.maxHp * (at.regen + s.renew) / 100;
  s.flask = HERO.flask + wind.flask + s.sip; s.speed = HERO.speed * (1 + Math.min(F.speedCap, s.move) / 100);
  s.attr = a;
  // tops: the most that counts, raised by a few uniques. low: what the peril takes from the full total, before the cap. x: what is left of the total, r: what counts.
  s.low = F.perilRes(Rift.resPeril(g)); const raw = Pact.bound(g, 'raw'); if (raw) s.low = { el: s.low.el + raw.el, phys: s.low.phys + raw.phys }; s.tops = { phys: Math.min(F.capMost.phys, F.physCap + s.capphys) }; for (const e of ['fire', 'cold', 'storm', 'blight']) s.tops[e] = Math.min(F.capMost.el, F.resistCap + s.cap + s['cap' + e]);
  for (const e of ['fire', 'cold', 'storm', 'blight']) { s['x' + e] = (K.res?.[e] || 0) + s['r' + e] + s.rall + hide.res - s.low.el; s['r' + e] = clamp(s['x' + e], -100, s.tops[e]); }
  return s;
}
// Critical chance from attributes counts against the level of the enemies: the most comes at FULL points for each of their levels, and what that is grows until level 100.
const foeLvl = g => Math.max(g.hero.lvl, zoneLevel(g.zone || 0, g.peril)), critAt = foe => FULL * foe, grownUp = foe => Math.min(1, foe / 100), most = arm => Math.max(...Object.values(SCALES[arm] || { x: 1 }));
const scaled = (a, arm, foe) => { const n = Object.entries(SCALES[arm] || {}).reduce((n, [k, x]) => n + a[k] * x, 0); return { dmg: n * SCALING.dmg, crit: MOST.attrCrit * grownUp(foe) * Math.min(1, n / most(arm) / critAt(foe)) }; };
// The points that bring an attribute to its maximum at a level, and what the hero's points give now.
export const fullAt = lvl => Math.max(GAINS.least, GAINS.each * lvl);
// What an attribute gives at most, and the points that take.
const topOf = (x, lvl, foe) => x === 'spellcrit' ? [GAINS.focus.spellcrit + (MOST.focusCrit - GAINS.focus.spellcrit) * grownUp(foe), critAt(foe)] : x === 'spellcritd' ? [GAINS.focus.spellcritd, critAt(foe)] : [Object.values(GAINS).find(o => o[x])[x], fullAt(lvl)];
let tops = { lvl: 0, foe: 0, l: [] }; // the same for every set of gear, so the last ones are kept
const gains = (a, lvl, foe) => { if (tops.lvl !== lvl || tops.foe !== foe) tops = { lvl, foe, l: Object.keys(GAINS).flatMap(k => Object.keys(GAINS[k] || {}).map(x => [k, x, ...topOf(x, lvl, foe)])) }; const o = {}; for (const [k, x, top, at] of tops.l) if (k in a) o[x] = top * Math.min(1, a[k] / at); return o; };
// Everything one attribute does: [{ id, now, next, max, need }]. next is with one more point, need the points missing to the maximum at this level. Without a maximum both are null.
export function attrFacts(g, k, gear = g.hero.gear) {
  const s = derive(g, gear), n = derive({ ...g, hero: { ...g.hero, attr: { ...g.hero.attr, [k]: g.hero.attr[k] + 1 } } }, gear), r = v => Math.round(v * 100) / 100, K = kind(g);
  const own = Object.keys(GAINS[k]).map(id => { const [max, at] = topOf(id, g.hero.lvl, s.foe); return { id, now: r(s.at[id]), next: r(n.at[id]), max: r(max), need: Math.max(0, Math.ceil(at - s.attr[k])) }; }), more = { agility: [['defence', a => K.defence(a.agility)]], vigour: [['life', (a, l) => K.life(a.vigour, l)], ['lifep', a => GAINS.lifep * a.vigour]], focus: [['spirit', (a, l) => K.spirit(a.focus, l)], ['spellpower', a => K.spell(a)]] }[k] || [];
return [...own, ...more.map(([id, f]) => ({ id, now: r(f(s.attr, g.hero.lvl)), next: r(f(n.attr, g.hero.lvl)), max: null, need: null })).filter(x => x.now || x.next)].map(f => ({ ...f, name: GIVES[f.id] }));
}
// How a weapon grows with this hero's attributes: [{ attr, grade, dmg, hit, crit }].
export function scaling(g, it, gear = g.hero.gear) {
  const s = derive(g, gear), a = s.attr, arm = armOf(it), n = Object.entries(SCALES[arm] || {}), all = scaled(a, arm, s.foe), sum = n.reduce((t, [k, x]) => t + a[k] * x, 0) || 1, r = v => Math.round(v * 10) / 10;
  return n.map(([attr, x]) => ({ attr, grade: GRADES.find(([, least]) => x >= least)[0], dmg: r(a[attr] * x * SCALING.dmg), crit: r(all.crit * a[attr] * x / sum) }));
}
// The chance to dodge ordinary blows and shots, by source, and against one kind of enemy at a level.
export const dodgeParts = (g, gear = g.hero.gear) => { const s = derive(g, gear); return [['attributes', s.at.dodge], ['gear', s.dodge - s.at.dodge]].filter(([, n]) => n > .004); };
// `mastery` is what knowing the kind adds, in points.
// Puzzles and the daily dungeon do without it, so that they are the same for everybody.
export const masteryDodge = (g, k) => g.puzzle ? 0 : EVADE.mastery * Math.min(1, (g.know[k] || 0) / loreSteps(k).tells);
export function dodgeAgainst(g, k, lvl) {
  const s = stats(g), base = s.dodge + (RANGED ? Rn.guarded(g) : 0), mastery = masteryDodge(g, k), level = clamp((g.hero.lvl - lvl) * EVADE.level, -EVADE.gap, EVADE.gap), all = base * (1 + level / 100) + mastery;
  return { chance: Math.min(EVADE.cap, all), base, mastery, level, cap: all > EVADE.cap ? EVADE.cap : null };
}
// A strong attack on the ground or a charge: only what mastery adds counts. True when the hero gets out of it unharmed.
const ducks = (g, k, n, src) => { const p = masteryDodge(g, k); if (!(p > 0) || rnd(g.rng.fight) * 100 >= p) return false; count(g, 'cut', 'dodge', n); evade(g, src); return true; };
const slips = (g, k, lvl) => { const n = k ? dodgeAgainst(g, k, lvl).chance : 0; return n > 0 && rnd(g.rng.fight) * 100 < n; };
// How much faster or slower attacks get from the modifiers, within limits.
const tempo = pct => 1 + clamp(pct, PACE.least, PACE.most) / 100;
// What a weapon's class does: the numbers for its card. Speed counts the modifiers on the weapon itself.
export function weaponFacts(it) {
  const b = BASES.weapon[it.b], w = WEAPONS[b[5]], [cls] = WEAPON_TEXT[b[5]], aps = b[4] * tempo((it.st.ias || 0) - (it.st.slow || 0)); if (w.bolt) return { cls, aps, reach: w.bolt.range, bolt: staffEl(it) }; if (!w.aps) return { cls, aps }; if (w.shot) return { cls, aps, reach: w.shot.range };
  const size = x => (SKILLS.arc.range + (x.reach || 0)) ** 2 * Math.acos(x.cone); return { cls, aps, reach: Math.round((1.7 + (w.reach || 0)) * 10) / 10, area: Math.round(20 * size(w) / size(WEAPONS.axe)) * 5 };
}
// The attribute a weapon asks for, or null: {might: 24}.
export function needsAttr(it) { if (it?.rq) return Kinds.asks(it.slot, rootOf(it), it.slot === 'weapon' ? armOf(it) : BASES[it.slot][it.b]?.[6] === 'vesper' ? 'vesper' : offhandKind(it), it.il); const w = it?.slot === 'weapon' && WEAPONS[armOf(it)].needs; return w ? { [w[0]]: Math.round(w[1] + w[2] * needsLevel(it)) } : null; }
export const needsRenown = it => it?.rq ? Kinds.renownFor(it.il) : 0;
// The places whose piece gives nothing for now, because the hero lacks the attribute it asks for.
export const idleGear = (g, gear = g.hero.gear) => Kinds.idle(g.hero.attr, gear, asksFor, gives);
// Whether the hero could wear an item, with the points alone or with what is worn now. A set is judged as a whole after that.
export const mayWear = (g, it) => !canWear(g, it, {}) || !canWear(g, it);
// Why the hero can't put an item on, or ''. What the rest of the gear adds to an attribute counts, what the item itself or the one it replaces adds doesn't.
export function canWear(g, it, gear = g.hero.gear) {
  if (CLASSGEAR && !Kit.mine(it, g.hero.cls)) return `Only for a ${HERO_TEXT[Kit.classOf(it)].name}`;
  if (needsLevel(it) > g.hero.lvl) return `Needs level ${needsLevel(it)}`;
  const need = needsAttr(it); for (const k in need) if (g.hero.attr[k] + Object.values(gear).reduce((n, x) => n + (x && x !== it && x.id !== it.id && x.slot !== it.slot ? given(x)[k] || 0 : 0), 0) < need[k]) return `Needs ${need[k]} ${ATTRS[k][0]}`;
  if (needsRenown(it) > renownOf(g).rank) return `Needs ${needsRenown(it)} Renown`;
  return '';
}
const worn = (g, it) => Object.values(g.hero.gear).some(x => x?.id === it.id);
// Rough strength used for the upgrade preview: damage a second and damage survivable.
export function power(g, gear = g.hero.gear, known = null) {
  const s = hitter(known || usual(g, gear), 'basic'), ml = here(g);
  
  const el = thrown(g, gear) && plainEl(g, gear), arm = Armour.against(s, g.hero.lvl, { lvl: ml }, el || 'phys'), dps = ((s.min + s.max) / 2 * (1 + s.dmgp / 100) * (1 + (el && s['p' + el] || 0) / 100) * (1 + s['t' + (el || 'phys')] / 100) * Armour.wears(s, el, ml) * (s.arm.shot ? flown(g) : 1) * arm.share + ['fire', 'cold', 'storm'].reduce((n, e) => n + s[e] * (1 + s['t' + e] / 100) * Armour.wears(s, e, ml), 0) * (s.arm.added || 1)) * (1 + s.crit * s.critd / 1e4) * s.aps * arm.chance;
  const land = hitChance(monRating(ml), ml, s.def, g.hero.lvl);
  const away = 1 - Math.min(EVADE.cap, s.dodge) / 100, taken = (1 - s.guard / 100) * keeps(s, 'less') * (.55 * away * (1 - s.block / 100) * letsIn(s, land, sheer(s, F.monDamage(ml) * mightOf(g).dmg * hardOf(g, null, null, ml).dmg)) + .45 * folded(s) / keeps(s, 'less') * (.5 + away / 2) * (1 - s.wel / 100) * (1 - (s.rfire + s.rcold + s.rstorm + s.rblight) / 400));
  // A caster's own spells, judged by a plain spell of the hero's level.
  const spell = kind(g).calm ? 2 * spellPower(s) * Math.max(...['fire', 'cold', 'storm', 'blight'].map(e => (1 + s['t' + e] / 100) * Armour.wears(s, e, ml))) * (1 + (s.spellp + (s.pstorm + s.pcold + s.pblight * .5) / 2) / 100) * (1 + s.skills * .09) * (1 + s.scrit * s.scritd / 1e4) * castRate(s) * (1 + s.spregen / 400) : 0;
  const more = extras(s), tough = s.maxHp / taken / (1 - Math.min(F.cutMost.elite, s.elite) / 300) / (1 - s.nerve / 300) * (1 + s.rollCd / 400) * (1 + s.hpRegen * 8 / s.maxHp) * (1 + s.at.ailment / 600) * (1 + (spell ? 0 : s.cripple) * .007);
  // Life steal doesn't count (Oki, 30 Dec 2026). By damage it once was 97% of the toughness past level 300, and armor counted for nothing.
  return { dps: (spell ? spell + dps * .1 : dps) * more + s.blast, tough };
}
// Everything about the hero besides the gear that the numbers for choosing gear depend on, as text. While it stays the same, the same gear has the same numbers (gear.js keeps them).
// Whatever stats, power or skillDamage reads new belongs in here too. tools/reuse.test.mjs notices what is missing.
export const gearless = g => { const h = g.hero, v = g.village; return JSON.stringify([h.cls, h.lvl, h.attr, h.skills, h.forms, h.sure, boosts(h), roared(g), h.nock > g.tick, Object.keys(SHRINES).map(id => blessed(g, id)), g.renown, g.family, g.codex, v && [v.hung, v.hung.map(id => v.heads[id]), v.built],
  foeLvl(g), here(g), zoneLevel(g.zone, g.peril), g.peril, mightOf(g), hardOf(g, null, null, here(g)).dmg, Rift.resPeril(g), Pact.bound(g, 'thin'), Pact.bound(g, 'raw'), !!g.puzzle, Object.keys(MONSTERS).filter(k => knows(g, k, 'edge'))]); };
const castRate = s => TPS / castTime(s), castTicks = pct => Math.max(4, Math.round(9 / (1 + pct / 100))), castTime = s => castTicks(s.cast);
// Whether weapon hits land on an enemy of this level, and where the hit rating comes from.
export const hitAt = (g, lvl) => F.lands(stats(g), lvl), hitParts = g => { const s = stats(g); return { all: s.rating, lvl: s.armLvl, weapon: s.rating - s.acc, rolls: s.acc, most: HIT.full * s.armLvl }; };
const ARMOUR = Armour.ARMOUR, monRating = F.monRating, hitChance = F.hit;
function fill(g) { g.d = null; const s = stats(g); g.hero.hp = s.maxHp; g.hero.sp = s.maxSp; }
export const xpNeed = F.xpNeed;
// The experience that fills the bar: to the next level, or to the next rank of Renown.
export const xpNext = g => RENOWN.on && atTop(g) ? RENOWN.cost(g.renown?.rank || 0) : xpNeed(g.hero.lvl);

// ---------- items ----------
// Which modifiers an item can roll: staves and wands have their own list.
// Gives a staff its kind: at is where between the least and the most its bonus lies.
function typed(it, el, at) {
  // Its element modifiers become those of its own kind, with their names.
  if (armOf(it) === 'staff') for (const q of ['t', 'n', 'i']) for (const e of ['fire', 'cold', 'storm', 'blight']) if (e !== el && it.st?.[q + e]) {
    const i = it.ti?.[q + e], tag = itemTag(it.slot, it.b), of = k => inName(affixOf(it, k, tag)?.[3][i] || ''); if (i != null) { if (it.rar === 1) it.name = it.name.replace(of(q + e), of(q + el)); it.ti[q + el] = i; delete it.ti[q + e]; }
    it.st[q + el] = it.st[q + e]; delete it.st[q + e]; break;
  }
  const was = fullName(it), [lo, hi] = staffRange(it.il, armOf(it)); it.own = { [STAVES[el]]: Math.round(lo + (hi - lo) * at) }; if (it.rar < 2 && !it.word) it.name = it.name.replace(was, baseName(it)); return it; }
// A new staff rolls its kind and its bonus. A wand has no bonus to roll, so its kind comes from its number: no luck is used up, and all other loot stays the same.
const kinded = (it, r) => it.slot !== 'weapon' ? it : armOf(it) === 'staff' ? typed(it, pick(r, Object.keys(STAVES)), rnd(r)) : armOf(it) === 'wand' ? typed(it, Object.keys(STAVES)[Math.imul(it.id + 1, 2654435761) >>> 30], 0) : it;
export { staffEl };
export const ownRoll = it => { if (it.slot && it.slot !== 'weapon') return Object.entries(it.own || {}).map(([k, v]) => ({ k, v, lo: v, hi: v })); const [lo, hi] = staffRange(it.il, armOf(it)); return Object.entries(it.own || {}).filter(([, v]) => v || hi).map(([k, v]) => ({ k, v, lo, hi })); };
export const itemTag = tagAt;
// full: a rare item gets all six modifiers it can have.
// make: how a chest item is better than a find. full: six modifiers. worst: without the lowest tier each modifier could have. second: the share that is left of the chance of the tier above it.
export function makeItem(g, il, rar, slot, base, only, make) {
  const r = g.rng.loot;
  if (rar === 3) {
    const can = UNIQUES.filter(u => u[3] <= il + 1 && (!slot || u[1] === slot) && (!only || u[6] === only));
    if (can.length) return makeUnique(g, il, TURNS ? weighted(r, can, u => oddsFor(g, u)) : pick(r, can));
    rar = 2;
  }
  return makePlain(g, il, rar, slot, base, make);
}
// The weight of every tier in `open`, lowest first.
export function tierWeights(open, make) {
  const w = open.map((_, i) => Math.pow(ODDS.tier, i)); if (!make?.worst || w.length < 2) return w;
  w[0] = 0; if (make.second == null || w.length < 3) return w; const rest = w.slice(2).reduce((n, x) => n + x, 0), p = w[1] / (w[1] + rest) * make.second; w[1] = rest * p / (1 - p); return w;
}
const oddsFor = (g, u) => (CLASSGEAR ? Kit.uniqueOdds(u[6], g.hero.cls) : null) ?? oddsOf(u);
function makeUnique(g, il, u) {
      const r = g.rng.loot, rar = 3, make = uniqueMake(u, il), range = uniqueStats(u, make, il), st = {}; for (const k in range) st[k] = int(r, ...range[k]);
      const it = { id: g.nextId++, slot: u[1], b: uniqueBase(u, make), rar, il, name: u[0], st, fx: rollFx(u[6], (lo, hi) => int(r, lo, hi)), gr: 50, ed: 2, tn: 2, hid: true, lore: u[5], u: u[6], ...(st.holes ? { holes: st.holes } : {}) }; rollBase(it, r); if (CLASSGEAR) { const sk = Kit.uniqueRoll(u[6], (lo, hi) => int(r, lo, hi)); if (sk) it.sk = sk; } bless(it, r); it.gr = gradeSpecial(it, range, st); return kinded(it, r);
}
// A light piece gets one of its two bonuses. New items ask for attributes and Renown.
const bless = (it, r) => { const l = Kinds.pair(it.slot, rootOf(it)); if (l) it.own = { ...l[Kinds.luck(r) % 2] }; if (Kinds.NEEDS.on) it.rq = 1; return it; };
// Armor pieces roll their base too.
const rollBase = (it, r) => { if (it.slot !== 'weapon' && BASES[it.slot][it.b][2]) it.br = Own.baseLuck(r); };
function makePlain(g, il, rar, slot, base, make) {
  const r = g.rng.loot, wanted = base != null;
  slot = slot || pick(r, ['weapon', 'weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'ring', 'ring', 'amulet', 'charm', 'charm']);
  if (slot === 'charm') rar = 1;
  if (!rar && (slot === 'ring' || slot === 'amulet')) rar = 1;
  const bases = dropRows(slot, il, () => true, slot === 'weapon');
  if (slot === 'offhand' && base == null) { const who = kind(g).calm ? 'caster' : 'other', k = rnd(r) >= DROPS.held[who] ? 'offhand' : pick(r, ['lamp', 'relic']), all = dropRows(slot, il, x => (x[4] || slot) === k), own = k === 'offhand' && rnd(r) < DROPS.vesper[who], part = all.filter(i => !!BASES.offhand[i][6] === own); base = pick(r, part.length ? part : all); }
  let mine = slot === 'weapon' && base == null && rnd(r) < DROPS.fits ? bases.filter(i => kind(g).likes.includes(BASES.weapon[i][5])) : bases;
  if (slot === 'weapon' && base == null) { const arm = pick(r, [...new Set(mine.map(i => BASES.weapon[i][5]))]); mine = mine.filter(i => BASES.weapon[i][5] === arm); } // first the class, so a class with many bases isn't found more often
  const b = base ?? pick(r, slot === 'weapon' ? dropRows(slot, il, x => x[5] === BASES.weapon[mine[0]][5]) : mine), tag = itemTag(slot, b), st = {}, tier = {}, used = [];
  const want = rar === 1 ? int(r, 1, 2) : rar === 2 ? make?.full ? 6 : int(r, 3, 6) : 0;
  const count = { p: 0, s: 0 }, cap = rar === 1 ? 1 : 3;
  while (used.length < want) {
    const can = AFFIXES.filter((a, i) => !RETIRED[i] && !Own.clash(a[0], st) && (a[0] !== 'holes' || rar === 2) && a[1].includes(tag) && !(a[0] in st) && !(a[5] && 'slow' in st) && count[a[2]] < cap && a[4][0][0] <= il); if (!can.length) break;
    const a = weighted(r, can, a => (ODDS.rare[a[0]] || ODDS.usual) * (a[5] ? ODDS.slowing : 1)), open = openTiers(a[4], il), odds = tierWeights(open, make), ti = weighted(r, open, i => odds[open.indexOf(i)]), v = int(r, ...spanAt(a[0], a[4][ti], il));
    st[a[0]] = v; tier[a[0]] = ti; count[a[2]]++; used.push([a, ti]); if (a[5]) { st.slow = int(r, ...a[5][ti]); tier.slow = a[0]; }
  }
  const sk = CLASSGEAR && !g.plain ? Kit.roll(g.hero.cls, slot, b, il, () => rnd(r), !wanted) : null, bn = fullName({ slot, b, il, ...(sk ? { sk } : {}) }); let name = bn;
  if (rar === 1) { const p = used.find(u => u[0][2] === 'p'), s = used.find(u => u[0][2] === 's'); name = `${p ? inName(p[0][3][p[1]]) + ' ' : ''}${bn}${s ? ' ' + inName(s[0][3][s[1]]) : ''}`; }
  if (rar === 2) name = `${pick(r, RARE_A)} ${pick(r, RARE_B[tag] || RARE_B[slot])}`;
  const it = { id: g.nextId++, slot, b, rar, il, name, st, ti: tier, gr: 0, ed: 2, tn: 2, hid: rar >= 2, ...(sk ? { sk } : {}) }, most = openHoles(it); if (st.holes > most) st.holes = most; rollBase(it, r); bless(it, r); if (rar) it.gr = Village.gradeOf(it);
  if (st.holes) it.holes = st.holes;
  return kinded(it, r);
}
// Where each value sits: the least and most of the tier it was rolled from, the best this kind of item can have at its level,
// and how much of the item's score it brings. least: the lowest it could have rolled at its level at all, part: how far from there to the best it got.
// main: the armor or damage, scored by the final number (itemscore.js). It holds the item's own percent, whose line then adds nothing.
export function rolls(it) {
  const list = Object.entries(it.st), main = mainOf(it), W = main?.weight || 0, inMain = k => main?.own && k === main.k, far = (v, a, b) => b > a ? clamp((v - a) / (b - a), 0, 1) : 1;
  if (it.rar === 3) {
    const w = UNIQUES.find(x => x[6] === it.u || x[0] === it.name), u = uniqueStats(w, uniqueMake(w, it.il), it.il), n = Object.entries(u).filter(([k, [a, b]]) => b > a && k in it.st && !inMain(k)).length + W || 1; if (main) { main.can = 50 * W / n; main.adds = main.can * main.score; }
    return { base: 50, open: 0, main, lines: list.map(([k, v]) => { const [lo, hi] = u[k] || [v, v], can = hi > lo && !inMain(k) ? 50 / n : 0; return { k, v, lo, hi, least: lo, best: hi, part: far(v, lo, hi), can, adds: can && can * (v - lo) / (hi - lo), ...(inMain(k) ? { inMain: true } : {}) }; }) };
  }
  const places = it.rar === 1 ? 2 : 6, can = 100 / (places + (main && it.slot !== 'weapon' ? WEIGHT.base : 0)), tag = itemTag(it.slot, it.b); if (main) { main.can = can * W; main.adds = main.can * main.score; }
  const lines = list.filter(([k]) => !(k === 'slow' && it.ti?.slow)).map(([k, v]) => {
    const a = affixOf(it, k, tag); if (!a) return { k, v, lo: v, hi: v, least: v, best: v, part: 1, tier: 1, of: 1, can: 0, adds: 0 };
    const open = tiersOn(a[4], it.il), top = Math.max(open.at(-1), it.ed === 2 && it.ti?.[k] || 0) /* found when that tier opened earlier */, i = Math.min(top, it.ti?.[k] ?? Math.max(0, a[4].findLastIndex((t, j) => j <= top && v >= t[1]))), [lo, hi] = spanAt(k, a[4][i], it.il), best = spanAt(k, a[4][top], it.il)[1], least = Math.min(lo, spanAt(k, a[4][open[0]], it.il)[0]), own = inMain(k), all = a[5] && [Math.min(...open.map(j => a[5][j][0])), Math.max(...open.map(j => a[5][j][1]))];
    return { k, v, lo, hi, least, best, part: far(v, least, best), ...(own ? { inMain: true } : {}), tier: top - i + 1, of: Math.max(open.length, top - i + 1), title: a[3][i], can: own ? 0 : can, adds: own ? 0 : can * worthOf(a, i, v, best, it.st.slow), ...(a[5] ? { with: [{ k: 'slow', v: it.st.slow, lo: a[5][i][0], hi: a[5][i][1], least: all[0], best: all[1], part: 1 - far(it.st.slow, ...all) }] } : {}) };
  });
  return { base: 0, open: it.rar ? places - lines.length : 0, can, main, lines };
}
export const needsLevel = it => Math.max(Math.min(HERO.maxLevel, BASES[it.slot][it.b][1]), ...(it.set || []).map(id => stoneOf(id).need));
// What an item sells for, and what it is worth to somebody who buys it: by its level, its rarity and how well it rolled. An unidentified one counts as average.
const rolled = it => 1 + PRICES.roll * ((it.hid || !it.rar ? 50 : clamp(it.gr || 0, 0, 100)) - 50) / 50;
export const price = it => Math.max(1, Math.round((PRICES.base + it.il) * PRICES.sell[it.rar] * rolled(it)));
export const valueOf = it => Math.round((PRICES.base + it.il) * PRICES.buy[it.rar] * rolled(it));
function improves(g, it) {
  if (it.hid || canWear(g, it) || !suits(g, it)) return false; const gear = planned(g), a = power(g, gear), b = power(g, { ...gear, [bestSlot(g, it)]: it }); return b.dps > a.dps || b.tough > a.tough;
}
const found = (g, it) => { const l = g.run.log; l.items++; l.worth += price(it); if (it.rar === 2) l.rare++; if (it.rar === 3) l.unique++; seeItem(g, it); Prog.stamp(g, it); };
// Picks an item up. False when it has to stay where it is.
// Great finds are kept from everything that sells, gives away or drops items by itself. How great a find is comes from outside: f(it) gives 0, or 1 to 3 for the
// top 5%, 1% and 0.1%. Items with `asc` (raised by the player) always count. over(g, it) says whether the hero keeps enough greater ones, which only the screens know. g.guard: from, the least that counts (0: off), and most, how many are kept.
export const GUARD = { from: 1, most: 25, sizes: [10, 25, 50, 100] };
let prize = null, over = null; export function plugPrize(f, o = null) { prize = f; over = o; }
export const guardOf = g => { const { from, most } = g.guard || {}; return { from: [0, 1, 2, 3].includes(from) ? from : GUARD.from, most: GUARD.sizes.includes(most) ? most : GUARD.most }; };
export function prized(it) { try { return it && prize?.(it) || 0; } catch { return 0; } }
export function guarded(g, it) { if (it?.asc) return true; const { from } = guardOf(g); if (!from || prized(it) < from) return false; try { return !over?.(g, it); } catch { return true; } }
// Sells something without being asked, and says so, for the list of sold items.
function sellFor(g, it, why) { const was = g.gold; sell(g, it.id); if (!g.bag.includes(it)) emit(g, { k: 'sold', it, gold: g.gold - was, why }); }
function take(g, it) {
  const great = guarded(g, it), wanted = great || it.rar >= g.filter.min;
  if (wanted && g.bag.length >= bagSize(g)) { // what the player marked as spare goes first, the least of it before the rest
    const spare = g.bag.filter(x => g.spares?.includes(x.id) && !x.lock && !x.cor && !queued(g, x.id) && !guarded(g, x)).sort((a, b) => a.rar - b.rar || a.gr - b.gr)[0]; if (spare) sellFor(g, spare, 'full');
  }
  if (wanted && g.bag.length >= bagSize(g)) {
    // A full bag gives up its least valuable item for a rarer one, never a unique. With automatic upgrades on, a common or magic item
    // also goes for any new one, unless it beats the gear worn now. A rare item without room stays on the ground, where Maud finds it.
    const worst = g.bag.reduce((w, x) => x.rar < 3 && !x.holes && !x.lock && !x.cor && !x.asc && !queued(g, x.id) && !(g.upgrade && improves(g, x)) && (!w || x.rar * 200 + x.gr < w.rar * 200 + w.gr) && !guarded(g, x) ? x : w, null);
    if (worst && (great || worst.rar < it.rar || it.rar === 3 || (g.upgrade && worst.rar < 2))) sellFor(g, worst, 'full'); else if (great || it.rar > 1) { emit(g, { k: 'noroom', it }); return false; } else { found(g, it); g.gold += price(it); return true; }
  }
  found(g, it);
  if (wanted) { g.bag.push(it); emit(g, { k: 'loot', it }); } else g.gold += price(it);
  return true;
}
export function sell(g, id) {
  const i = g.bag.findIndex(x => x.id === id); if (i < 0 || g.bag[i].lock) return;
  if (!g.bag[i].word) for (const s of g.bag[i].set || []) g.stones[s] = (g.stones[s] || 0) + 1; // the stones stay with the hero
  g.gold += price(g.bag[i]); g.bag.splice(i, 1);
}
export function reveal(g, id) {
  const it = g.bag.find(x => x.id === id); if (!it || !it.hid) return null;
  it.hid = false; Prog.note(g, it);
  seeItem(g, it); if (it.rar === 3) g.uniques[it.u] = Math.max(g.uniques[it.u] || 0, it.gr);
  if (it.rar === 2 && it.gr < g.filter.below && !guarded(g, it)) { sell(g, id); return { ...it, sold: true }; }
  return it;
}
// Gear changes anywhere, or only in town when GEAR.townOnly is on. Then a choice made out in a zone is kept, and carried out on the next visit or before the next zone.
// Life and spirit never rise from a change of gear, they are only cut to a smaller maximum.
export const canChange = g => !GEAR.townOnly || !!g.town || !g.run;
// Whether what lies in the stash can be put on right now, by the hero or the mercenary.
export const stashNear = g => canChange(g) && (!!g.town || !g.run || GEAR.stash);
// What no longer fits in the bag goes to the free places of the stash, starting with the ones that a change of gear just left. False when there are too few.
function tuck(g, used, left, gear = g.hero.gear) {
  const size = Math.max(g.bag.length, BAG - Object.values(gear).filter(i => i?.slot === 'charm').length);
  const tabs = g.stash.filter(t => !t.uniq).map(t => [t, t.items.filter(i => !used.has(i))]), from = tabs.filter(([t, l]) => l.length < t.items.length), over = stashNear(g) ? left.filter(i => !g.bag.includes(i)).slice(0, Math.max(0, left.length - size)) : [];
  if (left.length - over.length > size || over.length > tabs.reduce((n, [, l]) => n + STASH.size - l.length, 0)) return false;
  for (const it of over) [...from, ...tabs].find(([, l]) => l.length < STASH.size)[1].push(it);
  for (const [t, l] of tabs) t.items = l; for (const t of g.stash) if (t.uniq) t.items = t.items.filter(i => !used.has(i)); for (const it of over) left.splice(left.indexOf(it), 1); return true;
}
// Rules that change gear by themselves ask this first, so two of them can't swap back and forth.
export const gearReady = g => canChange(g) && !(g.gearAt > g.tick - GEAR.pause * TPS);
// What the hero will wear once the waiting changes are made.
export function planned(g) { const gear = { ...g.hero.gear }; for (const k in g.wait) { const it = g.bag.find(x => x.id === g.wait[k]); if (it) gear[k] = it; else delete gear[k]; if (twoHanded(it)) delete gear.offhand; } return gear; }
// Set aside for the hero to put on, or offered in an open trade: nothing may sell, store or wear these by itself.
export const offered = new WeakMap(), queued = (g, id) => Object.values(g.wait).includes(id) || !!offered.get(g)?.includes(id);
function changeGear(g) { const w = g.wait; g.wait = {}; for (const slot in w) if (w[slot]) equip(g, w[slot], slot); else unequip(g, slot); }
export function equip(g, id, slot) {
  const i = g.bag.findIndex(x => x.id === id); if (i < 0) { const it = stashNear(g) && g.stash.flatMap(t => t.items).find(x => x.id === id); if (it && !it.hid && !canWear(g, it)) wearSet(g, { [slot || bestSlot(g, it)]: id }); return; }
  const it = g.bag[i]; if (it.hid || canWear(g, it)) return;
  if (!canChange(g)) { slot = slot || bestSlot(g, it); for (const k in g.wait) if (g.wait[k] === id) delete g.wait[k]; g.wait[slot] = id; if (slot === 'offhand') { if (twoHanded(g.bag.find(x => x.id === g.wait.weapon))) delete g.wait.weapon; } else if (twoHanded(it)) delete g.wait.offhand; return; }
  if (it.slot === 'offhand' && twoHanded(g.hero.gear.weapon)) { emit(g, { k: 'hands' }); return; }
  const shield = twoHanded(it) && g.hero.gear.offhand; if (shield && g.hero.gear.weapon && g.bag.length >= bagSize(g)) { emit(g, { k: 'full' }); return; }
  if (shield) { delete g.hero.gear.offhand; g.bag.push(shield); }
  slot = slot || bestSlot(g, it);
  const old = g.hero.gear[slot];
  g.hero.gear[slot] = it; g.bag.splice(i, 1); if (old) g.bag.push(old);
  settle(g);
}
export function unequip(g, slot) {
  const it = g.hero.gear[slot]; if (!it || (it.slot !== 'charm' && g.bag.length >= bagSize(g))) return;
  if (!canChange(g)) { g.wait[slot] = 0; return; }
  delete g.hero.gear[slot]; g.bag.push(it); settle(g);
}
// A locked item is never sold and never moved by the optimize buttons.
export function lock(g, id) { const it = [...g.bag, ...Object.values(g.hero.gear), ...g.stash.flatMap(t => t.items)].find(x => x?.id === id); if (it) it.lock = !it.lock; }
// The best set from everything the hero owns, for damage, survival or both, judged by one main skill. The stash counts where its items can be worn.
// Changes nothing. Returns the gear and what it does, for a preview that wearSet can then put on.
export function optimize(g, how = 'balanced', skill = 'basic') {
  const [d, t] = OPTIMIZE[how], now = planned(g), slots = Object.keys(HOLDS), seen = new Set();
  const worth = gear => judged(g, gear, skill), rate = gear => { const w = worth(gear); return Math.pow(Math.max(w.dps, .01), d) * Math.pow(w.tough, t); };
  const pool = [...Object.values(now), ...g.bag, ...(stashNear(g) ? g.stash.flatMap(t => t.items) : [])].filter(i => i && !i.hid && (suits(g, i) || Object.values(now).includes(i)) && (mayWear(g, i) || (needsLevel(i) <= g.hero.lvl && Object.values(now).includes(i))) && !seen.has(i.id) && seen.add(i.id));
  // Climbs one change at a time, once from what is worn and once from nothing, since a two-handed weapon and a shield exclude each other.
  const climb = (gear, from = pool) => { let at = rate(gear); for (let pass = 0; pass < 6; pass++) { let moved = false;
    for (const s of slots) { if (gear[s]?.lock) continue; for (const it of from) {
      if (it.slot !== HOLDS[s] || Object.values(gear).some(x => x?.id === it.id) || (it.lock && !Object.values(now).includes(it))) continue;
      if ((s === 'offhand' && twoHanded(gear.weapon)) || (twoHanded(it) && gear.offhand?.lock)) continue;
      const next = { ...gear, [s]: it }; if (twoHanded(it)) delete next.offhand; const r = rate(next); if (r > at * 1.0001) { gear = next; at = r; moved = true; } } }
    if (!moved) break; } return gear; };
  const kept = Object.fromEntries(Object.entries(now).filter(([, i]) => i?.lock)), a = climb({ ...now }), b = climb(kept), c = climb({ ...b, ...(twoHanded(b.weapon) && !b.weapon.lock ? { weapon: undefined } : {}) });
  const e = RANGED && !twoHanded(kept.weapon) && pool.some(i => i.slot === 'weapon' && !twoHanded(i)) ? climb(kept, pool.filter(i => !twoHanded(i))) : a; // the best set without a two-handed weapon, which the others can miss
  const gear = [a, b, c, e].reduce((x, y) => rate(y) > rate(x) * 1.0001 ? y : x), changes = slots.filter(s => (gear[s]?.id || 0) !== (now[s]?.id || 0)).map(slot => ({ slot, from: now[slot] || null, to: gear[slot] || null }));
  return { gear, changes, before: worth(now), after: worth(gear), undo: Object.fromEntries(slots.map(s => [s, now[s]?.id || 0])) };
}
// Wears a set given as {slot: item id}, 0 for empty. In town at once, out in a zone on the next visit. Items the hero no longer has are passed over.
export function wearSet(g, ids) {
  const now = planned(g), want = Object.fromEntries(Object.keys(HOLDS).map(s => [s, ids[s] ?? now[s]?.id ?? 0]));
  if (!canChange(g)) { g.wait = {}; for (const s in want) if (want[s] !== (g.hero.gear[s]?.id || 0) && (!want[s] || g.bag.some(x => x.id === want[s]) || Object.values(g.hero.gear).some(x => x?.id === want[s]))) g.wait[s] = want[s]; return true; }
  const own = [...Object.values(g.hero.gear), ...g.bag, ...(stashNear(g) ? g.stash.flatMap(t => t.items) : [])].filter(Boolean), gear = {};
  for (const s in want) { const it = own.find(x => x.id === want[s]) || (want[s] ? now[s] : null); if (it && !Object.values(gear).includes(it)) gear[s] = it; }
  for (let again = true; again;) { again = false; for (const s of Object.keys(gear)) if (!worn(g, gear[s]) && canWear(g, gear[s], gear)) { if (now[s] && worn(g, now[s]) && !Object.values(gear).includes(now[s])) gear[s] = now[s]; else delete gear[s]; again = true; } }
  if (twoHanded(gear.weapon)) delete gear.offhand;
  const used = new Set(Object.values(gear)), left = own.filter(i => !used.has(i) && !g.stash.some(t => t.items.includes(i))); if (!tuck(g, used, left, gear)) return false;
  g.hero.gear = gear; g.bag = left; g.wait = {}; settle(g); return true;
}
const HOLDS = { weapon: 'weapon', offhand: 'offhand', helm: 'helm', body: 'body', hands: 'hands', belt: 'belt', feet: 'feet', amulet: 'amulet', ring: 'ring', ring2: 'ring', charm: 'charm', charm2: 'charm', charm3: 'charm' };
export function unqueue(g, slot) { delete g.wait[slot]; }
const TWINS = { ring: ['ring', 'ring2'], charm: ['charm', 'charm2', 'charm3'] };
// Where an item does the most good: an empty place, or in place of the weakest twin.
export function bestSlot(g, it) {
  const gear = planned(g), all = TWINS[it.slot]; if (!all) return it.slot;
  const free = all.find(k => !gear[k]); if (free) return free;
  const worth = k => { const p = power(g, { ...gear, [k]: it }); return p.dps * p.tough; };
  return all.reduce((a, b) => worth(b) > worth(a) ? b : a);
}
// An attack in progress ends when its skill came from the gear that was just taken off.
function settle(g) { g.d = null; g.gearAt = g.tick; const s = stats(g), a = g.hero.act; if (a && SKILLS[a.id] && !skillLevel(g, a.id)) g.hero.act = null; g.hero.hp = Math.min(g.hero.hp, s.maxHp); g.hero.sp = Math.min(g.hero.sp, s.maxSp); }

// ---------- choices ----------
export function addAttr(g, k, n = 1) { n = Math.min(n, g.hero.attrPts); if (n > 0 && k in g.hero.attr) { g.hero.attr[k] += n; g.hero.attrPts -= n; g.d = null; } }
export function canLearn(g, id) { const h = g.hero; return SKILLS[id].hero === h.cls && SKILLS[id].needs.every(n => h.skills[n]) && h.skillPts > 0 && h.lvl >= SKILLS[id].req && (h.skills[id] || 0) < Math.min(MAX_SKILL, h.lvl - SKILLS[id].req + 1); }
export function learn(g, id) {
  if (!canLearn(g, id)) return;
  const h = g.hero, first = !h.skills[id]; h.skills[id] = (h.skills[id] || 0) + 1; h.skillPts--; h.put = id; g.d = null;
  if (first) suggest(g, id);
}
// Adds the usual rule for a skill, if there is a place for it. True when it did.
export function suggest(g, id) {
  const h = g.hero; if (!SUGGESTED[id] || g.rules.some(r => r.a === id) || g.rules.length >= Math.min(DEFAULTS, ruleSlots(h.lvl))) return false;
  const order = Object.keys(SUGGESTED), at = g.rules.findIndex(r => (r.c === 'always' && r.a !== 'avoid') || order.indexOf(r.a) > order.indexOf(id));
  g.rules.splice(at < 0 ? g.rules.length : at, 0, structuredClone(SUGGESTED[id])); return true;
}
// Spends skill points for the player when g.auto names a skill, or 'balanced'. Off when it is null.
// One skill: first what leads to it, then the skill itself, then the skills that strengthen it. Points wait for a skill that opens soon.
export function setAuto(g, v) { g.auto = v === 'balanced' || SKILLS[v]?.hero === g.hero.cls ? v : null; autoPoints(g); }
function autoPoints(g) { for (let k = 0; g.auto && g.hero.skillPts > 0 && k < 60; k++) { const id = nextPoint(g); if (!id) return; learn(g, id); } }
export function nextPoint(g, goal = g.auto) {
  const h = g.hero, lv = id => h.skills[id] || 0;
  if (goal === 'balanced') return Object.keys(SKILLS).filter(id => SKILLS[id].hero === h.cls && canLearn(g, id)).sort((a, b) => lv(a) - lv(b) || SKILLS[a].req - SKILLS[b].req)[0] || null;
  const path = [], walk = id => { for (const n of SKILLS[id].needs) walk(n); if (!path.includes(id)) path.push(id); }; walk(goal);
  const first = path.find(id => !lv(id)); if (first && canLearn(g, first)) return first;
  if (first && SKILLS[first].req - h.lvl < 5 && h.lvl < SKILLS[first].req) return null;
  if (canLearn(g, goal)) return goal;
  const help = SKILLS[goal].syn?.map(s => s[0]) || [], ready = id => canLearn(g, id) ? id : SKILLS[id].needs.find(n => !lv(n) && canLearn(g, n));
  for (const id of help.sort((a, b) => lv(a) - lv(b))) { const r = ready(id); if (r) return r; }
  return lv(goal) < Math.min(MAX_SKILL, h.lvl + 3 - SKILLS[goal].req) ? null : path.find(id => canLearn(g, id)) || nextPoint(g, 'balanced');
}
// Taking every point back: always free while RESPEC.free is on. Otherwise free once after the first leader falls, then for a shard, or for a level.
export const resetBy = g => RESPEC.free || g.freeReset > 0 ? 'free' : g.shards > 0 ? 'shard' : g.hero.lvl > 2 ? 'level' : null;
export function reset(g, by = resetBy(g)) {
  const h = g.hero;
  if (by === 'free' && RESPEC.free) {} else if (by === 'free' && g.freeReset > 0) g.freeReset--; else if (by === 'shard' && g.shards > 0) g.shards--; else if (by === 'level' && h.lvl > 2) { h.lvl--; h.xp = 0; h.attrPts -= HERO.perLevel.attr; h.skillPts -= HERO.perLevel.skill; } else return false;
  for (const k in h.skills) h.skillPts += h.skills[k];
  const base = kind(g).attr; for (const k in base) { h.attrPts += h.attr[k] - base[k]; h.attr[k] = base[k]; }
  h.skills = {}; h.act = null; settle(g); return true;
}
// Where the points are, for a build to remember, and what going back to that would take: null when no spent point has to move,
// otherwise the price of a reset, or 'no' when the hero can't pay it.
export const pointsNow = g => ({ skills: { ...g.hero.skills }, attr: { ...g.hero.attr } });
export function pointsCost(g, p) { const h = g.hero, over = (now, want) => Object.keys(now).some(k => now[k] > (want[k] || 0)); return over(h.skills, p.skills) || over(h.attr, p.attr) ? resetBy(g) || 'no' : null; }
// Spends the points that way. Without a yes to a needed reset it changes nothing and says false. Points the hero has gained since stay free.
export function usePoints(g, p, yes = false) {
  if (pointsCost(g, p) && !(yes && reset(g))) return false;
  const h = g.hero, rules = g.rules; g.rules = [...rules]; // a first point suggests a rule, which a build brings itself
  for (let on = true; on;) { on = false; for (const id in p.skills) while (SKILLS[id] && (h.skills[id] || 0) < p.skills[id] && canLearn(g, id)) { learn(g, id); on = true; } }
  for (const k in p.attr) addAttr(g, k, p.attr[k] - (h.attr[k] || 0)); g.rules = rules; return true;
}
// In somebody else's room the host's choice counts, so a guest's choice is only a suggestion that the others can see.
export function travel(g, z) { if (Trial.inTrial(g)) { if (g.run?.over) { finish(g); return true; } if (!ZONES[z]) return false; Trial.leaveTrial(g); } if (g.chart && !g.guest) { if (g.run?.over) { finish(g); return true; } if (!ZONES[z]) return false; Chart.leaveChart(g); } if (Rift.inRift(g)) { if (g.run?.over) { finish(g); return true; } if (!ZONES[z]) return false; Rift.leaveRift(g); } if (!canReach(g, z) || waits(g, z)) return false; if (g.guest) { g.pick = z; return true; } leaveLoot(g); g.zone = z; g.losses = 0; g.run = null; g.town = null; return true; }
// One visit to a zone at a peril of the player's choice. The route goes on after it.
export function visit(g, z, p) { if (g.guest || !(p >= 1 && p <= perilOpen(g)) || !canReach(g, z, p) || waits(g, z)) return false; if (p !== g.peril) { leaveLoot(g); const keep = g.policy; g.policy = 'route'; setPeril(g, p); g.policy = keep; } return travel(g, z); }
// A waypoint wakes on the first visit. A zone can be reached by its waypoint, or on foot from a neighbour that has one.
export const hasWaypoint = (g, z) => z < g.unlocked || !!g.way[z];
export const reached = (g, z) => Number.isInteger(z) && z >= 0 && z <= g.unlocked && (hasWaypoint(g, z) || ZONES[z].links.some(l => l.to >= 0 && hasWaypoint(g, l.to) && linkOpen(g, l)));
// Whether a zone is open in a peril. reached: it has been reached in some peril.
export const canReach = (g, z, p = g.peril) => reached(g, z) && (!!g.guest || zoneOpen(g, z, p));
const linkOpen = (g, l) => l.shut == null || !!g.way[l.shut];
// Whether a gate can be walked through now. The way on opens when the zone is cleared, a far gate once its other side has been visited.
export const gateOpen = (g, l, p = g.peril) => l.deep ? !!g.run?.over : l.to < 0 || (l.to <= g.unlocked && linkOpen(g, l) && (!!g.guest || zoneOpen(g, l.to, p)) && !waits(g, l.to));
// Items still on the ground when a zone ends. The scavenger in town picks them up and sells them back, the best ones first.
// They stay with her until the hero has been in town, and for some zones after that.
export function leaveLoot(g) { for (const i of g.run?.items || []) if (i.stone && !i.got) takeStone(g, i); else if (i.chart && !i.got) { i.got = 1; Chart.takeChart(g, i.chart); } /* a stone or a map is never left behind */ const got = (g.run?.items || []).filter(i => i.it && !i.got && i.it.rar); if (!got.length) return; for (const i of got) i.got = 1;
  // With more than she can hold, great finds stay first, then upgrades for the hero, then the rarest, then the highest level.
  const all = [...(g.lost || []), ...got.map(i => ({ it: i.it, till: g.runs + LOST.zones }))].map(l => [(guarded(g, l.it) ? 2 : 0) + (improves(g, l.it) ? 1 : 0), l]).sort(([a, x], [b, y]) => b - a || y.it.rar - x.it.rar || y.it.il - x.it.il).map(([, l]) => l);
  g.lost = all.slice(0, LOST.most); emit(g, { k: 'left', n: got.length, have: g.lost.length, most: LOST.most, gone: all.length - g.lost.length });
}
// The same for a save, without touching the game that goes on.
function landed(g) { const n = { ...g, ev: null, d: null, hero: { ...g.hero }, run: { ...g.run, items: g.run.items.map(i => ({ ...i })) }, stones: { ...g.stones }, charts: [...(g.charts || [])], lost: [...(g.lost || [])], seen: structuredClone(g.seen || {}) }; leaveLoot(n); return { stones: n.stones, charts: n.charts, lost: n.lost, gold: n.gold }; }
// A cleared zone has passed: what the hero saw in her list goes in time, and teammates may buy. A great find waits for as long as she has room, and is the hero's alone until it was seen.
function keepLost(g) { g.lost = (g.lost || []).map(l => [l, guarded(g, l.it)]).filter(([l, great]) => great || !l.seen || l.till > g.runs).map(([l, great]) => ({ ...l, open: l.open || !great || !!l.seen })); }
export const lostPrice = (it, mate) => Math.round(valueOf(it) * LOST.price * (mate ? LOST.mate : 1));
export function buyLost(g, id) { const i = (g.lost || []).findIndex(l => l.it.id === id), it = g.lost?.[i]?.it; if (!it || !g.town || g.gold < lostPrice(it) || g.bag.length >= bagSize(g)) return false; pay(g, lostPrice(it)); g.lost.splice(i, 1); g.bag.push(it); seeItem(g, it); return true; }
// The player looked at her list: from now on each find waits for some more zones.
export function sawLost(g) { for (const l of g.lost || []) if (!l.seen) { l.seen = 1; l.till = g.runs + LOST.zones; } }
// Lets teammates have it. Without teammates the find is simply dropped from the list.
export function passLost(g, id) { const l = g.lost?.find(l => l.it.id === id); if (!l) return; if (g.mates || g.guest) l.open = true; else g.lost = g.lost.filter(x => x !== l); }
// The route: only these zones, in this order of depth, round and round.
export function setRoute(g, list) { if (Trial.inTrial(g)) return Trial.aside(g, () => setRoute(g, list)); if (g.chart && !g.guest) return Chart.aside(g, () => setRoute(g, list)); if (Rift.inRift(g)) return Rift.aside(g, () => setRoute(g, list)); if (!g.guest) g.road = null; g.stops = null; g.route = [...new Set(list)].filter(z => reached(g, z)).sort((a, b) => a - b); if (g.guest) { g.policy = g.route.length ? 'route' : 'advance'; return; } if (g.route.length) { g.policy = 'route'; if (!g.route.includes(g.zone)) { if (g.run) leaveLoot(g); g.zone = g.route[0]; g.run = null; g.town = null; } } else g.policy = 'advance'; g.losses = 0; }
export function addRule(g, r = { c: 'always', a: 'attack', t: 'near' }) { if (g.rules.length < rulePlaces(g)) g.rules.push(structuredClone(r)); } // r can be unfinished: { c: '', a: '', t: 'near' }
// Part 0 is the rule's own condition. Further parts sit in `more`, each joined by j: 'and' or 'or'.
// How a condition compares: one of the five signs. Rules from before the player could choose have none, or 'over' and 'under', and keep their meaning.
const SIGN = { life: '<', dry: '<', flasks: '<', vials: '<', mlife: '<', hurt: '<', few: '<', far: '>', bag: '>=', crowd: '>=', group: '>=', spirit: '>=', resist: '>=', blow: '>=', speed: '>=', alone: '<=', quick: '<=', chest: '<=', shrine: '<=', edge: '<=', exit: '<=' };
export const signOf = c => ['>', '<', '=', '!=', '<=', '>='].includes(c.op) ? c.op : c.op === 'over' ? (c.c === 'far' ? '>' : '>=') : c.op === 'under' ? (c.c === 'far' || c.c === 'alone' ? '<=' : '<') : c.c === 'speed' && c.st === 'under' ? '<' : SIGN[c.c] || '>=';
// "=" takes the number's own step as close enough, since a share of life is hardly ever exactly 50%.
function compare(c, v) { const n = c.n; switch (signOf(c)) { case '>': return v > n; case '<': return v < n; case '<=': return v <= n; case '=': case '!=': return Math.abs(v - n) <= (limits(c)?.[2] || 1) / 2 === (signOf(c) === '='); default: return v >= n; } }
// The lowest and highest number of a condition, the size of a step and the usual value, for percent or plain numbers.
export const limits = c => c.u === 'flat' && CONDITIONS[c.c].flat || CONDITIONS[c.c].n;
const part = (r, p) => p ? r.more?.[p - 1] : r;
export function editRule(g, i, k, v, p = 0) {
  const r = g.rules[i], c = r && part(r, p); if (!c) return;
  if (k === 'a' || k === 't') { r[k] = v; return; }
  if (['min', 'max', 'step', 'known', 'keep', 'dir'].includes(k)) { if (v == null || v === false) delete r[k]; else r[k] = v; return; }
  if (k === 'not') { if (v) c.not = true; else delete c.not; return; }
  c[k] = v;
  if (k === 'c') { delete c.not; const d = CONDITIONS[v]; c.n = d.n ? d.n[3] : undefined; c.el = d.el; if (d.mod) c.mod = MOD_IDS[0]; else delete c.mod; if (d.st) c.st = d.st; else delete c.st; delete c.op; delete c.u; delete c.r; }
  if (k === 'u') c.n = limits(c)[3];
  if (k === 'n') { const n = limits(c); c.n = clamp(+v || 0, n[0], n[1]); }
}
export function joinRule(g, i, j, empty) { const r = g.rules[i]; if (r && 1 + (r.more?.length || 0) < MAX_JOINED) (r.more ||= []).push(empty ? { j, c: '' } : { j, c: 'life', n: CONDITIONS.life.n[3] }); }
export function splitRule(g, i, p) { const r = g.rules[i]; if (!r?.more) return; r.more.splice(p - 1, 1); if (!r.more.length) delete r.more; }
// ---------- stash and merchant ----------
export const newStash = () => Array.from({ length: STASH.start }, (_, i) => ({ name: `Tab ${i + 1}`, items: [] }));
// A tab with `uniq` holds only revealed uniques, up to keep.n of each, and has no other limit. It stays the last one and doesn't count as a tab.
const fitsTab = (t, it) => t.uniq ? it.rar === 3 && !it.word && !it.hid && t.items.filter(x => x.u === it.u).length < clamp(t.keep?.n || 1, 1, STASH.copies) : t.items.length < STASH.size;
export function stow(g, id, tab = 0) { const t = g.stash[tab], i = g.bag.findIndex(x => x.id === id); if (!stashNear(g) || !t || i < 0 || !fitsTab(t, g.bag[i])) return false; const [it] = g.bag.splice(i, 1); for (const k in g.wait) if (g.wait[k] === id) delete g.wait[k]; t.items.push(it); return true; }
export function fetch(g, id) { const t = g.stash.find(t => t.items.some(x => x.id === id)); if (!stashNear(g) || !t || g.bag.length >= bagSize(g)) return false; g.bag.push(t.items.splice(t.items.findIndex(x => x.id === id), 1)[0]); return true; }
export function addTab(g, name) { const n = g.stash.filter(t => !t.uniq).length; if (n >= STASH.tabs) return false; g.stash.splice(n, 0, { name: name || `Tab ${n + 1}`, items: [] }); return true; }
// The stash travels between heroes, so its items take numbers this hero has not used.
export function adopt(g, stash) { g.stash = stash; for (const t of stash) for (const it of t.items) bestow(it).id = g.nextId++; seeAll(g); return g; }
export const askingPrice = valueOf;
// New goods come in on a timer of play, so walking in and out changes nothing.
export function goods(g) {
  if (g.shop && g.tick < g.shop.until) return g.shop.items;
  const items = stock(g, SHOP.rar); g.shop = { until: g.tick + SHOP.every * TPS, items }; emit(g, { k: 'goods' }); return items;
}
// Fills the merchant's shelves. of: the kind of item that the first `part` of them are.
function stock(g, rar, of = null, part = 0) {
  const il = zoneLevel(g.unlocked, g.peril) + SHOP.above, loot = g.rng.loot, items = [], n = SHOP.goods + Village.shelves(g); g.rng.loot = g.rng.shop;
  for (let i = 0; i < n; i++) { const k = weighted(g.rng.shop, [0, 1, 2, 3], k => rar[k]), it = of && i < n * part ? itemOf(g, il, k, of) : makeItem(g, il, k); it.hid = false; items.push(it); }
  g.rng.loot = loot; return items;
}
export function buy(g, id) { const i = goods(g).findIndex(x => x.id === id), it = g.shop.items[i]; if (!g.town || !it || g.bag.length >= bagSize(g) || g.gold < askingPrice(it)) return false; pay(g, askingPrice(it)); g.shop.items.splice(i, 1); g.bag.push(it); seeItem(g, it); return true; }
// Sends the automatic hero to town as soon as nothing is in the way. It waits there until told to go.
export function callTown(g) { if (g.puzzle || g.town || !g.run) return; if (sealed(g)) { emit(g, { k: 'no', id: 'portal', why: 'floor' }); return; } if (g.manual) g.input.portal = true; else g.called = !g.called; }

// ---------- town ----------
function pay(g, n) { g.gold -= n; if (g.run) g.run.log.cost += n; }
// The belt has a fixed number of places. The player decides how many of them hold spirit flasks.
export const beltSize = g => HERO.flasks.most + Family.kinFlasks(g);
export const places = (g, kind) => kind === 'spirit' ? g.vials : beltSize(g) - g.vials;
const held = kind => kind === 'spirit' ? 'vials' : 'flasks';
export function setVials(g, n) { if (!canChange(g)) return false; g.vials = clamp(Math.round(n), 0, beltSize(g)); const h = g.hero; h.flasks = Math.min(h.flasks, places(g)); h.vials = Math.min(h.vials, places(g, 'spirit')); if (g.town) fillFlasks(g); return true; }
// The town fills every flask for nothing, on arrival and when the split changes there.
export function fillFlasks(g) { for (const kind of ['life', 'spirit']) { const k = held(kind), most = places(g, kind); if (g.hero[k] < most) { g.hero[k] = most; see(g, 'goods', kind); } } }
// One more flask, of the kind that is shorter of its share.
function addFlask(g) {
  if (g.puzzle) return false;
  const h = g.hero, lack = kind => places(g, kind) ? 1 - h[held(kind)] / places(g, kind) : 0, kind = lack('spirit') > lack() ? 'spirit' : 'life'; if (!lack(kind)) return false;
  h[held(kind)]++; see(g, 'goods', kind); emit(g, { k: 'flaskgain', kind }); return true;
}
// In the rift only a boss gives flasks back, one of each kind.
function backFlasks(g) { const h = g.hero; for (const kind of ['life', 'spirit']) if (h[held(kind)] < places(g, kind)) { h[held(kind)]++; emit(g, { k: 'flaskgain', kind }); } }
// Flasks fill up again very slowly, and faster with every kill.
// How far the next flask of each kind has filled, 0 to 1, and whether there is room for one. A kill moves it on by REFILL.kill seconds.
function refill(g, secs) { if (g.puzzle || g.run?.rift) return; const h = g.hero; for (const kind of ['life', 'spirit']) { if (h[held(kind)] >= places(g, kind)) { h.refill[kind] = 0; continue; } if ((h.refill[kind] += secs / REFILL.secs) >= 1) { h.refill[kind] = 0; h[held(kind)]++; emit(g, { k: 'flaskgain', kind }); } } }
function drink(g, kind) { const h = g.hero; if (Pact.bound(g, 'dry') || h[held(kind)] <= 0 || (kind === 'spirit' ? h.flow > 0 : h.heal > 0)) return false; h[held(kind)]--; g.run.log.flasks++; count(g, 'used', kind, 1); if (kind === 'spirit') h.flow = 1.5 * TPS; else { h.heal = 1.5 * TPS; cure(h, 'blight'); } spur(g, 'flask'); emit(g, { k: 'flask', kind }); return true; }

// ---------- gambling ----------
// Gold from the game for a random item of one kind. It is revealed at once.
export const GAMBLES = Object.keys(GAMBLE).filter(k => GAMBLE[k].of);
// One exact slot can be picked too, where its group has several. It has the odds of the group and costs more.
const groupOf = kind => GAMBLES.find(k => GAMBLE[k].of.includes(kind)); export const GAMBLE_SLOTS = GAMBLES.filter(k => GAMBLE[k].of.length > 1).flatMap(k => GAMBLE[k].of);
// high: high stakes, better chances for more gold and a gem. Not for charms, which are always magic.
export const gambleOdds = (kind, high) => { if (kind === 'charm') return { magic: 100 }; const { unique, rare } = high ? GAMBLE.high : GAMBLE; return { unique, rare, magic: 100 - unique - rare }; };
export const LAST_ZONE = ZONES.length - 1;
export const highOpen = g => g.hero.lvl >= HERO.maxLevel, highKind = kind => kind !== 'charm';
// The gem that high stakes take: of the Radiant ones, the kind the hero has most of. null: none left.
export const STAKES = STONES.filter(s => s.kind === 'gem' && s.level === GAMBLE.high.gem).map(s => s.id), stakeGem = g => STAKES.filter(id => g.stones[id] > 0).sort((a, b) => g.stones[b] - g.stones[a])[0] || null;
// The highest item level that fell for this hero, in fights, chests and rifts. What is bought, gambled or given doesn't count.
export const topFound = g => Math.max(1, g.found || 0);
// The highest item level this hero could wear: its own level, and at the highest one what its Renown allows.
export const wearLevel = g => { const top = g.hero.lvl; if (top < HERO.maxLevel) return top; let l = Math.max(top, topFound(g)); while (l > top && Kinds.renownFor(l) > renownOf(g).rank) l--; return l; };
// The level that gambling goes by is the lower of the two.
export const gambleLevel = g => Math.min(topFound(g), wearLevel(g));
export const gambleLevels = g => { const l = gambleLevel(g); return [Math.max(1, l - GAMBLE.below), l]; };
// Whether the hero could ever wear it as it is now, with other attribute points at most.
const fitting = (g, it) => (!CLASSGEAR || Kit.mine(it, g.hero.cls)) && needsLevel(it) <= g.hero.lvl && needsRenown(it) <= renownOf(g).rank;
export const gamblePrice = (g, kind, high, level = gambleLevel(g)) => Math.round(GAMBLE.price(level) * (high ? GAMBLE.high.price : 1) * (GAMBLE_SLOTS.includes(kind) ? GAMBLE[groupOf(kind)].price * GAMBLE.exact : GAMBLE[kind].price));
export function gamble(g, kind, high = false) {
  const exact = GAMBLE_SLOTS.includes(kind); if (!(exact || GAMBLES.includes(kind)) || !g.town || g.bag.length >= bagSize(g) || g.gold < gamblePrice(g, kind, high)) return null;
  const gem = high ? stakeGem(g) : null; if (high && (!gem || !highOpen(g) || !highKind(kind))) return null;
  const r = g.rng.shop, il = int(r, ...gambleLevels(g)), odds = gambleOdds(kind, high), x = rnd(r) * 100; let of = exact ? [kind] : GAMBLE[kind].of, rar = x < odds.unique ? 3 : x < odds.unique + odds.rare ? 2 : 1;
  // A unique comes from the slots that have one at this level. Without any it is a rare item.
  if (rar === 3) { const can = of.filter(s => UNIQUES.some(u => u[1] === s && u[3] <= il + 1)); if (can.length) of = can; else rar = 2; }
  const loot = g.rng.loot; g.rng.loot = r; let it = makeItem(g, il, rar, pick(r, of)); for (let i = 0; i < 40 && !fitting(g, it); i++) it = makeItem(g, il, i < 30 ? rar : Math.min(rar, 2), pick(r, of)); g.rng.loot = loot; it.hid = false;
  pay(g, gamblePrice(g, kind, high)); if (gem) give(g, gem, -1); g.bag.push(it); seeItem(g, it); emit(g, { k: 'gamble', it, kind }); return it;
}
export function sellJunk(g) { for (const it of [...g.bag]) if (!it.hid && !it.holes && !it.cor && !it.asc && it.rar < g.sellBelow && !queued(g, it.id) && !guarded(g, it)) sellFor(g, it, 'town'); }
// During a rift run there is no way to town.
export const sealed = g => !!g.run?.rift && !g.puzzle;
function openPortal(g) { const h = g.hero; if (sealed(g) || g.puzzle || h.cd.portal > g.tick) return false; h.act = { id: 'portal', t: 0, len: TOWN.cast * TPS, at: 1e9, tgt: 0 }; emit(g, { k: 'cast', id: 'portal' }); return true; }
function leaveForTown(g) {
  const h = g.hero, run = g.run; g.spree = false; h.act = null; run.shots = []; run.marks = []; run.fields = []; enterTown(g);
  // Whoever was chasing goes home, and a boss recovers, so a portal is never a way to win a fight.
  if (!g.guest && !mateStands(g)) for (const m of run.mons) if (m.hp > 0) { if (bossy(m)) { m.hp = m.max; m.wake = false; m.act = null; } else if (m.wake) giveUp(g, m); m.x = m.px = m.home.x; m.y = m.py = m.home.y; m.back = null; }
  if (!g.guest && !mateStands(g)) for (const m of run.mons) if (m.hp > 0) m.hp = Math.min(m.max, m.hp + m.max * CHASE.rest);
  changeGear(g); goods(g); fillFlasks(g); if (!g.manual && !g.called) { sellJunk(g); if (g.hero.errand) comeBack(g); else if (g.revival?.on !== false) comeBack(g); Village.renewLamps(g); }
  g.hero.errand = false; emit(g, { k: 'town', manual: g.manual || g.called }); g.called = false;
}
// The village is each player's own. The hero's place in the zone stays as it was.
function enterTown(g) {
  const place = Object.assign(Corrupt.placeAltar(g, Village.settle(g, village(), SIZE), SIZE), { flow: new Int16Array(N), queue: new Int32Array(N), at: -1 }), { x, y } = place.start;
  g.town = { left: g.manual || g.called ? Infinity : TOWN.trip * TPS, place, me: { x, y, px: x, py: y, fx: 0, fy: -1, moving: 0 }, mine: g.manual, to: null, met: 'portal', plan: ['merchant', 'stash', 'portal'] }; dropInput(g);
}
// Something was built while the hero is there: the map is made again, and the hero stays where it is or steps aside.
function renewTown(g) { const t = g.town; if (!t?.place) return; t.place = Object.assign(Corrupt.placeAltar(g, Village.settle(g, village(), SIZE), SIZE), { flow: new Int16Array(N), queue: new Int32Array(N), at: -1 }); t.to = t.goal = null; const at = onFloor(t.place, t.me); if (at) Object.assign(t.me, { x: at.x, y: at.y, px: at.x, py: at.y }); }
const dropInput = g => Object.assign(g.input, { go: null, target: 0, cast: null, hold: null, dodge: false, portal: false, aid: false });
// Walking about in town. A person's id as `target` walks over and starts talking. The portal takes the hero back.
function townStep(g) {
  if (!g.town.place) return; const t = g.town, { me, place } = t, i = g.input, v = TOWN.walk / TPS; me.px = me.x; me.py = me.y; if (me.moving) me.moving--;
  if (i.portal) { leaveTown(g); return; } i.cast = null; i.dodge = i.aid = false;
  if (i.vx || i.vy || i.go || i.target) { t.mine = true; t.left = Math.max(t.left, TOWN.stay * TPS); }
  reflow({ run: place, hero: me });
  const stand = p => { if (p.site != null) return onFloor(place, { x: p.x, y: p.y + 1 }); const d = Math.hypot(me.x - p.x, me.y - p.y) || 1; return onFloor(place, { x: p.x + (me.x - p.x) / d, y: p.y + (me.y - p.y) / d }); };
  if (!t.mine) { // an automatic visit: the merchant, the stash, and back in time
    const p = place.people.find(o => o.who === t.plan[0]); if (!p) return; if (t.wait > 0) { t.wait--; return; } t.to ||= stand(p);
    if (dist(me, t.to) > .15 && follow(place, me, t.to, v, true)) return; t.to = null; face(me, p); t.plan.shift(); t.wait = 1.6 * TPS; return;
  }
  if ((i.vx || i.vy) && !i.still) { const l = Math.sqrt(i.vx ** 2 + i.vy ** 2); me.fx = i.vx / l; me.fy = i.vy / l; me.moving = 3; i.go = null; i.target = 0; t.to = null; move(place, me, me.fx * v, me.fy * v, .3); }
  else if (i.target) {
    const p = place.people.find(o => o.id === i.target); if (!p) { i.target = 0; return; } if (t.goal !== p) { t.goal = p; t.to = null; } t.to ||= stand(p);
    if (dist(me, t.to) > .15 && follow(place, me, t.to, v, true)) return; i.target = 0; t.to = t.goal = null; meet(g, p); return;
  } else if (i.go) { if (i.go !== i.gone) i.go = i.gone = onFloor(place, i.go); if (!i.go || dist(me, i.go) <= .15 || !follow(place, me, i.go, v, true)) i.go = null; }
  // Steering right up to somebody also counts, once for each time.
  if (t.met) { const p = place.people.find(o => o.who === t.met); if (dist(me, p) > TOWN.near + .6) t.met = null; }
  else if (i.vx || i.vy) { const p = place.people.find(o => dist(me, o) < TOWN.near - .5); if (p) meet(g, p); }
}
function meet(g, p) { g.town.met = p.who; face(g.town.me, p); if (p.who === 'portal') leaveTown(g); else if (p.who === 'road') { if (g.run.z === 0 || g.guest || g.mates) leaveTown(g); else travel(g, 0); } else emit(g, { k: 'talk', who: p.who }); }
export function leaveTown(g) { if (!g.town) return; dropInput(g); g.town = null; const h = g.hero, s = stats(g); h.hp = s.maxHp; h.sp = s.maxSp; const at = g.homeward !== 'portal' && besideMates(g); if (at) { h.x = h.px = at.x; h.y = h.py = at.y; g.run.at = -1; h.safe = COOP.guard * TPS; } joinRun(g); emit(g, { k: 'back', beside: !!at }); }
// An open spot that can be reached from a teammate, away from enemies. Without one the hero comes out of its own portal.
function besideMates(g) {
  const run = g.run, foes = run.mons.filter(m => m.hp > 0); let best = null;
  for (const w of g.with || []) {
    if (!w.hero || w.dead || w.town) continue; const from = (w.hero.y | 0) * SIZE + (w.hero.x | 0), seen = new Map([[from, 0]]), todo = [from]; if (!run.grid[from]) continue;
    for (let i = 0; i < todo.length; i++) { const c = todo[i], d = seen.get(c), x = c % SIZE + .5, y = (c / SIZE | 0) + .5; if (best && d >= best.d) break; if (d && foes.every(m => Math.hypot(m.x - x, m.y - y) > (m.wake ? 6 : 5))) { best = { x, y, d }; break; } if (d < 9) for (const o of [1, -1, SIZE, -SIZE]) if (run.grid[c + o] && !seen.has(c + o)) { seen.set(c + o, d + 1); todo.push(c + o); } }
  }
  return best;
}
// The level of ordinary monsters in a zone, and with it of what they drop.
// The level of ordinary monsters where the hero is now, or will be next.
export const here = g => (g.run?.rift || g.run?.trial)?.lvl ?? Trial.trialPlan(g)?.lvl ?? Rift.riftPlan(g)?.lvl ?? zoneLevel(g.run?.z ?? g.zone, g.peril) + ((g.run ? g.run.chart : g.chart)?.plus || 0);
export const zoneLevel = (z, peril = 1) => perilLevel(z, peril), peakPeril = Infinity;
// The highest peril that a win over the boss of a zone gives. why: how good the win was (climb.js).
export const opensNext = (z, peril, why) => peril + worth(z, peril, why);
// Every peril opened on the way pays what it always did.
function openPerils(g, to, lvl) { const was = perilOpen(g); if (g.guest || to <= was) return 0; g.perils = to; for (let p = was; p < to; p++) Ascend.milestone(g, p, lvl); return to; }
// The highest peril this player may choose: beating a boss at the highest one opens the next.
export const perilOpen = g => Math.max(1, g.perils || 1);
// later: the hero stays where it is, so nothing is left behind.
export function setPeril(g, n, later) { if (g.guest || n > perilOpen(g)) return false; if (Trial.inTrial(g)) return Trial.aside(g, () => setPeril(g, n, true)); if (g.chart) return Chart.aside(g, () => setPeril(g, n, true)); if (Rift.inRift(g)) return Rift.aside(g, () => setPeril(g, n, true)); if (!later) leaveLoot(g); if (n > g.peril && g.policy === 'advance') { g.zone = 0; g.losses = 0; } /* the higher levels start from the first zone */ g.peril = Math.max(1, n); g.d = null; if (watching(g) && g.route.includes(g.zone) && !isOpen(g, g.zone)) g.zone = nextOnRoute(g); g.run = null; return true; }
// What the player asks for. `go` is a spot to walk to and `target` an enemy to attack. `cast` uses a skill once ('basic' is the plain attack),
// `hold` keeps using one while a button is down. `aim` is where the pointer is, and `still` (Shift) keeps the hero in place.
const freshInput = () => ({ vx: 0, vy: 0, go: null, target: 0, cast: null, aim: null, hold: null, still: false, drink: null, dodge: false, portal: false, aid: false });
export function setManual(g, on) { g.manual = on && (!g.puzzle || !!g.puzzle.hand); g.input = freshInput(); }

// ---------- the mercenary ----------
export const revivePrice = g => HIRE.revive(g.hero.lvl), changePrice = g => HIRE.change(g.hero.lvl);
// The first one joins for nothing once the first zone is cleared. Each keeps its own gear while another travels with you.
export const canHire = g => g.unlocked >= 1;
export function hire(g, id) {
  if (!canHire(g) || !MERCS[id] || g.merc?.id === id) return false;
  if (g.merc) { if (g.gold < changePrice(g)) return false; g.gold -= changePrice(g); }
  g.mercs[id] ||= { gear: {}, aura: MERCS[id].auras[0] }; g.merc = { id, down: false }; addRevive(g); if (g.run) joinRun(g); return true;
}
export function setLight(g, id) { const m = g.merc; if (m && MERCS[m.id].auras.includes(id) && (id === MERCS[m.id].auras[0] || g.hero.lvl >= HIRE.second)) g.mercs[m.id].aura = id; }
export function giveGear(g, id) { const i = g.bag.findIndex(x => x.id === id), it = g.bag[i]; if (!g.merc || !it || it.hid || !mercFits(g.merc.id, it)) return; const gear = g.mercs[g.merc.id].gear, old = gear[it.slot]; g.bag.splice(i, 1); if (old) g.bag.push(old); gear[it.slot] = it; }
export const mercFits = (id, it) => !!it && !it.hid && !it.sk && HIRE.slots.includes(it.slot) && (it.slot !== 'offhand' || (!!MERCS[id].shield && offhandKind(it) === 'offhand')) && (it.slot !== 'weapon' || MERCS[id].arms.includes(BASES.weapon[it.b][5]));
// Its special effects count by how often they work.
export function mercPower(g, id = g.merc.id, gear) { let s = mercStats(g, id, gear); if (s.fx) s = mercStats(g, id, gear, hiredMean(s, id, g.hero.lvl)); return hiredWorth(s); }
// Gear for the mercenary changes where the hero's does: in town or between zones. Item 0 takes a piece off.
export function wearMerc(g, slot, id) { const now = g.merc && g.mercs[g.merc.id].gear; return !!now && wearMercSet(g, { [slot]: id }); }
export function wearMercSet(g, ids) {
  if (!g.merc || !canChange(g)) return false; const id = g.merc.id, now = g.mercs[id].gear, gear = { ...now }, all = [...g.bag, ...(stashNear(g) ? g.stash.flatMap(t => t.items) : []), ...Object.values(now)];
  for (const s of HIRE.slots) if (s in ids) { const it = ids[s] ? all.find(x => x?.id === ids[s]) : null; if (ids[s] && (!it || it.slot !== s || !mercFits(id, it) || needsLevel(it) > g.hero.lvl)) return false; if (it) gear[s] = it; else delete gear[s]; }
  if (twoHanded(gear.weapon) && gear.offhand) { if (ids.weapon) delete gear.offhand; else delete gear.weapon; }
  const used = new Set(Object.values(gear)), left = [...g.bag, ...Object.values(now)].filter(i => i && !used.has(i)); if (!tuck(g, used, left)) return false;
  g.bag = left; for (const k in g.wait) if ([...used].some(i => i.id === g.wait[k])) delete g.wait[k]; g.mercs[id].gear = gear; const a = !g.town && g.run?.ally; if (a) { a.s = mercStats(g, a.id, undefined, boosts(a)); a.max = a.s.max; a.hp = Math.min(a.hp, a.max); } return true;
}
// The best set for the mercenary from what the hero doesn't need: nothing worn, queued or locked.
export function optimizeMerc(g, how = 'balanced') {
  const id = g.merc.id, [d, t] = OPTIMIZE[how], now = g.mercs[id].gear, saved = new Set(Object.values(g.wait || {})), worth = gear => mercPower(g, id, gear), rate = gear => { const w = worth(gear); return Math.max(w.dps, .01) ** d * w.tough ** t; };
  const pool = [...Object.values(now), ...g.bag, ...(stashNear(g) ? g.stash.flatMap(t => t.items) : [])].filter(i => i && mercFits(id, i) && needsLevel(i) <= g.hero.lvl && (Object.values(now).includes(i) || (!i.lock && !saved.has(i.id))));
  const climb = gear => { for (let pass = 0, moved = true; pass < 6 && moved; pass++) { moved = false; let at = rate(gear); for (const it of pool) { const s = it.slot; if (gear[s] === it || gear[s]?.lock || (s === 'offhand' && twoHanded(gear.weapon)) || (twoHanded(it) && gear.offhand?.lock)) continue; const next = { ...gear, [s]: it }; if (twoHanded(it)) delete next.offhand; const r = rate(next); if (r > at * 1.0001) { gear = next; at = r; moved = true; } } } return gear; };
  const kept = Object.fromEntries(Object.entries(now).filter(([, i]) => i?.lock)), a = climb({ ...now }), b = climb(kept), one = climb({ ...b, ...(twoHanded(b.weapon) && !b.weapon.lock ? { weapon: undefined } : {}) }), gear = [a, b, one].reduce((x, y) => rate(y) > rate(x) * 1.0001 ? y : x);
  return { gear, changes: HIRE.slots.filter(s => (gear[s]?.id || 0) !== (now[s]?.id || 0)).map(slot => ({ slot, from: now[slot] || null, to: gear[slot] || null })), before: worth(now), after: worth(gear), undo: Object.fromEntries(HIRE.slots.map(s => [s, now[s]?.id || 0])) };
}
export function takeGear(g, slot) { const gear = g.merc && g.mercs[g.merc.id].gear, it = gear?.[slot]; if (!it || g.bag.length >= bagSize(g)) return; delete gear[slot]; g.bag.push(it); }
// Whether the mercenary comes back by itself whenever the hero is in town anyway, and how much gold has to be left after that.
export function setRevival(g, v) { g.revival = { on: v.on !== false, keep: clamp(Math.round(v.keep) || 0, 0, 1e6) }; }
const canRevive = g => !!g.merc?.down && g.gold - revivePrice(g) >= (g.revival?.keep || 0);
const comeBack = g => canRevive(g) && revive(g);
export function revive(g) { const m = g.merc, p = revivePrice(g); if (!m?.down || g.gold < p) return false; pay(g, p); m.down = false; return true; }
// What a mercenary is worth: its own growth with the hero's level, plus what it wears.
// `plus` are stats from effects that are working. more, less, renew and blast come only from there.
export function mercStats(g, id = g.merc.id, gear = g.mercs[id]?.gear || {}, plus = null) {
  const k = MERCS[id], l = g.hero.lvl, s = { life: 0, dmgp: 0, crit: HERO.crit, critd: HERO.critDmg, ias: 0, slow: 0, defp: 0, rall: 0, leech: 0, fire: 0, cold: 0, storm: 0, spellp: 0, vigour: 0, might: 0, regen: 0, sunder: 0, rend: 0, ...Object.fromEntries(['fire', 'cold', 'storm', 'blight', 'phys'].flatMap(e => [['t' + e, 0], ['n' + e, 0], ['i' + e, 0]])), pfire: 0, pcold: 0, pstorm: 0, pblight: 0, block: 0, move: 0, more: 0, less: 0, ward: 0, renew: 0, blast: 0, alld: 0, armp: 0, twin: 0 }; let def = 0, arm = 0;
  const both = twoHanded(gear.weapon);
  for (const it of Object.values(gear)) { if (!it || (both && it.slot === 'offhand')) continue; const st = given(it); for (const x in st) if (x in s) s[x] += st[x]; const b = baseOf(it); if (it.slot === 'weapon') { const w = WEAPONS[b[5]]; arm = Own.edge(b, st).reduce((x, y) => x + y) / 2 * (w.aps ? b[4] / 1.2 : 1) * (b[5] === 'great' ? 1.2 : 1) * (w.aps ? 1 : 1 + (st.spow || 0) / 100); } else { if (b[2]) def += Own.plate(b, st) / Own.lift(it.il > 100 ? it.il : b[1]) / plateShare(it.slot, it.il > 100 ? it.il : b[1]); if (it.slot === 'offhand') s.block += b[3]; } }
  Own.pooled(s); s.move = 0; /* boots and charms have never made one faster, effects do */ for (const x in plus) if (x in s) s[x] += plus[x];
  const max = Math.round(k.life(l) + s.life + s.vigour * 3), low = F.perilRes(Rift.resPeril(g));
  return { fx: carried(gear, both), block: k.shield ? Math.min(F.blockCap, s.block) : 0, move: s.move, more: s.more, less: s.less, ward: s.ward, sunder: s.sunder, rend: s.rend, ...Object.fromEntries(['fire', 'cold', 'storm', 'blight', 'phys'].flatMap(e => [['n' + e, s['n' + e]], ['i' + e, s['i' + e]]])), blast: s.blast, max, dmg: (k.dmg(l) + arm * .35) * (1 + (s.dmgp + s.might + s.spellp * .5) / 100) * (1 + (k.el ? s['p' + k.el] || 0 : 0) / 100) * (1 + s['t' + (k.el || 'phys')] / 100) + s.fire + s.cold + s.storm, crit: s.crit, critd: s.critd, every: k.every / tempo(s.ias - s.slow), cut: clamp(100 - (100 - k.sturdy - def * (1 + s.defp / 100) / (6 + l) * 5) * (1 - s.ward / 100) - low.phys, 0, F.physCap), res: clamp(k.sturdy + s.rall - low.el, 0, F.resistCap), leech: s.leech, regen: max * (Math.min(MOST.regen, s.regen) + s.renew) / 100 };
}
function joinRun(g) {
  const run = g.run, h = g.hero; if (!g.merc || g.alone || Pact.bound(g, 'alone')) { run.ally = null; return; }
  const s = mercStats(g); run.ally = { ally: 1, id: g.merc.id, s, x: h.x, y: h.y, px: h.x, py: h.y, hp: s.max, max: s.max, cd: 0, shout: 0, heal: 0, coat: 0, act: null, fx: 1, fy: 0, r: .4, dead: g.merc.down };
}
// The mercenary's light, while it stands and is near enough.
export const lit = (g, id) => { const a = g.run?.ally; return !!a && !a.dead && g.mercs[a.id].aura === id && dist(a, g.hero) < HIRE.near; };
export function aid(g) { const a = g.run?.ally, h = g.hero; if (Pact.bound(g, 'dry') || !a || a.dead || a.heal > 0 || a.hp >= a.max || h.flasks <= 0) return false; h.flasks--; g.run.log.flasks++; count(g, 'used', 'merc', 1); a.heal = 1.5 * TPS; spur(g, 'flask', a, a); emit(g, { k: 'flask' }); return true; }
function hurtAlly(g, n, el, m, marked, ail) {
  const a = g.run.ally; if (!a || a.dead) return;
  if (g.ghost) { g.out.push({ k: 'hurtAlly', n, el, marked }); return; }
  const raw = n;
  // A shield catches physical blows and shots, not what comes out of the ground or an ailment.
  const nettles = () => { if (m?.hp > 0 && lit(g, 'nettles')) land(g, m, F.monLife(m.lvl) * LIGHTS.nettles / 100, false, 'phys', true); };
  if (!ail && !marked && el === 'phys' && a.s.block && rnd(g.rng.fight) * 100 < a.s.block) { count(g, 'merc', 'cut', raw); nettles(); spur(g, 'block', m || a, a); emit(g, { k: 'block', x: a.x, y: a.y }); return; }
  if (!ail) n *= 1 - (el === 'phys' ? a.s.cut : a.s.res) / 100; if (marked) n *= .5; // it braces for blows it can see coming
  n *= 1 - Math.min(HIRED.less, a.s.less + (el === 'phys' && !ail ? 0 : a.s.ward)) / 100;
  if (a.coat > 0) { const c = Math.min(a.coat, n); a.coat -= c; n -= c; }
  n = shielded(a, n);
  if (!ail && n > 0) catchState(g, a, el, n, a.s.res);
  count(g, 'merc', 'took', n); count(g, 'merc', 'cut', raw - n); a.hp -= n; emit(g, { k: 'allyhurt', x: a.x, y: a.y, n: Math.round(n) });
  nettles();
  if (a.hp <= 0) { a.hp = 0; a.dead = true; a.act = null; a.boons = null; g.merc.down = true; emit(g, { k: 'allyfall', id: a.id, x: a.x, y: a.y }); } else if (a.s.fx) { if (!ail) spur(g, 'hurt', a, a); spur(g, 'low', a, a); }
}
function allyStep(g) {
  const run = g.run, a = run.ally, h = g.hero; if (!a || a.dead) return;
  const k = MERCS[a.id]; a.px = a.x; a.py = a.y; if (a.moving) a.moving--; if (a.cd > 0) a.cd--; if (a.shout > 0) a.shout--;
  if (a.chill > 0) a.chill--; wane(g, a, (n, el) => hurtAlly(g, n, el, null, false, true)); if (a.dead) return;
  boons(g, a); if (g.tick % 40 === 0) { a.s = mercStats(g, a.id, undefined, boosts(a)); a.hp *= a.s.max / a.max; a.max = a.s.max; }
  const list = foes(g).filter(m => dist(m, a) < 8), quiet = !list.length;
  a.hp = Math.min(a.max, a.hp + (a.max * (quiet ? HIRE.rest : HIRE.regen) + a.s.regen) * ill(a) / TPS); if (a.heal > 0) { a.heal--; a.hp = Math.min(a.max, a.hp + a.max * HERO.flask / 100 / (1.5 * TPS)); }
  if (dist(a, h) > 13) { a.x = a.px = h.x; a.y = a.py = h.y; return; }
  if (k.taunt && a.shout <= 0) { const who = list.filter(m => dist(m, a) < k.taunt.reach && !m.on); if (who.length) { for (const m of who) m.taunt = k.taunt.sec * TPS; a.shout = k.taunt.every * TPS; emit(g, { k: 'taunt', x: a.x, y: a.y, r: k.taunt.reach }); if (k.clears) cure(h, states(h)[0]?.k); } }
  if (a.act) { if (++a.act.t === a.act.at) mercBlow(g, a, k); if (a.act.t >= a.act.len) a.act = null; return; }
  // Protect whoever is closest to the hero, but never run far from them.
  const t = dist(a, h) < 6.5 ? list.sort((p, q) => dist(p, k.range > 2 ? a : h) - dist(q, k.range > 2 ? a : h)).find(m => clear(run, a, m) || dist(a, m) < 1.2) : null;
  if (t) {
    const d = dist(a, t); if (d < k.range + t.r) { if (a.cd <= 0) { const len = 10; a.fx = (t.x - a.x) / (d || 1); a.fy = (t.y - a.y) / (d || 1); a.act = { t: 0, at: 5, len, tgt: t.id }; a.cd = Math.round(a.s.every * TPS); spur(g, 'cast', t, a); } return; }
    allyWalk(g, a, k, t.x, t.y); return;
  }
  if (dist(a, h) > 2.2) { let x = h.x, y = h.y; if (!clear(run, a, h)) { const c = stepDown(run, (a.y | 0) * SIZE + (a.x | 0)); x = c % SIZE + .5; y = (c / SIZE | 0) + .5; } allyWalk(g, a, k, x, y); }
}
function allyWalk(g, a, k, x, y) { const dx = x - a.x, dy = y - a.y, l = Math.sqrt(dx * dx + dy * dy) || 1, v = Math.min(l, k.speed / TPS * (a.chill > 0 ? .7 : 1) * (1 + a.s.move / 100)); a.fx = dx / l; a.fy = dy / l; a.moving = 3; move(g.run, a, a.fx * v, a.fy * v, .28); }
function mercBlow(g, a, k) {
  const run = g.run, t = run.mons.find(m => m.id === a.act.tgt && m.hp > 0); if (!t) return;
  const roar = roared(g).dmg, n = () => { const crit = rnd(g.rng.fight) * 100 < a.s.crit; return [a.s.dmg * (.8 + rnd(g.rng.fight) * .4) * (1 + roar / 100) * (1 + a.s.more / 100) * (crit ? 1 + a.s.critd / 100 : 1), crit]; };
  const hit = m => { if (m.hp <= 0) return; /* a blast of its own was quicker */ const [d, crit] = n(), el = k.el || 'phys', done = d * (immune(m, el) ? F.immuneLeft : ARMOUR.on ? Armour.hired(a.s, m, el, has(m, 'ward') * MODS.ward.cut) : 1); a.hp = Math.min(a.max, a.hp + ill(a) * done * a.s.leech / 100); land(g, m, done, crit, el, true); if (m.hp <= 0) spur(g, 'kill', m, a); if (crit) spur(g, 'crit', m, a); };
  const ails = (m, el, n) => { if (m.hp <= 0 || immune(m, el)) return; afflict(g, m, el, n, 1, true); spur(g, el, m, a); };
  if (k.tag) t.tag = k.tag * TPS;
  if (k.shot) emit(g, { k: 'arrow', x: a.x, y: a.y, to: [t.x, t.y] });
  if (k.blast) { emit(g, { k: 'oil', x: t.x, y: t.y, r: k.blast }); for (const m of near(g, k.blast, t)) { hit(m); if (rnd(g.rng.fight) < k.kindles) ails(m, 'fire', a.s.dmg); } } else { hit(t); if (k.venom && (a.shots = (a.shots || 0) + 1) % k.venom === 0) ails(t, 'blight', a.s.dmg * 2); }
}
// Whom an enemy goes for: whoever is close or has hurt it, weighed by how much attention they draw.
function prey(g, m) {
  const a = g.run.ally, h = g.hero; if (!a || a.dead) { m.on = 0; return h; }
  if (m.taunt > 0) { m.taunt--; m.on = 1; return a; }
  if ((g.tick + m.id) % 8 === 0) { m.mad = (m.mad || 0) * .9; m.madA = (m.madA || 0) * .9; const p = MERCS[a.id].pull, mine = (3 / (1 + dist(m, h)) + m.mad) * (m.on ? 1 : 1.25), its = (3 / (1 + dist(m, a)) + m.madA) * p * (m.on ? 1.25 : 1); m.on = its > mine ? 1 : 0; }
  return m.on ? a : h;
}

// ---------- zones ----------
// The top of the tower: a round floor, with the stairs down on its left.
function arena(zone) {
  const grid = new Uint8Array(N), rooms = [{ x: 22, y: 30 }, { x: 22, y: 17 }]; for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) if ((x - 22) ** 2 + (y - 22) ** 2 < 92) grid[y * SIZE + x] = 1;
  for (const y of [26, 27]) for (let x = 13; !grid[y * SIZE + x]; x++) grid[y * SIZE + x] = 1;
  const back = ZONES[zone].links.filter(l => l.to < zone).slice(0, 1).map(l => ({ ...l, side: 'w', x: 13.5, y: 27, on: false })), next = ZONES[zone].links.filter(l => l.to > zone).slice(0, 1).map(l => { for (const x of [26, 27]) for (let y = 13; !grid[y * SIZE + x]; y++) grid[y * SIZE + x] = 1; return { ...l, side: 'n', x: 27, y: 13.5, on: true }; }), gates = [...back, ...next]; return { grid, rooms, gates, way: standing(grid, rooms[0], gates) };
}
const freshRun = g => ({ shots: [], marks: [], fields: [], items: [], flow: new Int16Array(N), queue: new Int32Array(N), at: -1, start: g.tick, seen: new Uint8Array(N), eye: -1, atGate: true, done: 0, idle: 0, busy: 0, hurt: [], left: 0,
    log: { lvl0: g.hero.lvl, kills: 0, dealt: 0, taken: 0, faced: 0, dodged: 0, right: 0, wasted: 0, flasks: 0, gold: 0, items: 0, worth: 0, rare: 0, unique: 0, hand: 0, cost: 0, trips: 0 } });
// A place for the next pack: of a few open spots, the one furthest from the other packs and well away from the entrance.
function roomy(run, r, camps) {
  const from = run.rooms[0], free = []; let best = null, most = -1;
  for (let y = 2; y < SIZE - 2; y++) for (let x = 2; x < SIZE - 2; x++) if (Math.hypot(x - from.x, y - from.y) > MAPS.quiet && [-1, 0, 1].every(a => [-1, 0, 1].every(b => run.grid[(y + a) * SIZE + x + b]))) free.push({ x, y });
  for (let i = 0; i < MAPS.tries; i++) { const o = pick(r, free), d = Math.min(MAPS.apart, ...camps.map(c => Math.hypot(c.x - o.x, c.y - o.y))); if (d > most) { most = d; best = o; } }
  return best;
}
// Where the next member of a pack stands: in sight of the middle, with room to move between it and the others.
function beside(run, r, o, stood) {
  const mid = { x: o.x + .5, y: o.y + .5 }; let best = mid, most = stood.length ? -1 : 9;
  for (let i = 0; i < 14 && most < MAPS.elbow; i++) { const a = rnd(r) * 6.283, d = .6 + rnd(r) * 2.6, at = { x: mid.x + Math.cos(a) * d, y: mid.y + Math.sin(a) * d }; if (!open(run, at.x, at.y, .35) || !clear(run, mid, at)) continue; const gap = Math.min(9, ...stood.map(p => Math.hypot(p.x - at.x, p.y - at.y))); if (gap > most) { most = gap; best = at; } }
  return best;
}
function startRun(g) {
  if (g.puzzle && !daily(g)) { Puzzle.buildRun(g, freshRun, spawn, arrive); emit(g, { k: 'zone' }); return; }
  if (Rift.inRift(g)) Rift.resume(g); changeGear(g); // each zone starts from town
  const trial = Trial.trialPlan(g), chart = trial ? null : Chart.plan(g), rift = trial || chart ? null : daily(g) ? Daily.floorPlan(g) : Rift.riftPlan(g), pact = trial ? { ids: trial.pacts, more: 0 } : chart ? Chart.bind(g, chart) : rift ? null : Pact.nextPact(g), own = trial || rift; if (own) g.zone = own.zone; else if (!chart) { const to = wayTo(g, g.zone); if (to !== g.zone) { if (waits(g, g.zone)) emit(g, { k: 'bossgone', zone: g.zone, to }); g.zone = to; } } const z = own ? { ...ZONES[g.zone], mons: own.mons, packs: own.packs } : ZONES[g.zone], lvl = own ? own.lvl : zoneLevel(g.zone, g.peril) + (chart?.plus || 0), r = g.rng.map, seed = int(r, 1, 1e9); // the seed is kept, so a map can be built again
  let grid = new Uint8Array(N), rooms = [], made = null; // 0 solid, 1 floor
  if (z.boss) {
    made = arena(g.zone); grid = made.grid; rooms = made.rooms;
  } else {
    made = layout(g.zone, seed); grid = made.grid; rooms = made.rooms;
  }
  const run = g.run = { z: g.zone, seed, ...(rift ? { rift } : {}), ...(trial ? { trial } : {}), ...(chart ? { chart } : {}), ...(pact ? { pact } : {}), road: made.road || null, gates: trial || daily(g) ? [] : chart ? Chart.wayBack(made.gates, chart.to) : rift ? Rift.riftGates(made.gates, rift, Rift.nextFloorZone(g)) : made.gates, way: made.way, things: (chart ? Chart.hoard(chart, made) : made.things || []).slice(rift ? -rift.things : trial ? 1e9 : 0).map(t => ({ ...t, kind: t.k === 'shrine' ? pick(r, Object.keys(SHRINES)) : null, used: false })), grid, rooms, mons: [], ...freshRun(g) };
  arrive(g);
  const camps = [];
  if (z.boss) { const mods = bossMods(g, r, z.mons[0]), b = spawn(g, z.mons[0], rooms[1].x + .5, rooms[1].y + .5, lvl, 0, { mods }); if (mods.length) b.chosen = 1 + EXTRA.chosen / 100 * mods.length; }
  else for (const i of [z.packs - 3, ...Array(z.packs).keys()].filter((v, n, l) => l.indexOf(v) === n)) {
    const lead = i === z.packs - 3 && rift?.guard !== 'none', host = lead && rift?.guard === 'champion', o = lead ? pick(r, made.spots.filter(p => p.k === 'p' && p.room === made.exit).concat(rooms[made.exit]).slice(0, 3)) : roomy(run, r, camps);
    camps.push(o); const stood = [], put = (kind, n, how) => { for (let j = 0; j < n; j++) { const at = beside(run, r, o, stood); stood.push(at); spawn(g, kind, at.x, at.y, lvl, i + 1, how); } };
    if (lead && !host) { const l = LEADERS.find(o => o.id === z.lead), mods = rollMods(r, 'leader', lvl); put(l.kind, 1, { lead: l, mods }); put(l.with, Chart.size(run, int(r, ...l.n)), { mods, minion: true }); continue; }
    const kind = pick(r, z.mons), [lo, hi] = MONSTERS[kind].pack;
    // Now and then champions lead the pack, and it keeps its usual size.
    const champs = host || rnd(r) < RANK.champion.chance * (Chart.has(run, 'host')?.times || 1) ? int(r, 1, 2) : 0, n = Chart.size(run, int(r, lo, hi));
    const mods = champs ? rollMods(r, 'champion', lvl) : daily(g) && rift?.omen ? [rift.omen] : [];
    if (champs) put(kind, champs, { mod: mods[0], mods });
    put(kind, champs ? Math.max(MONSTERS[kind].joins ? 0 : 2, n - champs) : n, { mods, minion: champs > 0 || mods.length > 0 }); if (MONSTERS[kind].joins) put(pick(r, MONSTERS[kind].joins), int(r, 3, 4), { mods, minion: champs > 0 });
  }
  for (let n = z.packs + 1; !z.boss && own?.least > run.mons.length; n++) { const o = roomy(run, r, camps), kind = pick(r, z.mons), stood = [], mods = own.omen ? [own.omen] : []; camps.push(o); for (let j = int(r, ...MONSTERS[kind].pack); j > 0; j--) { const at = beside(run, r, o, stood); stood.push(at); spawn(g, kind, at.x, at.y, lvl, n, { mods, minion: mods.length > 0 }); } }
  run.mons.sort((a, b) => a.grp - b.grp);
  // Now and then a named monster waits at one of the places a piece offers for it.
  if (!z.boss && !trial) { const who = NAMED.filter(n => n.zone === g.zone).find((n, i, l) => rnd(r) < n.chance || (i === l.length - 1 && Chart.has(run, 'lair'))), at = made.spots.filter(p => p.k === 'u' && p.room > 1); if (who && at.length) { const o = pick(r, at), mods = rollMods(r, 'unique', lvl); for (let j = 0, k = int(r, ...who.n); j <= k; j++) spawn(g, j ? who.with : who.kind, o.x + (j ? rnd(r) * 3 - 1.5 : 0), o.y + (j ? rnd(r) * 3 - 1.5 : 0), lvl, 60, j ? { mods, minion: true } : { named: who, mods }); } }
  Odd.place(g, made); run.left = run.mons.length;
  emit(g, { k: 'zone' });
}
// The hero steps into a zone, rested and supplied.
function arrive(g) {
  const { rooms } = g.run;
  const h = g.hero; Object.assign(h, { x: rooms[0].x + .5, y: rooms[0].y + .5, act: null, cd: {}, buff: 0, roll: 0, rollCd: 0, chill: 0, net: 0, burn: 0, burnN: 0, venom: 0, doses: 0, dose: 0, sickAt: 0, rule: -1, dead: 0, heal: 0, fx: 1, fy: 0, tgt: 0, rest: 0, fleeing: 0, fleeTo: null, flow: 0, coat: 0, coatT: 0, keen: 0, charges: 0, bless: null, backT: 0, backCd: 0, rollV: 0, boons: {}, stood: 0, span: null, savedAt: null, hitFrom: null });
  h.px = h.x; h.py = h.y; g.d = null; h.hp = stats(g).maxHp; h.sp = stats(g).maxSp; 
  // On the way to a zone the hero passes through town. The well fills some of its flasks.
  // In the rift they are full at the start and then have to last.
  goods(g); const deep = g.puzzle ? null : g.run.rift; if (!deep || deep.d === 1) for (const kind of ['life', 'spirit']) { const k = held(kind), most = places(g, kind), n = deep ? most : Math.min(most, Math.max(h[k], kind === 'life' ? HERO.flasks.usual : 2)); if (n > h[k]) see(g, 'goods', kind); h[k] = n; } if (g.bag.length > BAG * .8) sellJunk(g);
  if (g.revival?.on !== false) comeBack(g); joinRun(g); if (!g.run.rift && !g.run.trial && !g.way[g.run.z]) { g.way[g.run.z] = 1; g.run.fresh = true; emit(g, { k: 'waypoint', zone: g.run.z }); }
}
// The modifiers of a special enemy, never two that would leave no answer.
function rollMods(r, rank, lvl) {
  const at = lvl + (rank === 'unique' ? NAMED_RANK : RANK[rank]).lvl, more = steps1(r, EXTRA.level, at), n = Math.max(MODS.count(rank, lvl), Math.min(EXTRA.most, MODS.count(rank === 'unique' ? 'leader' : rank, lvl) + more));
  return drawMods(r, n, MOD_IDS.filter(k => MODS[k].from <= lvl));
}
// The level an enemy would have without its rank, for the helpers it calls.
export const zoneOf = m => m.lvl - (m.up || 0);
export const spawnFor = (...a) => spawn(...a); // for tools/mods-lab.mjs and the tests
// How many of the steps are reached. Below the first one no luck is drawn, so those maps stay as they were.
const steps1 = (r, steps, at) => steps.reduce((n, s) => { const c = stepChance(s, at); return n + (c >= 1 || (c > 0 && rnd(r) < c) ? 1 : 0); }, 0);
function drawMods(r, n, from) { const out = []; for (; n > 0; n--) { const can = from.filter(k => !out.includes(k) && !MODS.never.some(p => p.includes(k) && p.some(o => out.includes(o)))); if (can.length) out.push(pick(r, can)); } return out; }
// A boss gets them by peril, in the rift by the peril its floor counts as.
const bossMods = (g, r, kind) => g.run?.trial ? [] : drawMods(r, steps1(r, EXTRA.peril, Rift.perilHere(g)), EXTRA.boss.filter(k => !EXTRA.not[kind]?.includes(k)));
// The same on average, for an enemy of that rank and level that has not been met yet.
export const usualFinds = (rank, at) => 1 + EXTRA.finds / 100 * Math.min(EXTRA.most - MODS.count(rank, at), EXTRA.level.reduce((n, s) => n + stepChance(s, at), 0));
// How much better an enemy's finds are for the modifiers it has beyond the usual number.
export const modFinds = m => { const rank = m.minion || m.nem ? null : m.named ? 'unique' : m.lead ? 'leader' : m.mod ? 'champion' : null; return rank ? 1 + EXTRA.finds / 100 * Math.max(0, (m.mods?.length || 0) - MODS.count(rank, m.lvl)) : 1; };
// How strongly an enemy has a modifier: 1, less for a follower, 0 without it.
const has = (m, k) => m?.mods?.includes(k) ? (m.minion ? MODS.half : 1) * (m.eased?.includes(k) ? 1 - TRAITS.ease / 100 : 1) : 0;
// Shells that soften a hit. A slab cracks while its owner is soaked or stunned.
const shell = (m, el, s) => m ? immune(m, el || 'phys') ? shell1(m, el, s) : (ARMOUR.on ? shell1(m, el, s) : dulled(m, el || 'phys', shell1(m, el))) : s ? Armour.wears(s, el, s.foe || 1) : 1;
const shell1 = (m, el, s) => m ? (1 - (m.wet > 0 || m.stun > 0 ? 0 : has(m, 'stone') * MODS.stone.cut)) * (ARMOUR.on && el && el !== 'phys' && !immune(m, el) ? Armour.open(m, el, has(m, 'ward') * MODS.ward.cut, s) : (el && el !== 'phys' ? 1 - has(m, 'ward') * MODS.ward.cut : 1) * (halved(m, el || 'phys') ? F.half : 1) * (MONSTERS[m.kind].weak === el ? F.weak : 1)) : 1;
// How much stronger the enemies here are than their level says. Rifts and trials bring their own factors.
const mightOf = g => g.run?.rift || g.run?.trial ? { life: 1, dmg: 1, ...(g.run.rift?.life ? g.run.rift : g.run.trial) } : F.perilMight(g.peril);
// How much stronger an enemy of this kind is because of HARD. Without a kind: an ordinary one.
const hardOf = (g, t, rank, lvl) => {
  if (g.puzzle || g.run?.trial) return { life: 1, dmg: 1 };
  const { from, to, more } = HARD.late, x = 1 + more * Math.max(0, Math.min(1, (lvl - from) / (to - from))), h = t?.ai === 'boss' ? HARD.boss : { life: HARD.life, dmg: HARD.dmg * (rank ? HARD.rank : 1) };
  return { life: h.life * x, dmg: h.dmg * x };
};
function spawn(g, kind, x, y, lvl, grp, { mod = null, lead = null, named = null, mods = [], minion = false } = {}) {
  g = g.host || g; // a boss that fights a guest calls its helpers into the host's game: a guest's stand-in has no peril, no numbers for new enemies and no teammates
  const run = g.run, t = MONSTERS[kind], eased = mods.filter(k => traitKnown(g, k, 'ease'));
  if (!open(run, x, y, .3)) { const o = run.rooms.reduce((a, b) => (b.x - x) ** 2 + (b.y - y) ** 2 < (a.x - x) ** 2 + (a.y - y) ** 2 ? b : a); x = o.x + .5; y = o.y + .5; }
  const rank = named ? NAMED_RANK : lead ? RANK.leader : mod ? RANK.champion : null, hard = hardOf(g, t, rank, lvl), hp = F.monLife(lvl) * t.hp * hard.life * (rank?.life || 1) * (1 + (Pact.bound(g, 'iron')?.life || 0) / 100) * mightOf(g).life * (1 + COOP.life * (g.mates?.length || 0)), top = mod || lead || named, fixed = g.puzzle && !daily(g), up = rank ? fixed ? rank.set : rank.lvl : t.ai === 'boss' && !run.trial && !fixed ? RANK.boss.lvl : 0;
  const m = { id: g.nextId++, kind, x, y, px: x, py: y, lvl: lvl + up, up, hp, max: hp, dmg: F.monDamage(lvl) * t.dmg * hard.dmg * (rank?.dmg || 1) * (1 + (Pact.bound(g, 'cruel')?.dmg || 0) / 100) * mightOf(g).dmg * (1 + COOP.dmg * (g.mates?.length || 0)), spd: t.spd * (1 + (Pact.bound(g, 'swift')?.speed || 0) / 100) * (1 + MODS.swift.speed * has({ mods, minion, eased }, 'swift')), eased, r: t.r * (top ? 1.2 : 1), grp, mod, mods, minion, rank: named ? 'unique' : lead ? 'leader' : mod ? 'champion' : t.ai === 'boss' ? 'boss' : null, title: [...mods.map(k => MODS[k].name), (lead || named)?.name || t.name].join(' '), aura: (lead || named)?.aura || null, lead: lead?.id, named: named?.id, power: (lead || named)?.power, slips: 0, home: { x, y }, back: null, name: (lead || named)?.name || t.name, wake: false, lost: 0, act: null, cd: 0, stun: 0, slow: 0, weak: 0, fx: 0, fy: 1, phase: 0 };
  if (run.rift?.sunk) { m.sunk = run.rift.sunk; m.spd *= quickened(m, MODS.swift.speed * has(m, 'swift')); }
  run.mons.push(m); return m;
}
// ---------- ailments ----------
// Kept on whoever has them. burn, venom and chill count down in ticks; burnN and dose are damage every half second.
export const states = e => [['fire', e.burn, 1], ['blight', e.venom, e.doses], ['cold', e.chill, 1], ['bleed', e.bleedT, e.cuts], ['cripple', e.lame, 1]].filter(([, t]) => t > 0).map(([k, t, n]) => ({ k, left: t / TPS, n, of: spanOf(e, TIMER[k], t, STATES[k].secs) }));
const ill = (e, ward = 0) => e.venom > 0 ? 1 - (1 - STATES.blight.heal) * (1 - ward / 100) : 1, legs = m => Math.min(1 - CRIPPLE.walk / 100 * lame(m), (m.slow > 0 ? .65 : 1) * (m.chill > 0 && !(m.slow > 0) ? m.rank === 'boss' ? STATES.cold.boss : STATES.cold.walk : 1));
// How much of a cripple reaches an enemy, from 0 to 1, and how long it winds up because of it.
export const crippleRes = (k, rank) => Math.min(100, (MONSTERS[k].cripple || 0) + (CRIPPLE.ranks[rank] || 0));
const lame = m => m.lame > 0 ? 1 - crippleRes(m.kind, m.rank) / 100 : 0, wound = (m, n) => Math.round(n * (1 + CRIPPLE.windup / 100 * lame(m))), LEAST = Math.round(STRONG.least * TPS), slowUp = (m, n) => Math.max(LEAST, wound(m, n)); // slowUp: for strong attacks
// Vigour makes everything that stays on the hero shorter and weaker by this many percent.
const ward = (g, e) => e === g.hero && !g.ghost ? stats(g).at.ailment : 0;
export function cure(e, what) { if (!what || what === 'fire') e.burn = 0; if (!what || what === 'blight') e.venom = e.doses = e.dose = 0; if (!what || what === 'cold') e.chill = 0; }
function mend(g, e, most, pct) { const n = Math.min(most - e.hp, most * pct / 100); e.hp += n; if (n >= 1) emit(g, { k: 'mend', x: e.x, y: e.y, n: Math.round(n) }); }
// Puts one on anybody. `n` is the damage of the hit behind it and `res` what its target resists.
function put(g, e, el, n, res = 0, doses = 1) {
  if (e === g.hero && clean(g)) return;
  const less = 1 - ward(g, e) / 100, d = STATES[el], t = d.secs * TPS * (1 - res / 100) * less; n *= less;
  if (el === 'fire') { if (e.wet > 0) return; e.chill = 0; e.burnN = Math.max(e.burn > 0 ? e.burnN : 0, n * d.part / (d.secs * 2)); e.burn = Math.max(e.burn || 0, t); }
  else if (el === 'blight') { e.doses = Math.min(d.most, (e.venom > 0 ? e.doses : 0) + doses); e.dose = Math.max(e.venom > 0 ? e.dose : 0, n * d.part / (d.secs * 2)); e.venom = t; }
  else { e.burn = 0; e.chill = Math.max(e.chill || 0, t); }
}
// Whether an ailment on an enemy comes from an effect of the mercenary, so that its damage counts as the mercenary's. It stays with whoever was there first, and the hero takes it over.
const claim = (m, el, own) => { const on = m[TIMER[el]] > 0; if (own ? !on : m.hired?.[el]) (m.hired ||= {})[el] = own ? 1 : 0; };
function afflict(g, m, el, n = 0, doses = 1, ally = false) {
  if (m.hp <= 0 || immune(m, el) || shakes(g, m)) return; claim(m, el, ally === 'blast'); put(g, m, el, n, m.rank === 'boss' ? 40 : 0, doses);
  // Soaked and chilled together freeze, but not somebody who leads or stands alone at the top, and not over and over.
  if (el === 'cold' && m.wet > 0 && !m.rank && !(m.thaw > g.tick)) { m.thaw = g.tick + STATES.cold.again * TPS; m.stun = Math.max(m.stun, STATES.cold.freeze * TPS); m.act = null; emit(g, { k: 'freeze', id: m.id, x: m.x, y: m.y }); }
  if (!ally) spur(g, el, m);
}
// What a hit leaves on the hero or the mercenary.
function catchState(g, e, el, n, res) {
  if (el === 'fire' ? rnd(g.rng.fight) < STATES.fire.chance : el === 'blight' && !(e.sickAt > g.tick)) { if (el === 'blight') e.sickAt = g.tick + STATES.blight.gap * TPS; put(g, e, el, n / (1 - res / 100), res); }
}
// Counts ailments down and deals their damage. In a room the host does this for the enemies.
function wane(g, e, bite) {
  const beat = g.tick % 10 === 0;
  if (e.burn > 0) { e.burn = Math.max(0, e.burn - 1); if (beat) bite(e.burnN, 'fire'); } if (e.venom > 0) { e.venom = Math.max(0, e.venom - 1); if (beat) bite(e.dose * e.doses, 'blight'); if (e.venom <= 0) e.doses = e.dose = 0; }
}
function wanes(g) {
  for (const m of g.run.mons) if (m.lame > 0) m.lame--;
  for (const m of g.run.mons) if (m.hp > 0 && (m.burn > 0 || m.venom > 0 || m.chill > 0)) {
    if (m.chill > 0) m.chill--; if (g.guest) continue;
    if (m.burn > 0 && g.tick % 20 === 0 && rnd(g.rng.fight) < STATES.fire.jump) { const o = near(g, STATES.fire.reach, m).find(o => o !== m && !(o.burn > 0) && !(o.wet > 0) && !immune(o, 'fire')); if (o) { o.chill = 0; o.burn = m.burn; o.burnN = m.burnN * .7; } }
    wane(g, m, (n, el) => { if (m.hp > 0) land(g, m, n, false, el, !!m.hired?.[el]); });
  }
}
// ---------- walking ----------
function walkTo(g, p, stop) {
  if (g.run.shun && !g.manual && dist(g.hero, p) > stop) return follow(g.run, g.hero, p, stats(g).speed * slowed(g) / TPS, false, g);
  return dist(g.hero, p) > stop && follow(g.run, g.hero, p, stats(g).speed * slowed(g) / TPS, g.manual);
}
// One step along the way to a spot. A player's hero cuts corners, so the walk looks natural.
function follow(run, h, p, v, smooth, wary = null) {
  let tx = p.x, ty = p.y;
  if (!clear(run, h, p)) {
    let c = (p.y | 0) * SIZE + (p.x | 0); if (run.flow[c] >= 9999) return false;
    let far = c; for (let guard = 0; run.flow[c] > 1 && guard < 400; guard++) { c = stepDown(run, c); far = c; if (smooth && run.flow[c] < 24 && clear(run, h, { x: c % SIZE + .5, y: (c / SIZE | 0) + .5 })) break; }
    tx = far % SIZE + .5; ty = (far / SIZE | 0) + .5;
  }
  const dx = tx - h.x, dy = ty - h.y, l = Math.sqrt(dx * dx + dy * dy) || 1, m = Math.min(v, l);
  if (wary) { const d = avoid.steer(wary, { x: tx, y: ty }, m); if (!d) { h.held = wary.tick; return true; } if (!d.straight) { h.fx = d.x; h.fy = d.y; h.moving = 3; move(run, h, d.x * m, d.y * m, .3); return true; } }
  h.fx = dx / l; h.fy = dy / l; h.moving = 3;
  move(run, h, dx / l * m, dy / l * m, .3);
  return true;
}

// ---------- special effects ----------
// What uniques and rune words do beyond their stats. `hero.boons` has an entry for each that started: v its number, n how often it adds up, t of `of` moments left, cool of `coolOf` until it can start again, pool what is left of a shield.
const boosts = h => { let out = null; for (const id in h.boons) { const b = h.boons[id]; if (b.t > 0) for (const k of EFFECTS[id]?.give || []) (out ||= {})[k] = (out[k] || 0) + b.v * b.n; } return out; };
// Something happened that can set effects off. `at` is the enemy or the spot it happened to, and `h` whose effects: the hero's, or the mercenary's own ones (run.ally).
function spur(g, on, at = g.hero, h = g.hero) {
  if (g.ghost || h.dead || !(h.hp > 0)) return; const own = !!h.ally, s = own ? h.s : stats(g), most = own ? h.max : s.maxHp; if (!s?.fx) return;
  for (const id in s.fx) {
    const e = EFFECTS[id]; if (!e.on.includes(on) || (on === 'low' && h.hp >= most * e.below / 100)) continue;
    const b = (h.boons ||= {})[id] ||= { t: 0, of: 0, n: 0, v: 0, cool: 0, coolOf: 0, count: 0, pool: 0 }; if (b.cool > 0 || (e.every && ++b.count < e.every)) continue; b.count = 0;
    if (e.chance && rnd(g.rng.fight) * 100 >= e.chance) continue;
    const v = s.fx[id], was = b.t > 0 ? b.n : 0; b.cool = b.coolOf = (e.cool || 0) * TPS; b.v = v;
    if (e.sec) { b.t = b.of = e.sec * TPS; b.n = Math.min(e.most || 1, was + 1); if (e.shield) b.pool = most * v / 100; if (e.give && b.n !== was) renewed(g, h); }
    if (!was) emit(g, { k: 'effect', id, x: at.x, y: at.y });
    if (e.heal) mend(g, h, most, ill(h, own ? 0 : s.at.ailment) * v); if (e.spirit && !own) h.sp = Math.min(s.maxSp, h.sp + s.maxSp * v / 100);
    if (e.haste && own) { h.cd -= v / 10 * TPS; h.shout -= v / 10 * TPS; } else if (e.haste) for (const k in h.cd) if (SKILLS[k]) h.cd[k] -= v / 10 * TPS;
    if (e.weak) for (const m of near(g, e.weak.r, h)) { m.weakBy = Math.max(m.weak > 0 ? m.weakBy : 0, v); m.weak = Math.max(m.weak, e.sec * TPS); }
    if (e.blast) burst(g, e.blast, F.monLife(g.hero.lvl) * v / 100, at, own && h);
  }
}
// Stats have to be worked out again once an effect starts or ends.
function renewed(g, h) { if (h.ally) h.s = mercStats(g, h.id, undefined, boosts(h)); else g.d = null; }
// The small blast of an effect. A status deals the same damage over its own time instead. `a`: the mercenary it belongs to. Nothing it does sets off another effect of theirs.
function burst(g, b, n, at, a = null) {
  const ally = a ? 'blast' : false; if (a) n *= 1 + a.s.more / 100;
  emit(g, { k: 'blast', x: at.x, y: at.y, r: b.r, el: b.el });
  for (const m of near(g, b.r, at)) {
    if (b.bleed) { gash(g, m, n * shell(m) * (immune(m, 'phys') ? F.immuneLeft : 1), STATES.bleed.secs, !!a); continue; } if (b.put && b.el === 'blight') { afflict(g, m, 'blight', n / STATES.blight.part, 1, ally); continue; }
    if (b.stun && !bossy(m) && !shakes(g, m)) { m.stun = Math.max(m.stun, b.stun * TPS); m.act = null; } if (b.put) afflict(g, m, b.el, n, 1, ally); by = 'effects'; land(g, m, n * shell(m, b.el) * (immune(m, b.el) ? F.immuneLeft : 1), false, b.el, !!a);
  }
}
function shielded(h, n) { for (const id in h.boons) { const b = h.boons[id]; if (b.t > 0 && b.pool > 0) { const c = Math.min(b.pool, n); b.pool -= c; n -= c; if (b.pool <= 0) b.t = 0; } } return n; }
// Counts the effects down, once a moment, and notices what has no moment of its own: standing still, and a roll that just began.
function boons(g, h = g.hero) {
  const fx = h.ally ? h.s.fx : stats(g).fx; h.stood = h.moving > 0 || h.roll > 0 || h.dead ? 0 : (h.stood || 0) + 1;
  for (const id in h.boons) { const b = h.boons[id], was = b.t; if (b.cool > 0) b.cool--; if (b.t > 0) b.t = h.dead || !fx?.[id] || (EFFECTS[id].on.includes('still') && !h.stood) ? 0 : b.t - 1; if (b.t <= 0) b.pool = 0; if (was > 0 && b.t <= 0 && EFFECTS[id].give) renewed(g, h); }
  if (!fx || h.dead) return; if (h.rollAt === g.tick - 1) spur(g, 'roll'); for (const id in fx) if (h.stood >= EFFECTS[id].wait * TPS) { spur(g, 'still', h, h); break; }
}
// ---------- the status bar ----------
// The clocks that run on somebody, by the name the status bar uses. Few of them know how long they were at first, so `span` remembers it: [last value, full length].
const TIMER = { fire: 'burn', blight: 'venom', cold: 'chill', bleed: 'bleedT', cripple: 'lame', wet: 'wet', weak: 'weak', slow: 'slow', stun: 'stun', taunt: 'taunt', mark: 'tag', roar: 'buff', coat: 'coatT', keen: 'keen', safe: 'safe', net: 'net' }, ON_FOE = ['wet', 'weak', 'slow', 'stun', 'taunt', 'mark'], ON_ME = ['roar', 'coat', 'keen', 'safe'], CLOCKS = Object.values(TIMER);
// A clock that rose has started again. Two moments of slack, because news in a room comes late and in uneven steps.
function clock(e) { for (const k of CLOCKS) { const v = e[k]; if (v > 0) { const o = (e.span ||= {})[k]; if (!o) e.span[k] = [v, v]; else { if (v > o[0] + 2 || v > o[1]) o[1] = v; o[0] = v; } } else if (e.span?.[k]) delete e.span[k]; } }
function spans(g) { if (!g.run) return; clock(g.hero); if (g.run.ally) clock(g.run.ally); for (const m of g.run.mons) if (m.hp > 0 && (m.wake || m.span)) clock(m); }
const secs = t => Math.max(0, Math.round(t / TPS * 100) / 100), spanOf = (e, k, t, usual) => { const o = e.span?.[k]; return secs(Math.max(t, o ? t > o[0] + 2 ? t : o[1] : usual * TPS || 0)); };
const SOURCE = id => EFFECTS[id] ? { item: EFFECTS[id].item } : id.startsWith('shrine-') ? { shrine: id.slice(7) } : ['roar', 'coat', 'banner', 'kite', 'charge'].includes(id) ? { skill: id } : undefined, BAD = Object.keys(STATES);
const line = (id, good, left, of, n = 1, cool = 0, coolOf = 0) => ({ id, good, n, left, of, cool, coolOf, from: SOURCE(id) });
// Everything timed on the hero, a mercenary, a teammate (an entry of g.with, or its hero or ally) or an enemy: [{ id, good, n, left, of, cool, coolOf, from }].
// Times in seconds. left is null for what has no end, and 0 for an item effect that only waits for its cooldown. good: whether it helps whoever has it.
export function effects(g, e) {
  if (!e) return []; if (e.who !== undefined && 'hero' in e) e = e.hero; if (!e) return [];
  if (Array.isArray(e.on)) return e.on.filter(o => Array.isArray(o) && known(o[0])).map(([id, ...o]) => { const [left, of, n, cool, coolOf] = o.map(v => v == null ? null : +v || 0); return line(id, !BAD.includes(id), left, of, n || 1, cool || 0, coolOf || 0); }); // sent by its own game
  const out = states(e).map(s => line(s.k, false, secs(s.left * TPS), s.of, s.n || 1)), add = (id, good) => { const t = e[TIMER[id]]; if (t > 0) out.push(line(id, good, secs(t), spanOf(e, TIMER[id], t))); };
  const worn = fx => { for (const id in fx) { const b = e.boons?.[id]; if (!b || !(b.t > 0 || b.cool > 0)) continue; const still = b.t > 0 && EFFECTS[id].on.includes('still'); out.push(line(id, true, still ? null : secs(b.t), still ? null : secs(b.of), b.t > 0 ? b.n : 1, secs(b.cool), secs(b.coolOf))); } };
  if (e.ally) { if (e.dead) return []; if (e.coat > 0) out.push(line('coat', true, null, null)); const n = out.length; worn(e.s?.fx); for (const o of out.slice(n)) o.from = { ...o.from, merc: e.id }; return out; }
  if (e !== g.hero) { for (const id of ON_FOE) add(id, false); return out; }
  if (e.dead) return []; add('net', false); for (const id of ON_ME) if (id !== 'coat' || e.coat > 0) add(id, true);
  if (e.bless?.t > 0) out.push(line('shrine-' + e.bless.id, true, secs(e.bless.t), SHRINES[e.bless.id].sec));
  const saved = escapes(g) && escapeTimes(g); if (saved) out.push(line('escape', true, secs(saved.left * TPS), ONEHIT.clean, 1, secs(saved.cool * TPS), ONEHIT.rest));
  const odd = Odd.blessingOf(g); if (odd) out.push(line('grave', true, odd.left, odd.of));
  const flying = (g.run?.fields || []).filter(f => f.k === 'kite'), flag = g.run?.fields.find(f => f.k === 'banner' && dist(f, e) < SKILLS.banner.range); if (flying.length) { const f = flying.at(-1); out.push(line('kite', true, secs(f.life - f.t), secs(f.life), flying.length)); } if (flag) out.push(line('banner', true, secs(flag.life - flag.t), secs(flag.life)));
  if (e.charges > 0 && stats(g).charge.each) out.push(line('charge', true, null, null, e.charges));
  worn(stats(g).fx);
  return out;
}
const known = id => typeof id === 'string' && (id === 'grave' || !!EFFECTS[id] || !!STATUS[id] || !!STATES[id] || (id.startsWith('shrine-') && !!SHRINES[id.slice(7)]));
// The name and the text of one of them, with this hero's numbers, or those of its mercenary (`a`, run.ally) for an effect of theirs.
export function effectText(id, g, a = null) {
  if (!known(id)) return { name: id, text: '' }; const h = g.hero, s = stats(g), r = n => Math.round(n * 10) / 10;
  if (id === 'grave') { const b = Odd.blessingOf(g); return { name: 'Blessing of the grave', text: b ? SHRINE_TEXT[b.id][1](b.n) + '.' : '' }; }
  if (EFFECTS[id]) { const e = EFFECTS[id], who = a?.s ? a : null, v = (who ? who.s : s).fx?.[id] ?? Math.round((e.v[0] + e.v[1]) / 2), pool = (who || h).boons?.[id]?.pool; return { name: e.name, text: effectSays(id, v) + (e.blast ? ` That is ${Math.round(F.monLife(h.lvl) * v / 100)} damage at your level.` : e.shield ? pool > 0 ? ` ${Math.ceil(pool)} left.` : ` That is ${Math.round((who ? who.max : s.maxHp) * v / 100)} damage.` : '') }; }
  if (STATE_TEXT[id]) return { name: STATE_TEXT[id][0], text: STATE_TEXT[id].slice(1).join(' ') };
  if (id.startsWith('shrine-')) { const k = id.slice(7); return { name: SHRINE_TEXT[k][0], text: SHRINE_TEXT[k][1](SHRINES[k].n) + '.' }; }
  const roar = () => valuesOf(h, 'roar', skillLevel(g, 'roar') || 1), flag = () => valuesOf(h, 'banner', skillLevel(g, 'banner') || 1), v = { wet: () => ({ storm: s.drench.dmg }), mark: () => ({ dmg: HIRE.tag }), keen: () => ({ dmg: s.aceDmg }), roar: () => ({ dmg: r(roar().dmg), def: r(roar().def) }), coat: () => ({ left: Math.ceil(h.coat || 0) }), banner: () => ({ dmg: r(flag().dmg), heal: r(flag().heal) }), charge: () => ({ each: r(s.charge.each) }), weak: () => ({ dmg: r(weakest(g)) }), escape: () => ONEHIT }[id]?.() || {};
  return { name: STATUS[id][0], text: STATUS[id][1](v) };
}
// How much less the weakened enemies around deal. 0 when they differ or there are none.
const weakest = g => { const all = [...new Set((g.run?.mons || []).filter(m => m.hp > 0 && m.weak > 0).map(m => m.weakBy))]; return all.length === 1 ? all[0] : 0; };
// The same list as short rows, for the other players in a room.
export const effectRows = (g, e) => effects(g, e).map(o => { const row = [o.id, o.left, o.of, o.n]; return o.cool > 0 ? [...row, o.cool, o.coolOf] : row; });

// ---------- hero in a fight ----------
export const cost = (g, id, l = skillLevel(g, id)) => Math.round(10 * (SKILLS[id].cost || 0) * (1 + COST * (Math.max(1, l) - 1))) / 10;
function near(g, r, from = g.hero) { return g.run.mons.filter(m => m.hp > 0 && dist(m, from) <= r + m.r); }
const pitsOf = run => run && run.z != null && ZONES[run.z]?.pits ? pits(run, ZONES[run.z].pits, SIZE) : [];
export { pitsOf };
const slowed = g => (!g.town && wading(pitsOf(g.run), g.hero) ? PITS.tide.walk : 1) * (g.hero.net > 0 ? .55 : 1) * (g.hero.chill > 0 ? 1 - .3 * (1 - ward(g, g.hero) / 100) : 1) * (lit(g, 'road') ? 1 + LIGHTS.road / 100 : 1) * (1 + blessed(g, 'post') / 100);
const halved = (m, el) => !!MONSTERS[m.kind].half?.includes(el), tough1 = (m, el) => immune(m, el) || halved(m, el);
const immune = (m, el) => !!MONSTERS[m.kind].im?.includes(el);
// The damage of one hit. Fights and the numbers shown to the player both come from here. Without an enemy, nothing resists.
// `share`: what the enemy's armor lets in of it. Fire, cold and storm that a weapon adds go past armor and meet that resistance.
function blow(s, base, roar, pct, el, crit, m, bare = false, share = 1) {
  let n = base * (1 + (s.dmgp + roar) / 100) * pct / 100 * (1 + (s['p' + el] || 0) / 100) * (1 + (s['t' + el] || 0) / 100) * (crit ? 1 + s.critd / 100 : 1) * shell(m, el, s) / (ARMOUR.on && el === 'phys' && m && halved(m, el) ? F.half : 1) /* that half is part of its armor */ * share * (m?.tag > 0 ? 1 + HIRE.tag / 100 : 1);
  // Immune enemies still take a sliver, so nothing is ever impossible, only slow.
  if (m && !bare && immune(m, el)) n *= F.immuneLeft;
  for (const e of ['fire', 'cold', 'storm']) n += s[e] * (1 + s['p' + e] / 100) * (1 + (s['t' + e] || 0) / 100) * (s.arm.added || 1) * Math.min(1, pct / 100) * shell(m, e, s) * (m && !bare && immune(m, e) ? F.immuneLeft : 1);
  return n;
}
// A spell's damage is its own, raised by spell power. Weapons only help through the bonuses on them.
// A spell does a share of the spell power of the weapon, which grows by a tenth of the first rank with every rank, as weapon skills do. Bare hands have a little.
// The shares come from the plain numbers of the skill at rank 12 (numbers.js), so what a skill's own table says between its ranks stays out of it.
const mid = v => (v[0] + v[1]) / 2, spellShare = (h, id, l) => mid(valuesOf(h, id, 12).hit) / 2.1 * (1 + .1 * (Math.max(1, l) - 1)) / POWER.ref * (SHARES[id] || 1), spellPower = s => (s.spbase || POWER.at(1) * .2) * (1 + s.spow / 100) + s.splamp;
// The plain bolt of a staff or wand does a share of spell power as well, and what raises spells raises it. Attack speed and critical hits stay those of the weapon.
const bolted = s => { const n = spellPower(s) * BOLT, b = Object.create(s); b.min = n * .85; b.max = n * 1.15; b.dmgp = s.spellp; return b; }, hitter = (s, id) => id === 'basic' && s.arm.bolt ? bolted(s) : s;
const sharp = (s, h, id, l) => spellShare(h, id, l) * spellPower(s) / mid(valuesOf(h, id, l).hit);
// The archer's traps and crows are attacks: a share of weapon damage, with a tenth of the first rank more for every rank. They never miss. Crows don't stun, cripple or wound.
export const isTrap = id => !!TRAPS[id]; const trapPct = (g, id, l) => TRAPS[id] * (1 + .1 * (Math.max(1, l) - 1)) * synergy(g, id);
// What a skill does in percent of the weapon's damage or spell power, for its text: { pct, of }, or null.
export const shareOf = (g, id, l = skillLevel(g, id) || 1) => { const k = SKILLS[id]; if (isTrap(id)) return { of: 'weapon', pct: trapPct(g, id, l) }; const v = k && valuesOf(g.hero, id, l); return v?.hit ? { of: 'spell', pct: 100 * spellShare(g.hero, id, l) * synergy(g, id) } : null; };
function spellBlow(s, base, el, crit, m, wet, big = 0) {
  let n = base * (1 + (s.spellp + (s['p' + el] || 0) + s.calmNow + big) / 100) * (1 + (s['t' + el] || 0) / 100) * (crit ? 1 + s.scritd / 100 : 1) * (ARMOUR.on ? ARMOUR.spells : 1) * shell(m, el, s) * (m?.tag > 0 ? 1 + HIRE.tag / 100 : 1);
  if (m && immune(m, el)) n *= F.immuneLeft;
  return el === 'storm' && wet ? n * (1 + s.drench.dmg / 100) : n;
}
// What a skill does to one enemy on average: a hit, a second, and the chance to land against this zone's level.
// `level` previews a skill that is not learned. Pass an enemy to count what it resists.
export function skillDamage(g, id, m = null, level = id === 'basic' ? 1 : skillLevel(g, id) || 1) {
  const d = plainDamage(g, id, m, level), q = (d && TURNS ? Wn.factor(g, id, SKILLS[id] && valuesOf(g.hero, id, level)) : 1) * (d && CLASSGEAR ? Kn.factor(g, id) : 1); return q === 1 ? d : { ...d, dps: d.dps * q };
}
function plainDamage(g, id, m, level) {
  const s = hitter(stats(g), id), h = g.hero, k = SKILLS[id], K = kind(g), v = k && valuesOf(h, id, level), pct = id === 'basic' ? 100 : isTrap(id) ? trapPct(g, id, level) : (v.dmg || 0) * synergy(g, id) * even(s, id), el = k?.el || (id === 'basic' && thrown(g) && plainEl(g)) || 'phys', ml = m ? m.lvl : zoneLevel(g.zone, g.peril), c = Math.min(1, (v?.hit && !isTrap(id) ? s.scrit : s.crit) / 100);
  if (v?.hit && !isTrap(id)) {
    s.calmNow = s.calm; const base = (v.hit[0] + v.hit[1]) / 2 * sharp(s, h, id, level) * synergy(g, id) * sparked(s, id), one = slayer(g, m, el, spellBlow(s, base, el, false, m, m?.wet > 0) * (1 + c * s.scritd / 100)), gap = Math.max(castTime(s), cooldown(g, id));
    // Something that keeps going counts every pulse it gets in before it can be cast again.
    const times = k.hits || (id === 'swarm' ? 1 : k.pulse ? id === 'kite' ? 1 + s.kites : 1 : 1), each = k.pulse && !k.hits ? k.pulse * TPS : gap;
    return { hit: one, land: 1, over: overTime(g, id, el, one), dps: extras(s) * one * times * TPS / each * (k.pulse && !k.hits ? Math.min(k.most || 1, lasts(g, id, v) * TPS / gap) : 1) };
  }
  if (!pct || k?.passive || k?.aim === 'self' && !isTrap(id)) return null;
  const roar = roared(g).dmg + (K.crowd?.dmg || 0), avg = (s.min + s.max) / 2;
  const { share, chance } = Armour.against(s, h.lvl, m || { lvl: ml }, el), plain = el !== 'phys' ? share : 1; // what armor lets in is told apart from the hit itself
  const mean1 = (bare, open = plain) => blow(s, avg, roar, pct, el, false, m, bare, open) * (1 - c) + blow(s, avg, roar, pct, el, true, m, bare, open) * c, one = slayer(g, m, el, mean1(false), mean1(true)) * (k?.arms?.includes('bow') || (id === 'basic' && s.arm.shot) ? flown(g) : 1);
  const len = duration(g, id), hits = id === 'spin' ? Math.floor(spinTime(g) / 6) : k?.beats || k?.hits || 1, through = el === 'phys' ? mean1(false, share) / (mean1(false) || 1) : 1, land = (isTrap(id) ? 1 : chance) * through;
  if (isTrap(id)) { const gap = Math.max(len, cooldown(g, id)), beat = k.pulse && !k.hits; return { hit: one, land, chance: 1, through, over: overTime(g, id, el, one), dps: extras(s) * one * land * (k.hits || 1) * TPS / (beat ? k.pulse * TPS : gap) * (beat ? Math.min(k.most || 1, lasts(g, id, v) * TPS / gap) : 1) }; }
  return { hit: one, land, chance, through, over: overTime(g, id, el, one), dps: extras(s) * one * hits * land * TPS / Math.max(len, id === 'basic' ? 0 : cooldown(g, id)) };
}
// What one hit goes on doing afterwards, when the skill always sets fire or poisons.
const overTime = (g, id, el, one) => id !== 'basic' && STATES[el]?.part ? one * STATES[el].part * (valuesOf(g.hero, id, 1).stacks || 1) : 0;
const sparked = (s, id) => id === 'seeds' ? 1 + s.live.dmg / 100 : 1;
const lasts = (g, id, v) => id === 'seeds' ? v.sec + stats(g).live.sec : id === 'hail' ? v.sec * (1 + stats(g).hailLong / 100) : v.sec;
// The element of a caster's plain attack: the staff's own, or else the class's.
const plainEl = (g, gear = g.hero.gear) => staffEl(gear.weapon) || thrown(g, gear).el || (WEAPONS[armIn(g, gear)].bolt ? 'storm' : 'phys');
// What the distance adds to an arrow, for classes that shoot better from afar. Without a distance, what is usual.
const flown = (g, d) => { const o = kind(g).far; return o ? 1 + o.each * Math.min(o.most, d ?? o.usual) / 100 : 1; };
// Nobody within reach: the caster's calling.
export const calm = g => !!kind(g).calm && !near(g, kind(g).calm.reach).length;
const roared = g => { const r = g.hero.buff > 0 ? valuesOf(g.hero, 'roar', skillLevel(g, 'roar')) : { dmg: 0, def: 0 }, b = bannered(g); return b ? { dmg: r.dmg + b.dmg, def: r.def } : r; };
// The banner the hero stands near, if any.
const bannered = g => g.run?.fields.find(f => f.k === 'banner' && dist(f, g.hero) < SKILLS.banner.range)?.v;
// The Reaver's calling: every enemy in reach, up to five, adds damage and defence.
export const crowded = g => { const c = kind(g).crowd; return c ? Math.min(c.most, near(g, c.reach).length) : 0; };
const crowdDmg = g => crowded(g) * (kind(g).crowd?.dmg || 0), crowdDef = g => crowded(g) * (kind(g).crowd?.def || 0);
function duration(g, id) { const n = RANGED ? Math.max(4, Math.round(pace(g, id) * Rn.quick(g, id))) : pace(g, id); return blessed(g, 'post') && id !== 'spin' ? Math.max(4, Math.round(n / (1 + blessed(g, 'post') / 100))) : n; }
const spinTime = g => Math.round(2 * TPS * (1 + stats(g).spinLong / 100));
// An attack takes whole steps of the game's clock, so a little attack speed can change nothing until it reaches the next step.
const attackTicks = aps => Math.max(5, Math.round(TPS / aps));
// Those steps with this gear, without effects that come and go. pct: all attack speed on it, sec: what an attack takes, list: the attack speed at which each time starts.
export function attackSteps(g, gear = g.hero.gear) {
  const s = derive(g, gear), pct = s.ias - s.slow, plain = Math.round(s.aps / tempo(pct) * 1e6) / 1e6; return stepsOf(pct, attackTicks(s.aps), at => attackTicks(plain * tempo(at)), PACE.least, PACE.most);
}
// The same for spells and casting speed, which has no upper limit of its own. Null for a hero whose skills don't use it. only: the skill, if it is the only one.
export function castSteps(g, gear = g.hero.gear) { const ids = Object.keys(SKILLS).filter(id => SKILLS[id].hero === g.hero.cls && !SKILLS[id].passive && isSpell(id)); if (!ids.length) return null; const { cast } = derive(g, gear); return { ...stepsOf(cast, castTicks(cast), castTicks, Math.min(0, Math.floor(cast)), 200), only: ids.length === 1 ? ids[0] : null }; }
function stepsOf(pct, ticks, of, least, most) {
  const list = [], sec = ticks / TPS; for (let at = least; at <= most; at++) { const sec = of(at) / TPS; if (list.at(-1)?.sec !== sec) list.push({ at, sec }); }
  const next = list.find(x => x.sec < sec); return { pct, sec, list, next: next ? { sec: next.sec, more: next.at - pct } : null };
}
function pace(g, id) { const own = TURNS && Wn.pace(g, id); if (own) return own; return id === 'spin' ? spinTime(g) : id === 'lunge' ? 8 : id === 'step' ? 4 : isSpell(id) ? castTime(stats(g)) : SKILLS[id]?.tree === 'Voice' ? 9 : attackTicks(stats(g).aps); }
const isSpell = id => SKILLS[id]?.hero === 'gale' || (!!SKILLS[id]?.spell && !isTrap(id));
// These take the same time with every weapon, so a heavy weapon must not make them stronger: their damage is evened out by the usual speed of the class.
const STEADY = ['spin', 'lunge', 'brand', 'stomp'], PUSHES = ['basic', 'sweep', 'heavy', 'arc', 'rust'], even = (s, id) => STEADY.includes(id) && s.arm.aps ? s.arm.aps / 1.2 : 1;
// Everyone a swing passes besides the target: `cone` is the cosine of half its angle, `line` half the width of a thrust.
const passed = (g, far, cone, line) => { const h = g.hero; return near(g, far).filter(m => { const x = m.x - h.x, y = m.y - h.y, d = Math.sqrt(x * x + y * y) || 1, along = x * h.fx + y * h.fy; return line ? along > 0 && Math.abs(x * h.fy - y * h.fx) < line + m.r && sees(g.run, h, m) : along / d > cone; }); };
function plain(g, t) {
  const h = g.hero, s = stats(g), w = s.arm, far = 1.7 + s.reach; if (t && dist(h, t) < far + t.r) strike(g, t, 100, 'basic'); else t = null;
  if (!w.wide && !w.line) return;
  for (const m of passed(g, far, w.wide, w.line).sort((a, b) => dist(a, h) - dist(b, h))) if (m !== t && m.hp > 0 && sees(g.run, h, m)) { strike(g, m, t ? w.rest : 100, t ? 'sweep' : 'basic'); t ||= m; }
}
// A wound adds to what the old one still had to give.
const shakes = (g, m) => shrugs(m, () => rnd(g.rng.fight));
function gash(g, m, dmg, sec, ally = false) {
  if (shakes(g, m)) return;
  claim(m, 'bleed', ally);
  const left = m.bleedT > 0 ? m.bleed * Math.ceil(m.bleedT / 10) / 2 : 0; if (!left) emit(g, { k: 'wound', x: m.x, y: m.y });
  m.bleed = (left + dmg) / sec; m.bleedT = sec * TPS; m.cuts = Math.min(STATES.bleed.most, (left ? m.cuts : 0) + 1); if (!ally) spur(g, 'bleed', m);
}
// What runes in the weapon can do with a hit, also with a spell, and runes in the shield with a block. Without them no luck is rolled.
function spark(g, m, n) {
  const s = stats(g), r = g.rng.fight; if (s.kindle && rnd(r) * 100 < s.kindle) afflict(g, m, 'fire', n);
  if (s.chillp && rnd(r) * 100 < s.chillp) afflict(g, m, 'cold'); if (s.gash && rnd(r) * 100 < s.gash) gash(g, m, n * .8, STATES.bleed.secs);
}
function rebuke(g, m) {
  const s = stats(g), r = g.rng.fight, n = F.monLife(m.lvl) * .25; if (s.backfire && rnd(r) * 100 < s.backfire) afflict(g, m, 'fire', n * 2);
  if (s.backgash && rnd(r) * 100 < s.backgash) gash(g, m, n, STATES.bleed.secs); if (s.backchill && rnd(r) * 100 < s.backchill) afflict(g, m, 'cold');
}
// The class's own dodge, and the seconds until its next one.
export const dodgeOf = g => kind(g).dodge, dodgeWait = g => rollWait(g) / TPS;
const rollWait = g => Math.round(dodgeOf(g).every * TPS * (1 - stats(g).rollCd / 100));
const grand = m => !!m && !!(m.mod || m.aura || m.named || bossy(m));
// What those chances are worth on average, for the numbers that compare gear.
const extras = s => (1 + (s.kindle * .5 + s.gash * .8 + s.cull * .35) / 100) * (1 + s.more / 100);
let silent = false; // while it is on, hits do their damage and nothing else: no state, no life, no effect of an item
const hushed = f => { const was = silent; silent = true; try { f(); } finally { silent = was; } };
function strike(g, m, pct, how, el = 'phys') {
  if (m.hp <= 0) return; const s = hitter(stats(g), how), h = g.hero, r = g.rng.fight; pct *= even(s, how);
  const { chance, share } = Armour.against(s, h.lvl, m, el);
  if (chance < 1 && !isTrap(how) && rnd(r) > chance) { emit(g, { k: 'miss', x: m.x, y: m.y }); return; }
  const roar = roared(g).dmg + crowdDmg(g);
  const base = s.min + rnd(r) * (s.max - s.min), crit = rnd(r) * 100 < s.crit, total = blow(s, base, roar, pct, el, crit, m, false, share) * (s.big && (m.mod || m.aura || bossy(m)) ? 1 + s.big / 100 : 1);
  const dealt = s.ledger ? total * s.ledger : total;
  if (silent) { by = how; land(g, m, dealt, crit, el); return; }
  const crow = isTrap(how) && CROWS.includes(how); if (!crow && s.stunp && !bossy(m) && !(m.unstun > g.tick) && rnd(r) * 100 < Math.min(MOST.stunp, s.stunp) && !shakes(g, m)) { m.stun = Math.max(m.stun, STUN.secs * TPS); m.unstun = g.tick + STUN.again * TPS; m.act = null; }
  if (s.cold) afflict(g, m, 'cold');
  if (!crow) hobble(g, m, how); spark(g, m, dealt);
  if (el === 'fire' || (s.fire && rnd(r) < STATES.fire.chance)) afflict(g, m, 'fire', el === 'fire' ? dealt : s.fire * 2);
  if (el === 'blight') afflict(g, m, 'blight', dealt, isTrap(how) ? undefined : SKILLS.rust.v(1).stacks);
  if (!crow && rnd(r) * 100 < s.wound.chance) gash(g, m, total * s.wound.bleed / 100, s.wound.sec);
  h.hp = Math.min(s.maxHp, h.hp + ill(h, stats(g).at.ailment) * dealt * Math.min(MOST.leech, s.leech) / 100);
  if (s.arm.push && PUSHES.includes(how) && !bossy(m) && !m.push) { const d = dist(h, m) || 1, v = s.arm.push / 2; m.push = { x: (m.x - h.x) / d * v, y: (m.y - h.y) / d * v, t: 2 }; }
  if (how === 'basic') h.sp = Math.min(s.maxSp, h.sp + 1.5 * often());
  by = how === 'sweep' ? 'basic' : how; land(g, m, dealt, crit, el, false, dealt * blow(s, base, roar, pct, el, crit, m, true, share) / (blow(s, base, roar, pct, el, crit, m, false, share) || 1)); if (crit) spur(g, 'crit', m);
}
// A weapon hit can cripple: from Might and gear, and some skills add their own chance.
const cripples = (g, how) => Math.min(MOST.cripple, stats(g).cripple) + (SKILLS[how]?.lame || 0);
function hobble(g, m, how) {
  const n = cripples(g, how); if (!n || crippleRes(m.kind, m.rank) >= 100 || rnd(g.rng.fight) * 100 >= n || shakes(g, m)) return;
  if (!(m.lame > 0)) emit(g, { k: 'cripple', id: m.id, x: m.x, y: m.y }); m.lame = STATES.cripple.secs * TPS; spur(g, 'cripple', m);
}
// Takes the damage off an enemy, however it was dealt.
function land(g, m, total, crit, el, ally = false, full = immune(m, el) ? total / F.immuneLeft : total) {
  total *= skin(m) * bared(m) * cover(g, m, ally) * (el === 'storm' && wading(pitsOf(g.run), m) ? PITS.tide.storm : 1);
  const sent = total, how = ally ? 'merc' : by || { fire: 'burning', blight: 'poison', bleed: 'bleeding' }[el] || 'effects'; by = null;
  if (m.dead) return; // an effect of the same blow was quicker
  if (CLASSGEAR && !ally) total *= K.sick(g, m);
  if (!ally && blessed(g, 'ember')) total *= 1 + blessed(g, 'ember') / 100;
  if (!ally && stats(g).more) total *= 1 + stats(g).more / 100;
  if (!ally && g.hero.keen > 0) total *= 1 + stats(g).aceDmg / 100;
  if (!ally && stats(g).cull && m.hp < m.max * .35) total *= 1 + stats(g).cull / 100;
  if (!ally) { total = slayer(g, m, el, total, sent ? full * total / sent : 0); page(g, m.kind).dealt += Math.min(total, m.hp); m.met ??= g.tick; }
  if (RANGED && !ally) total *= R.more(g, m);
  if (m.power === 'muster') total = TRICKS.muster(g, m, total, (o, n) => { did(g, how, o.kind, n); g.run.log.dealt += n; });
  const mad = 2 * total / m.max; if (ally) m.madA = (m.madA || 0) + mad; else m.mad = (m.mad || 0) + mad;
  g.run.log.dealt += Math.min(total, m.hp); did(g, how, m.kind, Math.min(total, m.hp));
  if (immune(m, el)) g.run.log.wasted++; else if (el !== 'phys' && tough1(m, 'phys')) g.run.log.right++;
  const horn = taken(g, m, total); if (!horn) m.hp -= total; m.hitAt = g.tick; if (g.mates) scare(m, 0, total); if (!g.guest) wakePack(g, m);
  emit(g, { k: 'hit', x: m.x, y: m.y, n: Math.round(total), crit, id: m.id, im: immune(m, el), el, ...(horn ? { horn: 1 } : {}) });
  if (m.hp <= 0) { die(g, m); if (!ally) spur(g, 'kill', m); } else if (!ally && m.aimed) taughtRules.struck(g, m, total);
}
function soak(g, m, sec) { if (!bossy(m)) m.slow = Math.max(m.slow, TPS); m.wet = Math.max(m.wet || 0, (sec + stats(g).drench.sec) * TPS); m.burn = 0; spur(g, 'wet', m); }
// One enemy caught by a spell. Spells always arrive, so placing them is the skill.
function zap(g, m, id, v, extra = 0) {
  if (m.hp <= 0) return;
  if (isTrap(id)) { const l = skillLevel(g, id) || 1, own = valuesOf(g.hero, id, l).hit; return strike(g, m, trapPct(g, id, l) * (1 + extra / 100) * (v.hit[0] + v.hit[1]) / (own[0] + own[1]), id, SKILLS[id].el); } // what a worn unique makes of it comes in v
  const s = stats(g), k = SKILLS[id], r = g.rng.fight, crit = rnd(r) * 100 < s.scrit; s.calmNow = (CLASSGEAR && s.fx?.['inside-out'] ? !calm(g) : calm(g)) ? s.calm * (CLASSGEAR && s.fx?.['inside-out'] ? KIT.umbrella.times : 1) : 0;
  const base = (v.hit[0] + rnd(r) * (v.hit[1] - v.hit[0])) * sharp(s, g.hero, id, skillLevel(g, id) || 1) * synergy(g, id) * sparked(s, id), wet = m.wet > 0;
  let n = spellBlow(s, base, k.el, crit, m, wet, extra) * (id === 'front' && wet ? 1 + v.wet / 100 : 1) * (s.big && (m.mod || m.aura || bossy(m)) ? 1 + s.big / 100 : 1);
  if (silent) { by = id; land(g, m, n, crit, k.el); return; }
  if (!k.big && s.charge.each && ['needle', 'seeds', 'surge'].includes(id)) g.hero.charges = Math.min(s.charge.most, g.hero.charges + 1);
  if (v.wet && id !== 'front') soak(g, m, v.wet); if (k.el === 'blight' || k.el === 'fire') afflict(g, m, k.el, n);
  if (s.sleech) g.hero.hp = Math.min(s.maxHp, g.hero.hp + Math.min(n, m.hp) * Math.min(MOST.sleech, s.sleech) / 100);
  spark(g, m, n); by = id; land(g, m, n, crit, k.el); if (crit) spur(g, 'crit', m);
}
const linked = (h, id) => { let n = 1; for (const [from, each] of SKILLS[id].syn) n += (h.skills[from] || 0) * each / 100; return n; };
const synergy = (g, id) => SKILLS[id].grow ? 1 : linked(g.hero, id);
// What a skill does at a level, with the help it gets from related skills.
function valuesOf(h, id, l) { const k = SKILLS[id], v = k.v(l); if (k.grow && l) { const n = linked(h, id); for (const x of k.grow) v[x] = Math.min(k.tops?.[x] ?? Infinity, Math.round(v[x] * n * 100) / 100); } return v; }
// What a worn unique makes of a skill: { item, name, text }, or null.
export const turnOf = (g, id) => { const t = TURNS && stats(g).turn?.[id]; return t?.form ? { form: true, ...formSays(id) } : t ? { item: EFFECTS[t.id].item, name: EFFECTS[t.id].name, text: effectSays(t.id, t.v) } : null; };
// For the talent page: the text of a skill, its synergies, and what one use takes.
export const skillText = (g, id, l) => { const share = shareOf(g, id, l); return SKILLS[id].say({ ...valuesOf(g.hero, id, l), ...(share ? { share: share.pct < 10 ? Math.round(share.pct * 10) / 10 : Math.round(share.pct) } : {}) }); };
export const synergies = (g, id) => SKILLS[id].syn.map(([from, each]) => ({ from, each, points: g.hero.skills[from] || 0, now: (g.hero.skills[from] || 0) * each, what: SKILLS[id].grow || ['damage'] }));
// Whether the weapon sets a skill's speed and size, and how far and wide it hits. A wide of null in the class means one enemy.
const TIMED = ['basic', 'heavy', 'arc', 'hurl', 'rust', 'bead', 'fan', 'pin', 'skewer', 'rain', 'stitch', 'topple'], SIZED = ['heavy', 'arc', 'spin', 'brand', 'rust', 'stitch', 'topple'], deg = cos => Math.round(Math.acos(cos) * 360 / Math.PI / 5) * 5;
function hold(g, id) {
  const s = stats(g), w = s.arm, far = id === 'basic' && thrown(g), speed = TIMED.includes(id), area = SIZED.includes(id) || (id === 'basic' && !far), out = speed || area ? { weapon: { speed, area } } : {}, r = n => Math.round(n * 10) / 10;
  if (area) out.area = id === 'spin' ? { far: w.spin || 1.8, round: true } : id === 'arc' ? s.arcFull ? { far: r(2.2 + s.reach), round: true } : { far: r(2.2 + s.reach), wide: deg(w.cone ?? .1) } : { far: r((id === 'basic' ? 1.7 : 1.9) + s.reach), ...(id === 'basic' && w.wide ? { wide: deg(w.wide) } : {}) };
  return out;
}
export const skillFacts = (g, id) => { if (id === 'basic') return { req: 1, passive: false, cost: 0, cast: duration(g, id) / TPS, cooldown: 0, range: skillRange(g, 'attack'), el: thrown(g) && plainEl(g) !== 'phys' ? plainEl(g) : null, ...hold(g, id) }; const k = SKILLS[id]; return { ...(k.arms ? { arms: k.arms, armed: armed(g, id) } : {}), ...(k.lame ? { cripple: k.lame } : {}), ...hold(g, id), req: k.req, passive: !!k.passive, cost: cost(g, id), cast: k.passive ? 0 : duration(g, id) / TPS, cooldown: k.passive ? 0 : cooldown(g, id) / TPS, range: k.range || 0, el: k.el || null }; };
// The same sum as in a fight, worked out again with one more thing switched on each time. The parts add up to the whole.
export function skillParts(g, id, m = null, gear = g.hero.gear) {
  const h = g.hero, own = h.skills[id] || 0, only = own ? { [id]: own } : {}, links = Object.fromEntries((SKILLS[id]?.syn || []).filter(([k]) => h.skills[k] && !SKILLS[k].passive).map(([k]) => [k, h.skills[k]]));
  const look = (skills, attr, worn, part, now) => { const q = { ...g, ev: null, hero: { ...h, skills, attr } }; q.d = derive(q, worn, part, now); return skillDamage(q, id, m); };
  const steps = [['skill', look(only, kind(g).attr, {})], ['links', look({ ...only, ...links }, kind(g).attr, {})], ['hero', look(h.skills, h.attr, {})], ['flat', look(h.skills, h.attr, gear, 'flat')], ['plus', look(h.skills, h.attr, gear, 'plus')], ['percent', look(h.skills, h.attr, gear, null, gear === h.gear ? boosts(h) : null)]];
  const all = steps[5][1]; if (!all) return null; const split = w => { const o = { all: all[w] }; let was = 0; for (const [k, n] of steps) { o[k] = n[w] - was; was = n[w]; } return o; };
  return { hit: split('hit'), dps: split('dps'), own, plus: own ? derive(g, gear).skills : 0 };
}
// What one more point in a skill changes, for the skill and for every other one that gains from it. Worked out on a copy of the hero.
// [{ id, known, cost, hit, dps, cast, other: [{ what, now, after }] }], each pair being [now, after]. Something not learned yet has null as `now`, and a gaining skill that isn't known is shown at level 1.
export function pointChange(g, id) {
  const h = g.hero, more = { ...h.skills, [id]: (h.skills[id] || 0) + 1 }, at = skills => { const q = { ...g, ev: null, hero: { ...h, skills } }; q.d = derive(q, h.gear, null, boosts(h)); return q; }, r = n => Math.round(n * 100) / 100;
  const row = x => {
    const known = !!h.skills[x], k = SKILLS[x], self = x === id, show = s => self || known ? s : { ...s, [x]: 1 }, a = self && !known ? null : at(show(h.skills)), b = at(show(more));
    const num = q => { if (!q) return null; const d = k.passive ? null : skillDamage(q, x), f = skillFacts(q, x), v = valuesOf(q.hero, x, skillLevel(q, x)); return { cost: f.cost, hit: d && r(d.hit), dps: d && r(d.dps), cast: r(f.cast), v }; }, p = num(a), n = num(b), pair = w => [p ? p[w] : null, n[w]];
    const other = Object.keys(n.v).filter(w => typeof n.v[w] === 'number' && !(n.dps != null && w === 'dmg') && (!p || p.v[w] !== n.v[w])).map(w => ({ what: w, now: p ? r(p.v[w]) : null, after: r(n.v[w]) }));
    return { id: x, known, cost: pair('cost'), hit: pair('hit'), dps: pair('dps'), cast: pair('cast'), other };
  };
  const gains = o => ['cost', 'hit', 'dps', 'cast'].some(w => o[w][0] !== o[w][1]) || o.other.length;
  return [row(id), ...Object.keys(SKILLS).filter(x => x !== id && SKILLS[x].hero === h.cls && (h.skills[x] || SKILLS[x].syn.some(s => s[0] === id))).map(row).filter(gains)];
}
// Percent of the damage kept out, by source. For blows: how much of an average blow in this zone defence, block and armour keep out together.
export function resists(g, gear = g.hero.gear) {
  const h = g.hero, ml = here(g), bare = { ...g, hero: { ...h, skills: {} } }, sets = [derive(bare, {}), derive(bare, gear), derive(g, gear)], hit = F.monDamage(ml) * mightOf(g).dmg * hardOf(g, null, null, ml).dmg, out = {};
  // sum: natural, gear and skills together. low: what the peril takes from that. spare: what is left over the cap, for higher perils to take.
  const s = sets[2], parts = (f, top, low) => { const [n, w, a] = sets.map(f); return { natural: n, gear: w - n, skills: a - w, sum: a, low, spare: Math.max(0, a - low - top), all: clamp(a - low, 0, top), cap: top }; };
  out.phys = parts(s => 100 * (1 - hitChance(monRating(ml), ml, s.def, h.lvl) * sheer(s, hit)), s.tops.phys, s.low.phys);
  for (const e of ['fire', 'cold', 'storm', 'blight']) out[e] = parts(s => s['x' + e] + s.low.el, s.tops[e], s.low.el); return out;
}
function cooldown(g, id) { return SKILLS[id].cd * TPS * (1 - (id === 'lunge' ? stats(g).lungeCd : id === 'front' ? stats(g).frontCd : 0) / 100); }
// Whether a skill can start now, and on whom.
export function ready(g, id) { const h = g.hero; return !SKILLS[id].passive && knowsSkill(g, id) && Trial.allows(g, id) && armed(g, id) && h.sp >= cost(g, id) && !(h.cd?.[id] > g.tick); }
function reach(g, id) { return (SKILLS[id].range + (['heavy', 'arc', 'brand', 'rust', 'stitch', 'topple'].includes(id) ? stats(g).reach : 0) + (TURNS ? Wn.reach(g, id) : 0)) * (id === 'stomp' ? 1 + stats(g).stompR / 100 : 1); }
// `at` is the spot a player chose. Without one, the spell follows its target.
function begin(g, id, t, at = null) {
  const h = g.hero, k = SKILLS[id];
  h.sp -= cost(g, id); h.cd[id] = g.tick + cooldown(g, id); if (t || g.manual) h.horn = aims(g, t);
  if (at || t) face(h, at || t);
  const len = duration(g, id);
  h.act = { id, t: 0, len, at: id === 'lunge' ? 7 : id === 'step' ? 1 : Math.floor(len * .5), tgt: t?.id || 0, spot: at };
  if (RANGED && SKILLS[id].arms) h.nock = 0;
  if (CLASSGEAR) K.used(g, id);
  used(g, id); emit(g, { k: 'cast', id }); spur(g, 'cast', t || at || h); if (id === 'lunge' || id === 'step') spur(g, 'leap');
}
function face(h, t) { const d = dist(h, t) || 1; h.fx = (t.x - h.x) / d; h.fy = (t.y - h.y) / d; }
function actStep(g) {
  const h = g.hero, a = h.act, run = g.run, t = run.mons.find(m => m.id === a.tgt && m.hp > 0);
  a.t++;
  if (a.id === 'portal') { a.spent = (a.spent || 0) + 1; if (!g.manual && a.spent > TOWN.patience * TPS) { cutOff(g); if (!a.by) h.cd.portal = g.tick + TOWN.retry * TPS; h.act = null; } else if (a.t >= a.len) { run.log.trips++; leaveForTown(g); } return; }
  const l = a.id === 'basic' ? 0 : skillLevel(g, a.id), v = l ? valuesOf(h, a.id, l) : null, syn = l ? synergy(g, a.id) * (CLASSGEAR ? K.power(g, a.id) : 1) : 1;
  if (a.id === 'spin' && !(TURNS && W.of(g, 'spin'))) {
    const go = g.manual ? null : t || nearest(g);
    if (g.manual) manualWalk(g); else if (go) walkTo(g, go, .8);
    if (a.t % 6 === 0) for (const m of near(g, stats(g).arm.spin || 1.8)) strike(g, m, v.dmg * syn, 'spin');
  } else if (a.id === 'lunge') {
    if (t && dist(h, t) > t.r + .7) { const d = dist(h, t); move(run, h, (t.x - h.x) / d * Math.min(1, d - .6), (t.y - h.y) / d * Math.min(1, d - .6), .3); }
    if (a.t === a.at && t && dist(h, t) < t.r + 1.8) { strike(g, t, v.dmg * syn * (a.q || 1), 'lunge'); emit(g, { k: 'thud', x: t.x, y: t.y }); if (TURNS && W.leap(g, a, t)) return; }
  } else if (a.t === a.at) {
    if (TURNS && W.act(g, a, v, t, syn)) ; // done there
    else if (SKILLS[a.id]?.hero === 'gale') castSpell(g, a, v, t);
    else if (RANGED && R.acts(a.id)) R.act(g, a, v, t, syn);
    else if (a.id === 'basic' && thrown(g)) throwBasic(g, t);
    else if (a.id === 'basic') plain(g, t);
    else if (a.id === 'heavy') { if (t && dist(h, t) < 1.9 + stats(g).reach + t.r) { strike(g, t, v.dmg * syn, 'heavy'); emit(g, { k: 'thud', x: t.x, y: t.y }); } }
    else if (a.id === 'rust') { if (t && dist(h, t) < 1.9 + stats(g).reach + t.r) { strike(g, t, v.dmg * syn, 'rust', 'blight'); emit(g, { k: 'thud', x: t.x, y: t.y }); } }
    else if (a.id === 'brand') { if (t && dist(h, t) < 1.9 + stats(g).reach + t.r) { strike(g, t, v.dmg * syn, 'brand', 'fire'); emit(g, { k: 'thud', x: t.x, y: t.y }); } }
    else if (a.id === 'hurl') { const v0 = SKILLS.hurl.speed / TPS; g.run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, vx: h.fx * v0, vy: h.fy * v0, own: v.dmg * syn, el: 'phys', life: .8 * TPS }); }
    else if (a.id === 'arc') {
      const all = stats(g).arcFull;
      for (const m of all ? near(g, 2.2 + stats(g).reach) : passed(g, 2.2 + stats(g).reach, stats(g).arm.cone ?? .1)) strike(g, m, v.dmg * syn, 'arc');
    } else if (a.id === 'roar') h.buff = v.sec * TPS;
    else if (a.id === 'banner') { g.run.fields = g.run.fields.filter(f => f.k !== 'banner'); g.run.fields.push({ k: 'banner', x: h.x, y: h.y, t: 0, life: v.sec * TPS, v }); }
    else if (a.id === 'sear') {
      const lit0 = near(g, SKILLS.sear.range).filter(m => m.burn > 0).length; cure(h, 'blight'); cure(h, 'cold'); mend(g, h, stats(g).maxHp, v.heal + v.each * Math.min(v.most, lit0));
      for (const m of near(g, SKILLS.sear.range)) afflict(g, m, 'fire', (stats(g).min + stats(g).max) / 2 * (1 + stats(g).dmgp / 100) * (stats(g).arm.aps || 1.2) / 1.2); emit(g, { k: 'blast', x: h.x, y: h.y, r: SKILLS.sear.range });
    }
    else if (a.id === 'dread') for (const m of near(g, 4)) { m.weak = v.sec * TPS; m.weakBy = v.weak; m.slow = v.sec * TPS; }
    else if (a.id === 'stomp') { for (const m of near(g, reach(g, 'stomp'))) { strike(g, m, v.dmg * syn, 'stomp', 'storm'); if (!bossy(m) && !shakes(g, m)) { m.stun = v.stun * TPS; m.act = null; } } }
    if (TURNS) W.after(g, a, v, t, syn);
    if (CLASSGEAR) K.after(g, a.id);
  }
  if (a.t >= a.len) { if (a.by && g.run.cuts) delete g.run.cuts[a.by]; h.act = null; }
}
function throwBasic(g, t) { const h = g.hero, b = thrown(g); if (t) face(h, t); if (stats(g).arm.shot) return R.shoot(g, h.fx, h.fy, 100, 'basic', b); g.run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, vx: h.fx * b.speed / TPS, vy: h.fy * b.speed / TPS, own: 100, how: 'basic', el: plainEl(g), ...(b.small ? { small: 1 } : {}), life: Math.round((b.range + 1.5) / b.speed * TPS) }); }
// Where a spell lands: the player's spot, or the target, kept within range and in sight.
function spotFor(g, a, t, range) {
  const h = g.hero, p = a.spot || t || { x: h.x + h.fx * 3, y: h.y + h.fy * 3 }, d = dist(h, p), q = d > range ? range / d : 1; let x = h.x + (p.x - h.x) * q, y = h.y + (p.y - h.y) * q;
  for (let i = 0; i < 10 && (solid(g.run, x, y) || !sees(g.run, h, { x, y })); i++) { x += (h.x - x) * .2; y += (h.y - y) * .2; }
  return { x, y };
}
function castSpell(g, a, v, t) {
  const h = g.hero, run = g.run, s = stats(g), k = SKILLS[a.id], F0 = run.fields;
  // The great spells use up whatever charge the small ones left.
  let extra = 0; if (k.big) { extra = h.charges * s.charge.each; h.charges = 0; }
  if (a.id === 'needle') { if (a.spot || t) face(h, a.spot || t); run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, vx: h.fx * k.speed / TPS, vy: h.fy * k.speed / TPS, own: 1, how: 'needle', v, el: 'cold', life: Math.round((k.range + 1.5) / k.speed * TPS) }); }
  else if (a.id === 'seeds') {
    const p = spotFor(g, a, t, k.range), turn = rnd(g.rng.fight) * 6.28;
    for (let i = 0; i < v.n; i++) { let x = p.x + Math.cos(turn + i * 6.28 / v.n) * 1.2, y = p.y + Math.sin(turn + i * 6.28 / v.n) * 1.2; if (solid(run, x, y)) { x = p.x; y = p.y; } F0.push({ k: 'spark', x, y, from: [h.x, h.y], t: 0, life: lasts(g, 'seeds', v) * TPS, v }); }
    const all = F0.filter(f => f.k === 'spark'); if (all.length > WET.most) { const old = new Set(all.slice(0, all.length - WET.most)); run.fields = F0.filter(f => !old.has(f)); }
  } else if (a.id === 'burst') {
    const all = F0.filter(f => f.k === 'spark'); run.fields = F0.filter(f => f.k !== 'spark');
    for (const f of all) { emit(g, { k: 'blast', x: f.x, y: f.y, r: k.blast }); for (const m of near(g, k.blast, f)) { if ((f.t0 = (m.burst === g.tick ? m.bursts : 0)) >= k.hits) continue; m.bursts = f.t0 + 1; m.burst = g.tick; zap(g, m, 'burst', v); } }
  } else if (a.id === 'bolt') { const p = spotFor(g, a, t, k.range); emit(g, { k: 'sky', ...p }); for (const m of near(g, k.blast, p)) zap(g, m, 'bolt', v, extra); }
  else if (a.id === 'surge' && CLASSGEAR && s.fx?.['inside-out']) { const w = { ...v, hit: v.hit.map(n => n * (1 + s.fx['inside-out'] / 100)) }; for (const m of near(g, k.range)) zap(g, m, 'surge', w); }
  else if (a.id === 'surge') for (const m of near(g, k.range)) { const d = dist(h, m) || 1; zap(g, m, 'surge', v); if (m.hp > 0 && !bossy(m)) { m.act = null; m.push = { x: (m.x - h.x) / d * v.push / 6, y: (m.y - h.y) / d * v.push / 6, t: 6 }; } }
  else if (a.id === 'hail') F0.push({ k: 'hail', ...spotFor(g, a, t, k.range), r: k.blast, t: 0, life: lasts(g, 'hail', v) * TPS, v });
  else if (a.id === 'devil') F0.push({ k: 'devil', x: h.x, y: h.y, r: k.blast, to: spotFor(g, a, t, k.range), t: 0, life: lasts(g, 'devil', v) * TPS, v });
  else if (a.id === 'front') { if (a.spot || t) face(h, a.spot || t); F0.push({ k: 'front', x: h.x + h.fx * .8, y: h.y + h.fy * .8, dx: h.fx, dy: h.fy, wide: k.wide, t: 0, life: k.far / k.speed * TPS, v, extra }); }
  else if (a.id === 'kite') { run.fields = F0.filter(f => f.k !== 'kite'); for (let i = 0; i <= s.kites; i++) run.fields.push({ k: 'kite', x: h.x, y: h.y, i, t: i * 8, life: v.sec * TPS + i * 8, v }); }
  else if (a.id === 'rinse') {
    cure(h); mend(g, h, stats(g).maxHp, v.heal); if (run.ally && !run.ally.dead) { cure(run.ally); mend(g, run.ally, run.ally.max, v.heal); }
    for (const m of near(g, k.range)) soak(g, m, v.wet); emit(g, { k: 'rinse', x: h.x, y: h.y, r: k.range, heal: v.heal });
  }
  else if (a.id === 'illwind') {
    const to = a.spot || t; if (to) { const all = near(g, k.blast, to), worst = {}; emit(g, { k: 'gust', x: to.x, y: to.y, r: k.blast });
      for (const m of all) for (const w of ['burn', 'burnN', 'chill', 'venom', 'doses', 'dose']) worst[w] = Math.max(worst[w] || 0, m[w] || 0);
      for (const m of all) { zap(g, m, 'illwind', v); if (m.hp <= 0) continue; if (worst.burn && !(m.wet > 0) && !immune(m, 'fire')) { m.burn = worst.burn; m.burnN = worst.burnN; } if (worst.chill && !immune(m, 'cold')) m.chill = worst.chill; if (worst.venom && !immune(m, 'blight')) { m.venom = Math.max(m.venom || 0, worst.venom); m.doses = Math.max(m.doses || 0, worst.doses); m.dose = Math.max(m.dose || 0, worst.dose); } } }
  }
  else if (a.id === 'coat') { h.coat = v.soak; h.coatT = v.sec * TPS; if (run.ally) run.ally.coat = v.soak * HIRE.share / 100; }
  else if (a.id === 'step') { for (const m of near(g, k.range)) soak(g, m, v.wet); const way = a.spot ? { x: a.spot.x - h.x, y: a.spot.y - h.y } : g.manual && (g.input.vx || g.input.vy) ? { x: g.input.vx, y: g.input.vy } : wayOut(g, 3.5) || { x: -h.fx, y: -h.fy }, l = Math.sqrt(way.x ** 2 + way.y ** 2) || 1; h.fx = way.x / l; h.fy = way.y / l; h.roll = 8; h.rollV = v.far / 8; emit(g, { k: 'dodge' }); }
}
// Sparks near enough to join up. The page draws the same pairs.
export function joins(run) { const all = run.fields.filter(f => f.k === 'spark' && f.t > 5), out = []; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (dist(all[i], all[j]) < 2.9) out.push([all[i], all[j]]); return out; }
function offLine(p, a, b) { const dx = b.x - a.x, dy = b.y - a.y, q = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.sqrt((p.x - a.x - dx * q) ** 2 + (p.y - a.y - dy * q) ** 2); }
// Open wounds drip twice a second. In a room the host deals the damage and a guest only shows it.
function bleed(g, m) {
  if (--m.bleedT % 10 === 0) { if (!g.guest) land(g, m, m.bleed / 2, false, 'bleed', !!m.hired?.bleed); else emit(g, { k: 'hit', x: m.x, y: m.y, n: Math.round(m.bleed / 2), id: m.id, el: 'bleed' }); }
  if (m.bleedT <= 0) m.bleed = m.cuts = 0;
}
// Everything the hero left on the field: sparks, hail, the storm front, whirlwinds, kites and the banner.
function weather(g) {
  const run = g.run, h = g.hero, beat = g.tick % 10 === 0, live = run.mons.filter(m => m.hp > 0);
  for (const m of live) { if (m.wet > 0) m.wet--; if (m.bleedT > 0) bleed(g, m); }
  wanes(g);
  if (h.coatT > 0 && --h.coatT <= 0) h.coat = 0;
  if (!run.fields.length) return;
  if (beat) { const sparks = run.fields.filter(f => f.k === 'spark' && f.t > 5); if (sparks.length) { const pairs = joins(run); for (const m of live) if (m.hp > 0 && dist(m, sparks[0]) < 16 && (sparks.some(f => dist(m, f) < .55 + m.r) || pairs.some(([a, b]) => offLine(m, a, b) < .2 + m.r))) { const own = CLASSGEAR && sparks.some(f => f.free) ? sparks.findLast(f => !f.free && dist(m, f) < .55 + m.r) || pairs.find(([a, b]) => !a.free && !b.free && offLine(m, a, b) < .2 + m.r)?.[0] : sparks.at(-1); if (own) zap(g, m, 'seeds', own.v); else hushed(() => zap(g, m, 'seeds', sparks.findLast(f => f.free).v)); } } }
  for (const f of run.fields) {
    f.t++; if (TURNS) W.field(g, f, live); if (RANGED) R.field(g, f, live, beat);
    if (f.k === 'hail' && beat) for (const m of near(g, f.r, f)) { m.slow = Math.max(m.slow, 14); afflict(g, m, 'cold'); zap(g, m, 'hail', f.v); }
    if (f.k === 'front') {
      const v = SKILLS.front.speed / TPS; f.x += f.dx * v; f.y += f.dy * v;
      for (const m of live) { if (m.hp <= 0) continue; const x = m.x - f.x, y = m.y - f.y, along = x * f.dx + y * f.dy, side = Math.abs(-x * f.dy + y * f.dx); if (side > f.wide / 2 + m.r || Math.abs(along) > .8 + m.r) continue;
        if (!bossy(m)) { m.act = null; move(run, m, f.dx * v * .8, f.dy * v * .8, .28); }
        f.hit ||= {}; if (!(f.hit[m.id] > g.tick)) { f.hit[m.id] = g.tick + SKILLS.front.pulse * TPS; zap(g, m, 'front', f.v, f.extra); } }
    }
    if (f.k === 'devil') whirl(g, f, live);
    if (f.k === 'kite') { const a = f.t * .06 + f.i * 3.1; f.x += (h.x + Math.cos(a) * 1.1 - f.x) * .15; f.y += (h.y + Math.sin(a) * 1.1 - f.y) * .15; if (f.t % Math.round(SKILLS.kite.pulse * TPS) === 0) { const m = near(g, SKILLS.kite.range).filter(m => m.wake && sees(run, h, m)).sort((p, q) => dist(p, h) - dist(q, h))[0]; if (m) { emit(g, { k: 'arc', x: f.x, y: f.y, to: [m.x, m.y] }); zap(g, m, 'kite', f.v); } } }
    if (f.k === 'banner' && f.t % 10 === 0 && dist(f, h) < SKILLS.banner.range && h.hp > 0) h.hp = Math.min(stats(g).maxHp, h.hp + ill(h, stats(g).at.ailment) * stats(g).maxHp * f.v.heal / 200);
    if (f.k === 'banner' && f.t % 10 === 0 && run.ally && !run.ally.dead && dist(f, run.ally) < SKILLS.banner.range) run.ally.hp = Math.min(run.ally.max, run.ally.hp + run.ally.max * f.v.heal / 200);
  }
  run.fields = run.fields.filter(f => f.t < f.life);
}
// A burning whirlwind: first to its spot, then after the nearest enemy it can see. Two of them never burn the same enemy twice in one pulse.
function whirl(g, f, live) {
  const run = g.run, k = SKILLS.devil; let p = f.to, v = k.walk / TPS;
  if (!p) { p = near(g, k.seek, f).filter(m => m.wake && !immune(m, 'fire') && sees(run, f, m)).sort((a, b) => dist(a, f) - dist(b, f))[0]; v = k.drift / TPS; }
  if (p) { const d = dist(p, f), q = Math.min(v, d) / (d || 1); if (d > .1 && !move(run, f, (p.x - f.x) * q, (p.y - f.y) * q, .2) || d <= v) f.to = null; }
  for (const m of live) if (m.hp > 0 && !(m.whirl > g.tick) && dist(m, f) < f.r + m.r) { m.whirl = g.tick + k.pulse * TPS; zap(g, m, 'devil', TURNS ? W.fed(f) : f.v); if (TURNS) W.ate(f); }
}
// The direction that leads furthest away from everyone close, or null when boxed in.
function wayOut(g, step) {
  const h = g.hero, run = g.run, who = run.mons.filter(m => m.hp > 0 && dist(m, h) < 7); let b = null, bs = -1e9;
  for (let i = 0; i < 12; i++) { const x = Math.cos(i * .5236), y = Math.sin(i * .5236); let l = 0; while (l < step && open(run, h.x + x * (l + .5), h.y + y * (l + .5), .28)) l += .5; if (l < 1) continue; const p = { x: h.x + x * l, y: h.y + y * l }; let v = l * .4; for (const m of who) v -= 6 / (.5 + dist(p, m)); if (v > bs) { bs = v; b = { x, y }; } }
  return b;
}
// A few quick steps away, then time to act before the next retreat.
function stepBack(g) {
  const h = g.hero; if (breakOut(g)) return true; if (h.backCd > g.tick) return false;
  if (h.backT <= 0) { h.way = wayOut(g, 3); if (!h.way) { h.backCd = g.tick + 20; return false; } h.backT = 9; }
  if (--h.backT <= 0) h.backCd = g.tick + 24;
  const v = stats(g).speed * slowed(g) / TPS; h.fx = h.way.x; h.fy = h.way.y; h.moving = 3; move(g.run, h, h.fx * v, h.fy * v, .3); return true;
}
// Walks back a set number of paces to a spot that is further from everyone awake and wakes nobody new. False when no such spot is left.
function retreat(g, step, known) {
  const h = g.hero, run = g.run; if (breakOut(g)) return true; if (h.backCd > g.tick) return false; reflow(g);
  const up = run.mons.filter(m => m.hp > 0 && m.wake && dist(m, h) < 12), asleep = run.mons.filter(m => m.hp > 0 && !m.wake && dist(m, h) < step + 9), gap = p => up.reduce((n, m) => Math.min(n, dist(m, p) - m.r), 9), now = gap(h);
  let best = null, most = -1e9; const R = step + 1, X = h.x | 0, Y = h.y | 0;
  for (let y = Math.max(1, Y - R); y <= Math.min(SIZE - 2, Y + R); y++) for (let x = Math.max(1, X - R); x <= Math.min(SIZE - 2, X + R); x++) {
    const c = y * SIZE + x; if (run.flow[c] > step * 1.5 + 2 || (known && !run.seen[c])) continue; const p = { x: x + .5, y: y + .5 }, d = dist(p, h); if (d < .9 || d > step + .6) continue;
    const away = gap(p); if (away < now + .5 || up.some(m => offLine(m, h, p) < m.r + .35 && dist(m, p) < d)) continue;
    const v = away - Math.abs(d - step) * 1.5 - run.flow[c] * .1 - (asleep.some(m => dist(m, p) < 7 && sees(run, m, p)) ? 20 : 0); if (v > most) { most = v; best = p; }
  }
  if (!best || most < -10) { h.backCd = g.tick + 20; return false; }
  run.backTo = { ...best, i: h.rule, till: g.tick + Math.ceil(run.flow[(best.y | 0) * SIZE + (best.x | 0)] / stats(g).speed * TPS * 1.3) + 6 }; return walkTo(g, run.backTo, .15);
}
// Carries on with a retreat that has begun, whatever the rules say on the way.
function retreating(g) {
  const h = g.hero, to = g.run.backTo; if (!to) return false; if (g.tick < to.till && !h.act && walkTo(g, to, .15)) { h.rule = to.i; return true; }
  g.run.backTo = null; h.backCd = g.tick + 24; return false;
}
function nearest(g) {
  let b = null, bd = 9999; const run = g.run;
  for (const m of run.mons) if (m.hp > 0) { const d = (m.wake ? 0 : 6) + steps(run, m) + dist(m, g.hero) * .3; if (d < bd) { bd = d; b = m; } }
  return b;
}
// Awake enemies the hero can see and reach soon.
function foes(g) { const h = g.hero, shy = g.run.odd && Odd.shy(g); return g.run.mons.filter(m => m.hp > 0 && m.wake && dist(m, h) < 9 && m !== shy); }
// Everything still in the fight, near or running.
const awake = g => g.run.mons.filter(m => m.hp > 0 && m.wake && dist(m, g.hero) < 18);
// Enemies in sight that have given up and walk home. Fair game when nothing else is near.
const leaving = g => { const h = g.hero; return g.run.mons.filter(m => m.hp > 0 && m.back && !m.wake && dist(m, h) < 9 && sees(g.run, h, m)); };
// How many seconds an enemy would last against the attack a rule uses, or the plain attack when that one deals no damage itself. `walk` adds the way to it.
export function lasting(g, m, act, walk = false) {
  const id = SKILLS[act] && knowsSkill(g, act) && skillDamage(g, act, m) ? act : 'basic', secs = m.hp / Math.max(.01, skillDamage(g, id, m).dps);
  return walk ? secs + Math.max(0, dist(m, g.hero) - skillRange(g, id === 'basic' ? 'attack' : id) - m.r) / Math.max(.5, stats(g).speed) : secs;
}
export const aimed = (g, how, list, act) => choose(g, how, list, act);
function choose(g, how, list, act) {
  const h = g.hero, top = m => m.mod || m.aura || bossy(m), crowd = m => list.reduce((n, o) => n + (dist(m, o) < 2.4 ? 1 : 0), 0), shoots = m => MONSTERS[m.kind].ai === 'ranged' || MONSTERS[m.kind].ai === 'pool';
  const by = { near: m => dist(m, h), weak: m => m.hp, strong: m => -m.hp, shooter: m => dist(m, h) - (shoots(m) ? 20 : 0), packed: m => dist(m, h) * .2 - crowd(m) * 2, minion: m => dist(m, h) + (top(m) ? 20 : 0), leader: m => dist(m, h) - (top(m) ? 20 : 0), antlers: m => dist(m, h) - (whole(m) && m.horns !== 0 ? 20 : 0), soon: m => lasting(g, m, act, true), late: m => -lasting(g, m, act) }, score = by[how] || by.near;
  let b = null, bs = 1e9; for (const m of list) { const v = score(m); if (v < bs) { bs = v; b = m; } } return b;
}
// Steps to the closest floor the hero hasn't seen yet. Walking there is what may wake somebody new.
function edgeOf(g) { const run = g.run; if (run.rim?.t === g.tick) return run.rim.v; let v = 9999; for (let c = 0; c < N; c++) if (run.grid[c] && !run.seen[c] && run.flow[c] < v) v = run.flow[c]; run.rim = { t: g.tick, v }; return v; }
const closeBy = (g, r) => near(g, r).filter(m => m.wake && sees(g.run, g.hero, m)).length;
// What a monster shrugs off of one element, in percent. Soaking or stunning one cracks its shell.
export const resistOf = (m, el) => immune(m, el) ? 100 : Math.round(100 * (1 - shell(m, el) * (el === 'phys' ? Armour.sturdy(m) : 1)));
// What an average hit from it takes from the hero, and how fast it walks right now, in paces a second.
export function blowOf(g, m) { const s = stats(g), t = MONSTERS[m.kind], n = Armour.force(t) * m.dmg * (m.weak > 0 ? 1 - m.weakBy / 100 : 1) * (under(g, m, 'might') ? 1.35 : 1); return t.el === 'phys' ? n * (1 - s.block / 100) * (ARMOUR.on ? armoured(s, 1, n, plated(s, m.lvl || g.hero.lvl, g.hero.lvl)) : armoured(s, plated(s, m.lvl || g.hero.lvl, g.hero.lvl), n)) : n * (1 - s['r' + t.el] / 100) * (1 - s.wel / 100); }
export const paceOf = (g, m) => m.spd * (under(g, m, 'haste') ? 1.35 : 1) * legs(m);
export const styleOf = m => { const t = MONSTERS[m.kind]; return t.ai === 'pool' || (t.ai === 'ranged' && t.el !== 'phys') ? 'spell' : t.ai === 'ranged' ? 'ranged' : 'melee'; };
// Whether no floor a few steps away from a spot can be reached without coming within `wide` paces of somebody.
function boxedIn(run, p, foes, wide) {
  const at = (p.y | 0) * SIZE + (p.x | 0), seen = new Map([[at, 0]]), todo = [at];
  for (const c of todo) { const d = seen.get(c); if (d >= CORNER.out) return false; for (const n of [c + 1, c - 1, c + SIZE, c - SIZE]) if (run.grid[n] && !seen.has(n)) { const q = { x: n % SIZE + .5, y: (n / SIZE | 0) + .5 }; if (foes.some(o => dist(o, q) < wide)) continue; seen.set(n, d + 1); todo.push(n); } }
  return true;
}
// A cornered hero that wants to get away rolls past whoever holds it in, but only where the roll ends behind them all on free
// floor with a way out. A horde that is deeper than the roll keeps it trapped.
function breakOut(g) {
  const h = g.hero, run = g.run; if (h.roll > 0 || h.rollCd > g.tick || !cornered(g)) return false;
  const asks = r => !!r && finished(r) && [r, ...(r.more || [])].some(c => c.c === 'cornered' && !c.not); if (g.rules.some(asks) && !asks(g.rules[h.rule])) return false; // the player's own plan for being cornered goes first
  const { ticks, far } = dodgeOf(g), v = far / ticks;
  const up = run.mons.filter(m => m.hp > 0 && m.wake && dist(m, h) < CORNER.foe + far); let best = null, most = 0;
  for (let i = 0; i < 24; i++) {
    const x = Math.cos(i * Math.PI / 12), y = Math.sin(i * Math.PI / 12), p = { x: h.x, y: h.y }; let free = true;
    for (let k = 0; k < ticks && free; k++) { p.x += x * v; p.y += y * v; free = open(run, p.x, p.y, .3); }
    if (!free) continue; const gap = up.reduce((n, m) => Math.min(n, dist(m, p) - m.r), 9); if (gap < ROLL.gap || gap <= most || boxedIn(run, p, up, CORNER.body)) continue; most = gap; best = { x, y };
  }
  if (!best || !autoRoll(g, best.x, best.y)) return false; run.backTo = null; h.backCd = g.tick + ticks; return true;
}
// Whether the hero, or one enemy, has no way out: no floor a few steps away can be reached past the walls and whoever stands in between.
export function cornered(g, m) {
  const run = g.run, who = m || g.hero, memo = m || run; if (memo.boxed && memo.boxed.t > g.tick - CORNER.every && memo.boxed.t <= g.tick) return memo.boxed.v;
  const foes = m ? [g.hero, run.ally && !run.ally.dead && run.ally].filter(o => o && dist(o, m) < CORNER.foe) : run.mons.filter(o => o.hp > 0 && o.wake && dist(o, who) < CORNER.foe);
  const v = !!foes.length && boxedIn(run, who, foes, m ? 1.3 : CORNER.body);
  memo.boxed = { t: g.tick, v }; return v;
}
// A rule still being written has a condition or an action missing. The hero passes over all of it, so half a rule never acts.
export const finished = r => !!r.a && [r, ...(r.more || [])].every(c => !!CONDITIONS[c.c]);
// "And" ties conditions together first, "or" then separates the groups: a and b or c means (a and b) or c.
function applies(g, r, t, close) {
  if (!finished(r) || r.later > g.hero.lvl || (r.cut && resting(g, r))) return false;
  let all = holds(g, r, r, t, close);
  for (const m of r.more || []) if (m.j === 'or') { if (all) return true; all = holds(g, m, r, t, close); } else all = all && holds(g, m, r, t, close);
  return all;
}
// Conditions about the target never hold without one, also not turned around with "is not".
const ABOUT = ['far', 'immune', 'ranged', 'tough', 'hurt', 'quick', 'group', 'soaked', 'modded', 'ailing', 'resist', 'blow', 'style', 'speed', 'doing', 'pinned', 'kind', 'weakto', 'open', 'antlers'];
// What the hero doesn't know yet can't be asked for either way: a modifier or an attack that is still locked.
const unknown = (g, c) => c.c === 'modded' ? !traitKnown(g, c.mod, 'rule') : c.c === 'tell' && !(TELLS[c.el] && mastered(g, TELLS[c.el].kind));
const holds = (g, c, rule, t, close) => (t || !ABOUT.includes(c.c)) && !unknown(g, c) && meets(g, c, rule, t, close) !== !!(c.not && !['always', 'dry'].includes(c.c));
function meets(g, r, rule, t, close) {
  const h = g.hero, life = h.hp / stats(g).maxHp * 100;
  const past = v => compare(r, v), share = (v, all) => r.u === 'flat' ? v : v / all * 100, near0 = k => { const o = sight(g, 999, k); return !!o && past(steps(g.run, o)); };
  switch (r.c) {
    case 'flasks': return past(Pact.belt(g, rule, h.flasks));
    case 'vials': return past(Pact.belt(g, rule, h.vials));
    case 'modded': return !!t.mods?.includes(r.mod);
    case 'bag': return past(g.bag.length);
    case 'life': return past(share(h.hp, stats(g).maxHp));
    case 'dry': return Pact.belt(g, rule, h.flasks) <= 0 && h.heal <= 0 && past(life);
    case 'crowd': return past(r.r ? closeBy(g, r.r) : close);
    case 'few': return past(r.r ? closeBy(g, r.r) : close);
    case 'mlife': return !!g.run.ally && !g.run.ally.dead && past(g.run.ally.hp / g.run.ally.max * 100);
    case 'chest': return near0('chest');
    case 'shrine': return near0('shrine');
    case 'mdown': return !!g.merc && (!!g.merc.down || !!g.run.ally?.dead);
    case 'spirit': return past(share(h.sp, stats(g).maxSp));
    case 'group': return past(awake(g).filter(m => dist(m, t) < 2.6).length);
    case 'soaked': return t.wet > 0;
    case 'sick': return states(h).some(s => r.st === 'any' || s.k === r.st);
    case 'ailing': return r.st === 'wet' ? t.wet > 0 : states(t).some(s => r.st === 'any' || s.k === r.st);
    case 'far': return past(dist(h, t));
    case 'resist': return past(resistOf(t, r.el));
    case 'blow': return past(share(blowOf(g, t), stats(g).maxHp));
    case 'style': return r.st === styleOf(t);
    case 'speed': { const v = paceOf(g, t), own = stats(g).speed * slowed(g); return r.st === 'faster' ? v > own + .05 : r.st === 'slower' ? v < own - .05 : past(v); }
    case 'doing': return r.st === 'flee' ? t.off > g.tick - 6 || !!t.back : ['ranged', 'pool'].includes(MONSTERS[t.kind].ai) && !!t.act;
    case 'zone': return g.run.z === +r.el;
    case 'route': return r.st === mode(g);
    case 'edge': return past(edgeOf(g));
    case 'exit': return past(Math.min(...g.run.gates.filter(o => gateOpen(g, o)).map(o => steps(g.run, o)), 9999));
    case 'cornered': return cornered(g);
    case 'pinned': return cornered(g, t);
    case 'spared': return escapeReady(g);
    case 'open': return soft(t);
    case 'antlers': return r.st === 'broken' ? broken(t) : whole(t);
    case 'kind': return t.kind === r.el;
    case 'tell': return !!coming(g, r.el);
    case 'weakto': return MONSTERS[t.kind].weak === r.el;
    case 'immune': return tough1(t, r.el);
    case 'ranged': return ['ranged', 'pool'].includes(MONSTERS[t.kind].ai);
    case 'alone': return past(awake(g).length);
    case 'tough': return !!t.mod || !!t.aura || bossy(t);
    case 'hurt': return past(share(t.hp, t.max));
    case 'quick': return past(lasting(g, t, rule.a));
    case 'fresh': return !active(g, rule.a, t);
  }
  return true;
}
// Whether a lasting skill is still working.
function active(g, id, t) { const h = g.hero; if (CLASSGEAR && (id === 'roar' || id === 'dread') && K.calls(g)) return false; if (id === 'wings') return g.run.fields.some(f => f.k === 'wings'); return id === 'roar' ? h.buff >= TPS : id === 'dread' ? t?.weak > 0 : id === 'coat' ? h.coat > 0 : id === 'kite' || id === 'banner' ? g.run.fields.some(f => f.k === id) : false; }
const NO_TARGET = ['town', 'flee', 'visit', 'aid', 'back', 'gather', 'roll', 'avoid'], explored = (run, p) => !!run.seen[(p.y | 0) * SIZE + (p.x | 0)];
// The enemies a rule may pick from: an attack can have a shortest and a longest distance, and a chase can keep to floor the hero has seen.
// A rule about one kind of enemy looks for that kind, also behind others that are closer. With "or" it can't, since another part may be about anybody.
const hunted = r => (r.more || []).some(c => c.j === 'or') ? [] : [r, ...(r.more || [])].filter(c => c.c === 'kind');
const fits = (g, r, all) => { const only = hunted(r); return inRange(g, r, only.length ? all.filter(m => only.every(c => (c.el === m.kind) === !c.not)) : all); };
const inRange = (g, r, list) => !NO_TARGET.includes(r.a) && (r.min || r.max || r.known) ? list.filter(m => { const d = dist(m, g.hero); return !(d < r.min) && !(d > r.max) && (!r.known || explored(g.run, m)); }) : list;
function flee(g, known) {
  const { run, hero: h } = g; if (run.z === ZONES.length - 1) return false; // nowhere to run from the last boss
  if (breakOut(g)) return true;
  if (!h.fleeTo || g.tick % 20 === 0) {
    let b = null, bs = -1e9;
    for (const o of run.rooms) { const st = steps(run, o); if (st > 60 || st < 5 || (known && !explored(run, o))) continue; let away = 99; for (const m of run.mons) if (m.hp > 0) away = Math.min(away, dist(m, o)); const v = Math.min(away, 14) * 2 - st * .3; if (v > bs) { bs = v; b = o; } }
    h.fleeTo = b;
  }
  if (!h.fleeTo) { if (known) return retreat(g, 6, true); return false; }
  h.fleeing = 10; return walkTo(g, { x: h.fleeTo.x + .5, y: h.fleeTo.y + .5 }, .4);
}
// A trip is only worth making if the hero can buy, mend or sell something there.
// A fallen mercenary alone is no reason for a trip, unless the rule asks for it.
const wantsBack = r => [r, ...(r?.more || [])].some(c => c?.c === 'mdown' && !c.not);
const useful = (g, r) => wantsBack(r) && !r.more?.some(c => c.j === 'or') ? canRevive(g) : g.hero.flasks < places(g) || (wantsBack(r) && canRevive(g)) || g.bag.some(i => !i.hid && !i.holes && i.rar < g.sellBelow);
// The closest thing on the ground worth walking to.
const roomFor = (g, i) => !i.stays || g.bag.length < bagSize(g);
function loose(g) { let b = null, bd = g.run.left > 0 ? PICK.seek + 1 : 5000; for (const i of g.run.items) if (i.t > 10 && !i.got && ((i.it && roomFor(g, i)) || i.chart || (i.stone && wantsStone(g, i)) || (i.flask && (g.hero.flasks < places(g) || g.hero.vials < places(g, 'spirit'))))) { const d = steps(g.run, i); if (d < bd) { bd = d; b = i; } } return b; }
// Whether an automatic hero still walks to something in a cleared zone.
export const collecting = g => !g.manual && !g.town && !g.hero.dead && g.run?.left <= 0 && !!(loose(g) || g.run.items.some(i => i.t <= 10 && (i.it || i.stone || i.chart)));
const HARM = ['melee', 'shot', 'point'];
const best = bests({ knows: (g, id) => knowsSkill(g, id), skillDamage, duration, cooldown, armed: (g, id) => armed(g, id), immune: (m, el) => immune(m, el), allows: (g, id) => Trial.allows(g, id), plain: g => Trial.plain(g) });
export const bestOf = (g, act, m = null) => best.rank(g, act, m).map(x => x.id);
// The rules from the top. One for the highest damage stands for a rule with each such attack, the strongest first, so whatever can't be used now gives way to the next.
function* inTurn(g, rules, list) {
  for (const [i, r] of rules.entries()) if (!BEST[r.a]) yield [i, r]; else if (finished(r)) { const t = choose(g, r.t, fits(g, r, list), 'attack'); if (t) for (const id of best.order(g, r.a, t)) yield [i, { ...r, a: id === 'basic' ? 'attack' : id, src: r }]; }
}
function autoHero(g) {
  const h = g.hero, run = g.run, s = stats(g); let list = foes(g);
  if (h.fleeing > 0) h.fleeing--; else h.fleeTo = null;
  if (h.roll > 0) return; // starting a blow would turn the roll around
  if (retreating(g)) return;
  if ((g.called || g.spree) && !list.length && !h.act && openPortal(g)) return; // spree: a trip to the gambler, asked for by autogamble.js
  if (!list.length) {
    // A target that ran out of reach can still be hunted, before the hero stops to rest.
    const gone = [...awake(g), ...leaving(g)]; if (gone.length) for (const [i, r] of g.rules.entries()) { const t = choose(g, r.t, fits(g, r, gone), r.a); if (applies(g, r, t, 0)) { if (r.a === 'chase' && t) { h.rule = i; engage(g, t); return; } if (r.a === 'flee') break; } }
    // One on its way home is attacked like any other, unless the hero needs a rest first.
    if (h.hp >= s.maxHp * g.restAt / 100) list = leaving(g);
  }
  if (!list.length) for (const [i, r] of g.rules.entries()) if (r.a === 'visit' && applies(g, r, null, 0)) { const t = sight(g, 60); if (t && walkTo(g, t, .5)) { h.rule = i; return; } } else if (r.a === 'aid' && applies(g, r, null, 0) && aid(g)) return; else if (r.a === 'town' && !h.act && applies(g, r, null, 0) && useful(g, r) && openPortal(g) && byRule(g, r)) { h.rule = i; h.errand = wantsBack(r); return; }
  const near1 = !list.length && loose(g); if (near1 && !h.act && walkTo(g, near1, .4)) return;
  if (!list.length) { // nobody near: catch your breath, then look for the next pack
    if (h.hp < s.maxHp * g.restAt / 100) { h.rest = 1; return; }
    const odd = !h.act && Odd.goal(g); if (odd && walkTo(g, odd, .6)) return;
    if (h.act) return; const way = g.detour > 0 && sight(g, g.detour); if (way && walkTo(g, way, .5)) return;
    if (pursue(g)) return; if (!g.run) return;
    const t = nearest(g); if (t) walkTo(g, t, sees(run, h, t) ? 1.2 + t.r : .1); return;
  }
  const close = near(g, 3).filter(m => m.wake && sees(run, h, m)).length;
  h.rule = -1; h.lesson = h.trick = null; if (!saving(g, list, close) && taughtRules.act(g, list)) return;
  for (const [i, r] of inTurn(g, g.run.trial ? Trial.rulesOf(g) : g.rules, list)) {
    h.rule = i;
    if (r.a === 'avoid') continue; // see dodging: it acts at once, wherever it stands in the list
    const act = r.a, t = choose(g, r.t, fits(g, r, list), r.a), d = t ? dist(h, t) : 0;
    if ((!t && !NO_TARGET.includes(act)) || !applies(g, r, t, close)) continue;
    if (act === 'town') { if (useful(g, r) && openPortal(g) && byRule(g, r) && (h.errand = wantsBack(r), true)) return; continue; }
    if (act === 'flee') { if (flee(g, r.known)) return; continue; }
    if (act === 'visit') { const t = sight(g, 60); if (t && walkTo(g, t, .5)) return; continue; }
    if (act === 'aid') { if (aid(g)) return; continue; }
    if (act === 'roll') { if (!tellOf(r) && rollBy(g, r, t)) return; continue; }
    if (act === 'back' && CLASSGEAR && !r.step && !r.known) { if (stats(g).fx?.['inside-out']) continue; if (K.hops(g) && autoRoll(g, h.x - t.x, h.y - t.y)) return; } // wants them close, or hops away to leave a snare
    if (act === 'back') { if (r.step || r.known ? retreat(g, r.step || 3, r.known) : stepBack(g)) return; continue; }
    if (act === 'gather') {
      // Walk on to the next sleeping pack with the crowd in tow, as long as the hero can take it.
      const more = run.mons.filter(m => m.hp > 0 && !m.wake && steps(run, m) < 26 && (!r.known || explored(run, m))), next = more.length && choose(g, 'near', more);
      if (next && h.hp > s.maxHp * .5) { walkTo(g, next, .6); return; } continue;
    }
    if (r.keep && !r.min && !r.max && act !== 'chase' && holdOff(g, r, t, d)) return;
    if (act === 'attack' && !Trial.plain(g)) continue; if (act === 'attack' || act === 'chase') { const b = !r.src && taughtRules.better(g, 'basic', t); if (b) begin(g, b, t); else engage(g, t); return; }
    if (!ready(g, act)) continue;
    // A skill the target shrugs off is passed over, down to the plain attack at worst. A rule of its own can still do better.
    if (SKILLS[act].el && immune(t, SKILLS[act].el)) continue;
    const reachable = reach(g, act) + t.r - .3;
    const aim = SKILLS[act].aim;
    if (aim === 'leap') { if (d > SKILLS[act].range || !clear(run, h, t)) continue; }
    else if (aim === 'self') { if (active(g, act, t)) continue; }
    else if (aim === 'around' || aim === 'away') { if (!near(g, reach(g, act) - .3).some(m => sees(run, h, m))) continue; }
    else if (aim === 'sparks') { const all = run.fields.filter(f => f.k === 'spark' && f.t > 5); if (all.length < 3 || !all.some(f => dist(f, t) < SKILLS[act].blast + t.r)) continue; }
    else if (CLASSGEAR && K.nearer(g, act, t, d) && sees(run, h, t)) { walkTo(g, t, 1.6); return; }
    else if (aim === 'shot' || aim === 'point') { if (d > reachable || !(aim === 'shot' ? flies(run, h, t, SKILLS[act].speed) : sees(run, h, t)) || (act === 'seeds' && run.fields.filter(f => f.k === 'spark' && f.t < f.life * .7 && dist(f, t) < 1.6).length >= 3) || !worthIt(g, act, t)) continue; }
    else if (d > reachable || !sees(run, h, t)) { walkTo(g, t, sees(run, h, t) ? 1.2 + t.r : .1); return; }
    const b = CLASSGEAR && K.instead(g, act, t, d) || !r.src && taughtRules.better(g, act, t); begin(g, b || act, t); if (!b) byRule(g, r); return;
  }
  h.rule = -1; const t = choose(g, 'near', list), b = taughtRules.better(g, 'basic', t); if (b) begin(g, b, t); else engage(g, t);
}
// Whether a rule that saves somebody wants its turn now: run away, go to town, help the mercenary up. Learned rules never go before these.
const SAVES = ['flee', 'town', 'aid'], saving = (g, list, close) => !g.run.trial && g.rules.some(r => SAVES.includes(r.a) && applies(g, r, choose(g, r.t, fits(g, r, list), r.a), close) && (r.a !== 'town' || (!sealed(g) && useful(g, r))));
// Whether something that lies on the ground, or stands there, would do any good now.
const worthIt = (g, act, t) => (CLASSGEAR ? K.worth(g, act, t) : null) ?? (TURNS ? W.worth(g, act, t) : null) ?? (!RANGED || R.worth(g, act, t));
const armsReach = (g, t) => thrown(g) ? thrown(g).range + t.r - .3 : 1.4 + stats(g).reach + t.r;
// An attack can have a preferred distance: 'max' keeps the target near the end of its reach, 'min' goes right up to it first.
// It is a wish, not a condition: with no room to move, or while a retreat recovers, the hero attacks from where it is.
function holdOff(g, r, t, d) {
  const h = g.hero, k = SKILLS[r.a]; if (k && (!ready(g, r.a) || (k.el && immune(t, k.el)) || !['shot', 'point', 'around', undefined].includes(k.aim))) return false;
  const far = k ? reach(g, r.a) + t.r - .3 : armsReach(g, t), close = 1.1 + t.r, see = sees(g.run, h, t);
  // Where the target will be in half a second: `closing` is how fast it comes nearer by itself, below zero when it moves away.
  const closing = ((h.x - t.x) * (t.x - t.px) + (h.y - t.y) * (t.y - t.py)) / (d || 1) * TPS, soon = d - closing * .5, own = stats(g).speed * slowed(g);
  if (r.keep === 'min') return far > close + .6 && Math.min(d, soon) > close + .3 && walkTo(g, t, close); // one that comes by itself is met with the attack
  if (d > far || !see || soon > far + .2) return walkTo(g, t, see ? Math.max(close, far - .6) : .1); // out of reach, or about to be
  const room = Math.floor(Math.min(far, 8) - .4 - soon); if (far <= 3 || room < 2) return false;
  if (cornered(g)) return breakOut(g);
  return closing < own * .95 && retreat(g, Math.min(6, room), r.known); // whoever is faster can't be outwalked
}
// How far a skill or the plain attack reaches, in paces, gear included. Null for what needs no target.
export function skillRange(g, id) { if (id === 'attack') return thrown(g)?.range || 1.4 + stats(g).reach; const k = SKILLS[id]; return !k || k.passive || ['self', 'sparks'].includes(k.aim) ? null : Math.round(reach(g, id) * 10) / 10; }
function engage(g, t) { if (!Trial.plain(g)) return waitFor(g, t); const h = g.hero, far0 = thrown(g), see = far0 ? flies(g.run, h, t, far0.speed) : sees(g.run, h, t), far = armsReach(g, t); h.tgt = t.id; if (see && dist(h, t) < far) basic(g, t); else { walkTo(g, t, see ? far - .2 : .1); if (h.held === g.tick) { const o = g.run.mons.find(m => m.hp > 0 && m.wake && dist(m, h) < armsReach(g, m) && (far0 ? flies(g.run, h, m, far0.speed) : sees(g.run, h, m))); if (o) basic(g, o); } } }
// In a trial without the plain attack the hero stays close enough for its next skill, and away from whoever hits it meanwhile.
function waitFor(g, t) { const h = g.hero, d = dist(h, t); h.tgt = t.id; const free = flies(g.run, h, t, 14); if (d > 5.5 || !free) walkTo(g, t, free ? 4.5 : .1); else if (d < 3.5) stepBack(g); }
function basic(g, t) { const h = g.hero; h.horn = aims(g, t); face(h, t); const len = duration(g, 'basic'); h.act = { id: 'basic', t: 0, len, at: Math.floor(len * .5), tgt: t.id }; if (RANGED) h.nock = 0; used(g, 'basic'); emit(g, { k: 'cast', id: 'basic' }); }
// ---------- hazards on the ground ----------
// The rule "avoid hazards" acts at once, whatever its place among the rules, as long as its conditions hold. The hero sees a blow coming as often as for its rolls, up to the usual limit.
// What a marked blow would cost the hero, as a share of its life.
const blowShare = (g, k) => { const s = stats(g); return (k.el === 'phys' ? k.dmg * armoured(s, 1, k.dmg) : k.dmg * (1 - s['r' + k.el] / 100) * (1 - s.wel / 100)) / s.maxHp; };
// How the hero uses its dodge by itself: the setting of the rule "avoid hazards" that holds now, or else of the first one. way: walk (never rolls), first (rolls before it walks), or neither. size: the least share of life a hit must cost.
const rollSet = (g, i) => { const r = g.rules[i] || g.rules.find(r => r.a === 'avoid') || {}; return { way: r.way, size: (r.size ?? dodgeWays(g).size) / 100 }; };
const worthRoll = (g, k) => { const o = g.run.rolls || rollSet(g, -1); return o.way !== 'walk' && (!o.size || !!k.net || blowShare(g, k) >= o.size); };
const avoid = avoiding({ dist, open, move, stats, notice,
  waits: (g, k) => g.run.rolls?.way === 'first' && g.hero.rollCd <= g.tick && worthRoll(g, k), pace: g => stats(g).speed * slowed(g) / TPS,
  seen: (g, src, o) => o.luck * 100 < LORE.react + (100 * dodgeWays(g).most - LORE.react) * practice(g, src),
  blow: blowShare,
  wanted: g => { const t = g.run.mons.find(m => m.id === (g.hero.act?.tgt || g.hero.tgt) && m.hp > 0); return t && { x: t.x, y: t.y, reach: Math.max(armsReach(g, t), g.hero.act && SKILLS[g.hero.act.id]?.range || 0) - .2 }; },
  near: (g, p) => g.run.mons.reduce((n, m) => n + (m.hp > 0 && m.wake && dist(m, p) < .9 + m.r ? 1 : 0), 0) });
function dodging(g) {
  const run = g.run; run.shun = null; if (!run.marks.length && !run.mons.some(m => ['charge', 'rush'].includes(m.act?.k))) return false;
  let list; const i = g.rules.findIndex(r => { if (r.a !== 'avoid' || !finished(r)) return false; list ||= foes(g); const t = choose(g, 'near', list); return applies(g, r, t, near(g, 3).filter(m => m.wake && sees(run, g.hero, m)).length); });
  run.rolls = rollSet(g, i); if (i < 0 || !avoid.step(g, g.rules[i])) return false; run.walks = g.tick; g.hero.rule = i; run.backTo = null; return true;
}
// A click on a wall or outside the map means the closest floor the hero can reach.
function manualWalk(g) {
  const h = g.hero, i = g.input, v = stats(g).speed * slowed(g) / TPS; if (i.still) return false;
  if (i.vx || i.vy) { const l = Math.sqrt(i.vx ** 2 + i.vy ** 2); h.fx = i.vx / l; h.fy = i.vy / l; h.moving = 3; move(g.run, h, h.fx * v, h.fy * v, .3); i.go = null; i.target = 0; return true; }
  if (i.go) {
    if (i.go !== i.gone) { i.go = i.gone = onFloor(g.run, i.go); i.stop = 0; } if (!i.go) return false;
    const x = h.x, y = h.y; if (!walkTo(g, i.go, .15)) i.go = null; else if (Math.abs(h.x - x) + Math.abs(h.y - y) < v * .1) { if (++i.stop > 8) i.go = null; } else i.stop = 0; return true;
  }
  return false;
}
// A plain attack toward the pointer from where the hero stands.
function swing(g) {
  if (!Trial.plain(g)) { if (!(g.input.told > g.tick)) { g.input.told = g.tick + 3 * TPS; emit(g, { k: 'no', id: 'plain' }); } return; }
  const h = g.hero, at = g.input.aim, over = thrown(g), t = over ? null : g.run.mons.filter(m => m.hp > 0 && dist(h, m) < armsReach(g, m)).sort((a, b) => at ? dist(a, at) - dist(b, at) : dist(a, h) - dist(b, h))[0];
  const to = t || at || (over && nearest(g)); if (to) face(h, to); const len = duration(g, 'basic'); h.act = { id: 'basic', t: 0, len, at: Math.floor(len * .5), tgt: t?.id || 0 }; used(g, 'basic'); emit(g, { k: 'cast', id: 'basic' });
}
function manualHero(g) {
  const h = g.hero, i = g.input, run = g.run; if (i.still) i.go = null;
  if (i.dodge) {
    i.dodge = false;
    if (h.rollCd <= g.tick) {
      if (i.vx || i.vy) { const l = Math.sqrt(i.vx ** 2 + i.vy ** 2); h.fx = i.vx / l; h.fy = i.vy / l; } else if (i.go) face(h, i.go);
      startDodge(g);
    }
  }
  if (h.roll > 0) return;
  if (i.aid) { i.aid = false; if (!aid(g)) emit(g, { k: 'noaid' }); }
  if (i.portal) { i.portal = false; if (!h.act && !openPortal(g)) emit(g, { k: 'no', id: 'portal', ...(sealed(g) ? { why: 'floor' } : {}) }); }
  if (h.act?.id === 'portal') { if (((i.vx || i.vy) && !i.still) || i.go || i.cast || i.hold || i.target) h.act = null; else return; }
  if (typeof i.target === 'string' && !h.act) { // a gate or the waypoint
    const to = i.target === 'way' ? run.way : run.gates.find(o => 'gate' + o.to === i.target), near = i.target === 'way' ? 1.1 : .3;
    if (!to || i.vx || i.vy || i.still) i.target = 0; else if (dist(h, to) <= near || !walkTo(g, to, near)) { i.target = 0; if (to === run.way) { face(h, to); emit(g, { k: 'talk', who: 'way' }); } else run.atGate = false; }
    if (i.target) { if (!i.cast) return; i.target = 0; }
  }
  if (i.hold && !h.act && !i.cast) {
    const t = run.mons.find(m => m.id === i.target && m.hp > 0);
    if (i.hold !== 'attack' && ready(g, i.hold) && !(SKILLS[i.hold].aim === 'self' && active(g, i.hold))) i.cast = i.hold;
    else if (i.still) { swing(g); return; }
    // Holding the button after an enemy falls moves on to the next one by the pointer.
    else if (!t && !i.go && !i.vx && !i.vy) i.target = run.mons.filter(m => m.hp > 0 && dist(m, i.aim || h) < 3 && sees(run, h, m)).sort((a, b) => dist(a, i.aim || h) - dist(b, i.aim || h))[0]?.id || 0;
  }
  if (i.cast === 'basic') { if (h.act) return; i.cast = null; if (i.still || !run.mons.some(m => m.id === i.target && m.hp > 0)) { swing(g); return; } }
  if (i.cast && !(h.act && h.act.id !== 'basic')) {
    const id = i.cast; i.cast = null;
    if (!ready(g, id)) emit(g, { k: 'no', id });
    else if (['self', 'around', 'sparks'].includes(SKILLS[id].aim)) { begin(g, id); return; }
    else if (['shot', 'point', 'away'].includes(SKILLS[id].aim)) { 
      const t = i.still && i.aim ? null : run.mons.find(m => m.id === i.target && m.hp > 0) || (i.aim ? null : nearest(g)), far = SKILLS[id].range;
      if (t && SKILLS[id].aim !== 'away' && !i.still && !i.vx && !i.vy && (dist(h, t) > far + t.r || !sees(run, h, t))) { i.cast = id; h.act = null; if (walkTo(g, t, sees(run, h, t) ? far : .1)) return; i.cast = null; }
      begin(g, id, t, t ? null : i.aim); return;
    }
    else {
      const r = reach(g, id), picked = run.mons.find(m => m.id === i.target && m.hp > 0), from = i.aim || h, fits = m => dist(m, h) <= r + m.r - .1;
      const t = picked && fits(picked) && !i.still ? picked : run.mons.filter(m => m.hp > 0 && fits(m)).sort((a, b) => dist(a, from) - dist(b, from))[0];
      if (t) { begin(g, id, t); return; }
      if (i.still) { begin(g, id, null, i.aim); return; }
      // Out of reach: close in on the chosen target first and use the skill on arrival.
      if (picked && !i.vx && !i.vy) { i.cast = id; h.act = null; walkTo(g, picked, r + picked.r - .3); return; }
      emit(g, { k: 'no', id, far: 1 });
    }
  }
  if (h.act) { if ((i.vx || i.vy) && !i.still && h.act.id === 'basic' && h.act.t < h.act.at) h.act = null; else return; }
  if (manualWalk(g) || i.still) return;
  const t = run.mons.find(m => m.id === i.target && m.hp > 0);
  if (t) { if (!sees(run, h, t)) walkTo(g, t, .1); else if (dist(h, t) < armsReach(g, t)) basic(g, t); else walkTo(g, t, armsReach(g, t) - .2); }
}
// What is left of a hit after one of the sums that have a limit.
const keeps = (s, k) => 1 - Math.min(F.cutMost[k], s[k]) / 100;
// `ward`, the blessing Folded Wings: against physical blows it counts with armor, inside the limit (Oki, 30 Dec 2026), see sheer. Against everything else it adds to `less`.
const folded = s => 1 - Math.min(F.cutMost.less, s.less + s.ward) / 100, sheer = (s, n) => bare1(n, s.cut) * (1 - s.ward / 100);
// `ail`: the damage of an ailment itself, which can't cause another one. `marked`: 1 for what comes out of the ground, 2 for the direct hit of a charged attack. `cut`: what the caller already took off, as the share that is left. `foe`: the kind of enemy, when the hero may still dodge this by mastery.
function hurt(g, n, el, src, marked, ail, land = 1, cut = 1, plate = 1, foe = null, way = null) {
  if (g.hero.safe > 0) return;
  if (g.ghost) { g.out.push({ k: 'hurt', n, el, src, marked, ...(foe ? { foe } : {}), ...(way ? { way } : {}) }); return; }
  const h = g.hero, s = stats(g);
  if (h.dead) return; if (unhurt(g)) { count(g, 'cut', 'onehit', n); return; } if (h.roll > 0 && !ail) { count(g, 'cut', 'roll', n); return; }
  if (foe && ducks(g, foe, n, src)) return;
  const least = n * F.leastHit; n *= cut; let was = n; const off = why => { if (was > n) count(g, 'cut', why, was - n); was = n; }; // what each step below keeps off
  if (!ail) n = el === 'phys' ? n * armoured(s, land, n, plate) : n * (1 - s['r' + el] / 100); if (el !== 'phys') n *= 1 - s.wel / 100; off(el === 'phys' ? 'armor' : 'res');
  if (marked) n *= keeps(s, 'slamRes'); if (marked === 2) n *= 1 - s.foot / 100;
  n *= guard(g, src) * (1 - s.guard / 100);
  if (h.hp < s.maxHp * s.stand.below / 100) n *= 1 - s.stand.less / 100;
  n *= 1 - blessed(g, 'salt') / 100; if (CLASSGEAR && !ail) n *= K.kept(g);
  if (lit(g, 'shelter')) n *= 1 - LIGHTS.shelter / 100;
  n = Math.max(least, n * (el === 'phys' && !ail ? keeps(s, 'less') : folded(s)));
  off('less');
  if (h.coat > 0) { const c = Math.min(h.coat, n); h.coat -= c; n -= c; }
  if (s.fx) n = shielded(h, n);
  off('soak');
  if (!ail) { const left = spared(g, n, s.maxHp, way); if (left < n) { n = left; cure(h); h.net = 0; emit(g, { k: 'onehit', x: h.x, y: h.y, src }); } off('onehit'); }
  count(g, 'took', el, n);
  if (!ail && n > 0) { catchState(g, h, el, n, s['r' + el]); if (marked && el === 'cold') put(g, h, 'cold', 0, s.rcold); }
  if (KIND[src]) { const o = page(g, KIND[src]); o.taken += n; o.top = Math.max(o.top, n); }
  h.hp -= n; g.run.log.taken += n; g.run.hurt.push([g.tick, src, el, n, marked ? 1 : 0]); if (g.run.hurt.length > 200) g.run.hurt.splice(0, 80);
  emit(g, { k: 'ouch', x: h.x, y: h.y, n: Math.round(n), el });
  if (marked) learnFrom(g, src, DODGE.byHand * dodgeWays(g).hit);
  if (h.act?.id === 'portal') { const was = h.act.t; h.act.t = Math.max(0, h.act.t - h.act.len * TOWN.push * n / s.maxHp); emit(g, { k: 'pushed' });
    // With a choice of its own, a rule counts a blow that starts the portal over as broken off, and any blow once life is low.
    if (h.act.by && !g.manual) { const c = g.rules.find(r => r.cut && cutKey(r) === h.act.by)?.cut; if ((was > TPS / 2 && !h.act.t) || (c?.life > 0 && h.hp < s.maxHp * c.life / 100)) { cutOff(g); h.act = null; } } }
  if (h.hp <= 0) fall(g, src, marked); else if (s.fx) { if (!ail) spur(g, 'hurt'); spur(g, 'low'); }
}

// ---------- defeat ----------
function fall(g, src, marked0) {
  const h = g.hero, run = g.run, since = g.tick - 10 * TPS, by = {}, el = {}; let sum = 0, marked = 0;
  for (const [t, who, e, n, m] of run.hurt) if (t >= since) { by[who] = (by[who] || 0) + n; el[e] = (el[e] || 0) + n; sum += n; if (m) marked += n; }
  const ran = g.manual ? null : g.rules[h.rule] ? { i: h.rule, ...g.rules[h.rule] } : { i: -1 };
  const top = Object.entries(el).sort((a, b) => b[1] - a[1])[0], boss = run.mons.find(m => bossy(m)), tips = [];
  if (h.skillPts + h.attrPts > 0) tips.push(`Spend your ${h.skillPts + h.attrPts} unused points.`);
  if (g.bag.some(i => i.hid)) tips.push('Reveal the unidentified items in your bag. One may be an upgrade.');
  if (marked > sum * .35) tips.push(g.manual ? 'Much of the damage came from marked ground. Step off it before it fills, or dodge as it lands.' : 'Much of the damage came from marked ground. Take control and step out of it.');
  if (top && top[0] !== 'phys' && top[1] > sum * .3) tips.push(`${Math.round(100 * top[1] / sum)}% of the damage was ${ELEMENTS[top[0]].toLowerCase()}. Your resistance is ${stats(g)['r' + top[0]]}%.`);
  if (top && top[0] === 'phys' && marked <= sum * .35) tips.push('Most of the damage was physical. More armor or life would help, and so would ' + (h.cls === 'gale' ? 'Cloudcoat.' : 'Dread Shout.'));
  const tough = [...new Set(run.mons.filter(m => m.hp > 0 && m.wake && tough1(m, 'phys')).map(m => MONSTERS[m.kind].name))];
  if (tough.length && h.cls === 'reaver' && !h.skills.brand && !h.skills.stomp) tips.unshift(`${/^The /.test(tough[0]) ? `${tough[0]} takes` : `${manyOf(tough[0])} take`} little physical damage. Learn Ember Brand or Thunder Stomp and give it a rule.`);
  if (h.lvl < here(g) + 1) tips.push(`Enemies here are level ${here(g)}. Gain a level or two in an easier zone.`);
  g.report = { zone: run.z, ...(run.chart ? { chart: 1 } : {}), ...(run.rift ? { rift: run.rift.d } : {}), ...(run.trial ? { trial: run.trial.id } : {}), src, by: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => [k, Math.round(100 * n / sum)]), tips: tips.slice(0, 3), boss: boss ? Math.max(1, Math.round(100 * boss.hp / boss.max)) : 0, tick: g.tick, manual: g.manual, rule: ran };
  const nem = Nemesis.robbed(g, src, by); if (nem) { g.report.src = nem; g.report.nem = true; } // the nemesis is no fault of the zone, so this defeat doesn't count against it
  noteFall(g, { el, sum, marked, at: here(g), sp: stats(g).maxSp });
  if (marked0 && !g.manual) { const was = dodgeChance(g, src); learnFrom(g, src, DODGE.fall); g.report.lesson = [src, was, dodgeChance(g, src)]; }
  if (KIND[src]) { const own = tallyOf(g).falls; own[KIND[src]] = (own[KIND[src]] || 0) + 1; page(g, KIND[src]).deaths++; for (const k of run.mons.filter(m => m.name === src && m.hp > 0 && m.mods?.length).sort((a, b) => dist(a, h) - dist(b, h))[0]?.mods || []) (g.marks[k] ||= { kills: 0, hand: 0, falls: 0 }).falls++; } if (boss) study(g, boss.kind, LORE.fall);
  record(g, true);
  h.dead = 3 * TPS; h.act = null; h.hp = 0; g.deaths++; if (!g.report.nem) g.losses++;
  emit(g, { k: 'fall' });
}
function afterFall(g) {
  if (g.hard) { Hard.end(g); return; } // one life, also with teammates still standing
  if (Trial.inTrial(g)) { Trial.endTrial(g, 'fall'); return; }
  // With the other player still standing, a fallen hero gets up at the entrance. Against the boss it has to wait.
  if (mateStands(g)) { const h = g.hero, s = stats(g), o = g.run.rooms[0]; if (ZONES[g.run.z].boss) { h.dead = TPS; return; } g.losses = 0; h.x = h.px = o.x + .5; h.y = h.py = o.y + .5; h.hp = s.maxHp; h.sp = s.maxSp; h.act = null; joinRun(g); return; }
  if (g.guest) { g.hero.dead = TPS; return; } // the host starts the zone again
  leaveLoot(g); if (Rift.inRift(g)) { Rift.endDescent(g, 'fall'); return; } const had = g.run.pact; if (g.chart) { Chart.fail(g, 'fall'); return; } g.run = null;
  if (g.manual) { g.losses = 0; return; } // the player decides what to do next
  if (g.again) { delete g.again; if (!g.report?.nem) g.losses = Math.max(0, g.losses - 1); return; } // better gear went on after the defeat (time away), so the same zone starts again and the defeat doesn't count for the route
  fallBack(g, had, !!g.report?.nem); // the nemesis doesn't count against a zone
}
// Where to go after a defeat. Route rules decide it. Without them two losses in a row send the hero to the next zone of its route, or back one zone for one win.
function fallBack(g, had, free) {
  if (Trial.inTrial(g)) { Trial.endTrial(g, 'stuck'); return; }
  if (Rift.inRift(g)) { Rift.endDescent(g, 'stuck'); return; }
  if (Chart.fail(g, 'stuck')) return;
  if (Pact.easeOff(g, had)) return;
  if (Road.on(g)) { if (!free) Road.note(g, false); else Road.turn(g); if (g.losses >= 2) Bounty.giveUp(g); else if (Bounty.goal(g) === g.zone) return; Road.go(g); return; } // a bounty gets its second try before the rules go on
  if (g.losses >= 2) Bounty.giveUp(g);
  if (watching(g) && g.route.includes(g.zone) && !isOpen(g, g.zone)) { g.losses = 0; g.zone = nextOnRoute(g); return; } // this defeat was one too many
  if (g.losses >= 2 && g.policy === 'route' && g.route.length > 1) { g.losses = 0; g.zone = nextOnRoute(g); return; }
  if (g.losses >= 2 && g.policy === 'advance' && (g.zone > 0 || (g.peril > 1 && !g.guest))) { if (g.zone > 0) g.zone--; else { setPeril(g, g.peril - 1); g.zone = ZONES.length - 2; } g.losses = 0; } // before the first zone of a peril comes the last ordinary one of the peril below
}

// ---------- monsters ----------
const AURA = 6;
// Whether a living leader of the same pack is close enough to help.
const under = (g, m, a) => g.run.mons.some(l => l.aura === a && l.grp === m.grp && l.hp > 0 && dist(l, m) < AURA);
function auraStep(g, m) {
  const h = g.hero, d = dist(m, h);
  if (m.aura === 'chill' && d < 5 && !clean(g)) { h.chill = 4; if (g.ghost && g.tick % 4 === 0) g.out.push({ k: 'chill', n: 6 }); }
  if (m.aura === 'burn' && d < 2.8 && g.tick % 10 === 0) hurt(g, m.dmg * .22, 'fire', `${m.name}'s aura`, false, false, 1, 1, 1, null, 'pulse');
  if (m.aura === 'mend' && g.tick % 20 === 0) for (const o of g.run.mons) if (o !== m && o.hp > 0 && o.grp === m.grp && dist(o, m) < AURA) o.hp = Math.min(o.max, o.hp + o.max * .04);
}
// A named enemy is met once on every visit, however the fight starts. m.met is something else: when the hero first hurt it.
export function greet(g, m, quiet) { if (!m?.named || m.greeted) return; m.greeted = 1; (g.met[m.named] ||= [0, 0])[0]++; if (!quiet) emit(g, { k: 'named', name: m.name }); }
function wakePack(g, m) { if (m.wake) return; m.back = null; if (isElite(m) && g.run.z != null) (g.host || g).elites[g.run.z] = 1; if (m.grp === 60) greet(g.host || g, g.run.mons.find(o => o.named)); for (const o of g.run.mons) if (o.grp === m.grp && dist(o, m) < 12) { o.wake = true; o.lost = 0; o.back = null; } }
// The way home, tile by tile. Worked out once, when a monster turns back.
function wayHome(run, m) {
  const goal = (m.home.y | 0) * SIZE + (m.home.x | 0), from = (m.y | 0) * SIZE + (m.x | 0), prev = new Int32Array(N).fill(-1), q = [goal]; prev[goal] = goal;
  for (let i = 0; i < q.length && prev[from] < 0; i++) for (const n of [q[i] + 1, q[i] - 1, q[i] + SIZE, q[i] - SIZE]) if (run.grid[n] && prev[n] < 0) { prev[n] = q[i]; q.push(n); }
  const path = []; for (let c = from; prev[c] >= 0 && c !== goal; c = prev[c]) path.push(prev[c]); return path;
}
function giveUp(g, m) { m.wake = false; m.act = null; m.lost = 0; m.back = wayHome(g.run, m); emit(g, { k: 'giveup', x: m.x, y: m.y }); }
// Whether an enemy was hit moments ago. A sore one doesn't heal and never turns back.
const sore = (g, m) => m.hitAt > 0 && g.tick - m.hitAt < CHASE.sore * TPS;
function goHome(g, m) {
  if (!sore(g, m)) m.hp = Math.min(m.max, m.hp + m.max * CHASE.heal / TPS); if (m.stun > 0) { m.stun--; return; }
  const c = m.back[0]; if (c === undefined) { m.back = null; return; }
  const dx = c % SIZE + .5 - m.x, dy = (c / SIZE | 0) + .5 - m.y, l = Math.sqrt(dx * dx + dy * dy); if (l < .15) { m.back.shift(); return; }
  const v = Math.min(l, m.spd * CHASE.back / TPS); m.fx = dx / l; m.fy = dy / l; m.moving = 3; m.x += dx / l * v; m.y += dy / l * v;
}
// Shooters give ground when the hero gets close, which can lead a chase into the next pack.
function backOff(g, m) {
  const h = m.lure || (m.on ? g.run.ally : g.hero), run = g.run, d = dist(m, h) || 1, v = m.spd * .9 * (under(g, m, 'haste') ? 1.35 : 1) / TPS * legs(m), bx = (m.x - h.x) / d, by = (m.y - h.y) / d;
  for (const q of [0, .8, -.8, 1.5, -1.5]) { const c = 1 - q * q * .4, x = bx * c - by * q, y = by * c + bx * q, l = Math.sqrt(x * x + y * y) || 1; if (open(run, m.x + x / l * .5, m.y + y / l * .5, .28)) { m.fx = x / l; m.fy = y / l; m.moving = 3; m.off = g.tick; move(run, m, x / l * v, y / l * v, .28); return true; } }
  return false;
}
// Block (Oki, 29 Dec 2026): rolled first, keeps the whole physical part of an ordinary blow or shot out, up to 75% of the time. Purely elemental damage and marked strong attacks can't be blocked, and what a blow carries of the elements comes through.
// Defense and armour together keep out a share of physical damage. The peril takes its points from that share, and no more than the cap counts (`tops`, 50% or a little more with some uniques).
// `land` is the chance that a blow lands, `through` the share of it that armour alone lets in. letsIn: the share that gets in after all of this. armoured: how much of a blow that has landed gets in.
const bare1 = (n, cut) => Math.max(0, 1 - cut / Math.max(n, .01)), letsIn = (s, land, through) => Armour.getsIn(land, through, s.tops.phys, s.low.phys), armoured = (s, land, n, plate = 1) => { const t = plate * sheer(s, n); return Armour.landed(letsIn(s, land, t), t); };
// What armor lets in of a blow from a monster, and how much of the extras of a blow count, now that armor doesn't make any miss.
const plated = (s, lvl, own, roar = 0) => hitChance(monRating(lvl), lvl, s.def * (1 + roar / 100), own), often = () => ARMOUR.on ? ARMOUR.plain : 1, roarDef = g => roared(g).def + crowdDef(g), onFoot = g => g.hero.moving > 0 ? 1 - MOVING.armour / 100 : 1;
export const keptOut = (g, m) => { const s = stats(g); return 1 - plateOf(g, m.lvl) * sheer(s, power1(g, m) * Armour.force(MONSTERS[m.kind])) - s.low.phys / 100; }, armorKept = (g, m) => 1 - plateOf(g, m.lvl) - stats(g).low.phys / 100;
const plateOf = (g, lvl) => { const s = stats(g); return plated({ def: s.def * onFoot(g) }, lvl, g.hero.lvl, roarDef(g)); };
function monHit(g, m, mult = 1) {
  if (m.lure) { R.struck(g, m, power1(g, m) * mult); return; }
  if (g.ghost) { g.out.push({ k: 'blow', id: m.id, on: m.on ? 1 : 0, mult }); if (has(m, 'leech')) m.hp = Math.min(m.max, m.hp + m.max * MODS.leech.heal / 2 * has(m, 'leech')); return; } // that player's own game knows its armour
  if (m.on) { hurtAlly(g, power1(g, m) * mult, MONSTERS[m.kind].el, m); return; }
  if (slips(g, m.kind, m.lvl)) { count(g, 'cut', 'dodge', m.dmg * mult); evade(g, m.name); return; }
  const h = g.hero, s = stats(g), on = ARMOUR.on, plate = plateOf(g, m.lvl); if (on) mult *= Armour.force(MONSTERS[m.kind]);
  const el = MONSTERS[m.kind].el;
  if (!on && rnd(g.rng.fight) > plate) { count(g, 'cut', 'miss', m.dmg * mult); emit(g, { k: 'block', x: h.x, y: h.y }); return; }
  const prick = s.thorns + (lit(g, 'nettles') ? F.monLife(m.lvl) * LIGHTS.nettles / 100 : 0);
  if (prick) { const n = Math.min(m.hp, prick); m.hp -= n; g.run.log.dealt += n; did(g, 'thorns', m.kind, n); if (m.hp <= 0) { die(g, m); return; } }
  const held = rnd(g.rng.fight) * 100 < s.block && el === 'phys';
  if (held) { count(g, 'cut', 'block', m.dmg * mult); rebuke(g, m); spur(g, 'block', m); emit(g, { k: 'block', x: h.x, y: h.y }); }
  else {
    const cut = grand(m) ? keeps(s, 'elite') * (1 - s.nerve / 100) : 1;
    if (h.coat > 0) { soak(g, m, 5); m.slow = Math.max(m.slow, 2 * TPS); }
    hurt(g, power1(g, m) * mult, el, m.name, false, false, 1, cut, on ? plate : 1);
  }
  if (MONSTERS[m.kind].chill && !clean(g)) { put(g, h, 'cold', 0, s.rcold); h.chill = Math.max(h.chill, MONSTERS[m.kind].chill * TPS * (1 - s.rcold / 100) * (1 - s.at.ailment / 100)); }
  if (has(m, 'burning')) hurt(g, power1(g, m) * MODS.burning.hit * often() * has(m, 'burning'), 'fire', m.name, false, false, 1, 1, 1, null, 'again');
  if (has(m, 'frost') && !clean(g)) { h.burn = 0; h.chill = Math.max(h.chill, MODS.frost.chill * has(m, 'frost') * TPS * (1 - s.rcold / 100) * (1 - s.at.ailment / 100)); }
  if (has(m, 'leech') && !held) { m.hp = Math.min(m.max, m.hp + m.max * MODS.leech.heal * often() * has(m, 'leech')); h.sp = Math.max(0, h.sp - MODS.leech.spirit * often() * has(m, 'leech')); }
}
function evade(g, src) { const l = g.run.log; l.slipped = (l.slipped || 0) + 1; emit(g, { k: 'evade', x: g.hero.x, y: g.hero.y, src }); spur(g, 'evade'); }
function power1(g, m) { return m.dmg * (.8 + rnd(g.rng.fight) * .4) * (m.weak > 0 ? 1 - m.weakBy / 100 : 1) * (under(g, m, 'might') ? 1.35 : 1); }
function chase(g, m, stop) {
  const h = m.lure || (m.on ? g.run.ally : g.hero), run = g.run, d = dist(m, h); if (d <= stop) return;
  let dx = h.x - m.x, dy = h.y - m.y;
  if (d > 1 && !clear(run, m, h)) { const c = stepDown(run, (m.y | 0) * SIZE + (m.x | 0)); dx = c % SIZE + .5 - m.x; dy = (c / SIZE | 0) + .5 - m.y; }
  const l = Math.sqrt(dx * dx + dy * dy) || 1, v = m.spd * (under(g, m, 'haste') ? 1.35 : 1) / TPS * legs(m) * (wading(pitsOf(run), m) ? PITS.tide.walk : 1);
  m.fx = dx / l; m.fy = dy / l; m.moving = 3; move(run, m, dx / l * v, dy / l * v, .28);
}
// A blow marked on the ground threatens both players, so each gets a copy. loose: no enemy is striking, such as a burst at death, so it is no charged attack.
// Bosses strike with marks and charges, never with a plain blow, so what their hits bring along goes with those.
const touchOf = m => m.rank === 'boss' && m.mods?.length ? { burn: has(m, 'burning') * MODS.burning.hit * m.dmg, chill: has(m, 'frost') * MODS.frost.chill } : null;
function touch(g, t, src) { if (!t || g.hero.roll > 0 || g.hero.safe > 0) return; if (t.burn) hurt(g, t.burn, 'fire', src, false, false, 1, 1, 1, null, 'again'); if (t.chill && !g.ghost && !clean(g)) { const h = g.hero, s = stats(g); h.burn = 0; h.chill = Math.max(h.chill, t.chill * TPS * (1 - s.rcold / 100) * (1 - s.at.ailment / 100)); } }
function mark(g, m, o) { const k = { t: 0, el: 'phys', src: m.name, foe: m.kind, ...o }, t = o.dmg > 0 && !o.stay && !o.src && !o.loose && touchOf(m); if (t && (t.burn || t.chill)) k.touch = t; if (k.dmg > 0 && k.wait < LEAST) k.wait = LEAST; for (const p of party(g)) if (p.ghost) p.out.push({ k: 'mark', m: k }); else if (!p.town) p.run.marks.push({ ...k }); }
// Everyone playing in this zone, seen from either player's side.
const party = g => { const o = g.host || g; return o.mates ? [o, ...o.mates] : [o]; };
const tell = (g, e) => { for (const p of g.mates || []) p.out.push(e); };
const scare = (m, i, n) => { (m.threat ||= [])[i] = (m.threat[i] || 0) + 6 * n / m.max; };
function shoot(g, m, vx, vy, spd, dmg, el, tell) { const s = { tell, kind: m.kind, lvl: m.lvl, x: m.x, y: m.y, px: m.x, py: m.y, vx: vx * spd / TPS, vy: vy * spd / TPS, dmg, el, life: Math.round(11 / spd * TPS), src: m.name }; if (g.ghost) g.out.push({ k: 'shot', s }); else g.run.shots.push(s); }
const HELP = { mark, chase, spawn, emit, power: (g, m) => power1(g, m), rnd, wound: slowUp, dist, move, open: (run, x, y, r) => open(run, x, y, r), sees, shoot, hurt, hurtAlly, notice, autoRoll, judge, die }, FIGHTS = { ...fights(HELP), sluice: sluice(HELP), ...stagFights(HELP) }, TRICKS = stagTricks(HELP), HUSH = hush({ mark, emit, power: (g, m) => power1(g, m), rnd, dist, sees, move, chase, open, windUp: (...a) => windUp(...a), steps }), WAYS = ways({ more: HUSH.ways, mark, spawn, emit, shoot, power: (g, m) => power1(g, m), rnd, wound: slowUp, dist, sees, move, hurt, hurtAlly, notice, autoRoll, judge });
function monster(g, m) {
  const h = g.hero, run = g.run, t = MONSTERS[m.kind];
  m.px = m.x; m.py = m.y; if (m.moving) m.moving--;
  if (m.back) { goHome(g, m); if (m.back && dist(m, m.home) > 6) return; }
  if (!m.wake) { if (steps(run, m) < 8 && dist(m, h) < 7 && sees(run, m, h)) wakePack(g, m); else return; }
  if (m.aura && !h.dead) auraStep(g, m);
  if (h.dead) return;
  if (m.tag > 0) m.tag--;
  const p = RANGED && (m.lure = R.lure(g, m)) || prey(g, m);
  if (m.push) { move(run, m, m.push.x, m.push.y, .28); if (--m.push.t <= 0) m.push = null; return; }
  if (m.slow > 0) m.slow--; if (m.weak > 0) m.weak--; if (m.cd > 0 && !m.act && !(m.chill > 0 && g.tick % STATES.cold.beat === 0)) m.cd -= 1 - CRIPPLE.slower / 100 * lame(m); // a rest starts after the attack, rest.js
  if (m.stun > 0) { m.stun--; return; }
  const d = dist(m, p);
  if (m.odd && Odd.acts(g, m, p, d)) return;
  if (sore(g, m)) m.lost = 0;
  else if (t.ai !== 'boss' && m.grp !== 99) {
    if (dist(m, m.home) > CHASE.far && !m.act) { giveUp(g, m); return; }
    if (d > CHASE.sight) { if (++m.lost > CHASE.patience * TPS) { giveUp(g, m); return; } } else m.lost = 0;
  }
  if (m.power) { if (TRICKS.act(g, m, d)) return; trick(g, m, d); }
  if (has(m, 'bell') && d < 9 && !(m.stun > 0) && (m.toll = (m.toll ?? MODS.bell.every * TPS * (m.minion ? .3 + rnd(g.rng.fight) * 2 : .4)) - 1) <= 0) { const h = m.on ? g.run.ally : g.hero, b = MODS.bell; m.toll = b.every * TPS * (m.minion ? 2.2 : 1); mark(g, m, { x: h.x, y: h.y, r: b.r * (m.minion ? .7 : 1), wait: Math.round(b.wait * TPS), dmg: power1(g, m) * b.dmg * has(m, 'bell'), src: b.name }); emit(g, { k: 'ring1', x: m.x, y: m.y }); }
  if (t.fight) return FIGHTS[t.fight](g, m, d);
  if (t.act3 && HUSH.step(g, m, p, d)) return;
  if (t.buried && !m.up) return WAYS.surface(g, m, p, open); if (m.open > 0 && --m.open <= 0) m.phase = 0; if (m.act?.k === 'rush') return WAYS.rush(g, m);
  if (m.act) {
    const a = m.act; if (a.leap && a.at - a.t <= 5) { const q = a.at - a.t; move(run, m, (a.leap.x - m.x) / q, (a.leap.y - m.y) / q, .28); m.moving = 3; }
    if (++a.t < a.at) return;
    if (a.k === 'stuck') ; else if (a.k === 'strong') { WAYS.end(g, m, p, a); if (m.act !== a) return; }
    else if (t.ai === 'melee' || t.ai === 'slam') { if (d < .95 + m.r + (t.reach || 0)) monHit(g, m, t.ai === 'slam' ? STRONG.cuff : STRONG.usual); }
    else if (t.ai === 'pool') { const v = Math.atan2(p.y - m.y, p.x - m.x); shoot(g, m, Math.cos(v), Math.sin(v), t.shot, power1(g, m) * STRONG.cuff, t.el, SHOTS.witch); }
    else if (t.ai === 'ranged') { const a = Math.atan2(p.y - m.y, p.x - m.x), dmg = power1(g, m) * STRONG.usual; for (const q of m.aura ? [-.3, 0, .3] : [0]) shoot(g, m, Math.cos(a + q), Math.sin(a + q), t.shot, dmg, t.el, SHOTS[m.kind]); }
    m.act = null; return;
  }
  if (t.ai === 'melee') { if (d < .85 + m.r + (t.reach || 0) && (!t.reach || sees(run, m, p))) { if (m.cd <= 0) { if (windUp(g, m, p, d)) return; m.act = { t: 0, at: wound(m, Rest.swing(m)) }; m.cd = Rest.usual(m); m.fx = (p.x - m.x) / d; m.fy = (p.y - m.y) / d; } } else chase(g, m, .7 + m.r + (sees(run, m, p) && t.reach || 0)); }
  else if (t.ai === 'ranged') { if (d < 6.5 && sees(run, m, p)) { if (m.cd <= 0) { if (windUp(g, m, p, d)) return; m.act = { t: 0, at: wound(m, Rest.swing(m)) }; m.cd = Rest.usual(m); m.fx = (p.x - m.x) / d; m.fy = (p.y - m.y) / d; } else if (d < 3.2) backOff(g, m); } else chase(g, m, 5); }
  else if (t.ai === 'pool') { if (d < 6 && sees(run, m, p)) { if (m.cd <= 0) { if (windUp(g, m, p, d)) return; m.act = { t: 0, at: wound(m, Rest.swing(m)) }; m.cd = Rest.usual(m); m.fx = (p.x - m.x) / d; m.fy = (p.y - m.y) / d; } else if (d < 3) backOff(g, m); } else chase(g, m, 5); }
  else if (t.ai === 'slam') { if (d < 1.5) { if (m.cd <= 0) { if (windUp(g, m, p, d)) return; m.act = { t: 0, at: wound(m, Rest.swing(m)) }; m.cd = Rest.usual(m); m.fx = (p.x - m.x) / d; m.fy = (p.y - m.y) / d; } } else chase(g, m, 1.3); }
}
// Every few attacks a stronger one, marked on the ground first. Two of them never start at once, so each can be seen and answered. False when it isn't time yet.
function windUp(g, m, p, d) {
  const o = MONSTERS[m.kind].strong, all = g.host || g; m.turn = (m.turn ?? m.id % o.every) + 1; if (m.turn < o.every || all.strongAt > all.tick) return false;
  if (o.how) { const a = WAYS.begin(g, m, p, o, slowUp(m, o.wait)); if (!a) return false; m.turn = 0; all.strongAt = all.tick + Math.round(STRONG.gap * TPS); m.act = a; m.cd = Rest.strong(m); m.fx = (p.x - m.x) / (d || 1); m.fy = (p.y - m.y) / (d || 1); emit(g, { k: 'windup', id: m.id, x: m.x, y: m.y }); return true; }
  m.turn = 0; all.strongAt = all.tick + Math.round(STRONG.gap * TPS); const x = (p.x - m.x) / (d || 1), y = (p.y - m.y) / (d || 1), front = o.at === 'front', at = front ? { x: m.x + x * (m.r + .7), y: m.y + y * (m.r + .7) } : { x: p.x, y: p.y }, wait = slowUp(m, o.wait), el = MONSTERS[m.kind].el, blow = { r: o.r, wait, el, dmg: power1(g, m) * o.x, own: m.id, tell: o.id, ...(TELLS[o.id].src ? { name: TELLS[o.id].src } : {}), ...(o.stay ? { stay: o.stay, own: undefined } : {}), ...(o.net ? { net: o.net } : {}) };
  mark(g, m, { ...at, ...blow }); if (['pools', 'nets', 'triple'].includes(m.power)) for (const q of [2.1, 4.2]) mark(g, m, { ...blow, x: p.x + Math.cos(q + g.tick) * 2, y: p.y + Math.sin(q + g.tick) * 2, wait: wait + 6 });
  m.act = { k: 'strong', t: 0, at: wait, ...(o.leap ? { leap: at } : {}) }; m.cd = Rest.strong(m); m.fx = x; m.fy = y; emit(g, { k: 'windup', id: m.id, x: m.x, y: m.y }); return true;
}
// What the named ones can do besides fighting.
function trick(g, m, d) {
  if (m.power === 'slip' && d < 4 && m.hp < m.max * (1 - .25 * (m.slips + 1))) {
    m.slips++; const run = g.run, h = g.hero; for (let i = 0; i < 30; i++) { const a = rnd(g.rng.fight) * 6.28, x = m.x + Math.cos(a) * 5, y = m.y + Math.sin(a) * 5; if (x > 1 && y > 1 && x < SIZE - 1 && y < SIZE - 1 && open(run, x, y, .3) && steps(run, { x, y }) < 20 && dist({ x, y }, h) > 4) { emit(g, { k: 'slip', x: m.x, y: m.y }); m.x = m.px = x; m.y = m.py = y; m.act = null; break; } }
  }
  if (m.power === 'flare' && (m.flare = (m.flare || 60) - 1) <= 0) { m.flare = 100; for (let i = 0; i < 10; i++) shoot(g, m, Math.cos(i * .628), Math.sin(i * .628), 5, power1(g, m) * .7, 'fire'); emit(g, { k: 'land', x: m.x, y: m.y, r: 1.5 }); }
}
// ---------- chests and shrines ----------
export const blessed = (g, id) => (g.hero.bless?.id === id && g.hero.bless.t > 0 ? SHRINES[id].n : 0) + Village.glow(g, id) + Odd.glow(g, id);
function visitStep(g) {
  const h = g.hero, run = g.run; if (h.bless && --h.bless.t <= 0) h.bless = null;
  for (const t of run.things) if (!t.used && dist(t, h) < CHEST.reach) {
    t.used = true; const r = g.rng.loot; Bounty.mark(g, 'open');
    if (t.k === 'shrine') { const d = SHRINES[t.kind]; if (t.kind === 'bell') { const s = stats(g); h.hp = s.maxHp; h.sp = s.maxSp; if (run.ally && !run.ally.dead) run.ally.hp = run.ally.max; } else h.bless = { id: t.kind, t: d.sec * TPS }; emit(g, { k: 'shrine', id: t.kind, x: t.x, y: t.y }); continue; }
    const lvl = here(g); run.log.chests = (run.log.chests || 0) + 1;
    for (let i = int(r, ...DROPS.chest.items); i > 0; i--) { const god = Ascend.fate(g, lvl, x => rarityFrom(g, 'chest', x) === 3), plain = rarityFrom(g, 'chest', rnd(r)), rar = god || plain, it = makeItem(g, lvl, rar, rareSlot(r, rar)); if (it.rar) drop(g, { x: t.x + rnd(r) - .5, y: t.y + rnd(r) - .5 }, it, god); }
    run.log.gold += coin(g, Math.round(CHEST.gold * (PRICES.coin[0] + lvl * PRICES.coin[1]) * (1 + rnd(r)))); for (const kind of ['gem', 'rune']) if (rnd(r) < SOCKETS.chest[kind]) dropStone(g, t, pickStone(kind, lvl, rnd(r))); if (rnd(r) < CHEST.flask) run.items.push({ x: t.x, y: t.y + .4, flask: 1, t: 0 }); emit(g, { k: 'chest', x: t.x, y: t.y });
  }
}
// How many times as often rare and unique items drop at this peril, and with this much magic find.
export const perilBonus = peril => { const over = Math.max(0, peril - 1), { most, half } = LUCK.higher; return 1 + most * over / (over + half); };
export const findBonus = (find, kind) => { const { part, half } = LUCK.find[kind], f = Math.max(0, find); return 1 + part * f * half / (f + half) / 100; };
export const magicFind = g => stats(g).find + Rift.riftFind(g) + (lit(g, 'keen') ? LIGHTS.keen : 0) + blessed(g, 'magpie');
export const dropLuck = (g, kind, peril = Rift.perilHere(g)) => perilBonus(peril) * findBonus(magicFind(g), kind) * Pact.plenty(g, kind);
// The rarity of one item from a source in DROPS. x: a roll from 0 to 1.
export function rarityFrom(g, from, x, peril = Rift.perilHere(g), more = 1) {
  const o = DROPS[from], unique = o.unique * more * dropLuck(g, 'unique', peril), rare = unique + o.rare * more * dropLuck(g, 'rare', peril); return x < unique ? 3 : x < rare ? 2 : x < 1 - o.plain ? 1 : 0;
}
// Charms are always magic, so a drop that rolled rare is one of the other slots.
const RARE_SLOTS = ['weapon', 'weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'ring', 'ring', 'amulet'], rareSlot = (r, rar) => rar === 2 ? pick(r, RARE_SLOTS) : undefined;
// The nearest unused one, no further than n steps.
function sight(g, n, k) { let b = null, bd = n + 1; for (const t of g.run.things) if (!t.used && (!k || t.k === k)) { const d = steps(g.run, t); if (d < bd) { bd = d; b = t; } } return b; }
// ---------- learning to dodge ----------
// Every attack marked on the ground has its own lesson. Dying to it teaches most, then a perfect dodge by hand. Being hit teaches a little, getting clear in time less.
// The first gains come quickly, the last ones take long.
// The numbers that count for this fight.
const dodgeWays = g => g.puzzle ? DODGE.fixed : DODGE;
export const practice = (g, src) => { const n = g.lessons[src] || 0, d = dodgeWays(g); return Math.min(1, d.full * (d.share * (1 - Math.exp(-n / d.quick)) + (1 - d.share) * (1 - Math.exp(-n / d.slow)))); };
// The share of such attacks the automatic hero notices in time, from 0 to 1. Never all of them.
export const noticeChance = (g, src) => { const d = dodgeWays(g); return d.least + (d.most - d.least) * practice(g, src); };
// How likely the automatic hero dodges an attack perfectly, in percent. Part of the dodges it makes anyway, never more than DODGE.ace.
export const aceChance = (g, src) => DODGE.ace * practice(g, src);
// One throw decides how early the hero sees a blow coming, and at its low end whether the dodge is perfect.
function notice(g, src, o) { if (o.late != null) return; const n = o.luck = rnd(g.rng.fight); o.late = n < noticeChance(g, src) ? -4 : 99; o.ace = n * 100 < aceChance(g, src); }
export const rollTraining = (g, src) => Math.round(100 * practice(g, src)), dodgeChance = rollTraining;
// Every attack that could be dodged counts, whoever is in control. A player's clean dodge teaches the automatic hero too.
const late = g => g.tick - (g.hero.rollAt ?? -99) <= DODGE.window * TPS;
function judge(g, src, hit, marked = true, tight, ace) { if (g.ghost || g.hero.dead) return; const l = g.run.log; l.faced++; if (KIND[src]) page(g, KIND[src]).faced++; if (!hit) { l.dodged++; if (KIND[src]) page(g, KIND[src]).dodged++; if (marked && !g.manual) { if (ace && late(g)) perfect(g, src); else if (dodgeWays(g).clear) teach(g, src, DODGE.byHand * dodgeWays(g).clear); } else if (marked) { if (tight ?? late(g)) perfect(g, src); else teach(g, src, DODGE.byHand * DODGE.plain); } } }
// A clean dodge, by hand or by a practised automatic hero. `was` and `now` are the hero's own chance to dodge this attack, in percent.
function perfect(g, src) {
  const chance = () => Math.round(practice(g, src) * 1000) / 10, was = chance(), h = g.hero; teach(g, src, DODGE.byHand * (g.manual ? 1 : DODGE.byRules)); g.run.log.perfect = (g.run.log.perfect || 0) + 1; if (KIND[src]) page(g, KIND[src]).perfect++; const now = chance(), same = g.ev?.find(e => e.k === 'perfect' && e.src === src);
  if (same) same.now = now; else emit(g, { k: 'perfect', x: h.x, y: h.y, src, was, now, most: now >= 100, ...reward(g) });
}
// What a perfect dodge gives, once for each roll: part of the wait for the next one, and what the gear adds.
function reward(g) {
  const h = g.hero, s = stats(g); if (h.paid === h.rollAt) return null; h.paid = h.rollAt;
  const back = Math.min(DODGE.mostBack, DODGE.back + s.aceCd / 100), life = Math.min(s.maxHp - h.hp, ill(h, stats(g).at.ailment) * s.maxHp * s.aceLife / 100), spirit = Math.min(s.maxSp - h.sp, s.aceSp);
  h.rollCd = Math.max(g.tick, h.rollCd - Math.round(dodgeOf(g).every * TPS * back)); h.hp += life; h.sp += spirit; if (s.aceDmg) h.keen = DODGE.boost * TPS;
  spur(g, 'ace');
  return { back, life: Math.round(life), spirit: Math.round(spirit), dmg: s.aceDmg };
}
// Lessons remember for the zone's report where the hero started and whether they came by hand or by the rules.
function teach(g, src, n) {
  const from = practice(g, src), log = g.run?.log; g.lessons[src] = (g.lessons[src] || 0) + n; if (!log) return;
  const by = g.manual ? 'hand' : 'rules', all = log.taught ||= [], t = all.find(o => o.src === src && o.by === by); if (t) t.gain += practice(g, src) - from; else all.push({ src, by, from, gain: practice(g, src) - from });
}
function learnFrom(g, src, n) { if (!g.manual) teach(g, src, n); }
// Starts the class's dodge the way the hero faces. A roll runs through, a blink is there at once, past anybody but never past a wall.
function startDodge(g, far = dodgeOf(g).far) {
  const h = g.hero, o = dodgeOf(g), from = { x: h.x, y: h.y }; cutOff(g); h.act = null; h.roll = o.ticks + stats(g).iframe; h.rollV = o.blink ? 0 : far / h.roll; h.rollAt = g.tick; if (o.nock) h.nock = g.tick + Math.round(o.nock * TPS); h.rollCd = g.tick + rollWait(g);
  if (o.blink) for (let n = 0; n < far - .01; n += .2) { const q = Math.min(.2, far - n), x = h.x + h.fx * q, y = h.y + h.fy * q; if (!open(g.run, x, y, .3)) break; h.x = x; h.y = y; }
  if (CLASSGEAR) K.hop(g, from);
  if (o.blink) { h.px = h.x; h.py = h.y; } emit(g, { k: 'dodge', how: o.id, x: h.x, y: h.y, fx: from.x, fy: from.y });
}
// ---------- casts that are broken off ----------
// A dodge breaks off a slow cast, and damage a portal. A rule can say what then: try again some times, rest for a while, or stop when badly hurt. A rule at rest lets the ones below it have their turn.
const slowCast = id => id === 'spin' || (!!SKILLS[id] && !SKILLS[id].passive && id !== 'step' && (isSpell(id) || SKILLS[id].tree === 'Voice')), cutKey = r => JSON.stringify(r.src || r);
export { CUT };
export const canBreak = r => r?.a === 'town' || slowCast(r?.a);
function cutOff(g) {
  const h = g.hero, a = h.act; if (!a || a.id === 'basic') return; if (a.id !== 'portal' && (!slowCast(a.id) || a.t >= (a.id === 'spin' ? a.len : a.at))) return;
  if (a.id !== 'portal' && a.id !== 'spin') h.cd[a.id] = g.tick; // what never went off is ready again
  const r = !g.manual && a.by && g.rules.find(r => r.cut && cutKey(r) === a.by); if (!r) return;
  const c = { ...CUT, ...r.cut }, s = (g.run.cuts ||= {})[a.by] ||= { n: 0 }; s.n++;
  if (s.n > c.again || (c.life > 0 && h.hp < stats(g).maxHp * c.life / 100)) { s.n = 0; if (c.rest === 'calm') s.calm = 1; else s.till = g.tick + c.rest * TPS; }
}
function resting(g, r) {
  const all = g.run?.cuts, k = all && cutKey(r), s = k && all[k]; if (!s || (!s.calm && !s.till)) return false;
  if (s.calm ? awake(g).length : s.till > g.tick) return true; delete all[k]; return false;
}
// Remembers which rule started a cast.
const byRule = (g, r) => { if (r.cut && g.hero.act) g.hero.act.by = cutKey(r); return true; };
// Whether the automatic hero rolls out of marked ground it has noticed, `left` moments before the blow. Standard: only when it isn't already walking out in time, since the rule "avoid hazards" walks no way that takes too long.
// The rule can also say never, always first, or only for big hits: see rollSet. Puzzles roll while walking too, as their fights are fixed.
const rollsOut = (g, k, left) => k.late <= 0 && left > 0 && (k.ace ? left <= DODGE.window * TPS - 1 : left <= 5 && (k.kind === 'ring' || g.puzzle || g.run.walks !== g.tick)) && worthRoll(g, k);
function autoRoll(g, x, y, far) {
  const h = g.hero; if (h.roll > 0 || h.rollCd > g.tick) return false;
  const d = Math.sqrt(x * x + y * y) || 1; h.fx = x / d; h.fy = y / d; startDodge(g, far); return true;
}
// ---------- rolls set by a rule ----------
const SHOTS = { ...SHOTS3, sexton: 'sexton-bone', marrow: 'marrow-arrow', emberwisp: 'emberwisp-spark', cinder: 'cinder-fire', thorn: 'thorn-arrow', wisp: 'wisp-spark', witch: 'witch-hex' }, CLAWS = { ...CLAWS3, hullback: 'hullback-pinch', netter: 'netter-hook', silt: 'silt-bite', bonehusk: 'bonehusk-claw', ladler: 'ladler-shove', brute: 'brute-cuff', husk: 'husk-claw', gnaw: 'gnaw-bite', drowned: 'drowned-claw', ember: 'ember-bite' };
const tellOf = r => [r, ...(r.more || [])].find(c => c.c === 'tell' && !c.not);
// One throw for each attack decides whether the hero sees it coming, so a rule never makes it safe. Practice in dodging that attack helps up to the usual limit.
function noticed(g, id, o) { o.seen ??= rnd(g.rng.fight) * 100 < LORE.react + (100 * dodgeWays(g).most - LORE.react) * practice(g, TELLS[id].src || MONSTERS[TELLS[id].kind].name); return o.seen; }
// The first attack of this sort that would reach the hero, where it comes from and how many moments are left. Only for kinds the player has mastered.
function coming(g, id) {
  const def = TELLS[id], h = g.hero, run = g.run; if (!def || !mastered(g, def.kind)) return null;
  let b = null; const add = (o, x, y, left, how) => { if (left > 0 && (!b || left < b.left) && noticed(g, id, o)) b = { x, y, left, ...how }; };
  for (const k of run.marks) if (k.tell === id && k.kind !== 'line' && !k.calm) { const d = dist(k, h); if (k.kind === 'ring') { if (k.t > k.wait && !k.hit && d > k.r) add(k, k.x, k.y, (d - k.r) / (7 / TPS), { wave: 1 }); } else if (d < k.r + .2) add(k, k.x, k.y, k.wait - k.t); }
  for (const s of run.shots) if (s.tell === id && !s.own) { const v = Math.hypot(s.vx, s.vy), dx = h.x - s.x, dy = h.y - s.y, along = (dx * s.vx + dy * s.vy) / v; if (along > 0 && Math.abs(dx * s.vy - dy * s.vx) / v < .5) add(s, s.x, s.y, Math.max(1, (along - .5) / v)); }
  for (const m of run.mons) if (m.kind === def.kind && m.hp > 0 && m.act && !(m.stun > 0)) { const d = dist(m, h); if (CLAWS[m.kind] === id) { if (m.act.k !== 'strong' && !m.on && !m.lure && d < .95 + m.r + (MONSTERS[m.kind].reach || 0)) add(m.act, m.x, m.y, m.act.at - m.act.t); } else if (id === 'hull-rush' && ['rush', 'strong'].includes(m.act.k) && !m.act.hit) { const along = (h.x - m.x) * m.act.x + (h.y - m.y) * m.act.y, side = Math.abs((h.x - m.x) * m.act.y - (h.y - m.y) * m.act.x); if (along > 0 && side < 1.1) add(m.act, m.x, m.y, (m.act.k === 'strong' ? m.act.at - m.act.t : 0) + Math.max(1, (along - 1) / (11 / TPS)), { line: Math.atan2(m.act.y, m.act.x) }); } }
  return b;
}
// A rule that waits for an attack acts at once, whatever the hero is doing, as late as still works. It shares the wait between rolls with every other roll.
function answer(g) {
  const h = g.hero; if (h.dead || h.roll > 0 || h.rollCd > g.tick || g.town) return;
  let list; for (const [i, r] of g.rules.entries()) {
    const c = r.a === 'roll' && finished(r) && tellOf(r), at = c && coming(g, c.el); if (!at || at.left > 5) continue;
    list ||= foes(g); const t = choose(g, r.t, fits(g, r, list), r.a); if (applies(g, r, t, near(g, 3).filter(m => m.wake && sees(g.run, h, m)).length) && rollBy(g, r, at)) { h.rule = i; return; }
  }
}
// Rolls away from a spot, past it or up to it, bending around walls. Away from a charge is out of its line, and a wave can only be escaped by rolling into it. Past somebody only where the roll ends behind them, otherwise away.
function rollBy(g, r, p) {
  const h = g.hero, run = g.run; if (h.roll > 0 || h.rollCd > g.tick) return false;
  const to = p || { x: h.x + h.fx, y: h.y + h.fy }, d = dist(h, to) || .01, body = p?.r || .4, { ticks, far: full } = dodgeOf(g), past = r.dir === 'through' && d + body + ROLL.gap <= full, up = r.dir === 'toward' && !p?.wave, side = p?.line != null && !past && !up, facing = Math.atan2(to.y - h.y, to.x - h.x), base = side ? p.line + ((h.x - to.x) * -Math.sin(p.line) + (h.y - to.y) * Math.cos(p.line) < 0 ? -1 : 1) * Math.PI / 2 : facing + (past || up || p?.wave ? 0 : Math.PI);
  const far = up ? Math.min(full, d - body - .5) : full; if (far < .5) return false; const v = far / ticks;
  for (const turn of [0, .3, -.3, .6, -.6, .9, -.9, 1.25, -1.25, 1.57, -1.57]) {
    const x = Math.cos(base + turn), y = Math.sin(base + turn), q = { x: h.x, y: h.y }; let free = true;
    for (let k = 0; k < ticks && free; k++) { q.x += x * v; q.y += y * v; free = open(run, q.x, q.y, .3); }
    if (free && autoRoll(g, x, y, far)) { run.backTo = null; return true; }
  }
  return false;
}
function hazards(g) {
  if (!g.guest && ZONES[g.run.z].pits === 'bronze') { const lvl = here(g); flares(g, pitsOf(g.run), { mark, dmg: F.monDamage(lvl) * mightOf(g).dmg, foes: g.run.mons, crowd: party(g).filter(p => !p.town).map(p => p.hero), harm: (m, part) => { if (!m.wake || immune(m, 'fire')) return; m.hp -= F.monLife(lvl) * part * skin(m) * (bossy(m) ? .5 : 1) * (halved(m, 'fire') ? F.half : 1); if (m.hp <= 0) die(g, m); } }); }
  if (PITS3[ZONES[g.run.z].pits]) { const lvl = here(g); stirs(g, pitsOf(g.run), { mark, spawn, emit, lvl, quiet: !!(g.run.trial || g.puzzle || g.run.over || g.town), dmg: F.monDamage(lvl) * mightOf(g).dmg, foes: g.run.mons, crowd: party(g).filter(p => !p.town).map(p => p.hero), harm: (m, part) => { if (!m.wake) return; m.hp -= F.monLife(lvl) * part * skin(m) * cover(g, m) * (bossy(m) ? .5 : 1) * (halved(m, 'cold') ? F.half : 1); if (m.hp <= 0) die(g, m); } }); }
  const run = g.run, h = g.hero;
  const al = run.ally && !run.ally.dead ? run.ally : null;
  for (const k of run.marks) {
    k.t++; const src = k.name || k.src, able = !!k.foe && h.roll <= 0 && !h.dead && !(h.safe > 0), out = able && k.t === k.wait && !k.stay && !k.calm && !['line', 'ring'].includes(k.kind) && (k.dmg > 0 || k.net) && dist(k, h) < k.r + .2 && ducks(g, k.foe, k.dmg, src); // out: mastery got the hero out of a blow that would have landed
    if (k.net && !out && k.t === k.wait && dist(k, h) < k.r + .2 && h.roll <= 0 && !(h.safe > 0) && !clean(g)) h.net = Math.max(h.net || 0, Math.round(k.net * TPS * (1 - ward(g, h) / 100)));
    if (k.own && k.t < k.wait) { const m = run.mons.find(x => x.id === k.own); if (!m || m.hp <= 0 || m.stun > 0) { k.gone = 1; continue; } }
    if (k.hour && k.t > 10 && k.t < k.wait) { const m = run.mons.find(x => x.id === k.hour); if (!m || m.hp <= 0 || !stopped(m)) { k.gone = 1; emit(g, { k: 'melt', x: k.x, y: k.y }); continue; } }
    if (k.kind === 'line' || k.calm) { if (k.t > k.wait) k.gone = 1; continue; }
    if (k.kind === 'ring') {
      if (k.t <= k.wait) continue;
      const was = k.r; k.r += 7 / TPS; const d = dist(k, h);
      if (al && !k.hitA && dist(k, al) < k.r + .25 && dist(k, al) >= was - .25) { k.hitA = 1; hurtAlly(g, k.dmg, k.el, null, 1); }
      if (d >= was - .25 && d < k.r + .25 && !k.hit) { const past = able && ducks(g, k.foe, k.dmg, src); judge(g, src, h.roll <= 0 && !past, !past, undefined, k.ace); if (h.roll <= 0 && !past) { hurt(g, k.dmg, k.el, src, 2); touch(g, k.touch, src); } k.hit = 1; }
      if (k.r > k.max) k.gone = 1; continue;
    }
    if (k.t < k.wait && dist(k, h) < k.r + .2) k.near = 1;
    if (k.t === k.wait) { emit(g, { k: 'land', x: k.x, y: k.y, r: k.r }); if (k.near && dist(k, h) >= k.r + .2) count(g, 'cut', 'roll', k.dmg); if (k.near || dist(k, h) < k.r + .2) judge(g, src, dist(k, h) < k.r + .2 && h.roll <= 0 && !out, !k.stay && !out, undefined, k.ace); if (!k.stay && !out && dist(k, h) < k.r + .2) { hurt(g, k.dmg, k.el, src, k.loose ? 1 : 2); touch(g, k.touch, src); } }
    if (al && dist(k, al) < k.r + .2 && (k.stay ? k.t > k.wait && k.t % 10 === 0 : k.t === k.wait)) hurtAlly(g, k.dmg, k.el, null, 1);
    if (k.stay && k.t > k.wait && k.t % 10 === 0 && dist(k, h) < k.r) hurt(g, k.dmg, k.el, src, 1, false, 1, 1, 1, k.foe, 'pulse');
    if (k.t >= k.wait + (k.stay || 0)) k.gone = 1;
  }
  if (run.marks.some(k => k.gone)) run.marks = run.marks.filter(k => !k.gone);
  if (!g.manual && !h.dead) answer(g);
  // The automatic hero notices a blow in time or not at all. Practice makes the first more likely.
  if (!g.manual && !h.dead) for (const k of run.marks) {
    if (k.kind === 'line' || k.stay || k.calm) continue;
    const d = dist(k, h), src = k.name || k.src; notice(g, src, k);
    if (k.kind === 'ring' ? k.t <= k.wait || k.hit || d < k.r : d > k.r + .2) continue;
    const left = k.kind === 'ring' ? (d - k.r) / (7 / TPS) : k.wait - k.t;
    if (rollsOut(g, k, left) && h.roll <= 0 && h.rollCd <= g.tick && autoRoll(g, ...taughtRules.roll(g, k, h.x - k.x, h.y - k.y))) break;
  }
  for (const s of run.shots) {
    if (TURNS && s.turn) W.fly(g, s); s.px = s.x; s.py = s.y; s.x += s.vx; s.y += s.vy; s.life--;
    const m = s.own && run.mons.find(m => m.hp > 0 && dist(s, m) < m.r + .3 && !s.done?.includes(m.id)); // before the walls, so a body half behind a corner can be hit
    if (!m && solid(run, s.x, s.y) && !(TURNS && W.wall(s))) s.life = 0;
    else if (s.own) { if (m) { if (s.v) { const wet = m.wet > 0; zap(g, m, s.how, s.v); if (CLASSGEAR && s.how === 'needle') K.needle(g, m, wet); } else if (TURNS && s.turn) W.hit(g, s, m); else if (s.done) { R.hit(g, s, m); if (TURNS) W.glance(g, s, m); if (CLASSGEAR) K.arrow(g, m); } else strike(g, m, s.own, s.how || 'hurl', s.el); if (!s.done || s.stop) s.life = 0; } }
    else if (al && !al.dead && dist(s, al) < .5) { hurtAlly(g, s.dmg, s.el, null); s.life = 0; }
    else if (s.past || h.dead) ; // it missed a hero on the move and flies on
    else if (dist(s, h) < .5 && h.roll <= 0 && h.moving > 0 && s.el === 'phys' && rnd(g.rng.fight) * 100 < MOVING.avoid) { s.past = 1; count(g, 'cut', 'dodge', s.dmg); emit(g, { k: 'miss', x: h.x, y: h.y }); }
    else if (dist(s, h) < .5 && h.roll <= 0 && slips(g, s.kind, s.lvl)) { s.past = 1; count(g, 'cut', 'dodge', s.dmg); evade(g, s.src); }
    else if (dist(s, h) < .5 && h.roll <= 0) { judge(g, s.src, true, false); s.near = 0; const plate = ARMOUR.on && s.el === 'phys' ? plateOf(g, s.lvl || h.lvl) : 1, dmg = s.dmg * (ARMOUR.on && s.el === 'phys' ? ARMOUR.shot : 1); if (rnd(g.rng.fight) * 100 < stats(g).block && s.el === 'phys') { count(g, 'cut', 'block', s.dmg); spur(g, 'block'); emit(g, { k: 'block', x: h.x, y: h.y }); } else hurt(g, dmg, s.el, s.src, false, false, 1, s.tell && MONSTERS[s.kind]?.strong?.id === s.tell ? keeps(stats(g), 'slamRes') * (1 - stats(g).foot / 100) : 1, plate); s.life = 0; }
  }
  for (const s of run.shots) if (!s.own) { if (s.life > 0 && dist(s, h) < 1.1) s.near = 1; else if (s.near) { s.near = 0; count(g, 'cut', 'roll', s.past ? 0 : s.dmg); judge(g, s.src, false, false); } }
  if (run.shots.some(s => s.life <= 0)) run.shots = run.shots.filter(s => s.life > 0);
}
// ---------- what the player knows about enemies ----------
// Kinds that teach no rule have one step less.
const dull = ({ teach, ...at }) => at, PLAIN = dull(LORE.steps), FEW = dull(LORE.few), loreSteps = kind => bossy({ kind }) ? LESSONS[kind] ? LORE.few : FEW : LESSONS[kind] ? LORE.steps : PLAIN;
export const knows = (g, kind, fact) => (g.know[kind] || 0) >= loreSteps(kind)[fact];
export const mastered = (g, kind) => knows(g, kind, 'tells');
// Everybody's name leads to a kind, so blows and defeats can be counted by the name of what caused them.
const KIND = Object.fromEntries([...Object.entries(MONSTERS).map(([k, t]) => [t.name, k]), ...LEADERS.map(l => [l.name, l.kind]), ...NAMED.map(n => [n.name, n.kind]), ...Object.values(TELLS).filter(t => t.src).map(t => [t.src, t.kind])]);
const page = (g, kind) => g.book[kind] ||= { kills: 0, hand: 0, champs: 0, leaders: 0, deaths: 0, dealt: 0, taken: 0, top: 0, faced: 0, dodged: 0, perfect: 0, fastest: 0 };
const guard = (g, src) => KIND[src] && knows(g, KIND[src], 'guard') ? 1 - LORE.guard / 100 : 1;
// `full` is the same hit without immunities. The share is dealt as the type they are weak to, so that type's resistances count for it instead.
const slayer = (g, m, el, n, full = m && immune(m, el) ? n / F.immuneLeft : n) => { const weak = m && MONSTERS[m.kind].weak; return m && knows(g, m.kind, 'edge') ? n + full * LORE.edge / 100 * (weak ? shell(m, weak) / shell(m, el) : 1) : n; };
// Adds points and tells which levels they opened.
function grow(g, store, id, n, at) { const was = store[id] || 0, now = store[id] = was + n; return Object.keys(at).filter(f => was < at[f] && now >= at[f]); }
const PERKS = ['teach', 'guard', 'edge', 'tells'];
const taughtRules = lessons({ knows, ready, reach, begin, near, dist, sees, flies, clear, open, move, immune, skillDamage, duration, cooldown, cost, stats, worthIt: (g, id, t) => worthIt(g, id, t), notice, bossy, emit, rollOf: dodgeOf, pace: g => stats(g).speed * slowed(g) / TPS, walkTo, inReach: (g, t) => dist(g.hero, t) < armsReach(g, t) && (thrown(g) ? flies(g.run, g.hero, t, thrown(g).speed) : sees(g.run, g.hero, t)), plain: basic, shrugs: shakes, tells: m => TELLS[MONSTERS[m.kind].strong.id].src || m.name });
export const learnedRules = taughtRules.list, setLearned = taughtRules.set;
function study(g, kind, n) {
  if (g.puzzle) return;
  const at = loreSteps(kind), name = MONSTERS[kind].name, got = grow(g, g.know, kind, n, at), facts = got.filter(f => !PERKS.includes(f)); if (facts.length) emit(g, { k: 'lore', kind, name, facts });
  for (const step of got) if (PERKS.includes(step)) emit(g, { k: 'mastery', kind, name, step, level: Object.keys(at).indexOf(step) + 1, text: LEVELS[step][1] });
}
function studyMod(g, id, n) { if (g.puzzle) return; for (const step of grow(g, g.traits, id, n, TRAITS.steps)) emit(g, { k: 'mastery', mod: id, name: MODS[id].name, step, level: Object.keys(TRAITS.steps).indexOf(step) + 1, text: LEVELS[step][1] }); }
// Where somebody stands on the way to full mastery. `from` and `to` are the points where the present level starts and ends.
function track(points, at) { const need = Object.values(at), level = need.filter(n => points >= n).length; return { points, level, most: need.length, from: need[level - 1] || 0, to: need[level] ?? null, done: level === need.length, steps: Object.entries(at).map(([id, n]) => ({ at: n, id, name: LEVELS[id][0], text: LEVELS[id][1], has: points >= n })) }; }
// Every attack a rule can wait for. Those of a kind that isn't mastered yet are locked, and a rule about one never acts.
export const tells = g => Object.entries(TELLS).map(([id, t]) => ({ id, kind: t.kind, name: MONSTERS[t.kind].name, text: t.text, known: mastered(g, t.kind), points: g.know[t.kind] || 0, need: loreSteps(t.kind).tells }));
// The ordinary and the strong attacks of a kind, with their damage before armour and resistance. windup in seconds.
const BOSS = { ...HITS, ...SLUICE_HITS };
function attacksOf(k, hit) {
  const t = MONSTERS[k], o = t.strong; return Object.entries(TELLS).filter(([id, x]) => x.kind === k && id !== 'ember-burst').map(([id, x]) => { const strong = id === o?.id || !!BOSS[id], n = hit * (BOSS[id]?.[0] ?? (strong ? o.x : ['pool', 'slam'].includes(t.ai) ? STRONG.cuff : STRONG.usual)) * (strong ? 1 : Armour.force(t)); return { id, strong, text: x.text, src: x.src || t.name, el: BOSS[id]?.[2] || t.el, low: n ? Math.round(n * .8) : null, high: Math.round(n * 1.2), windup: Math.round((BOSS[id]?.[1] ?? (strong ? o.wait : { melee: 8, ranged: 10, pool: 12, slam: 11 }[t.ai])) / TPS * 100) / 100 }; }).sort((a, b) => a.strong - b.strong);
}
// One page of the bestiary. What isn't known yet is null.
// Life and damage are those of a plain one at the zone's level, before armour and resistance. `record` is the hero's own history with them.
export function lore(g, kind) {
  const t = MONSTERS[kind], at = loreSteps(kind), points = g.know[kind] || 0, zones = ZONES.map((z, i) => i).filter(i => ZONES[i].mons.includes(kind)), lvl = zoneLevel(zones.includes(g.zone) ? g.zone : zones[0] ?? g.zone, g.peril), on = f => points >= at[f];
  const next = Object.keys(at).find(f => !on(f)), { life, dmg } = F.perilMight(g.peril), hard = hardOf({}, t, null, lvl), hit = F.monDamage(lvl) * t.dmg * dmg * hard.dmg, one = hit * Armour.force(t), book = g.book[kind] || page({ book: {} }, kind);
  return { kind, name: t.name, met: points > 0, points, zones, lvl, next: next ? { fact: next, need: at[next] - points, from: at[next] } : null, mastery: track(points, at), record: { ...book, rules: book.kills - book.hand },
    life: on('life') ? Math.round(F.monLife(lvl) * t.hp * life * hard.life) : null, weak: on('weak') ? { weak: t.weak || null, more: Math.round(100 * F.weak - 100), immune: t.im || [], half: t.half || [], ...(ARMOUR.on ? { els: Object.fromEntries(['fire', 'cold', 'storm', 'blight'].map(el => [el, Armour.resOf(kind, el) >= 100 ? 100 : Math.round(Armour.foeRes({ kind, lvl }, el))])) } : {}) } : null,
    hit: on('hit') ? { el: t.el, low: Math.round(one * .8), high: Math.round(one * 1.2) } : null, speed: on('speed') ? { pace: t.spd, faster: t.spd > stats(g).speed, shot: t.shot || null } : null, skills: on('skills') ? { style: styleOf({ kind }), habits: HABITS[kind] } : null,
    resists: { ...(ARMOUR.on && on('weak') ? { armour: Armour.against(stats(g), g.hero.lvl, { kind, lvl }) } : {}), cripple: on('weak') ? crippleRes(kind, bossy({ kind }) ? 'boss' : null) : null }, attacks: on('hit') ? attacksOf(kind, hit).filter(a => !a.strong || on('skills')) : null,
    tells: Object.entries(TELLS).filter(([, o]) => o.kind === kind).map(([id, o]) => ({ id, text: o.text })) };
}
// The same for the modifiers of champions, leaders and uniques. `much` holds the numbers behind its effect.
export const traitKnown = (g, id, step) => (g.traits[id] || 0) >= TRAITS.steps[step];
export function modLore(g, id) {
  const points = g.traits[id] || 0, { from, name, text, ...much } = MODS[id], book = g.marks[id] || { kills: 0, hand: 0, falls: 0 };
  return { id, name, met: points > 0, zones: ZONES.map((z, i) => i).filter(i => ZONES[i].lvl + 1 >= from), what: traitKnown(g, id, 'what') ? text : null, much: traitKnown(g, id, 'much') ? much : null, rule: traitKnown(g, id, 'rule'), mastery: track(points, TRAITS.steps), record: { ...book, rules: book.kills - book.hand } };
}
export const modList = () => MOD_IDS;
export const beasts = () => [...new Set(ZONES.flatMap(z => z.mons))];
function die(g, m) {
  const h = g.hero, run = g.run, s = stats(g), r = g.rng.loot, t = MONSTERS[m.kind], isBoss = bossy(m), p = g.peril - 1;
  if (m.dead) return; if (m.raised) { m.dead = 1; m.hp = 0; run.idle = 0; if (!g.guest) run.left--; tell(g, { k: 'die', id: m.id }); emit(g, { k: 'die', x: m.x, y: m.y, kind: m.kind, id: m.id }); return; }
  if (t.rises && !g.guest && !m.mod && !m.lead && !m.named) WAYS.rise(g, m, t.rises, 26);
  m.dead = 1; m.hp = 0; run.idle = 0; if (!g.guest) run.left--; tell(g, { k: 'die', id: m.id }); g.kills++; run.log.kills++; h.hp = Math.min(s.maxHp, h.hp + ill(h, stats(g).at.ailment) * s.kill);
  if (m.mod && !run.trial) g.champs++; refill(g, REFILL.kill); if (run.rift && !g.puzzle) { if (isBoss) backFlasks(g); } else if (m.mod || m.aura || m.named || isBoss) addFlask(g);
  if (has(m, 'grudge') && !g.guest) mark(g, m, { x: m.x, y: m.y, r: MODS.grudge.r * (m.minion ? .65 : 1), wait: Math.round(MODS.grudge.wait * TPS), dmg: power1(g, m) * MODS.grudge.dmg * has(m, 'grudge'), el: 'fire', src: MODS.grudge.name, loose: 1 });
  const pyre = Pact.bound(g, 'burst'); if (pyre && !g.guest && !isBoss && !has(m, 'grudge')) mark(g, m, { x: m.x, y: m.y, r: MODS.grudge.r * pyre.r, wait: Math.round(MODS.grudge.wait * TPS), dmg: power1(g, m) * MODS.grudge.dmg * pyre.dmg, el: 'fire', src: MODS.grudge.name, loose: 1 });
  if (m.lead && !run.trial) leaderFell(g, m);
  const hand = g.manual ? 1 : 0, by = hand ? LORE.byHand : 1; tallyOf(g).hand += hand; const book = page(g, m.kind); book.kills++; book.hand += hand; if (m.met != null) { const t = Math.max(.1, Math.round((g.tick - m.met) / TPS * 10) / 10); if (!book.fastest || t < book.fastest) book.fastest = t; } if (m.lead || m.named) book.leaders++; else if (m.mod && !m.minion) book.champs++;
  if (m.mods?.length && !m.minion) for (const k of m.mods) { const o = g.marks[k] ||= { kills: 0, hand: 0, falls: 0 }; o.kills++; o.hand += hand; studyMod(g, k, by * (m.lead || m.named ? TRAITS.leader : TRAITS.champion)); }
  if (!run.trial) { Bounty.mark(g, 'kill', m); Village.slain(g, m, isBoss); } study(g, m.kind, (isBoss ? LORE.boss : m.lead || m.named ? LORE.leader : m.mod && !m.minion ? LORE.champion : LORE.kill) * by);
  if (m.named) { greet(g, m, true); g.met[m.named][1]++; shard(g, m, DROPS.shard.leader, 1); }
  if (t.bursts && !m.aura && !g.guest) mark(g, m, { x: m.x, y: m.y, r: t.bursts, wait: 16, dmg: power1(g, m) * 1.3, el: 'fire', name: 'Emberling burst', tell: 'ember-burst', loose: 1 });
  if (m.power === 'split' && !g.guest) for (let i = 0; i < 6; i++) { const o = spawn(g, 'gnaw', m.x + Math.cos(i) * .9, m.y + Math.sin(i) * .9, zoneOf(m), 61); o.wake = true; run.left++; }
  h.sp = Math.min(s.maxSp, h.sp + s.maxSp * s.spkill / 100 + s.spflat); if (g.puzzle) { emit(g, { k: 'die', x: m.x, y: m.y, kind: m.kind, id: m.id }); return; } // no loot and no experience in a puzzle
  if (run.trial) { emit(g, { k: 'die', x: m.x, y: m.y, kind: m.kind, id: m.id }); if (isBoss) { for (const o of run.mons) if (o.hp > 0) { o.hp = 0; o.dead = 1; run.left--; } run.marks = []; } return; } // a trial pays with what it unlocks
  if (!run.rift && rnd(r) < DROPS.flask) { run.items.push({ x: m.x, y: m.y, flask: 1, t: 0 }); emit(g, { k: 'flaskdrop' }); }
  emit(g, { k: 'die', x: m.x, y: m.y, kind: m.kind, id: m.id });
  gain(g, Math.min(Math.round(xpNeed(h.lvl) * F.oneKill), Math.round(F.monXp(m.lvl) * (atTop(g) ? RENOWN.xp(m.lvl) : 1) * t.xp * (m.named ? NAMED_RANK.xp : m.aura ? RANK.leader.xp : m.mod ? RANK.champion.xp : 1) * F.levelGap(m.lvl - h.lvl, h.lvl) * (1 + (s.learn + blessed(g, 'candle')) / 100) * Pact.plenty(g, 'xp') * Chart.plenty(g, 'xp'))));
  if (rnd(r) < DROPS.coin || isBoss) run.log.gold += coin(g, Math.round(int(r, 1, 4) * (PRICES.coin[0] + m.lvl * PRICES.coin[1]) * (isBoss ? 25 : 1) * (1 + s.gold / 100)));
  const D = DROPS, from = isBoss ? 'boss' : m.named ? 'named' : m.aura ? 'leader' : m.mod ? 'champion' : 'normal', { items } = D[from];
  const n = items >= 1 ? items : rnd(r) < items ? 1 : 0;
  for (let i = 0; i < n; i++) {
    const odds = x => rarityFrom(g, from, x, undefined, modFinds(m)), god = Ascend.fate(g, m.lvl, x => odds(x) === 3, m.chosen); let rar = odds(rnd(r)); if (god) rar = god; else if (isBoss && i < D.boss.sure) rar = Math.max(rar, 2);
    const arm = i ? null : outgrown(g, from, m.lvl); if (arm && rar < 3 && !god) { drop(g, m, makePlain(g, m.lvl, Math.max(1, rar), 'weapon', pick(r, arm))); continue; }
    const loves = m.named && rnd(r) < .7 ? pick(r, NAMED.find(n => n.id === m.named).loves) : rareSlot(r, rar);
    const it = Bounty.wish(g, m.lvl, rar, m.named && loves) || makeItem(g, m.lvl, rar, loves); if (it.rar) drop(g, m, it, god); // normal items don't drop any more (Oki, 30 Dec 2026)
  }
  const giver = (m.lead || m.named) && [...LEADERS, ...NAMED].find(n => n.id === (m.lead || m.named)); if (giver?.gives) { const p = giver.odds * modFinds(m) * dropLuck(g, 'unique'), god = Ascend.fate(g, m.lvl, x => x < p, m.chosen, true); if (rnd(r) < p || god) drop(g, m, makeItem(g, m.lvl, 3, null, null, giver.gives), god); }
  { const own = MONSTERS[m.kind]; if (own.gives && !giver) { const p = own.odds * dropLuck(g, 'unique'), god = Ascend.fate(g, m.lvl, x => x < p, m.chosen, true); if (rnd(r) < p || god) drop(g, m, makeItem(g, m.lvl, 3, null, null, own.gives), god); } }
  if (m.nem) Nemesis.slain(g, m); if (m.odd) Odd.slain(g, m);
  if (isBoss) shard(g, m, D.shard.boss, D.shard.bossWorth); if (!run.rift) Ascend.earn(g, m.lvl, m.nem ? 'nemesis' : m.minion ? 'normal' : from);
  const rank = isBoss ? 'boss' : m.aura || m.named ? 'leader' : m.mod && !m.minion ? 'champion' : '';
  for (const kind of ['gem', 'rune']) {
    const w = SOCKETS.weight[kind][rank] || 1, dry = g.stoneLuck[kind] = (g.stoneLuck[kind] || 0) + w, hit = rnd(r) < SOCKETS.drop[kind] * w * (Chart.has(run, 'veins')?.times || 1); if (hit || dry >= SOCKETS.sure[kind]) { g.stoneLuck[kind] = 0; dropStone(g, m, pickStone(kind, m.lvl, rnd(r))); }
  }
  const found = Chart.chartDrop(g, r, isBoss ? 'boss' : m.aura || m.named ? 'leader' : m.mod && !m.minion ? 'champion' : ''); if (found) { run.items.push({ x: m.x, y: m.y, chart: found, t: 0 }); emit(g, { k: 'chartdrop', x: m.x, y: m.y }); }
  // The opening always brings a first rare find.
  if (g.kills === D.firstRareAt) drop(g, m, makeItem(g, Math.max(2, m.lvl), 2, 'weapon'));
  if (isBoss) { for (const o of run.mons) if (o.hp > 0) { o.hp = 0; o.dead = 1; if (!g.guest) run.left--; } if (run.rift) { run.marks = []; return; } if (!g.bossKills) { quest(g, QUEST.boss, m.name); g.freePair = (g.freePair || 0) + 1; emit(g, { k: 'holes', n: SOCKETS.gift }); } else if (ZONES[run.z].act && !g.bosses?.[m.kind]) quest(g, QUEST.boss, m.name); if (ZONES[run.z].act) (g.bosses ||= {})[m.kind] = (g.bosses[m.kind] || 0) + 1; g.bossKills++; g.cleared = true; run.marks = []; Climb.bossFell(g); const was = perilOpen(g), opens = openPerils(g, opensNext(run.z, g.peril), m.lvl); run.beaten = { clean: !run.log.taken, lvl: m.lvl, was }; emit(g, { k: 'victory', manual: g.manual, opens }); }
}
// The bases of the hero's own kind of weapon, when the one it carries has fallen too far behind this leader. null: nothing to make up for.
function outgrown(g, from, lvl) {
  const it = g.hero.gear.weapon; if (!['leader', 'named'].includes(from) || !it || lvl - it.il < DROPS.behind || g.bag.some(i => i.slot === 'weapon' && armOf(i) === armOf(it) && lvl - i.il < DROPS.behind)) return null;
  return BASES.weapon.map((b, i) => i).filter(i => BASES.weapon[i][5] === armOf(it) && BASES.weapon[i][1] <= Math.min(lvl, g.hero.lvl)).sort((x, y) => BASES.weapon[x][1] - BASES.weapon[y][1]).slice(-2);
}
// Shards pay for taking points back. Bad luck cannot last: the count makes sure one falls in the end.
function shard(g, m, chance, worth) { g.shardLuck += worth; if (rnd(g.rng.loot) < chance || g.shardLuck >= DROPS.shard.sure) { g.shardLuck = 0; g.shards++; see(g, 'goods', 'shard'); emit(g, { k: 'shard', x: m.x, y: m.y }); } }
function leaderFell(g, m) {
  if (!Object.keys(g.leaders).length) { g.freeReset = 1; emit(g, { k: 'free', name: m.name }); }
  if (!g.leaders[m.lead]) quest(g, QUEST.leader, m.name);
  g.leaders[m.lead] = (g.leaders[m.lead] || 0) + 1; shard(g, m, DROPS.shard.leader, 1);
}
// Skill points for a deed, once each.
function quest(g, n, name) { g.hero.skillPts += n; emit(g, { k: 'quest', n, name }); }
const coin = (g, n) => { n = Math.round(n * Pact.plenty(g, 'gold') * Chart.plenty(g, 'gold')); g.gold += n; return n; };
function dropStone(g, m, id) { g.run.items.push({ x: m.x, y: m.y, stone: id, t: 0 }); emit(g, { k: 'stonedrop', id, x: m.x, y: m.y }); }
const wantsStone = (g, i) => { const s = stoneOf(i.stone); return s.level >= (g.stoneMin?.[s.kind] ?? 1); };
function takeStone(g, i) { const id = i.stone; i.got = 1; if (!wantsStone(g, i)) return; g.stones[id] = (g.stones[id] || 0) + 1; see(g, 'stone', id); emit(g, { k: 'stone', id, n: 1 }); }
function drop(g, m, it, god) { Ascend.blessDrop(g, it, god); g.found = Math.max(g.found || 0, it.il); g.run.items.push({ x: m.x, y: m.y, it, t: 0 }); emit(g, { k: 'drop', x: m.x, y: m.y, rar: it.rar, ...(it.asc ? { god: it.asc.god, tier: it.asc.tier } : {}) }); }
function gain(g, n) {
  const h = g.hero; h.xp += Hard.bonus(g, n);
  while (h.xp >= xpNeed(h.lvl) && h.lvl < HERO.maxLevel) { h.xp -= xpNeed(h.lvl); h.lvl++; h.attrPts += HERO.perLevel.attr; h.skillPts += HERO.perLevel.skill; g.d = null; const s = stats(g); h.hp = s.maxHp; h.sp = s.maxSp; emit(g, { k: 'level', lvl: h.lvl }); }
  climb(g);
}

// The next update's rules get what they need from here.
// Rn and Wn are only numbers, for the hero's own numbers. R and W fight.
const Rn = rangedNumbers({ stats }), Wn = turnNumbers({ stats, lasts });
const Kn = Kit.gearNumbers({ stats, near }), K = Kit.classGear({ near, dist, stats, strike, zap, emit, values: valuesOf, skillLevel, lasts, hushed, num: Kn, ready, reach, skillDamage, newest: (...a) => R.newest(...a) });
const R = ranged({ hushed, kit: () => CLASSGEAR ? K : null, snare: (g, v) => TURNS ? W.snare(g, v) : v, rnd, dist, near, stats, strike, zap, afflict, put, solid, sees, clear, emit, face, spotFor, passed, move, flown, thrown, lasting: (g, id) => skillLevel(g, id) ? valuesOf(g.hero, id, skillLevel(g, id)) : null });
const W = turns({ rnd, dist, near, stats, strike, zap, solid, sees, clear, emit, face, spotFor, move, skillLevel, values: valuesOf, lasts, immune, reach, bossy });
// ---------- one step ----------
export function step(g) {
  if (g.hard?.over || Puzzle.still(g)) return; if (g.trial && (g.mates || g.guest)) { if (g.guest) g.trial = null; else Trial.leaveTrial(g); } // a trial is for one hero
  g.tick++; for (const p of g.mates || []) p.tick = g.tick;
  if (!g.run) { if (g.guest) return; g.alone = !!g.mates && noRoom(0, g.mates.length + 1); startRun(g); for (const p of g.mates || []) lend(g, p); }
  if (g.auto && g.tick % 20 === 0) autoPoints(g);
  const run = g.run; let here = false; if (run.eye < 0 || g.tick % 4 === 0) look(g);
  if (g.town) { townStep(g); if (g.town && --g.town.left <= 0) leaveTown(g); } else here = turn(g);
  if (g.run !== run) return; // the zone is over, or the hero left it
  if (!g.guest && (here || g.mates?.some(present))) { world(g); if (run.odd) Odd.host(g); }
  if (here && run.odd) Odd.step(g);
  if (here && g.nemesis?.now) Nemesis.stalk(g);
  if (here) { aftermath(g, run); Village.burn(g); }
  spans(g); if (g.puzzle) { (daily(g) ? Daily : Puzzle).judge(g); return; }
  // With others along, a cleared zone stays open for a few seconds to pick things up. Then everybody moves on, also from town.
  if (g.mates && g.run === run && run.left <= 0) { if (run.done < (COOP.wait - 1) * TPS || (run.held = (run.held || 0) + 1) > COOP.loot * TPS || !(collecting(g) || g.with?.some(w => w.hero?.loot))) run.done++; if ((run.going = Math.max(0, Math.ceil(COOP.wait - run.done / TPS))) <= 0) { tell(g, { k: 'finish' }); g.town = null; finish(g); } }
}
// Remembers the floor the hero and its companions have seen, for the map.
function look(g) {
  const run = g.run, R = WALK.sight; for (const h of [g.town ? null : g.hero, ...(g.with || []).map(w => w.town ? null : w.hero)]) {
    if (!h) continue; const X = h.x | 0, Y = h.y | 0, c = Y * SIZE + X; if (run.eye === c || !run.grid[c]) continue; if (h === g.hero) run.eye = c;
    for (let y = Math.max(0, Y - R); y <= Math.min(SIZE - 1, Y + R); y++) for (let x = Math.max(0, X - R); x <= Math.min(SIZE - 1, X + R); x++) if (run.grid[y * SIZE + x] && !run.seen[y * SIZE + x] && (x - X) ** 2 + (y - Y) ** 2 <= R * R && sees(run, h, { x: x + .5, y: y + .5 })) run.seen[y * SIZE + x] = 1;
  }
}
// Walking into a gateway tries it once; choosing the gate again while standing there tries it once more. Alone it leads straight on; in a room only the host can take everybody along.
function gates(g) {
  const run = g.run, h = g.hero, at = run.gates.find(o => dist(h, o) < WALK.gate); if (!at) { if (run.atGate && !run.gates.some(o => dist(h, o) < WALK.off)) run.atGate = false; return false; }
  if (run.atGate) return false; run.atGate = true; if (typeof g.input.target === 'string') g.input.target = 0;
  if (!gateOpen(g, at)) { emit(g, { k: 'shut', to: at.to, why: at.deep || at.to > g.unlocked || !canReach(g, at.to) && reached(g, at.to) ? 'clear' : waits(g, at.to) ? 'rest' : 'far' }); return false; }
  if (at.to < 0) { if (run.mons.some(m => m.wake && m.hp > 0 && dist(m, h) < 12)) { emit(g, { k: 'shut', to: -1, why: 'fight' }); return false; } leaveForTown(g); return true; }
  if (g.guest) { g.pick = at.to; emit(g, { k: 'shut', to: at.to, why: 'host' }); return false; }
  if (g.mates) { g.pick = at.to; emit(g, { k: 'shut', to: at.to, why: 'party' }); return false; }
  return travel(g, at.to);
}
// The hero, whoever controls it, and the mercenary.
function turn(g) {
  boons(g);
  const h = g.hero, run = g.run, s = stats(g);
  if (g.hard && !h.dead) Hard.watch(g); h.px = h.x; h.py = h.y; h.rest = 0; if (h.safe > 0) h.safe = h.act ? 0 : h.safe - 1; if (h.moving) h.moving--; if (h.chill > 0) h.chill--; if (h.net > 0) h.net--;
  if (h.dead) { h.hp = 0; if (--h.dead <= 0) { h.dead = 0; afterFall(g); } if (g.run === run && h.dead) { if (mateStands(g)) fightOn(g); else rest(g); } return false; }
  const calm = !run.mons.some(m => m.wake && m.hp > 0); h.hp = Math.min(s.maxHp, h.hp + ill(h, stats(g).at.ailment) * s.hpRegen * (calm ? 1 + s.maxHp * .05 : 1) / TPS); h.sp = Math.min(s.maxSp, h.sp + s.spRegen * (calm ? 3 : 1) * (lit(g, 'lamp') ? 1 + LIGHTS.lamp / 100 : 1) / TPS); if (h.buff > 0) h.buff--; if (h.keen > 0) h.keen--;
  if (lit(g, 'hearth')) h.hp = Math.min(s.maxHp, h.hp + ill(h, stats(g).at.ailment) * s.maxHp * LIGHTS.hearth / 100 / TPS);
  if (h.roll > 0) h.burn = 0; wane(g, h, (n, el) => hurt(g, n, el, el === 'fire' ? 'Burning' : 'Poison', false, true)); if (h.dead) return false;
  if (h.heal > 0) { h.heal--; h.hp = Math.min(s.maxHp, h.hp + s.maxHp * s.flask / 100 / (1.5 * TPS)); }
  else if (h.hp < s.maxHp * g.flaskAt / 100) drink(g, 'life');
  if (h.flow > 0) { h.flow--; h.sp = Math.min(s.maxSp, h.sp + s.maxSp * HERO.vial / 100 / (1.5 * TPS)); }
  else if (!calm && h.sp < s.maxSp * g.vialAt / 100) drink(g, 'spirit');
  if (!GEAR.townOnly && Object.keys(g.wait).length) changeGear(g);
  if (g.input.drink) { drink(g, g.input.drink); g.input.drink = null; } refill(g, 1 / TPS);
  reflow(g);
  if (h.roll > 0) { h.roll--; move(run, h, h.fx * h.rollV, h.fy * h.rollV, .3); }
  if (g.manual) run.log.hand++;
  if (g.manual) manualHero(g); else if (run.over && run.out) { h.act = null; walkTo(g, run.out, .2); } else if (!dodging(g)) { if (h.act) taughtRules.hurry(g, () => foes(g)); else autoHero(g); }
  if (g.run !== run) return false; // it moved on to the next zone
  // Somebody woke up during a trip that should wait for a quiet moment: fight first and try again later.
  if (!g.manual && h.errand && h.act?.id === 'portal' && !(g.rules[h.rule] && applies(g, g.rules[h.rule], null, near(g, 3).filter(m => m.wake).length))) { h.act = null; h.errand = false; }
  if (h.act && h.roll <= 0) actStep(g);
  if (g.manual && gates(g)) return false;
  visitStep(g);
  allyStep(g);
  const water = current(run); if (water) { const v = water.v / TPS; if (!h.dead && h.roll <= 0) move(run, h, water.x * v, water.y * v, .3); if (run.ally && !run.ally.dead) move(run, run.ally, water.x * v, water.y * v, .3); }
  // A fight that neither side can win ends here, so a hero left alone never stands still for good.
  if (g.manual) run.idle = 0; else if ((++run.idle > STUCK[ZONES[run.z].boss ? 1 : 0] * TPS || ++run.busy > STUCK[2] * TPS) && !daily(g) && !g.mates && !g.guest && !Nemesis.bored(g)) { const foe = run.mons.find(m => m.wake && m.hp > 0); record(g, true); emit(g, { k: 'stuck', zone: g.zone, name: foe?.name || (foe && MONSTERS[foe.kind].name) }); leaveLoot(g); const had = run.pact; g.run = null; g.losses = 2; fallBack(g, had); return false; }
  return true;
}
// A fallen hero waits while a teammate fights on: its mercenary guards the spot, and warnings, arrows and spells run their course.
function fightOn(g) { allyStep(g); hazards(g); weather(g); g.hero.hp = 0; }
// Nobody is left standing, so everything holds still. Without this the picture would keep replaying the last step.
function rest(g) {
  const { ally, mons, shots } = g.run; for (const o of [...mons, ...shots, ...(ally ? [ally] : [])]) { o.px = o.x; o.py = o.y; }
  if (ally) { ally.act = null; ally.moving = 0; }
}
// Sleeping packs walk around together. Each member keeps its place in the pack.
function roam(g) {
  const run = g.run, plans = run.roam ||= {};
  for (const m of run.mons) {
    if (m.hp <= 0 || m.wake || m.back || m.stun > 0 || bossy(m)) continue;
    const p = plans[m.grp] ||= { x: 0, y: 0, at: g.tick + rnd(g.rng.fight) * ROAM.rest[1] * TPS };
    if (g.tick >= p.at) { // the first of the pack picks the next spot, somewhere it can see from its own
      p.at = g.tick + (ROAM.rest[0] + rnd(g.rng.fight) * (ROAM.rest[1] - ROAM.rest[0]) + ROAM.far / (m.spd * ROAM.speed)) * TPS;
      const a = rnd(g.rng.fight) * 6.28, d = Math.sqrt(rnd(g.rng.fight)) * ROAM.far, x = Math.cos(a) * d, y = Math.sin(a) * d, to = { x: m.home.x + x, y: m.home.y + y };
      if (open(run, to.x, to.y, .3) && clear(run, m.home, to) && Math.hypot(to.x - run.rooms[0].x, to.y - run.rooms[0].y) > ROAM.door) { p.x = x; p.y = y; }
    }
    const dx = m.home.x + p.x - m.x, dy = m.home.y + p.y - m.y, l = Math.hypot(dx, dy); if (l < .2) continue;
    const v = Math.min(l, m.spd * ROAM.speed / TPS * legs(m)), x = m.x, y = m.y; move(run, m, dx / l * v, dy / l * v, .28);
    if (Math.hypot(m.x - x, m.y - y) > v * .3) { m.fx = dx / l; m.fy = dy / l; m.moving = 3; }
  }
}
// The monsters. The host runs them for both players: each one goes for whoever is closer or hurts it more.
function world(g) {
  const run = g.run, all = party(g).filter(present); if (!all.length) return;
  for (const m of run.mons) if (m.hp > 0) monster(all.length > 1 ? quarry(g, m) : all[0], m);
  roam(g); const water = current(run); if (water) for (const m of run.mons) if (m.hp > 0 && !bossy(m)) move(run, m, water.x * water.v / TPS, water.y * water.v / TPS, .28);
  // Keep awake monsters from standing inside each other.
  if (g.tick % 2 === 0) { const w = run.mons.filter(m => m.hp > 0 && m.wake && all.some(p => dist(m, p.hero) < 9)); for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) { const a = w[i], b = w[j], dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy, need = a.r + b.r; if (q < need * need) { const d = Math.sqrt(q) || .01, k = (need - d) * .25 / d; move(run, a, -dx * k, -dy * k, .28); move(run, b, dx * k, dy * k, .28); } } }
}
function quarry(g, m) {
  const all = party(g);
  if ((g.tick + m.id) % 8 === 0 || !all[m.who] || !present(all[m.who])) { let most = -1; const was = m.who; m.threat ||= []; all.forEach((p, i) => { m.threat[i] = (m.threat[i] || 0) * .92; if (!present(p)) return; const pull = (3 / (1 + dist(m, p.hero)) + m.threat[i]) * (was === i ? 1.25 : 1); if (pull > most) { most = pull; m.who = i; } }); }
  return all[m.who];
}
// ---------- what to do in a zone ----------
// g.goals[zone] = { way: 'full' | 'advance', elites, shrines }. Missing means a full clear. Goals steer an automatic hero that plays alone.
export function setGoal(g, z, goal) { const o = goal && { way: goal.way === 'advance' ? 'advance' : 'full', ...(goal.elites ? { elites: true } : {}), ...(goal.shrines ? { shrines: true } : {}) }; if (!ZONES[z]) return false; if (!o || (o.way === 'full' && !o.elites && !o.shrines)) delete g.goals[z]; else g.goals[z] = o; if (g.run) g.run.exit = undefined; return true; }
const isElite = m => !!(m.mod || m.aura || m.named), spotted = (run, m) => m.wake || !!run.seen[(m.y | 0) * SIZE + (m.x | 0)];
// Whether the hero knows of champions, leaders or uniques in a zone: one met there before, or one it can see now.
export const eliteKnown = (g, z) => !!g.elites[z] || (g.run?.z === z && g.run.mons.some(m => m.hp > 0 && isElite(m) && spotted(g.run, m)));
// The gate this visit should leave by when the zone needn't be cleared, or null when the way on is still shut.
function wayOn(g) {
  const run = g.run; if (run.exit !== undefined) return run.exit; const goal = g.goals[run.z]; run.exit = null;
  if (goal?.way !== 'advance' || run.rift || run.chart || run.trial || ZONES[run.z].boss || g.guest || g.mates) return null;
  const n = Road.ahead(g); nextZone(n); if (n.zone === g.zone || n.zone > g.unlocked) return null;
  const open = run.gates.filter(o => o.to >= 0 && gateOpen(g, o)); return run.exit = open.find(o => o.to === n.zone) || open.find(o => o.to > run.z) || open[0] || null;
}
// Where an automatic hero goes when nobody is near and it isn't clearing the zone: known elites and shrines first, then the floor it
// hasn't seen until it has found one of each it looks for, then the way out. True once it has something to do.
function pursue(g) {
  const run = g.run, h = g.hero, exit = wayOn(g); if (!exit) return false; const goal = g.goals[run.z];
  if (goal.elites) { const m = run.mons.filter(m => m.hp > 0 && isElite(m) && spotted(run, m) && steps(run, m) < 9999).sort((a, b) => steps(run, a) - steps(run, b))[0]; if (m) return walkTo(g, m, sees(run, h, m) ? 1.2 + m.r : .1); }
  if (goal.shrines) { const t = run.things.filter(t => !t.used && t.k === 'shrine' && explored(run, t) && steps(run, t) < 9999).sort((a, b) => steps(run, a) - steps(run, b))[0]; if (t) return walkTo(g, t, .5); }
  // Rooms the hero has walked into or seen the middle of are done.
  const look = (goal.elites && !run.mons.some(m => m.hp <= 0 && isElite(m))) || (goal.shrines && !run.things.some(t => t.used && t.k === 'shrine'));
  if (look) { const o = run.rooms.map(o => ({ x: o.x + .5, y: o.y + .5 })).filter(o => !explored(run, o) && steps(run, o) < 9999).sort((a, b) => steps(run, a) - steps(run, b))[0]; if (o) return walkTo(g, o, .4); }
  if (dist(h, exit) < WALK.gate + .3) { passZone(g); return true; }
  return walkTo(g, exit, .3);
}
// Leaves a zone that isn't cleared. It counts as a visit, opens nothing new and is no defeat.
function passZone(g) { keepLost(g); g.runs++; g.losses = 0; g.run.log.passed = true; const r = record(g, false); emit(g, { k: 'cleared', zone: g.zone, r }); leaveLoot(g); g.run = null; Road.note(g, true); nextZone(g); }

// Attacks in flight, spells on the ground, loot, and the end of the zone.
function aftermath(g, run) {
  const h = g.hero;
  hazards(g);
  if (g.run === run && !h.dead) weather(g);
  if (g.run !== run || h.dead) return;
  // Things on the ground are picked up by walking close, once they have landed. A flask nobody has room for stays.
  for (const i of run.items) if (++i.t > 10 && dist(i, h) < PICK.reach) { if (i.chart) { i.got = 1; Chart.takeChart(g, i.chart); } else if (i.stone) { if (wantsStone(g, i)) takeStone(g, i); } else if (!i.flask) { if (roomFor(g, i)) { if (take(g, i.it)) i.got = 1; else i.stays = 1; } } else if (addFlask(g)) i.got = 1; }
  if (run.items.some(i => i.got)) run.items = run.items.filter(i => !i.got);
  if (daily(g)) return; // its floors end in daily.js
  if (!g.guest && !g.mates && run.left <= 0 && ++run.done > 20 && (!collecting(g) || run.done > PICK.wait * TPS)) {
    if (!run.over) settleZone(g); if (g.manual) return;
    if (run.out === undefined) { const n = { ...g, run: null }; nextZone(n); run.out = run.gates.find(o => o.to === n.zone && gateOpen(g, o)) || null; run.done = 21; }
    if (!run.out || run.done > WALK.leave * TPS || dist(h, run.out) < WALK.gate + .3) finish(g);
  }
}

// ---------- playing together ----------
// Each browser plays its own hero, with its own loot and save. The host also runs the monsters and holds a stand-in for each guest.
// The next zone starts afresh whenever somebody joins or leaves, so monsters always fit the number of players.
export function openParty(g) { leaveLoot(g); g.mates = []; g.run = null; g.town = null; }
export function addGhost(g) { const p = { ghost: true, host: g, out: [], tick: g.tick, manual: true, rng: g.rng, hero: { x: 0, y: 0, px: 0, py: 0, hp: 1, dead: 0, chill: 0, roll: 0, fx: 1, fy: 0 }, town: null, run: null }; leaveLoot(g); g.mates.push(p); g.run = null; g.town = null; return p; }
export function dropGhost(g, p) { if (!g.mates) return; leaveLoot(g); g.mates = g.mates.filter(o => o !== p); g.run = null; g.town = null; }
// The zone after this one, and going there without waiting for the countdown.
export function upNext(g) { const n = Road.ahead(g); nextZone(n); return n.zone; }
export function hurry(g) { if (g.mates && g.run?.left <= 0) { g.run.done = COOP.wait * TPS; g.run.held = 1e9; } }
export function closeParty(g) { leaveLoot(g); delete g.mates; delete g.alone; g.run = null; g.town = null; }
// Mercenaries only fill empty places: both players of two bring one, only the host of three, nobody of four.
const noRoom = (slot, players) => slot >= COOP.most - players;
// A stand-in walks the same zone, with its own sense of the way to that guest.
function lend(g, p) { const r = g.run, n = g.mates.length + 1; p.run = { grid: r.grid, rooms: r.rooms, mons: r.mons, z: r.z, flow: new Int16Array(N), queue: new Int32Array(N), at: -1, ally: null, marks: [], shots: [], get left() { return r.left; }, set left(n) { r.left = n; } }; Object.assign(p.hero, { x: r.rooms[0].x + .5, y: r.rooms[0].y + .5, dead: 0, chill: 0 }); p.town = null; reflow(p); p.out.push({ k: 'zone', ...zoneCard(g), alone: noRoom(g.mates.indexOf(p) + 1, n) }); }
const STILL = ['id', 'kind', 'lvl', 'max', 'r', 'spd', 'dmg', 'grp', 'mod', 'mods', 'minion', 'rank', 'title', 'aura', 'lead', 'named', 'power', 'name', 'raised', 'odd', 'chosen', 'cls', 'look', 'sunk'];
export const zoneCard = g => ({ z: g.run.z, seed: g.run.seed, peril: g.peril, ...(g.run.rift ? { rift: { ...g.run.rift, to: g.run.gates[0]?.to } } : {}), ...(g.rift?.last ? { was: { seed: g.rift.last.seed, safe: g.rift.last.safe } } : {}), ...(g.run.pact ? { pact: g.run.pact } : {}), ...(g.run.chart ? { chart: g.run.chart } : {}), ...(g.run.odd ? { odd: { ...g.run.odd, seen: undefined, asked: undefined, used: ['merchant', 'grave'].includes(g.run.odd.k) && !g.run.odd.id ? undefined : g.run.odd.used, over: g.run.odd.over === 'bless' ? undefined : g.run.odd.over } } : {}), things: g.run.things, mons: g.run.mons.map(m => Object.fromEntries([...STILL.map(k => [k, m[k]]), ['x', m.x], ['y', m.y], ['hp', m.hp]])) });
export const newcomer = m => Object.fromEntries([...STILL.map(k => [k, m[k]]), ['x', m.x], ['y', m.y], ['hp', m.hp]]);
const alive = o => ({ px: o.x, py: o.y, home: { x: o.x, y: o.y }, wake: false, act: null, stun: 0, slow: 0, weak: 0, cd: 0, fx: 0, fy: 1, phase: 0, slips: 0, lost: 0, back: null, ...o });
// What the host says about where its guest is.
export function moveGhost(m, o) { if (!m?.run) return; const h = m.hero; h.px = h.x; h.py = h.y; Object.assign(h, o.hero); m.town = o.town ? {} : null; m.run.ally = o.ally ? { ...(m.run.ally || {}), ...o.ally } : null; reflow(m); }
// What a guest's blows did to a monster, applied by the host.
// Only that player's game knows how hard its hero hits, so the host can't tell a true blow from a made-up one. It takes known numbers only, within
// bounds no honest blow reaches: no blow counts for more than the life that is left, `beat` is in lives, and the rest in seconds, percent, counts and steps. Nothing a hero does stuns a boss.
const GHOST = { secs: 120, stun: 15, weak: 90, doses: 20, beat: 100, push: 3, pushed: 20 }, sane = (v, most) => typeof v === 'number' && v > 0 && v < Infinity ? Math.min(v, most) : 0;
export function ghostHit(g, p, id, o) {
  const m = g.run?.mons.find(m => m.id === id); if (!m || m.hp <= 0 || !o || typeof o !== 'object') return;
  const d = { hp: sane(o.hp, m.hp), weakBy: sane(o.weakBy, GHOST.weak), stun: bossy(m) ? 0 : sane(o.stun, GHOST.stun * TPS), doses: sane(o.doses, GHOST.doses), cuts: sane(o.cuts, STATES.bleed.most) }; for (const k of ['slow', 'weak', 'wet', 'tag', 'taunt', 'chill', 'burn', 'venom', 'lame', 'bleedT']) d[k] = sane(o[k], GHOST.secs * TPS); for (const k of ['burnN', 'dose', 'bleed']) d[k] = sane(o[k], GHOST.beat * m.max);
  const u = o.push, side = v => Math.max(-GHOST.push, Math.min(GHOST.push, v)); if (u && Number.isFinite(u.x) && Number.isFinite(u.y) && sane(u.t, 1)) d.push = { x: side(u.x), y: side(u.y), t: sane(u.t, GHOST.pushed) };
  d.horns = sane(o.horns, m.horns || 0); for (const k of ['store', 'hornStore']) d[k] = sane(o[k], m.max); if (d.horns && m.horns > 0) m.horns -= d.horns; for (const k of ['store', 'hornStore']) if (d[k]) { if (stopped(m)) m[k] = (m[k] || 0) + d[k]; else if (k === 'store') d.hp = (d.hp || 0) + d[k]; }
  if (d.hp) { scare(m, g.mates.indexOf(p) + 1, d.hp); m.hitAt = g.tick; wakePack(g, m); m.hp -= d.hp; }
  if (d.wet) m.burn = 0; if (d.chill) m.burn = 0; if (d.burn) m.chill = 0; for (const k of ['slow', 'stun', 'weak', 'wet', 'tag', 'taunt', 'chill', 'burn', 'burnN', 'venom', 'doses', 'dose', 'lame']) if (d[k]) { m[k] = Math.max(m[k] || 0, d[k]); if (k === 'stun' && !bossy(m)) m.act = null; } if (d.bleedT) Object.assign(m, { bleed: d.bleed, bleedT: d.bleedT, cuts: d.cuts }); if (d.weakBy) m.weakBy = d.weakBy; if (d.push && !bossy(m)) m.push = d.push;
  if (m.hp <= 0) die(g, m);
}
// The guest builds the same zone from the host's card and walks in.
export function enterZone(g, o) {
  Rift.along(g, o.rift?.seed, o.was);   leaveLoot(g); changeGear(g); g.alone = o.alone; const z = ZONES[o.z]; let grid = new Uint8Array(N), rooms = [], made = null;
  made = z.boss ? arena(o.z) : layout(o.z, o.seed); grid = made.grid; rooms = made.rooms;
  g.zone = o.z; g.peril = o.peril; g.town = null; g.run = { z: o.z, seed: o.seed, ...(o.rift ? { rift: o.rift } : {}), ...(o.pact ? { pact: o.pact } : {}), ...(o.chart ? { chart: o.chart } : {}), road: made.road || null, gates: o.chart ? Chart.wayBack(made.gates, o.chart.to) : o.rift ? Rift.riftGates(made.gates, o.rift, o.rift.to) : made.gates, way: made.way, ...(o.odd ? { odd: o.odd } : {}), things: o.things, grid, rooms, mons: o.mons.map(alive), ...freshRun(g) }; arrive(g); emit(g, { k: 'zone' });
}
export const addMonster = (g, o) => { if (g.run && !g.run.mons.some(m => m.id === o.id)) g.run.mons.push(alive(o)); };
// Messages from the host that act on the guest's own hero.
export function hear(g, e) {
  const run = g.run; if (e.k === 'finish') { if (run) { const keep = [g.policy, g.route]; g.town = null; finish(g); [g.policy, g.route] = keep; g.run = null; } return; } if (e.k === 'zone') return enterZone(g, e); if (!run) return;
  if (e.k === 'die') { const m = run.mons.find(m => m.id === e.id); if (m && !m.dead) die(g, m); return; } if (e.k === 'spawn') return addMonster(g, e.m); if (e.k === 'odd') return Odd.heard(g, e); if (g.town) return; if (e.k === 'mark') return void run.marks.push(e.m); if (e.k === 'shot') return void run.shots.push(e.s); if (g.hero.dead) return;
  if (e.k === 'blow') { const m = run.mons.find(m => m.id === e.id); if (m && !m.dead) { m.on = e.on; monHit(g, m, e.mult); } } else if (e.k === 'hurt') hurt(g, e.n, e.el, e.src, e.marked, false, 1, 1, 1, e.foe, e.way); else if (e.k === 'hurtAlly') hurtAlly(g, e.n, e.el, null, e.marked); else if (e.k === 'chill' && !clean(g)) g.hero.chill = Math.max(g.hero.chill, e.n);
}
// Zones set aside for going badly are passed over.
export const nextOnRoute = g => { let l = g.route.filter(z => isOpen(g, z)); const t = l.filter(z => !waits(g, z)); if (t.length) l = t; return l.find(z => z > g.zone) ?? l[0]; };
// One line for every attack the hero now dodges more often, in percent: { k, name, from, to, by }. The gains of both ways of playing add up to the whole.
const learned = log => (log.taught || []).map(t => ({ k: 'dodge', name: t.src, from: Math.round(t.from * 1000) / 10, to: Math.round((t.from + t.gain) * 1000) / 10, by: t.by })).filter(t => t.to > t.from).sort((a, b) => (b.to - b.from) - (a.to - a.from));
// Perils have no end, so a zone keeps the reports of its highest perils and of those visited last. Without that the save grows until the browser refuses it.
function recent(l) { const last = [...new Set(l.map(r => r.peril).reverse())], n = WATCH.perils; if (last.length <= n) return l; const keep = new Set([...last.slice(0, n), ...[...last].sort((a, b) => b - a).slice(0, n)]); return l.filter(r => keep.has(r.peril)); }
// Keeps the last five visits to each zone, lost ones included.
function record(g, lost) {
  const { log, z, start } = g.run, secs = (g.tick - start) / TPS, r = { ...log, z, lost, secs: Math.round(secs), dealt: Math.round(log.dealt), taken: Math.round(log.taken), hand: log.hand > (g.tick - start) / 2, peril: g.peril, n: ++g.watch.n, lvl: [log.lvl0 ?? g.hero.lvl, g.hero.lvl], perfect: log.perfect || 0, learned: learned(log), harm: closeTally(g, secs) }; delete r.taught; delete r.lvl0; if (g.run.pact) Object.assign(r, { pact: g.run.pact.ids, more: g.run.pact.more });
  if (!g.run.trial) Prog.ran(g, r);
  if (g.run.trial) { r.trial = g.run.trial.id; g.lastRun = r; return r; }
  if (g.run.rift) { r.rift = g.run.rift.d; g.lastRun = r; return r; } // a floor says nothing about the zone it looks like
  if (lost && g.report?.nem && g.report.tick === g.tick) { r.nem = true; g.lastRun = r; return r; }
  if (g.run.chart) { r.chart = 1; g.lastRun = r; return r; } // nor does a map
  const l = [...(g.records[z] || []), r], same = l.filter(o => o.peril === r.peril); // the last five at each peril
  g.records[z] = recent(same.length > WATCH.keep ? l.filter(o => o !== same[0]) : l); g.lastRun = r; for (const e of judgeZone(g, z)) emit(g, e); return r;
}
// What a zone has been worth lately, counting time spent on lost visits.
export function zoneWorth(g, z) { const l = g.records[z]?.slice(-WATCH.keep); if (!l) return null; const sum = k => l.reduce((n, r) => n + (r[k] || 0), 0); return { visits: l.length, lost: l.filter(r => r.lost).length, secs: Math.round(sum('secs') / l.length), goldHour: Math.round((sum('gold') + sum('worth') - sum('cost')) / Math.max(1, sum('secs')) * 3600) }; }
const present = g => !!g.run && !g.town && !g.hero.dead;
const mateStands = g => g.guest ? !!g.with?.some(w => w.hero && !w.dead && !w.town) : !!g.mates?.some(present);
function finish(g) {
  if (!g.run?.over) settleZone(g); leaveLoot(g); Hard.visited(g); const below = Rift.inRift(g); if (below && Hard.turnBack(g)) { Rift.leaveRift(g); return; } if (below && Rift.runOver(g)) { Rift.endDescent(g, 'done'); return; }
  g.run = null; const from = g.zone; nextZone(g); if (g.hard && !below) g.zone = Hard.safer(g, from, g.zone);
}
// A cleared zone is written down and opens the way on. By hand the hero may stay and pick a gate; an automatic one walks to its next zone.
function settleZone(g) {
  // Finds nobody bought in time are gone. What the owner has not taken by now is open to teammates.
  keepLost(g);
  g.runs++; g.losses = 0; const last0 = record(g, false); g.run.over = true; if (g.run.trial) { Trial.trialDone(g, last0); return; } if (g.run.rift) { Rift.floorDone(g, last0); Bounty.mark(g, 'floors'); Village.gather(g, true); return; } Bounty.mark(g, 'clear', g.zone); Village.gather(g); if (g.run.chart) { spoils(g); emit(g, { k: 'cleared', zone: g.zone, chart: 1, r: last0 }); return; } if (Pact.PACT.on) Pact.pactDone(g, here(g)); Climb.zoneCleared(g); const by = climbed(g, last0); emit(g, { k: 'cleared', zone: g.zone, r: last0 });
  if (g.zone === g.unlocked && g.zone < ZONES.length - 1) { g.unlocked++; emit(g, { k: 'open', zone: g.unlocked }); }
  Road.note(g, true, by);
}
// The scores are known once the visit is over: a great win over a boss opens more perils than the one it opened when the boss fell. Gives the perils this win is worth.
function climbed(g, r) {
  const b = g.run.beaten; if (!b || g.guest) return 0; const why = Climb.freeActs(g.peril) ? winKind(r, stats(g).maxHp, b.clean) : 'boss', by = worth(g.run.z, g.peril, why); if (!by) return 0; openPerils(g, g.peril + by, b.lvl);
  r.climb = { why, by, to: perilOpen(g) > b.was ? perilOpen(g) : 0 }; emit(g, { k: 'perils', ...r.climb }); return by;
}
// What waits at the end of a map. In a group everybody moves on soon, so it goes straight to the bag while there is room.
function spoils(g) {
  const r = g.rng.loot, lvl = here(g); for (let i = Chart.cache(g.run); i > 0; i--) { const god = Ascend.fate(g, lvl, x => rarityFrom(g, 'champion', x) === 3), plain = Math.max(1, rarityFrom(g, 'champion', rnd(r))), rar = god || plain, it = Ascend.blessDrop(g, makeItem(g, lvl, rar, rareSlot(r, rar)), god); if (!((g.guest || g.mates) && take(g, it))) drop(g, { x: g.hero.x + rnd(r) - .5, y: g.hero.y + rnd(r) - .5 }, it, null); }
}
// The zone is behind the hero. A copy that only asks where to go lets go of it as well, so it never touches what still lies there.
function nextZone(g) { g.run = null; if (!Chart.home(g)) onward(g); Chart.auto(g); if (!Rift.inRift(g) && !Trial.inTrial(g)) g.zone = wayTo(g, g.zone); }
function onward(g) {
  const last = ZONES.length - 1; if (Trial.inTrial(g)) { g.zone = g.trial.back; g.trial = null; return; } if (Rift.inRift(g)) { Rift.goDeeper(g); return; } const job = Bounty.goal(g); if (job != null) { g.zone = job; return; }
  if (Road.on(g)) { Road.go(g); return; }
  if (g.policy === 'route') { if (g.route.length) g.zone = nextOnRoute(g); return; }
  if (g.zone === last) { if (!setPeril(g, g.peril + 1)) { g.route = [last - 1]; g.policy = 'route'; g.zone = last - 1; } return; } // the last boss leads on to the next peril
  g.zone++;
}

// ---------- time away ----------
export function summary(g) { return { lvl: g.hero.lvl, kills: g.kills, gold: g.gold, runs: g.runs, deaths: g.deaths, zone: g.zone, bossKills: g.bossKills, hid: g.bag.filter(i => i.hid).length }; }
// Where the rules and the flask settings act on the life and spirit bars: { at: percent, from: 'rule' | 'flask' | 'rest', i: the rule's place, a: its action }.
export function barMarks(g) {
  const at = (c, all) => c.u === 'flat' ? Math.min(100, c.n / all * 100) : c.n, out = { life: [{ at: g.flaskAt, from: 'flask' }, { at: g.restAt, from: 'rest' }], spirit: [{ at: g.vialAt, from: 'flask' }] };
  for (const [i, r] of g.rules.entries()) if (finished(r)) for (const c of [r, ...(r.more || [])]) if (c.c === 'life' || c.c === 'dry') out.life.push({ at: at(c, stats(g).maxHp), from: 'rule', i, a: r.a }); else if (c.c === 'spirit') out.spirit.push({ at: at(c, stats(g).maxSp), from: 'rule', i, a: r.a });
  for (const k in out) out[k] = out[k].filter(m => m.at > 0).sort((a, b) => a.at - b.at); return out;
}
// Which conditions of a rule are true right now, one answer for each part, for the rule editor.
export function checkRule(g, r) { if (!g.run || g.hero.dead) return null; const list = foes(g), t = list.length ? choose(g, r.t, fits(g, r, list), r.a) : null, close = near(g, 3).filter(m => m.wake && sees(g.run, g.hero, m)).length; return [r, ...(r.more || [])].map(c => !!CONDITIONS[c.c] && !!holds(g, c, r, t, close)); }

// What the replay features borrow from here.
// A rift, a map and a trial each end the other two.
Road.plug({ canReach, reached, perilOpen, setPeril, emit, bagSize });
Favor.plug({ rnd, int, makePlain, makeUnique, lot: (r, l) => TURNS ? weighted(r, l, oddsOf) : pick(r, l), itemTag, rolls, gradeOf: Village.gradeOf, needsLevel, canWear, bagSize, seeItem });
Rift.plug({ bless: (g, it) => Ascend.blessDrop(g, it), shards: Ascend.addShards, shardOdds: Ascend.shardOdds, gambleLevel, leaveChart: g => { Trial.leaveTrial(g); Chart.leaveChart(g); }, bagSize, rnd, int, emit, leaveLoot, seeItem, itemOf }); Corrupt.plug({ rnd, int, emit, itemOf, canWear, bagSize, seeItem, riftOf: Rift.riftOf, riftOpen: Rift.riftOpen, fresh: g => fresh(g), giveBack: (g, set) => { for (const id of set) give(g, id, 1); } }); Ascend.plug({ topFound: g => topFound(g), seeItem, needsLevel: it => needsLevel(it), needsRenown: it => needsRenown(it), renown: g => renownOf(g).rank, worth: (g, it) => { const p = power(g, { ...g.hero.gear, [bestSlot(g, it)]: it }); return p.dps * p.tough; }, seedRng, rnd, int, emit, pay, rolls, itemTag, makePlain, fresh: g => fresh(g), give: (g, id, n) => give(g, id, n) }); Village.plug({ emit, pay, goods, stock, rolls, int, renewTown, wants: Bounty.wants }); Bounty.plug({ rnd, emit, price, here, zoneLevel, perilOpen, canReach, reached, drop, dropStone, pickStone, itemOf, makeItem, makeUnique }); Family.plug({ stats: g => stats(g), fewerRunes: o => fewerRunes(o), bagSize, stashNear, bestow, seeItem, seeAll, leaveLoot, canReach, reached, perilOpen, inRift: Rift.inRift, riftOf: Rift.riftOf, chartRoom: g => Chart.CHART.on ? Chart.CHART.hold - (g.charts?.length || 0) : 0, classes: HEROES }); Hard.plug({ emit, stats, zoneLevel, canReach }); Pact.plug({ emit }); Trial.plug({ emit, leaveLoot, leaveRift: g => { Chart.leaveChart(g); return Rift.leaveRift(g); }, valuesOf, usual: (g, id) => structuredClone(stats(g).turn?.[id] && TURN_RULES[id] || SUGGESTED[id]) }); Chart.plug({ myLevel: Road.myLevel, rnd, int, emit, price, zoneLevel, perilOpen, canReach, reached, leaveLoot, perilHere: Rift.perilHere, inRift: Rift.inRift, leaveRift: g => { Trial.leaveTrial(g); return Rift.leaveRift(g); }, floor: (grid, p) => !!grid[(p.y | 0) * SIZE + (p.x | 0)] }); Odd.plug({ rnd, emit, price, here, spawn, open, sees, stats, drop, makeItem, rareSlot, rollMods, legs, move, mark, shoot, chase, backOff, monHit, power: power1, improves, bagSize, seeItem, pay, asking: askingPrice, size: SIZE }); Nemesis.plug({ rnd, emit, price, here, zoneLevel, spawn, steps, open, drop, dropLuck, makeItem, rareSlot, sees, size: SIZE, champion: RANK.champion });
// An item of one kind: a slot, or a class of weapon.
export function itemOf(g, il, rar, what, make) {
  if (!WEAPONS[what]) return makeItem(g, il, rar, what, null, null, make); const arm = i => BASES.weapon[i][5] === what, r = g.rng.loot;
  if (rar === 3) { const can = UNIQUES.filter(u => u[1] === 'weapon' && u[3] <= il + 1 && arm(uniqueBase(u, uniqueMake(u, il)))); if (can.length) return makeUnique(g, il, TURNS ? weighted(r, can, u => oddsFor(g, u)) : pick(r, can)); rar = 2; }
  return makeItem(g, il, rar, 'weapon', pick(r, dropRows('weapon', il, b => b[5] === what)), null, make);
}

// ---------- gems, runes and sockets ----------
// Every item the hero owns, wherever it is.
const possessions = g => [...Object.values(g.hero.gear), ...g.bag, ...g.stash.flatMap(t => t.items), ...Object.values(g.mercs || {}).flatMap(m => Object.values(m.gear || {}))].filter(Boolean);
const mine = (g, id) => possessions(g).find(x => x.id === id);
const fresh = g => { g.d = null; const s = stats(g), h = g.hero; h.hp = Math.min(h.hp, s.maxHp); h.sp = Math.min(h.sp, s.maxSp); };
const give = (g, id, n) => { g.stones[id] = (g.stones[id] || 0) + n; if (!g.stones[id]) delete g.stones[id]; if (n > 0) see(g, 'stone', id); };
export const canSet = (g, it, id) => it.cor ? 'Corrupted items are sealed' : it.word || noSet(it) ? 'No free socket' : g.hero.lvl < stoneOf(id).need ? `Needs hero level ${stoneOf(id).need}` : '';
const complete = (g, it, w) => { finishWord(it, w, (lo, hi) => int(g.rng.shop, lo, hi)); seeItem(g, it); };
export function setStone(g, itemId, id) {
  const it = mine(g, itemId); if (!it || it.hid || !g.stones[id] || !stoneOf(id) || canSet(g, it, id)) return false;
  give(g, id, -1); (it.set ||= []).push(id); const w = spelled(it); if (w) complete(g, it, w); fresh(g); return true;
}
// Gold for taking one stone out again. A rune word can't be taken apart, null.
export const pryPrice = (g, it) => it.cor || it.word || spelled(it) ? null : SOCKETS.pry(g.hero.lvl);
export function pryStone(g, itemId, i) {
  const it = mine(g, itemId), p = it && pryPrice(g, it); if (p == null || !it.set?.[i] || g.gold < p) return false;
  pay(g, p); give(g, it.set.splice(i, 1)[0], 1); fresh(g); return true;
}
// How often the pouch is enough to combine this one, gems that a rune asks for included.
export const mergeMost = (g, id) => { const need = makes(id); return need ? Math.min(...Object.entries(need).map(([k, n]) => Math.floor((g.stones[k] || 0) / n))) : 0; };
export function merge(g, id, times = 1) {
  if (!(times > 0) || !Number.isInteger(times) || mergeMost(g, id) < times) return false;
  const need = makes(id); for (const k in need) give(g, k, -need[k] * times); give(g, stoneOf(id).next, times); return true;
}
// What "Combine all" takes: no Radiant gems, which sockets and high stakes cost, and no runes that ask for gems as well. Those are made one at a time.
export const mergesAll = s => !!s.next && !s.up && !(s.kind === 'gem' && s.level >= SOCKETS.keep);
// Combines everything of a kind from the lowest up, and says what came out: [[id, count]].
export function mergeAll(g, kind) {
  const was = { ...g.stones }; for (const s of STONES) if (s.kind === kind && mergesAll(s)) { const n = mergeMost(g, s.id); if (n) merge(g, s.id, n); }
  return STONES.filter(s => s.kind === kind && (g.stones[s.id] || 0) > (was[s.id] || 0)).map(s => [s.id, g.stones[s.id] - (was[s.id] || 0)]);
}
// Puts the runes that are still missing in, in the right order. All of them are used up for good.
export function makeWord(g, itemId, wordId) {
  const it = mine(g, itemId), w = wordOf(wordId); if (!it || !wordFits(it, w) || g.hero.lvl < w.need) return false;
  const miss = w.runes.slice(it.set?.length || 0), need = {}; for (const r of miss) need[r] = (need[r] || 0) + 1; for (const r in need) if ((g.stones[r] || 0) < need[r]) return false;
  for (const r of miss) give(g, r, -1); it.set = [...w.runes]; complete(g, it, w); fresh(g); return true;
}
// ---------- sockets at Odo Pell's (Oki, 30 Dec 2026) ----------
// A normal item gets them one after the other, as far as its item level and type allow. Magic, rare and unique ones get one, if they have none.
export const holesMost = it => it.rar || it.word ? 1 : openHoles(it);
export const canDrill = (g, it) => !maxHoles(it) ? 'Jewelry, charms, lamps and reliquaries cannot have sockets' : it.hid ? 'Reveal it first' : it.cor ? 'Corrupted items are sealed' : it.word ? 'A rune word fills its sockets' : it.rar && it.holes ? 'Already has a socket' : (it.holes || 0) >= maxHoles(it) ? 'Has as many sockets as it can hold' : (it.holes || 0) >= openHoles(it) ? `Needs item level ${SOCKETS.at[it.holes || 0]} for ${it.holes ? 'another' : 'a'} socket` : '';
// What is for free when an item goes from `have` sockets to `to`: the first boss pays the first two of one item, the bosses of the Rift the first one of one item each.
export const freeFor = (g, have, to) => have ? null : g.freePair > 0 && to >= SOCKETS.gift ? 'pair' : g.freeHoles > 0 ? 'one' : g.freePair > 0 ? 'pair' : null;
export function holeBill(g, have, to) {
  const free = freeFor(g, have, to), c = holeCost(have, to, free === 'pair' ? Math.min(to, SOCKETS.gift) : free ? 1 : 0), glass = Rift.riftOf(g).glass || 0;
  return { ...c, free, ok: Object.entries(c.stones).every(([id, n]) => (g.stones[id] || 0) >= n) && glass >= c.glass };
}
function payHoles(g, b) { for (const id in b.stones) give(g, id, -b.stones[id]); if (b.glass) Rift.riftOf(g).glass -= b.glass; if (b.free === 'pair') g.freePair--; else if (b.free) g.freeHoles--; }
export function drill(g, itemId, to) {
  const it = mine(g, itemId), have = it?.holes || 0; if (!g.town || !it || canDrill(g, it) || !Number.isInteger(to) || to <= have || to > holesMost(it)) return false;
  const b = holeBill(g, have, to); if (!b.ok) return false; payHoles(g, b); it.holes = to; fresh(g); return true;
}
// Normal items with sockets, made on request. kind: a slot or a type of weapon. Own types of weapon come first.
export const REQUESTS = ['helm', 'body', 'offhand', 'hands', 'belt', 'feet'];
export const requestKinds = g => { const arms = Object.keys(WEAPONS).filter(k => SOCKETS.most[k]), own = arms.filter(k => kind(g).likes.includes(k)); return [...own, ...REQUESTS, ...arms.filter(k => !own.includes(k))]; };
const requestSlot = what => WEAPONS[what] ? 'weapon' : what;
// The bases to choose from at an item level, best first. The class version of a weapon is there for its rune word.
export function requestBases(g, what, il) {
  const slot = requestSlot(what), rows = dropRows(slot, il, b => slot === 'weapon' ? b[5] === what : slot !== 'offhand' || !b[4]), out = rows.map(b => ({ b, own: false })).reverse(), top = rows.findLast(b => CLASSGEAR && slot === 'weapon' && il >= Kit.from && Kit.classesFor(slot, b).includes(g.hero.cls));
  if (top != null) out.push({ b: top, own: true });
  return out.map(x => ({ ...x, it: requested(x.b, slot, il, x.own ? [Kit.skillsFor(g.hero.cls, slot, il)[0], 1] : null) })).filter(x => needsLevel(x.it) <= g.hero.lvl && needsRenown(x.it) <= renownOf(g).rank);
}
// A plain stand-in, for its name, its picture and what it asks for.
const requested = (b, slot, il, sk) => { const it = { id: 0, slot, b, rar: 0, il, name: '', st: {}, ti: {}, gr: 0, ed: 2, tn: 2, hid: false, br: slot === 'weapon' ? undefined : 50, ...(Kinds.NEEDS.on ? { rq: 1 } : {}), ...(sk ? { sk } : {}) }; it.name = baseName(it); return it; };
export const requestLevel = g => gambleLevel(g), requestPrice = (g, what, il) => gamblePrice(g, requestSlot(what), false, il);
// want: { what, b, own, il, holes, el }. el: the element of a staff or wand. Gives the item, or null.
export function requestItem(g, want) {
  const { what, b, own, il, holes, el } = want, slot = requestSlot(what); if (!g.town || g.bag.length >= bagSize(g) || !requestKinds(g).includes(what) || !Number.isInteger(il) || il < 1 || il > requestLevel(g)) return null;
  const base = requestBases(g, what, il).find(x => x.b === b && x.own === !!own); if (!base || !Number.isInteger(holes) || holes < 1 || holes > openHoles(base.it)) return null;
  const price = requestPrice(g, what, il), bill = holeBill(g, 0, holes); if (g.gold < price || !bill.ok || (el != null && !STAVES[el])) return null;
  const r = g.rng.shop, loot = g.rng.loot; g.rng.loot = r; g.plain = 1; const it = makePlain(g, il, 0, slot, b); delete g.plain; g.rng.loot = loot;
  if (own) { it.sk = Kit.sure(g.hero.cls, slot, il, () => rnd(r)); it.name = baseName(it); } if (el && it.own && CASTER.includes(armOf(it))) { it.name = fullName(it); typed(it, el, rnd(r)); }
  it.hid = false; it.holes = holes; pay(g, price); payHoles(g, bill); g.bag.push(it); seeItem(g, it); emit(g, { k: 'request', it }); return it;
}
Puzzle.plug({ learnedRules, setLearned, newGame, makeItem, attach, startRun, stats, emit, step });
