// The endless rift. It borrows the maps, monsters and bosses of the zones, so a zone or boss added to the game appears here by itself.
// sim.js calls these at a few places and hands over the functions it owns through plug(). Nothing here runs while the switch is off.
import { perilOf, PERIL, ZONES, MONSTERS, MODS, MOD_IDS, F, HEROES, HERO, BASES, TPS } from './content.js';
import { REPLAY, RIFT, dice, draw } from './replay.js'; import { gained } from './depths.js';
const K = {}; export const plug = o => Object.assign(K, o);

const fresh = () => ({ on: false, depth: 1, seed: 1, start: 'auto', again: true, glass: 0, deep: 0, best: { rules: null, hand: null, group: null }, runs: [], now: null, back: null });
// By plain multiplication, so that every browser and the later server get the very same number.
const grown = (by, n) => { let x = 1; for (; n > 0; n--) x *= by; return x; };
export const riftOf = g => g.rift ||= fresh();
export const riftOpen = g => REPLAY.rifts && (RIFT.after ? g.perils > 1 || g.bosses?.[RIFT.after] > 0 || !!g.rift?.kept : g.bossKills > 0);
export const riftBoss = () => MONSTERS[RIFT.after || ZONES.find(z => z.boss).mons[0]].name.replace(/^The /, 'the ');
// Whether this game is going down the rift by its own choice. A guest follows the host and only has run.rift.
export const inRift = g => !!g.rift?.on && !g.guest;

export const riftLevel = d => RIFT.from + RIFT.step * (d - 1);
const beyond = d => Math.max(0, d - 1 - Math.floor((RIFT.top - RIFT.from) / RIFT.step));
// Which zone lends its map to a floor. The same descent always meets the same floors.
export function floorZone(seed, d) {
  const all = ZONES.map((_, i) => i), r = dice(seed, d, 1); return draw(r, all.filter(i => !!ZONES[i].boss === (d % RIFT.boss === 0)));
}
// All about a floor: its level, monsters and omen.
export function floorPlan(seed, d) {
  const zone = floorZone(seed, d), z = ZONES[zone], r = dice(seed, d, 2), lvl = riftLevel(d), over = beyond(d), { out: sunk, last } = gained(seed, d, RIFT.boss, dice), part = Math.min(1, (d - 1) / (RIFT.full - 1)), H = z.boss ? RIFT.bossHard : { life: 1 + (RIFT.hard.life - 1) * part, dmg: 1 + (RIFT.hard.dmg - 1) * part }, power = { lvl, life: grown(RIFT.life, over) * H.life * (1 + (sunk.life || 0) / 100), dmg: grown(RIFT.dmg, over) * H.dmg * (1 + (sunk.harm || 0) / 100), ...(last ? { sunk } : {}) };
  if (z.boss) return { d, zone, boss: true, omen: null, mons: z.mons, packs: 1, things: RIFT.things, ...power };
  // Two of the zone's own kinds would make it feel like that zone, so the kinds come from everywhere. Only one of them may shrug off weapons.
  const pool = [...new Set(ZONES.filter(z => !z.boss).flatMap(z => z.mons))], mons = [];
  while (mons.length < Math.min(RIFT.kinds, pool.length)) { const k = draw(r, pool.filter(k => !mons.includes(k) && !(MONSTERS[k].im?.includes('phys') && mons.some(o => MONSTERS[o].im?.includes('phys'))))); if (!k) break; mons.push(k); }
  return { d, zone, omen: d >= RIFT.omen ? draw(r, MOD_IDS.filter(k => MODS[k].from <= lvl)) : null, mons, packs: RIFT.packs, least: RIFT.least, things: d % 2 ? RIFT.things : 2 * RIFT.things, ...power };
}
// The floor the next visit will be, for startRun. null outside the rift.
export const riftPlan = g => inRift(g) ? floorPlan(g.rift.seed, g.rift.depth) : null;
// A floor has one way out, which leads to the next one. Its number is that of the zone behind it, as for other gates.
export function riftGates(gates, rift, to) { const on = gates.find(l => l.on) || gates.at(-1); return on ? [{ ...on, to, shut: null, on: true, deep: true }] : []; }
// How often enemies here drop uniques, against their usual rate.
export const finds = run => run?.rift ? RIFT.finds : 1;
// The peril that a place counts as for drops. In the rift it is the one whose first zone has the level of the floor, in parts too.
export const perilHere = g => { const l = g.run?.rift?.lvl; return l ? perilOf(l) : g.peril; };
// The peril whose points the resistances lose: on a floor the one of its level, whatever the hero left above. Between two floors the next one counts. A daily dungeon has levels of its own and takes nothing.
export const resPeril = g => { const l = g.puzzle ? 0 : g.run ? g.run.rift?.lvl : inRift(g) ? riftLevel(g.rift.depth) : 0; return l ? perilOf(l) : g.peril || 1; };
export const nextFloorZone = g => floorZone(g.rift.seed, g.rift.depth + 1);

// ---------- going down ----------
// The last floor the hero completed in a descent of its own, whether alone or as the host of a group. Heroes from before this was kept have it read from where their last descent ended.
export const lastDone = g => { const r = riftOf(g), last = r.runs.at(-1); return r.done ?? (last ? Math.max(0, last.to - 1) : r.deep); };
const chosen = (r, d) => Math.max(1, Math.min(Math.round(+d) || 1, r.deep));
// A descent never starts on a floor the hero has not completed, except floor 1.
export const startFloor = g => { const r = riftOf(g); return r.start === 'auto' ? Math.max(1, lastDone(g)) : chosen(r, r.start); };
export function setRift(g, o) { const r = riftOf(g); if ('start' in o) r.start = o.start === 'auto' ? 'auto' : chosen(r, o.start); if ('again' in o) r.again = !!o.again; return r; }
export function enterRift(g) {
  if (!riftOpen(g) || g.guest || inRift(g)) return false; K.leaveChart(g); const r = riftOf(g); if (g.run) K.leaveLoot(g);
  Object.assign(r, { on: true, seed: K.int(g.rng.map, 1, 1e9), depth: startFloor(g), back: { zone: g.zone }, now: { from: startFloor(g), floors: 0, glass: 0, tick: g.tick, kills: g.kills, deep: r.deep } });
  g.losses = 0; g.run = null; g.town = null; g.d = null; g.zone = floorZone(r.seed, r.depth); K.emit(g, { k: 'rift', d: r.depth }); return true;
}
// Ends the descent. why: 'fall', 'stuck' or 'left'. What the floors paid is already the hero's.
export function endDescent(g, why) {
  const r = g.rift; if (!r?.on) return null; const n = r.now || {}, was = r.depth;
  const run = { from: n.from, to: was, floors: n.floors, glass: n.glass, secs: Math.round((g.tick - n.tick) / TPS), kills: g.kills - n.kills, why, by: why === 'fall' ? g.report?.src : null, hand: !!g.manual, best: r.deep > n.deep };
  // Only descents that ended in a defeat are listed.
  if (why !== 'left') r.runs = [...r.runs, run].slice(-RIFT.keep);
  r.last = run; r.on = false; r.now = null; g.zone = Math.min(r.back?.zone ?? 0, g.unlocked); r.back = null; g.losses = 0; g.run = null; g.d = null; K.emit(g, { k: 'riftend', r: run });
  if (why !== 'left' && r.again && !g.manual) enterRift(g); return run;
}
// The player goes somewhere else.
export const leaveRift = g => { K.leaveChart(g); if (!inRift(g)) return false; if (g.run) K.leaveLoot(g); g.town = null; return !!endDescent(g, 'left'); };
// Changes to the route while the hero is below only count for later.
export function aside(g, change) {
  const { run, town, zone, losses } = g; g.rift.on = false; g.zone = g.rift.back?.zone ?? 0; const out = change();
  g.rift.back = { zone: g.zone }; Object.assign(g, { run, town, zone, losses }); g.rift.on = true; return out;
}
// The floor after this one. The rift is replaced and not changed, because the game also asks a copy of itself where it would go next.
export function goDeeper(g) { const d = g.rift.depth + 1; g.zone = nextFloorZone(g); g.rift = { ...g.rift, depth: d }; g.d = null; }

// ---------- rewards ----------
export const floorPay = d => (RIFT.glass.floor + Math.floor(d / RIFT.glass.per)) * (d % RIFT.boss === 0 ? RIFT.glass.bossTimes : 1);
const beats = (a, b) => !b || a.d > b.d || (a.d === b.d && a.secs < b.secs);
// A cleared floor pays at once, to everybody in the group.
export function floorDone(g, log) {
  const r = riftOf(g), d = g.run.rift.d, how = g.guest || g.mates?.length ? 'group' : log.hand ? 'hand' : 'rules', first = d % RIFT.boss === 0 && d > (r.bossed || 0), glass = floorPay(d) + (first ? RIFT.glass.first : 0);
  if (first) { r.bossed = d; g.freeHoles = (g.freeHoles || 0) + 1; }
  r.glass += glass; const best = { d, secs: log.secs, lvl: g.hero.lvl, cls: g.hero.cls }, record = beats(best, r.best[how]); if (record) r.best = { ...r.best, [how]: best };
  if (how !== 'group') r.deep = Math.max(r.deep, d); if (r.now && !g.guest) { r.done = d; r.now.floors++; r.now.glass += glass; }
  const next = d % RIFT.boss === 0 && !g.guest ? gained(r.seed, d + 1, RIFT.boss, dice) : null;
  K.emit(g, { k: 'floor', d, glass, first, how, record, secs: log.secs, ...(next?.last ? { gain: Object.fromEntries((next.last === 'after' ? ['life', 'harm'] : [next.last]).map(k => [k, next.out[k]])) } : {}) });
}
export const shapeLevel = g => Math.max(1, Math.min(g.hero.lvl >= HERO.maxLevel ? Infinity : g.hero.lvl + RIFT.shape.above, Math.max(riftLevel(Math.max(1, riftOf(g).deep)), g.hero.lvl >= HERO.maxLevel ? K.gambleLevel(g) : 0)));
// What can be shaped: any slot, and each class of weapon the hero can use.
export const shapes = g => [...HEROES[g.hero.cls].likes, ...Object.keys(BASES).filter(k => k !== 'weapon' && k !== 'charm')];
export const shapeCost = (g, what) => Math.round(RIFT.shape.cost(shapeLevel(g)) * (RIFT.shape.dear[what] || 1));
export function shape(g, what) {
  const r = riftOf(g), cost = shapeCost(g, what); if (!shapes(g).includes(what) || r.glass < cost || g.bag.length >= K.bagSize(g)) return null;
  r.glass -= cost; const it = K.itemOf(g, shapeLevel(g), K.rnd(g.rng.loot) < RIFT.shape.unique ? 3 : 2, what); it.hid = false; g.bag.push(it); K.seeItem(g, it); return it;
}
