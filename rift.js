// The Rift: a run of fifteen floors at the level of one peril: five times an ordinary floor, one with champions or a leader, and a boss. A chest waits at the end.
// It borrows the maps, monsters and bosses of the zones, so a zone or boss added to the game appears here by itself.
// sim.js calls these at a few places and hands over the functions it owns through plug(). Nothing here runs while the switch is off.
import { perilOf, perilLevel, ZONES, MONSTERS, F, HEROES, BASES, TPS } from './content.js';
import { REPLAY, RIFT, dice, draw } from './replay.js'; import { DEPTHS } from './depths.js';
const K = {}; export const plug = o => Object.assign(K, o);

// What the player sets: p (the peril, null for the one the hero is in), kind (what the chest should hold), stop (go home after this many bosses), again, first (the modifier to start with), avoid (those the rules don't start with).
// The run under way: at (its peril), depth, seed, won (bosses beaten), sunk (what the enemies have gained), rest (a boss has just fallen and leaving is safe).
// What stays: glass, chests that wait to be opened, beat (the highest level of a run finished alone), best, runs.
const fresh = () => ({ v: 2, on: false, p: null, kind: null, stop: RIFT.bosses, again: true, first: null, avoid: [], at: 1, depth: 1, seed: 1, won: 0, sunk: {}, rest: 0, falls: 0, glass: 0, chests: [], beat: 0, best: { rules: null, hand: null, group: null }, runs: [], n: 0, now: null, back: null });
export const riftOf = g => g.rift ||= fresh();
export const riftOpen = g => REPLAY.rifts && (RIFT.after ? g.perils > 1 || g.bosses?.[RIFT.after] > 0 || !!g.rift?.kept : g.bossKills > 0);
export const riftBoss = () => MONSTERS[RIFT.after || ZONES.find(z => z.boss).mons[0]].name.replace(/^The /, 'the ');
// Whether this game is in the rift by its own choice. A guest follows the host and only has run.rift.
export const inRift = g => !!g.rift?.on && !g.guest;
// The rift used to go down without end, a level harder with each floor. Riftglass and settings stay, and the deepest floor counts as a run beaten at its level. A descent under way ends.
export const oldLevel = d => RIFT.from + d - 1;
export function renew(g) {
  if (g.deeds?.rift) { g.deeds.rifts = Math.max(g.deeds.rifts || 0, oldLevel(g.deeds.rift)); delete g.deeds.rift; }
  const o = g.rift; if (!o || o.v === 2) return; if (o.on) { g.zone = Math.min(o.back?.zone ?? 0, g.unlocked); g.run = null; }
  g.rift = { ...fresh(), again: o.again !== false, glass: o.glass || 0, beat: o.deep > 0 ? oldLevel(o.deep) : 0, ...(o.kept ? { kept: 1 } : {}) };
}

// ---------- the floors ----------
const top = g => Math.max(1, g.perils || 1);
// The level of a run is that of the last zone of its peril.
export const riftLevel = p => perilLevel(ZONES.length - 1, p);
export const riftPeril = g => Math.max(1, Math.min(riftOf(g).p ?? g.peril ?? 1, top(g)));
// The floor before a boss is guarded by champions or by a leader with its pack.
export const bossFloor = d => d % RIFT.boss === 0, guarded = d => d % RIFT.boss === RIFT.boss - 1, FLOORS = () => RIFT.boss * RIFT.bosses; const last = d => d >= RIFT.boss * RIFT.bosses;
// All of a list in a shuffled order, again and again, so that nothing comes twice before everything came once.
const turnOf = (list, n, ...seeds) => { const bag = [...list], r = dice(...seeds, Math.floor(n / list.length)), out = []; while (bag.length) out.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); return out[n % list.length]; };
// Which zone lends its map to a floor. The same run always meets the same floors.
export function floorZone(seed, d) { const b = bossFloor(d), all = ZONES.map((_, i) => i).filter(i => !!ZONES[i].boss === b); return turnOf(all, (b ? d / RIFT.boss : d - Math.floor(d / RIFT.boss)) - 1, seed, b ? 3 : 1); }
// All about a floor: its level, its monsters and what the bosses before it left them. The level is the same from the first floor to the last.
export function floorPlan(o, d = o.depth) {
  const { seed, at: peril, sunk } = o, zone = floorZone(seed, d), z = ZONES[zone], r = dice(seed, d, 2), might = F.perilMight(peril), any = Object.keys(sunk).length > 0;
  const base = { d, zone, seed, peril, lvl: riftLevel(peril), things: RIFT.things, life: might.life * (1 + (sunk.life || 0) / 100), dmg: might.dmg * (1 + (sunk.harm || 0) / 100), ...(any ? { sunk } : {}) };
  if (z.boss) return { ...base, boss: true, mons: z.mons, packs: 1 };
  // Two of the zone's own kinds would make it feel like that zone, so the kinds come from everywhere. Only one of them may shrug off weapons.
  const pool = [...new Set(ZONES.filter(z => !z.boss).flatMap(z => z.mons))], mons = [];
  while (mons.length < Math.min(RIFT.kinds, pool.length)) { const k = draw(r, pool.filter(k => !mons.includes(k) && !(MONSTERS[k].im?.includes('phys') && mons.some(o => MONSTERS[o].im?.includes('phys'))))); if (!k) break; mons.push(k); }
  return { ...base, mons, packs: RIFT.packs, least: RIFT.least, guard: guarded(d) ? r() < .5 ? 'champion' : 'leader' : 'none' };
}
// The floor the next visit will be, for startRun. null outside the rift.
export const riftPlan = g => inRift(g) ? floorPlan(g.rift) : null;
// A floor has one way out, which leads to the next one, and from the last one home. Its number is that of the zone behind it, as for other gates.
export function riftGates(gates, rift, to) { const on = gates.find(l => l.on) || gates.at(-1); return on ? [{ ...on, to, shut: null, on: true, deep: true, ...(last(rift.d) ? { out: true } : {}) }] : []; }
export const nextFloorZone = g => last(g.rift.depth) ? g.rift.back?.zone ?? 0 : floorZone(g.rift.seed, g.rift.depth + 1);
// The peril that a place counts as for drops, in parts too. A daily dungeon has only a level.
export const perilHere = g => { const o = g.run?.rift; return o ? o.peril ?? perilOf(o.lvl) : g.peril; };
// The peril whose points the resistances lose: in the rift the one of the run. A daily dungeon has levels of its own and takes nothing.
export const resPeril = g => (g.puzzle ? 0 : g.run ? g.run.rift?.peril : inRift(g) ? g.rift.at : 0) || g.peril || 1;

// ---------- modifiers ----------
// The seed of the next run is known before it starts, so what there is to choose from stays the same until then.
const nextSeed = g => 1 + Math.floor(dice(g.seed, riftOf(g).n, 5)() * 1e9);
const shuffled = (list, ...seeds) => { const bag = [...list], r = dice(...seeds), out = []; while (bag.length) out.push(bag.splice(Math.floor(r() * bag.length), 1)[0]); return out; };
// The player takes one of these before the run. Every boss but the last adds another one by chance, and none comes twice.
export const offers = seed => shuffled(Object.keys(DEPTHS.set), seed, 77).slice(0, RIFT.offer);
export const riftOffers = g => offers(nextSeed(g));
// The one the run will start with: what the player chose, otherwise the first that the rules aren't asked to avoid.
export function riftFirst(g) { const r = riftOf(g), l = riftOffers(g); return l.includes(r.first) ? r.first : l.find(k => !r.avoid.includes(k)) ?? l[0]; }
const worse = (sunk, k) => k ? { ...sunk, [k]: DEPTHS.set[k].by } : sunk, another = o => shuffled(Object.keys(DEPTHS.set).filter(k => !(k in o.sunk)), o.seed, o.won, 78)[0];
// The magic find that the modifiers of this floor add to what enemies drop. The chest and the God Shards have fixed odds, which no magic find changes (Oki).
export const riftFind = g => RIFT.find * Object.keys(g.run?.rift?.sunk || {}).length;

// ---------- a run ----------
export const riftKinds = g => shapes(g), riftKind = g => { const l = shapes(g), k = riftOf(g).kind; return l.includes(k) ? k : l[0]; };
export function setRift(g, o) {
  const r = riftOf(g); if ('p' in o) r.p = o.p == null ? null : Math.max(1, Math.min(Math.round(+o.p) || 1, top(g))); if ('kind' in o && shapes(g).includes(o.kind)) r.kind = o.kind; if ('stop' in o) r.stop = Math.max(1, Math.min(RIFT.bosses, Math.round(+o.stop) || RIFT.bosses));
  if ('again' in o) r.again = !!o.again; if (Array.isArray(o.avoid)) r.avoid = o.avoid.filter(k => k in DEPTHS.set); if ('first' in o) r.first = riftOffers(g).includes(o.first) ? o.first : null; return r;
}
export function enterRift(g) {
  if (!riftOpen(g) || g.guest || inRift(g)) return false; K.leaveChart(g); const r = riftOf(g), sunk = worse({}, riftFirst(g)); if (g.run) K.leaveLoot(g);
  Object.assign(r, { on: true, at: riftPeril(g), seed: nextSeed(g), first: null, depth: 1, won: 0, sunk, rest: 0, back: { zone: g.zone }, now: { tick: g.tick, kills: g.kills, kind: riftKind(g), glass: 0 } });
  g.losses = 0; g.run = null; g.town = null; g.d = null; g.zone = floorZone(r.seed, 1); K.emit(g, { k: 'rift', p: r.at, lvl: riftLevel(r.at) }); return true;
}
// What a floor pays, at once and for good.
export const floorPay = d => bossFloor(d) ? RIFT.pay[d / RIFT.boss - 1].glass : guarded(d) ? RIFT.glass.guarded : RIFT.glass.floor;
// A cleared floor. Every player in a group is paid.
export function floorDone(g, log) {
  const r = riftOf(g), o = g.run.rift, boss = bossFloor(o.d), glass = floorPay(o.d); let won = 0, gain = null; r.glass += glass;
  if (g.guest) { const w = r.with?.seed === o.seed ? r.with : { won: 0, glass: 0 }; won = w.won + (boss ? 1 : 0); r.with = { seed: o.seed, p: o.peril, lvl: o.lvl, d: o.d, won, glass: w.glass + glass, rest: boss ? 1 : 0 }; }
  else if (r.now) r.now.glass += glass;
  if (!g.guest && boss && !r.rest) { r.won++; won = r.won; r.rest = 1; if (won < RIFT.bosses) { gain = another(r); r.sunk = worse(r.sunk, gain); } }
  K.emit(g, { k: 'floor', d: o.d, boss, won, glass, secs: log.secs, ...(gain ? { gain } : {}) });
}
// Whether the run is over after this boss: it was the last one, or the rules were told to go home here.
export const runOver = g => { const r = g.rift; return !!r.rest && (r.won >= RIFT.bosses || (!g.manual && r.won >= r.stop)); };
// The floor after this one. The rift is replaced and not changed, because the game also asks a copy of itself where it would go next.
export function goDeeper(g) {
  const r = g.rift; if (runOver(g)) { g.zone = r.back?.zone ?? 0; return; }
  g.zone = nextFloorZone(g); g.rift = { ...r, depth: r.depth + 1, rest: 0 }; g.d = null;
}
// A floor that was cleared before the game was closed, or before somebody joined, isn't fought again.
export function resume(g) { if (!inRift(g) || !g.rift.rest) return; if (runOver(g)) endDescent(g, 'done'); else goDeeper(g); }
// Ends the run. why: 'done', 'fall', 'stuck' or 'left'. Between a boss and the next floor the chest comes along for sure. Anywhere else it is saved only now and then.
export function endDescent(g, why) {
  const r = g.rift; if (!r?.on) return null; const n = r.now || {}, safe = !!r.rest, how = g.mates?.length ? 'group' : g.manual ? 'hand' : 'rules', all = safe && r.won >= RIFT.bosses, lvl = riftLevel(r.at), secs = Math.round((g.tick - n.tick) / TPS);
  const run = { id: ++r.n, glass: n.glass || 0, p: r.at, lvl, won: r.won, d: r.depth, secs, kills: g.kills - n.kills, why, safe, seed: r.seed, by: why === 'fall' ? g.report?.src : null, hand: !!g.manual };
  if (all) { const b = r.best[how]; if (!b || lvl > b.lvl || (lvl === b.lvl && secs < b.secs)) { r.best = { ...r.best, [how]: { lvl, p: r.at, secs, hero: g.hero.lvl } }; run.record = true; } if (how !== 'group') r.beat = Math.max(r.beat, lvl); }
  fill(g, r, run, n.kind || riftKind(g)); r.falls = safe ? 0 : r.falls + 1; const more = why !== 'left' && r.again && !g.manual; if (more && r.falls >= RIFT.falls) { run.tired = true; r.falls = 0; }
  if (r.won || why !== 'left') r.runs = [...r.runs, run].slice(-RIFT.keep); r.last = run;
  Object.assign(r, { on: false, now: null, rest: 0, sunk: {}, won: 0 }); g.zone = Math.min(r.back?.zone ?? 0, g.unlocked); r.back = null; g.losses = 0; g.run = null; g.d = null; K.emit(g, { k: 'riftend', r: run });
  if (!g.manual) openChests(g); if (more && !run.tired) enterRift(g); return run;
}
// The player goes somewhere else.
export const leaveRift = g => { K.leaveChart(g); if (!inRift(g)) return false; if (g.run) K.leaveLoot(g); g.town = null; return !!endDescent(g, g.rift.rest && g.rift.won >= RIFT.bosses ? 'done' : 'left'); };
// Changes to the route while the hero is below only count for later.
export function aside(g, change) {
  const { run, town, zone, losses } = g; g.rift.on = false; g.zone = g.rift.back?.zone ?? 0; const out = change();
  g.rift.back = { zone: g.zone }; Object.assign(g, { run, town, zone, losses }); g.rift.on = true; return out;
}
// A guest has a chest of its own, for the bosses it beat along with the host. seed: the run the host is in now, was: how the host's last one ended.
export function along(g, seed, was) {
  const r = g.rift, w = r?.with; if (!w) return; if (w.seed === seed) { r.with = { ...w, rest: 0 }; return; }
  const safe = was?.seed === w.seed ? !!was.safe : !!w.rest, run = { id: ++r.n, glass: w.glass, p: w.p, lvl: w.lvl, d: w.d, won: w.won, why: safe ? 'done' : 'fall', safe, group: 1 }; r.with = null; fill(g, r, run, riftKind(g)); r.runs = [...r.runs, run].slice(-RIFT.keep); K.emit(g, { k: 'riftend', r: run }); if (!g.manual) openChests(g);
}

// ---------- the chest ----------
// The odds of the one item, which the last boss beaten decides.
export const oddsFor = won => { const { unique = 0, full = 0, rare = 0, magic = 0 } = RIFT.pay[won - 1] || {}; return { unique, full, rare, magic, none: Math.max(0, 100 - unique - full - rare - magic) }; };
// The chance in percent of a God Shard with it, which only the last boss of a run can give.
export const riftShard = (won, lvl) => won >= RIFT.bosses ? K.shardOdds(lvl, 'rift') : 0;
export const holdsAny = won => won > 0 && oddsFor(won).none < 100;
function fill(g, r, run, kind) { if (!holdsAny(run.won)) return; run.kept = run.safe || K.rnd(g.rng.loot) < RIFT.saved; if (run.kept) r.chests = [...r.chests, { id: run.id, lvl: run.lvl, won: run.won, kind }]; }
export const chestWait = (g, c) => g.bag.length >= K.bagSize(g) ? 'Make room in your bag first' : '';
// The item is rolled now. It has the level of the enemies that guarded it.
export function openChest(g, id) {
  const r = riftOf(g), c = r.chests.find(c => c.id === id); if (!c || chestWait(g, c)) return null; let shards = 0; r.chests = r.chests.filter(o => o !== c); let it = null;
  {
    const o = oddsFor(c.won), x = K.rnd(g.rng.loot) * 100, how = ['unique', 'full', 'rare', 'magic'].find((k, i, l) => x < l.slice(0, i + 1).reduce((n, q) => n + o[q], 0)), kind = shapes(g).includes(c.kind) ? c.kind : riftKind(g);
    if (how) { it = K.bless(g, K.itemOf(g, c.lvl, { unique: 3, full: 2, rare: 2, magic: 1 }[how], kind, { full: how === 'full', worst: true, second: c.won >= RIFT.bosses ? RIFT.second : null })); it.hid = false; g.bag.push(it); g.found = Math.max(g.found || 0, it.il); K.seeItem(g, it); }
    if (K.rnd(g.rng.loot) * 100 < riftShard(c.won, c.lvl)) shards = K.shards(g, c.lvl, 1);
  }
  const run = r.runs.find(x => x.id === c.id); if (run) run.got = it ? { name: it.name, rar: it.rar, id: it.id } : 0; const out = { it, shards, lvl: c.lvl, won: c.won }; K.emit(g, { k: 'riftchest', ...out }); return out;
}
export function openChests(g) { for (const c of [...riftOf(g).chests]) openChest(g, c.id); }

// ---------- shaping ----------
// It goes by the same level as gambling: what the hero has seen fall and could wear.
export const shapeLevel = g => K.gambleLevel(g);
// What can be shaped, or asked of the chest: any slot, and each class of weapon the hero can use.
export const shapes = g => [...HEROES[g.hero.cls].likes, ...Object.keys(BASES).filter(k => k !== 'weapon' && k !== 'charm')];
export const shapeCost = (g, what) => Math.round(RIFT.shape.cost(shapeLevel(g)) * (RIFT.shape.dear[what] || 1));
export function shape(g, what) {
  const r = riftOf(g), cost = shapeCost(g, what); if (!shapes(g).includes(what) || r.glass < cost || g.bag.length >= K.bagSize(g)) return null;
  r.glass -= cost; const it = K.itemOf(g, shapeLevel(g), K.rnd(g.rng.loot) < RIFT.shape.unique ? 3 : 2, what); it.hid = false; g.bag.push(it); K.seeItem(g, it); return it;
}
