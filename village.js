// The village: materials, buildings and what they offer. It belongs to all heroes, so ui.js hands `g.village` on like the stash. The lamps burn in the chapel for whoever is out fighting. A tempered item still to decide on stays with its hero.
// sim.js asks here at a few places. While the switch is off nothing is made and every answer is the one that changes nothing.
import { gradeSpecial, wordRanges } from './itemscore.js'; import { ZONES, LEADERS, NAMED, MONSTERS, TPS } from './content.js';
import { HOME, tripsOn, MATS, GATHER, LEVELS, BUILDINGS, MARKET, TEMPER, LAMPS, TROPHIES, RANKS } from './home.js';
const K = {}; export const plug = o => Object.assign(K, o);

export const newVillage = () => ({ mats: Object.fromEntries(Object.keys(MATS).map(k => [k, 0])), built: {}, heads: {}, hung: [], floors: 0 });
export const villageOn = () => HOME.village, villageOpen = g => HOME.village && (g.unlocked >= 1 || !!g.village?.any); // a new hero finds what the others built
// Also credits what this hero beat before there was a village, once.
export function villageOf(g) {
  const v = g.village ||= newVillage(); if (g.headed) return v; g.headed = 1; const add = (id, n) => { if (n > 0) v.heads[id] = (v.heads[id] || 0) + n; };
  for (const id in g.leaders) add(id, g.leaders[id]); for (const id in g.met) add(id, g.met[id][1]); const late = Object.values(g.bosses || {}).reduce((a, b) => a + b, 0); for (const id in g.bosses) add(id, g.bosses[id]); add('toll', (g.bossKills || 0) - late); return v;
}
export const buildings = () => Object.keys(BUILDINGS).filter(k => !BUILDINGS[k].trips || tripsOn());
export const levelOf = (g, id) => HOME.village && (!BUILDINGS[id].trips || HOME.trips) ? g.village?.built[id] || 0 : 0;

// ---------- materials ----------
export function give(g, mat, n) { const v = villageOf(g); v.mats[mat] = (v.mats[mat] || 0) + n; return n; }
export const matOf = z => Object.keys(MATS).find(k => MATS[k].from.includes(ZONES[z].theme)) || 'stone';
export const haulOf = (z, peril) => ZONES[z].boss ? GATHER.boss : GATHER.clear + Math.min(GATHER.most, peril - 1);
// A zone was cleared, or a floor of the rift.
export function gather(g, floor) {
  if (!HOME.village) return; const v = villageOf(g), first = !v.any, mat = floor ? ['stone', 'timber', 'iron'][v.floors++ % 3] : matOf(g.zone), n = give(g, mat, floor ? GATHER.floor : haulOf(g.zone, g.peril)); v.any = 1; K.emit(g, { k: 'haul', mat, n, first });
}

// ---------- building ----------
export function costOf(g, id) { const b = BUILDINGS[id], l = LEVELS[levelOf(g, id)]; return l ? { gold: l.gold, mats: Object.fromEntries([[b.main, l.main], [b.second, l.second], ['bronze', l.bronze || 0]].filter(x => x[1])) } : null; }
// What is missing for the next level: { gold, mats }, or null when there is none.
export function lacks(g, id) { const c = costOf(g, id); if (!c) return null; const v = villageOf(g), mats = Object.fromEntries(Object.entries(c.mats).map(([k, n]) => [k, n - (v.mats[k] || 0)]).filter(x => x[1] > 0)), gold = Math.max(0, c.gold - g.gold); return gold || Object.keys(mats).length ? { gold, mats } : null; }
export const canBuild = (g, id) => villageOpen(g) && !!costOf(g, id) && !lacks(g, id);
export function build(g, id) {
  if (!buildings().includes(id) || !g.town || !canBuild(g, id)) return false; const v = villageOf(g), c = costOf(g, id); K.pay(g, c.gold); for (const k in c.mats) v.mats[k] -= c.mats[k];
  v.built[id] = levelOf(g, id) + 1; if (g.shop && id === 'market') g.shop.until = Math.min(g.shop.until, g.tick); K.renewTown(g); K.emit(g, { k: 'built', id, lvl: v.built[id] }); return true;
}
// Adds the yard with its buildings to the map of the village.
export function settle(g, place, size) {
  if (!villageOpen(g)) return place; const fill = (l, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l[y * size + x] = 1; };
  const open = new Uint8Array(size * size); fill(open, 18, 31, 33, 39); for (let i = 0; i < open.length; i++) if (open[i] && !place.ground[i]) place.ground[i] = place.grid[i] = 1;
  fill(place.road, 21, 28, 22, 35); fill(place.road, 20, 35, 31, 35);
  for (const id of buildings()) {
    const b = BUILDINGS[id], [x, y] = b.at, l = levelOf(g, id); for (const [k, dx, dy] of l ? b.show.slice(1, l + 1).flat() : b.show[0]) { place.props.push({ k, x: x + dx, y: y + dy }); place.grid[(y + dy) * size + x + dx] = 0; }
    place.people.push({ who: id, id, site: l, x: x + 1.5, y: y + 1.5 });
  }
  return place;
}

// ---------- the market ----------
export const shelves = g => MARKET.more[levelOf(g, 'market')];
export const restockPrice = g => Math.round(MARKET.price * g.hero.lvl * MARKET.times ** (g.shop?.paid || 0));
export const canOrder = g => levelOf(g, 'market') >= 3;
// New goods for gold, half of them of one kind if one is asked for. The time until the merchant's own goods stays the same.
export function restock(g, kind = null) {
  if (!g.town || !levelOf(g, 'market') || (kind && (!canOrder(g) || !K.wants(g).includes(kind)))) return false; K.goods(g); const p = restockPrice(g); if (g.gold < p) return false; K.pay(g, p);
  const paid = (g.shop.paid || 0) + 1; g.shop = { until: g.shop.until, items: K.stock(g, MARKET.rar, kind, MARKET.order), paid }; K.emit(g, { k: 'goods' }); return true;
}

// ---------- the smithy ----------
const holder = (g, id) => g.bag.find(i => i.id === id) || Object.values(g.hero.gear).find(i => i?.id === id) || null;
export const temperable = g => [...Object.values(g.hero.gear).filter(Boolean), ...g.bag].filter(it => !temperNo(g, it));
// The numbers of an item that can move: [{ k, v, lo, hi }]. Sockets stay as they are.
export const moving = it => K.rolls(it).lines.filter(l => l.hi > l.lo && l.k !== 'holes');
// Why an item can't be tempered, or ''.
export function temperNo(g, it) {
  if (it.hid) return 'Reveal it first'; if (it.cor) return 'Corrupted items are sealed'; if (it.asc?.god) return 'Its numbers are at their best'; if (!it.rar) return 'Common items have nothing to temper'; if (it.word) return 'Rune words keep their numbers'; if (it.rar === 3 && levelOf(g, 'smithy') < TEMPER.unique) return `Uniques need a level ${TEMPER.unique} smithy`; return moving(it).length ? '' : 'Its numbers can\'t change';
}
export function temperCost(it, held) { const m = held ? TEMPER.hold : 1; return { gold: Math.round((5 + it.il) * TEMPER.price[it.rar] * (1 + TEMPER.again * (it.heat || 0)) * m), iron: TEMPER.iron[it.rar] }; }
// Rolls the numbers again. The item stays as it is until the player takes the new ones, so nothing is ever lost but the price.
export function temper(g, id, held = null) {
  const it = holder(g, id), v = villageOf(g); if (!g.town || !levelOf(g, 'smithy') || !it || temperNo(g, it)) return null; const can = moving(it), kept = held && levelOf(g, 'smithy') >= TEMPER.holdAt && can.length > 1 && can.some(l => l.k === held) ? held : null, c = temperCost(it, kept);
  if (g.gold < c.gold || v.mats.iron < c.iron) return null; K.pay(g, c.gold); v.mats.iron -= c.iron; it.heat = (it.heat || 0) + 1;
  const st = { ...it.st }; for (const l of can) if (l.k !== kept) st[l.k] = K.int(g.rng.shop, l.lo, l.hi); g.anvil = { id, st, gr: gradeOf({ ...it, st }) }; return g.anvil;
}
export const gradeOf = it => { if (it.word) return gradeSpecial(it, wordRanges(it), it.wordSt); if (!it.rar) return 0; const r = K.rolls(it); return Math.round(r.base + (r.main?.adds || 0) + r.lines.reduce((n, l) => n + l.adds, 0)); };
export function anvil(g) { const a = g.anvil, it = a && holder(g, a.id); if (a && !it) g.anvil = null; return it ? { it, ...a } : null; }
export function takeTemper(g, yes) { const a = anvil(g); if (!a) return false; g.anvil = null; if (yes) { a.it.st = a.st; a.it.gr = a.gr; g.d = null; } return true; }

// ---------- the chapel ----------
const MIN = 60 * TPS;
// All heroes share the lamps. What a hero from before had lit joins them once, and the longest ones stay.
function lampsOf(g) {
  const v = villageOf(g), old = g.lamps, l = v.lamps ||= { on: [], want: [], auto: old?.auto ?? true, keep: old?.keep ?? LAMPS.usual }; if (!old) return l; delete g.lamps;
  for (const x of old.on || []) { const was = l.on.find(o => o.id === x.id); if (was) was.t = Math.max(was.t, x.t); else l.on.push({ ...x }); } l.on = l.on.sort((a, b) => b.t - a.t).slice(0, Math.max(1, LAMPS.places[levelOf(g, 'chapel')]));
  if (!l.want.length) l.want = [...(old.want || [])]; return l;
}
const burning = g => g.lamps ? lampsOf(g) : g.village?.lamps;
export const lamps = g => ({ ...lampsOf(g), places: LAMPS.places[levelOf(g, 'chapel')], mins: LAMPS.mins[levelOf(g, 'chapel')] });
export const lampPrice = g => LAMPS.price * g.hero.lvl;
export const lampOpen = (g, id) => levelOf(g, 'chapel') >= LAMPS.kinds[id].at;
// Percent a lamp adds to what a shrine of the same kind does.
export const glow = (g, id) => HOME.village && burning(g)?.on.some(l => l.id === id && l.t > 0) ? LAMPS.kinds[id].n : 0;
function light(g, id) { const l = lampsOf(g), s = lamps(g), p = lampPrice(g); if (g.gold < p) return false; K.pay(g, p); const was = l.on.find(x => x.id === id); if (was) was.t = s.mins * MIN; else { l.on.push({ id, t: s.mins * MIN }); while (l.on.length > s.places) l.on.shift(); } K.emit(g, { k: 'lamp', id }); return true; }
export function lightLamp(g, id) { if (!g.town || !LAMPS.kinds[id] || !lampOpen(g, id)) return false; if (!light(g, id)) return false; const l = lampsOf(g); l.want = [...l.want.filter(x => x !== id), id].slice(-lamps(g).places); return true; }
export function setLamps(g, o) { const l = lampsOf(g); if ('auto' in o) l.auto = !!o.auto; if (LAMPS.keep.includes(o.keep)) l.keep = o.keep; }
// On an automatic visit: the lamps the player chose are lit again when they are nearly out.
export function renewLamps(g) { const l = burning(g); if (!HOME.village || !l?.auto || !levelOf(g, 'chapel')) return; for (const id of l.want) if (!((l.on.find(x => x.id === id)?.t || 0) > LAMPS.early * MIN) && g.gold - lampPrice(g) >= l.keep) light(g, id); }
// They burn down only while the hero is out fighting.
export function burn(g) { const l = burning(g); if (!l?.on.length || !HOME.village) return; for (const x of l.on) x.t--; if (l.on.some(x => x.t <= 0)) l.on = l.on.filter(x => x.t > 0); }

// ---------- the trophy hall ----------
const nameOf = id => (LEADERS.find(l => l.id === id) || NAMED.find(n => n.id === id) || MONSTERS[id])?.name;
export const hooks = g => levelOf(g, 'hall');
export const rankOf = wins => RANKS.findLastIndex(r => wins >= r.wins);
export const trophyGift = (id, wins) => { const [k, n] = TROPHIES[id], r = rankOf(wins); return { k, v: Math.round(n * RANKS[Math.max(0, r)].times) }; };
// Every trophy there is: who, how often it was beaten, what it gives now, and the wins that make it better.
export const trophies = g => { const v = villageOf(g); return Object.keys(TROPHIES).filter(nameOf).map(id => { const wins = v.heads[id] || 0; return { id, name: nameOf(id), wins, ...trophyGift(id, wins), rank: rankOf(wins), next: RANKS[rankOf(wins) + 1]?.wins || null, up: v.hung.slice(0, hooks(g)).includes(id) }; }); };
export function hang(g, id) {
  const v = villageOf(g); if (!g.town || !hooks(g)) return false; if (v.hung.includes(id)) v.hung = v.hung.filter(x => x !== id); else { if (!(v.heads[id] > 0) || v.hung.length >= hooks(g)) return false; v.hung.push(id); } g.d = null; return true;
}
// Adds what hangs there to the hero's stats.
export function honours(g, s) { const v = g.village; if (!HOME.village || !v?.hung.length) return; for (const id of v.hung.slice(0, hooks(g))) if (TROPHIES[id] && v.heads[id] > 0) { const t = trophyGift(id, v.heads[id]); s[t.k] += t.v; } }
export function slain(g, m, boss) { if (!HOME.village) return; const id = m.lead || m.named || (boss ? m.kind : null); if (!TROPHIES[id]) return; const v = villageOf(g), was = v.heads[id] || 0; v.heads[id] = was + 1; if (rankOf(was + 1) !== rankOf(was)) { g.d = null; if (hooks(g)) K.emit(g, { k: 'trophy', id, name: nameOf(id), rank: rankOf(was + 1) }); } }
