// Reforging, God-Chosen items, ascension and the item tiers: the rules. Every number is in ascend-data.js.
// An item keeps all of it in `asc`: god: 1; tier: its rank; bless: [{ id, q }], q from 0 to 100; base: the level its reforges count from; done: reforges so far; up: ascensions; fine: refinements.
// sim.js lends what it needs here. A hero keeps its fragments in g.ascend: { n, sum } are the shards and their levels, frags: { level: count }.
import { BASES, UNIQUES, affixOf, openTiers, tiersOn, spanAt, uniqueMake, uniqueBase, uniqueStats, staffRange, baseName, rootOf, dropRows, offhandKind, baseOf, spellBase, lampBase, BEYOND, EFFECTS, TPS } from './content.js';
import { inName } from './affixnames.js'; import { wordOf, openHoles } from './sockets.js'; import { TENTHS } from './rebal.js'; import { GEAR } from './class-gear-data.js';
import { gradeOf, levelOf, villageOf, villageOpen } from './village.js';
import { ASCEND, REFORGE, GOD, FRAGMENT, ASCENSION, REFINE, TIERS, BLESSINGS, wordGives, rankAt, tierOf, blessFloor, blessingsFor } from './ascend-data.js';
export * from './ascend-data.js';
const K = {}; export const plug = o => Object.assign(K, o);

const on = part => ASCEND.on && ASCEND[part], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const purseOf = g => g.ascend ||= { n: 0, sum: 0, frags: {} };
export const sortOf = it => it.word ? 'word' : ['plain', 'magic', 'rare', 'unique'][it.rar];
// The page opens with the first item that can go on it, or the first fragment.
export const ascendOpen = g => ASCEND.on && !g.puzzle && (g.hero.lvl >= REFORGE.from || !!g.ascend);
// Everything within reach in town: worn, in the bag and in the stash.
const places = g => [g.bag, ...g.stash.map(t => t.items)];
const holder = (g, id) => Object.values(g.hero.gear).find(i => i?.id === id) || places(g).flat().find(i => i.id === id) || null;
export const ascendable = g => [...Object.values(g.hero.gear).filter(Boolean), ...places(g).flat()].filter(it => !it.hid && (it.rar || it.word));

// ---------- levels ----------
// Where a number lies between its least and its most, 0 to 1.
const part = (v, lo, hi) => hi > lo ? clamp((v - lo) / (hi - lo), 0, 1) : 1, fine = k => TENTHS.includes(k) ? 10 : 1, put = (p, lo, hi, q = 1) => Math.round((lo + (hi - lo) * p) * q) / q;
// The same base in the best make that came into reach between two levels. Its row, or the old one.
function finer(it, was, now) { const all = BASES[it.slot], root = rootOf(it); let best = it.b; for (const i of dropRows(it.slot, now, () => true, true)) if (all[i][1] > was + 1 && all[i][1] > all[best][1] && rootOf({ slot: it.slot, b: i }) === root) best = i; return best; }
// The names of a magic item follow its modifiers.
function retitle(it) {
  if (it.rar === 0 && !it.word) { it.name = baseName(it); return; } if (it.rar !== 1) return; const n = {}, tag = K.itemTag(it.slot, it.b); for (const k in it.st) { const a = !(k === 'slow' && it.ti?.slow) && affixOf(it, k, tag); if (a) n[a[2]] = inName(a[3][it.ti[k]]); }
  it.name = `${n.p ? n.p + ' ' : ''}${baseName(it)}${n.s ? ' ' + n.s : ''}`;
}
// Takes an item to another level, as if it had been found there with the same luck: every number keeps its place in its range, and its tier its distance from the best one.
export function relevel(it, il, best = false) {
  const was = it.il; if (it.own && it.slot === 'weapon') { const arm = BASES.weapon[it.b][5], [a, b] = staffRange(was, arm), [lo, hi] = staffRange(il, arm); for (const k in it.own) it.own[k] = put(best ? 1 : part(it.own[k], a, b), lo, hi); }
  if (it.rar === 3) {
    const u = UNIQUES.find(x => x[6] === it.u), old = uniqueStats(u, uniqueMake(u, was), was), make = uniqueMake(u, il), now = uniqueStats(u, make, il);
    for (const k in it.st) if (now[k]) it.st[k] = put(best ? 1 : part(it.st[k], ...old[k]), ...now[k], fine(k)); it.b = uniqueBase(u, make);
  } else {
    if (il > was) it.b = finer(it, was, il); const tag = K.itemTag(it.slot, it.b);
    for (const k of Object.keys(it.st)) {
      const a = !(k === 'slow' && it.ti?.slow) && affixOf(it, k, tag); if (!a) continue; const open = tiersOn(a[4], was), next = tiersOn(a[4], il), i = Math.min(open.at(-1), it.ti?.[k] ?? open.at(-1)), j = best ? next.at(-1) : Math.max(next[0], next.at(-1) - (open.at(-1) - i));
      it.st[k] = put(best ? 1 : part(it.st[k], ...spanAt(k, a[4][i], was)), ...spanAt(k, a[4][j], il), fine(k)); it.ti[k] = j; if (a[5]) it.st.slow = best ? a[5][j][0] : put(part(it.st.slow, ...a[5][i]), ...a[5][j]);
    }
  }
  it.il = il; if (it.st.holes) it.holes = it.st.holes = Math.max(it.holes || 0, it.rar === 3 ? it.st.holes : Math.min(it.st.holes, openHoles(it))); if (it.rar && it.fx && best) for (const id in it.fx) if (EFFECTS[id]) it.fx[id] = EFFECTS[id].v[1];
  if (best && it.br != null) it.br = 100; if (best && it.sk) it.sk = [it.sk[0], it.rar === 3 ? GEAR.unique[1] : GEAR.most]; if (it.rar) it.gr = gradeOf(it); retitle(it); return it;
}

// ---------- reforging ----------
// The level the next reforge brings, or null when the item has no room left. Counted from the table each time, so new numbers there hold for old items too.
export function nextLevel(it) {
  const base = it.asc?.base ?? it.il, room = it.asc?.up ? ASCENSION.room : REFORGE.room; for (let i = 1; i <= REFORGE.steps; i++) { const l = base + Math.round(room * i / REFORGE.steps); if (l > it.il) return l; } return null;
}
// What this item can still gain: { left: reforges, most: its highest level for now }.
export function roomOf(it) { let left = 0, x = it; for (let l; (l = nextLevel(x)); left++) x = { ...x, il: l, asc: { ...x.asc, base: x.asc?.base ?? x.il } }; return { left, most: x.il }; }
export function reforgeCost(g, it) {
  const c = REFORGE.cost[sortOf(it)]; if (!c) return null; const x = 1 + REFORGE.again * (it.asc?.done || 0), runes = {}; if (it.word) for (const r of wordOf(it.word).runes) runes[r] = (runes[r] || 0) + (c.runes || 0);
  return { gold: Math.round((5 + it.il) * c.gold * x), iron: villageOpen(g) ? Math.round((c.iron || 0) * x) : 0, donor: c.donor || 0, fine: c.fine || 0, runes };
}
// Why an item can't be reforged at all, or ''.
export function reforgeNo(g, it) {
  if (!on('reforge')) return 'Reforging is not open'; if (it.hid) return 'Reveal it first'; if (it.cor) return 'Corrupted items are sealed'; if (!REFORGE.cost[sortOf(it)]) return 'Common items are not worth it'; if (it.il < REFORGE.from) return `Needs item level ${REFORGE.from}`;
  const l = nextLevel(it); if (!l) return on('fragments') ? 'It is as high as it goes until it ascends' : 'It is as high as it goes';
  const x = relevel(structuredClone(it), l), need = K.needsLevel(x), rank = K.needsRenown(x), have = K.renown(g); return need > g.hero.lvl ? `It would need level ${need}` : rank > have ? `It would need ${rank} Renown, and you have ${have}` : '';
}
// Items that can be used up for a reforge, the least valuable first. Nothing worn, locked, corrupted or from this system is ever offered.
export function donors(g, it) {
  const c = reforgeCost(g, it); if (!c?.donor) return []; const kind = x => x.slot === 'weapon' ? BASES.weapon[x.b][5] : offhandKind(x);
  return places(g).flat().filter(x => x.id !== it.id && !x.hid && !x.lock && !x.cor && !x.asc && !x.word && x.rar === it.rar && (it.rar === 3 ? x.u === it.u : kind(x) === kind(it)) && x.il >= it.il && x.gr >= c.fine).sort((a, b) => a.gr - b.gr || a.il - b.il);
}
// What is missing right now, or ''. used: the ids of the donors, or nothing for the least valuable ones.
export function reforgeWait(g, it, used = donors(g, it).slice(0, reforgeCost(g, it).donor).map(x => x.id)) {
  const c = reforgeCost(g, it); if (!g.town) return 'Your hero has to be in town'; if (villageOpen(g) && levelOf(g, 'smithy') < REFORGE.smithy) return `Needs a level ${REFORGE.smithy} smithy`; const can = donors(g, it);
  if (new Set(used).size < c.donor || used.some(id => !can.some(x => x.id === id))) return `Needs ${c.donor} more like it: ${it.rar === 3 ? 'the same unique' : `${sortOf(it)}, the same kind`}, item level ${it.il} or higher and ${c.fine}% roll quality`;
  for (const r in c.runes) if ((g.stones[r] || 0) < c.runes[r]) return 'The runes of its word are missing'; if (g.gold < c.gold) return `${c.gold - g.gold} gold too little`; const iron = villageOf(g).mats.iron || 0; return iron < c.iron ? `${c.iron - iron} iron too little` : '';
}
// Copies for the screen: the item after one reforge.
export const reforged = it => { const l = nextLevel(it), x = structuredClone(it); if (!l) return x; x.asc = { ...x.asc, base: x.asc?.base ?? x.il }; return relevel(x, l); };
// Every number of an item that a higher level can raise: { base, spell, and one for each modifier as 'own:', 'st:' or 'word:' and its key }. `slow` is left out, less of it is better.
function counts(it) {
  const b = baseOf(it), o = {}, add = (at, st) => { for (const k in st) if (k !== 'slow') o[`${at}:${k}`] = st[k]; }; if (it.slot === 'weapon') { o.base = b[2] + b[3]; o.spell = spellBase(it); } else { if (b[2]) o.base = b[2]; if (offhandKind(it) === 'lamp') o.spell = lampBase(it); }
  add('own', it.own); add('st', it.st); add('word', wordGives(it, BEYOND.grows)); return o;
}
// What the step from one state of an item to another does: { up, same }, lists of those names.
export function compare(was, now) { const a = counts(was), b = counts(now), up = Object.keys(b).filter(k => b[k] > (a[k] || 0)); return { up, same: Object.keys(b).filter(k => !up.includes(k)) }; }
// Whether the item would be better at that level.
const betterAt = (it, il) => compare(it, relevel(structuredClone(it), il)).up.length > 0;
// The next reforge raises the item level and nothing else. next: the lowest item level that would improve a number, or null when none does (many modifiers have a highest tier).
const LOOK = 120; // levels to look ahead. The highest gap between two tiers of a modifier is smaller
export function idleReforge(it) { const l = nextLevel(it); if (!l || betterAt(it, l)) return null; for (let i = l + 1; i <= l + LOOK; i++) if (betterAt(it, i)) return { next: i }; return { next: null }; }
// The same for the first reforge after an ascension.
export const idleAscent = it => idleReforge({ ...structuredClone(it), asc: { ...it.asc, base: it.il, up: (it.asc?.up || 0) + 1 } });
export function reforge(g, id, used) {
  const it = holder(g, id); if (!it || reforgeNo(g, it)) return null; used ??= donors(g, it).slice(0, reforgeCost(g, it).donor).map(x => x.id); if (reforgeWait(g, it, used)) return null;
  const c = reforgeCost(g, it), was = structuredClone(it), l = nextLevel(it); K.pay(g, c.gold); if (c.iron) villageOf(g).mats.iron -= c.iron; for (const r in c.runes) if (c.runes[r]) K.give(g, r, -c.runes[r]);
  for (const d of used.slice(0, c.donor)) remove(g, d); it.asc = { ...it.asc, base: it.asc?.base ?? it.il, done: (it.asc?.done || 0) + 1 }; relevel(it, l); return changed(g, it, was, 'reforge');
}
// Takes an item away for good. Its stones go back to the pouch.
function remove(g, id) {
  for (const l of places(g)) { const i = l.findIndex(x => x.id === id); if (i < 0) continue; const [x] = l.splice(i, 1); if (!x.word) for (const s of x.set || []) K.give(g, s, 1); for (const s in g.wait) if (g.wait[s] === id) delete g.wait[s]; return x; } return null;
}
function changed(g, it, was, how) { if (g.anvil?.id === it.id) g.anvil = null; K.seeItem(g, it, true); K.fresh(g); K.emit(g, { k: 'ascend', how, it, was }); return { how, it, was }; }

// ---------- fragments ----------
export const fragmentLevel = il => il - FRAGMENT.reach; // the lowest level of a fragment that works on an item
export const fragmentsFor = (g, il) => Object.entries(purseOf(g).frags).reduce((n, [l, c]) => n + (+l >= fragmentLevel(il) ? c : 0), 0);
export const fragments = g => Object.entries(g.ascend?.frags || {}).map(([l, n]) => ({ l: +l, n })).sort((a, b) => b.l - a.l);
function addFragment(g, l, n, how) { const f = purseOf(g).frags; f[l] = (f[l] || 0) + n; K.emit(g, { k: 'fragment', n, l, how }); }
// The lowest ones that still work go first.
function spend(g, il, n) { const f = purseOf(g).frags; for (const l of Object.keys(f).map(Number).filter(l => l >= fragmentLevel(il)).sort((a, b) => a - b)) { const x = Math.min(n, f[l]); f[l] -= x; n -= x; if (!f[l]) delete f[l]; if (!n) return; } }
// Shards for a win.
export function earn(g, lvl, from) {
  const n = on('fragments') && !g.puzzle && lvl >= FRAGMENT.from ? FRAGMENT.gives[from] || 0 : 0; if (!n) return; const p = purseOf(g); if (from === 'boss') { if (p.at != null && g.tick >= p.at && g.tick - p.at < FRAGMENT.bossEvery * TPS) return; p.at = g.tick; } p.n += n; p.sum += n * lvl; K.emit(g, { k: 'shards', n, all: p.n });
  while (p.n >= FRAGMENT.shards) { const l = Math.floor(p.sum / p.n); p.sum -= l * FRAGMENT.shards; p.n -= FRAGMENT.shards; if (!p.n) p.sum = 0; addFragment(g, l, 1, 'shards'); }
}
// The last boss of a peril fell for the first time.
export function milestone(g, peril, lvl) { if (on('fragments') && FRAGMENT.peril.every && peril % FRAGMENT.peril.every === 0) addFragment(g, lvl, FRAGMENT.peril.n, 'peril'); }
// Why a God-Chosen item can't be broken down, or ''.
export const breakNo = (g, it) => !on('fragments') || !it.asc?.god ? 'Only God-Chosen items hold a fragment' : it.hid ? 'Reveal it first' : it.lock ? 'Unlock it first' : Object.values(g.hero.gear).includes(it) ? 'Take it off first' : !g.town ? 'Your hero has to be in town' : '';
export function breakDown(g, id) { const it = holder(g, id); if (!it || breakNo(g, it)) return null; remove(g, id); addFragment(g, it.il, GOD.gives, 'broken'); K.fresh(g); return { how: 'broken', it, n: GOD.gives }; }

export const ascendCost = it => ASCENSION.cost + ASCENSION.more * (it.asc?.up || 0), refineCost = it => REFINE.cost + REFINE.more * (it.asc?.fine || 0);
const poor = (g, it, n) => { const have = fragmentsFor(g, it.il); return !g.town ? 'Your hero has to be in town' : have < n ? `${n - have} more God Fragment${n - have > 1 ? 's' : ''} of level ${fragmentLevel(it.il)} or higher` : ''; };
export const ascendNo = (g, it) => !on('fragments') ? 'The gods are silent' : it.hid ? 'Reveal it first' : it.cor ? 'Corrupted items are sealed' : !REFORGE.cost[sortOf(it)] ? 'Common items are not worth it' : it.il < REFORGE.from ? `Needs item level ${REFORGE.from}` : nextLevel(it) ? 'Reforge it as far as it goes first' : '';
export const ascendWait = (g, it) => poor(g, it, ascendCost(it));
export function ascend(g, id) { const it = holder(g, id); if (!it || ascendNo(g, it) || ascendWait(g, it)) return null; const was = structuredClone(it); spend(g, it.il, ascendCost(it)); it.asc = { ...it.asc, base: it.il, up: (it.asc?.up || 0) + 1 }; return changed(g, it, was, 'ascend'); }

// The weakest number of an item that can still get better: { k, v, lo, hi, at, set(v) }, or null. A modifier at the end of its tier goes on in the next one.
export function weakest(it) {
  const l = [], add = (k, v, lo, hi, at, set) => { if (v < hi) l.push({ k, v, lo: put(1, v, v + 1 / fine(k), fine(k)), hi, at, set }); };
  if (it.word) { const w = wordOf(it.word); for (const [k, [lo, hi]] of Object.entries(w.st)) add(k, it.wordSt[k], lo, hi, part(it.wordSt[k], lo, hi), v => { it.wordSt[k] = v; }); }
  else {
    const tag = K.itemTag(it.slot, it.b); for (const x of K.rolls(it).lines) {
      if (x.k === 'holes') continue; if (it.rar === 3) { add(x.k, x.v, x.lo, x.hi, part(x.v, x.lo, x.hi), v => { it.st[x.k] = v; }); continue; }
      const a = affixOf(it, x.k, tag); if (!a) continue; const at = x.v / x.best; if (x.v < x.hi) add(x.k, x.v, x.lo, x.hi, at, v => { it.st[x.k] = v; });
      else if (x.tier > 1) { const j = it.ti[x.k] + 1, [lo, hi] = spanAt(x.k, a[4][j], it.il); l.push({ k: x.k, v: x.v, lo: Math.max(lo, x.v), hi, at, set: v => { it.st[x.k] = v; it.ti[x.k] = j; if (a[5]) it.st.slow = clamp(it.st.slow, ...a[5][j]); } }); }
    }
  }
  if (it.fx && it.rar === 3 || it.fx && it.word) for (const id in it.fx) if (EFFECTS[id]) { const [lo, hi] = EFFECTS[id].v; add('fx:' + id, it.fx[id], lo, hi, part(it.fx[id], lo, hi), v => { it.fx[id] = v; }); }
  return l.sort((a, b) => a.at - b.at)[0] || null;
}
export const refineNo = (g, it) => !on('fragments') ? 'The gods are silent' : it.hid ? 'Reveal it first' : it.cor ? 'Corrupted items are sealed' : !it.rar && !it.word ? 'Common items are not worth it' : weakest(it) ? '' : 'Nothing on it can get better';
export const refineWait = (g, it) => poor(g, it, refineCost(it));
export function refine(g, id) {
  const it = holder(g, id); if (!it || refineNo(g, it) || refineWait(g, it)) return null; const was = structuredClone(it), w = weakest(it); spend(g, it.il, refineCost(it)); w.set(K.int(g.rng.shop, w.lo, w.hi)); it.asc = { ...it.asc, fine: (it.asc?.fine || 0) + 1 };
  it.gr = gradeOf(it); if (!it.word) retitle(it);
  return changed(g, it, was, 'refine');
}

// ---------- what falls ----------
// This system has a stream of luck of its own, so switching it on doesn't change what else drops.
const luck = g => g.rng.asc ||= K.seedRng(g.seed ^ g.tick, 9);
function weigh(r, ids) { let x = K.rnd(r) * ids.reduce((n, id) => n + (BLESSINGS[id].weight ?? 1), 0); for (const id of ids) if ((x -= BLESSINGS[id].weight ?? 1) < 0) return id; return ids.at(-1); }
// Gives an item a rank and its blessings.
export function crown(g, it, rank, best = !!it.asc?.god) {
  const r = luck(g), bless = [], can = blessingsFor(it.slot); if (!can.length || !(rank > 0)) return it; for (let i = tierOf(rank).slots; i > 0; i--) { const left = can.filter(id => !bless.some(b => b.id === id)); if (!left.length) break; bless.push({ id: weigh(r, left), q: best ? 100 : K.int(r, blessFloor(rank), 100) }); }
  it.asc = { ...it.asc, tier: rank, bless }; return it;
}
// Makes an item God-Chosen: higher, with every number at its best.
export function choose(g, it) {
  const loot = g.rng.loot, best = x => { x.asc = { ...it.asc, god: 1 }; return relevel(x, x.il + GOD.above, true); }; if (it.rar !== 2) return best(it); g.rng.loot = luck(g);
  const size = x => Object.keys(x.st).filter(k => k !== 'slow').length, full = x => { for (let i = 0; GOD.full && i < 40 && size(x) < 6; i++) { const y = K.makePlain(g, it.il, 2, it.slot, it.b); if (size(y) > size(x)) x = y; } return x; };
  const all = [best(full(structuredClone(it)))]; while (all.length < GOD.picks) all.push(best(full(K.makePlain(g, it.il, 2, it.slot, it.b))));
  g.rng.loot = loot; const { id, hid } = it, x = all.map(x => [x, K.worth(g, x)]).sort((a, b) => b[1] - a[1])[0][0]; for (const k in it) delete it[k]; return Object.assign(it, x, { id, hid });
}
// The first roll for an item that is about to drop: 0, or the rarity it has as a God-Chosen item, 3 or 2.
// lvl: the level it drops at. unique: whether a roll from 0 to 1 would make it a unique, so the chance always follows the game's own. more: how many times the usual chance (`chosen` of a boss). only: a drop that is always this one unique.
export function fate(g, lvl, unique, more = 1, only = false) {
  if (!on('god') || g.puzzle || !GOD.per || lvl < GOD.from || !unique(K.rnd(luck(g)) * GOD.per / (more || 1))) return 0; return !only && K.rnd(luck(g)) < GOD.rares ? 2 : 3;
}
// Every item that falls goes through here once. god: what `fate` said about it, or null when the item has been here before. No luck of the game is used while the parts are off.
export function blessDrop(g, it, god = 0) {
  if (!ASCEND.on || g.puzzle || god === null || it.asc || it.word) return it; const r = luck(g), sort = sortOf(it), top = ASCEND.tiers ? rankAt(it.il) : 0, tier = top && TIERS.chance[sort] && (it.rar || it.holes) && blessingsFor(it.slot).length ? TIERS.chance[sort] : 0;
  if (god && it.rar > 1) choose(g, it); if (tier && K.rnd(r) < tier) crown(g, it, Math.max(1, top - K.int(r, 0, Math.min(TIERS.older, top - 1)))); return it;
}

// ---------- from other players ----------
// The part of an item from somebody else. Writes it on `out`, or gives false. Its other numbers are checked at its level, like those of any item.
export function checkAsc(o, out) {
  const a = o.asc; if (a == null) return true; if (!ASCEND.on || typeof a !== 'object') return false; const x = {}, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  if (a.god != null) { if (a.god !== 1 || out.rar < 2) return false; x.god = 1; } for (const k of ['done', 'up', 'fine']) if (a[k] != null) { if (!whole(a[k], 0, 1e4)) return false; x[k] = a[k]; } if (a.base != null) { if (!whole(a.base, 1, out.il)) return false; x.base = a.base; }
  if (a.tier != null) { if (!whole(a.tier, 1, 1e4) || !Array.isArray(a.bless) || a.bless.length > 3 || new Set(a.bless.map(b => b?.id)).size !== a.bless.length || !a.bless.every(b => Object.hasOwn(BLESSINGS, b?.id) && BLESSINGS[b.id].on[out.slot] && whole(b.q, 0, 100))) return false; x.tier = a.tier; x.bless = a.bless.map(({ id, q }) => ({ id, q })); } else if (a.bless != null) return false;
  out.asc = x; return true;
}
