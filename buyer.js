// Merchants buying for the player: what of their goods is wanted, in which order, and how much gold may go. No screen code here.
//   g.buyer = { on, by: 'loot' | 'equip' | 'both', log: the last purchases,
//     capped: whether one item may cost at most `most`,
//     saving: whether gold stays in reserve, how: 'fixed' (`keep` gold) or 'level' (the price of `times` excellent rares or gambles, `unit`, at the hero's level),
//     first: what goes first when the gold runs short, 'gain' (the biggest upgrade) or 'slots' (the item types in `order`, then the rest) }
// The filters belong to the screens, so they are handed in as `want`: { loot, equip } rules, and goal: { how, skill } while Auto-equip upgrades is on.
import * as S from './sim.js';
import * as G from './gear.js';
import { BUYER } from './content.js';

export const BY = ['loot', 'equip', 'both'], TYPES = ['weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'amulet', 'ring', 'charm'], whole = (n, or = 0) => Number.isFinite(+n) && +n >= 0 ? Math.min(BUYER.top, Math.round(+n)) : or;
// The settings of a hero. A save from before there were any starts switched off. `old` is the simpler switch that did this once, { buy, cap }: whoever used it keeps it.
export function buyer(g, old) {
  const b = g.buyer ||= old?.buy ? { on: true, by: 'loot', capped: true, most: whole(old.cap, BUYER.most), saving: false } : { on: false, by: 'both' };
  b.on = b.on === true; if (!BY.includes(b.by)) b.by = 'both'; b.capped = b.capped === true; b.most = Math.max(1, whole(b.most ?? BUYER.most, BUYER.most));
  b.saving = b.saving !== false; if (b.how !== 'level') b.how = 'fixed'; b.keep = whole(b.keep ?? BUYER.keep, BUYER.keep); if (b.unit !== 'gamble') b.unit = 'rare'; b.times = Math.max(BUYER.times[0], Math.min(BUYER.times[1], whole(b.times, 1)));
  if (b.first !== 'slots') b.first = 'gain'; b.order = (Array.isArray(b.order) ? b.order : []).filter((k, i, l) => TYPES.includes(k) && l.indexOf(k) === i); if (!Array.isArray(b.log)) b.log = []; return b;
}
// What gold is worth at the hero's level, from the shop's and the gambler's own prices: an excellent rare to buy, the same one sold, and one gamble for a piece of armor.
export function worth(g) { const it = { il: g.hero.lvl, rar: 2, gr: BUYER.fine }; return { rare: S.askingPrice(it), sold: S.price(it), gamble: S.gamblePrice(g, 'armour'), dearest: Math.max(...S.GAMBLES.map(k => S.gamblePrice(g, k))) }; }
export function reserve(g) { const b = buyer(g); return !b.saving ? 0 : b.how === 'fixed' ? b.keep : worth(g)[b.unit] * b.times; }
export const limit = g => { const b = buyer(g); return b.capped ? b.most : Infinity; };

// ---------- what is wanted ----------
const own = g => [...g.bag, ...g.stash.flatMap(t => t.items)].filter(i => !i.hid && !S.canWear(g, i, {})).map(i => i.lock ? { ...i, lock: false } : i);
// The one item from the list the hero would wear, or null. With a goal it is the best upgrade for it. Otherwise the equip filter has to say "wear it", and at least one goal has to agree that it is better.
function best(g, want, list) {
  if (want.goal) return outfit(g, want.goal, list);
  let top = null; for (const it of list) {
    if (G.verdict('equip', want.equip, G.about(g, it))?.a !== 'keep') continue;
    for (const how in G.DRESS) { const u = G.upgradeFor(g, how, want.skill, [it]); if (u && (!top || u.sum > top.sum)) top = { ...u, how }; }
  }
  return top;
}
// With a goal the best whole outfit decides, the same one Auto-equip upgrades puts on, so nothing is bought that would stay in the bag. An outfit has to gain half a percent on what the hero could wear without buying.
function outfit(g, { how, skill }, list) {
  const a = G.aimOf(how, skill), worn = Object.values(g.hero.gear).filter(Boolean), mine = [...worn, ...own(g).filter(i => !worn.some(w => w.id === i.id))], look = pool => G.goalGear(g, how, skill, pool); if (!a || !list.length) return null;
  const gear = look([...mine, ...list]), slots = Object.keys(gear).filter(k => list.includes(gear[k])); if (!slots.length) return null;
  const all = o => [G.measure(g, o, a.k, a.el), G.measure(g, o, 'tough')], was = all(look(mine)), now = all(gear); if (now[0] <= was[0] * 1.005 && !(now[0] >= was[0] * .9995 && now[1] > was[1] * 1.005)) return null;
  const gain = (it, slot) => { const x = G.about(g, it, slot), log = (k, el, n = 0) => Math.log(Math.max(n + x.after(k, el), .01) / Math.max(n + G.measure(g, g.hero.gear, k, el), .01)), d = log('dps', skill), t = log('tough'), f = log('find', undefined, 100); return { it, slot, how, sum: (a.strict ? log(a.k, a.el, 1) : { damage: d + t / 2, survive: t + d / 2, even: d + t, find: f + (d + t) / 2 }[a.how]), d: 100 * (Math.exp(d) - 1), t: 100 * (Math.exp(t) - 1), f: 100 * (Math.exp(f) - 1) }; };
  return slots.map(k => gain(gear[k], k)).reduce((x, y) => y.sum > x.sum ? y : x);
}
const dressed = (g, u) => { const gear = { ...g.hero.gear, [u.slot]: u.it }; if (S.twoHanded(u.it)) delete gear.offhand; return { ...G.measured(g, gear), wait: {} }; };
// The hero in the best of what they own already for these places, so nothing is bought that the bag or the stash can do as well.
const HANDS = ['weapon', 'offhand'];
function ready(g, want, slots) { if (want.goal) return { ...G.measured(g, S.planned(g)), wait: {} }; let m = { ...G.measured(g, S.planned(g)), wait: {} }, l = own(g).filter(i => slots.has(i.slot)); for (let i = 0; i < 12; i++) { const u = best(m, want, l); if (!u) break; m = dressed(m, u); l = l.filter(x => x.id !== u.it.id); } return m; }

// Items one filter rule asks for are worth buying once: the best for each place, two rings and three charms. Every unique counts for itself.
const PLACES = { ring: 2, charm: 3 }, place = it => it.rar === 3 ? it.u : it.slot, rank = it => it.rar * 1000 + it.gr;
// What to buy now, best first, within the gold, the price limit and the places left in the bag: { list: [{ it, price, why, u }], total, short: how many more matched but cost too much or had no room }.
export function shopping(g, want) {
  const b = buyer(g), out = [], seen = new Set(), price = S.askingPrice, top = limit(g), order = b.first === 'slots' ? b.order : [], turn = it => { const i = order.indexOf(it.slot); return i < 0 ? order.length : i; }; let gold = g.gold - reserve(g), room = S.bagSize(g) - g.bag.length;
  const goods = S.goods(g).filter(i => !i.hid), pays = it => price(it) <= gold && price(it) <= top && room > 0, add = (it, why, u) => { out.push({ it, price: price(it), why, u }); seen.add(it.id); gold -= price(it); room--; };
  const missed = new Set();
  if (b.by !== 'loot') {
    const l0 = goods.filter(i => !S.canWear(g, i, {}) && (want.goal || best(g, want, [i]))), slots = new Set(l0.flatMap(i => HANDS.includes(i.slot) ? HANDS : i.slot)); // most visits have nothing better, and that is quick to see
    let l = l0, m = l.length ? ready(g, want, slots) : null; while (m) {
      let u = null; for (let i = 0; i <= order.length && !u; i++) { const some = l.filter(x => turn(x) === i); if (some.length) u = best(m, want, some); } if (!u) break; // the biggest upgrade of the first type that has one
      l = l.filter(x => x !== u.it); if (!pays(u.it)) { missed.add(u.it.id); continue; } add(u.it, 'gear', u); m = dressed(m, u); }
    // A later find can push out an earlier one, such as a third good ring. What the whole outfit no longer needs stays with the merchant.
    if (want.goal && out.length > 1) { const w = Object.values(g.hero.gear).filter(Boolean), pool = [...w, ...own(g).filter(i => !w.some(x => x.id === i.id)), ...out.map(o => o.it)], on = Object.values(G.goalGear(g, want.goal.how, want.goal.skill, pool)); for (const o of [...out]) if (!on.includes(o.it)) { out.splice(out.indexOf(o), 1); seen.delete(o.it.id); gold += o.price; room++; } }
  }
  if (b.by !== 'equip') {
    const rule = it => { const r = G.verdict('loot', want.loot, G.about(g, it)); return r?.a === 'ask' ? r : null; }, asked = goods.map(it => ({ it, r: rule(it) })).filter(x => x.r).sort((x, y) => turn(x.it) - turn(y.it) || rank(y.it) - rank(x.it));
    const have = asked.length ? [...Object.values(g.hero.gear).filter(Boolean), ...g.bag, ...g.stash.flatMap(t => t.items), ...out.map(x => x.it)].filter(i => !i.hid && asked.some(x => place(x.it) === place(i))).map(it => ({ it, r: rule(it) })) : [];
    for (const { it, r } of asked) { if (seen.has(it.id) || have.filter(h => h.r === r && place(h.it) === place(it) && rank(h.it) >= rank(it)).length >= (it.rar === 3 ? 1 : PLACES[it.slot] || 1)) continue; if (!pays(it)) { missed.add(it.id); continue; } add(it, 'loot'); have.push({ it, r }); }
  }
  for (const id of seen) missed.delete(id); return { list: out, total: out.reduce((n, x) => n + x.price, 0), short: missed.size };
}

// ---------- buying ----------
// Pays for a list from shopping(). The ids go on g.town.bought, which lasts as long as the visit and is never saved: whatever sells or stashes by itself leaves those alone until the next visit.
export function purchase(g, list, at = Date.now()) {
  const b = buyer(g), got = [], keep = reserve(g), top = limit(g); if (!g.town) return got;
  for (const x of list) { const price = S.askingPrice(x.it); if (g.gold - price < keep || price > top || !S.buy(g, x.it.id)) continue; (g.town.bought ||= []).push(x.it.id); x.it.stay = 1; /* the bag sorting leaves it alone */ got.push({ ...x, price }); b.log.unshift({ at, name: x.it.name, rar: x.it.word ? 'w' : x.it.rar, price, why: x.why, how: x.u?.how }); }
  b.log.length = Math.min(b.log.length, BUYER.log); if (got.length) g.ev?.push({ k: 'bought', n: got.length, gold: got.reduce((n, x) => n + x.price, 0), name: got[0].it.name, rar: got[0].it.word ? 'w' : got[0].it.rar }); return got;
}
export const justBought = (g, it) => !!g.town?.bought?.includes(it.id);
// An automatic visit: called once the flasks, the repair and the mercenary are paid, and again when new goods arrive during it.
export const errand = (g, want) => { if (!g.town || !buyer(g).on) return []; g.town.agent = true; return purchase(g, shopping(g, want).list); };
export const newGoods = (g, want) => g.town?.agent && !g.town.mine ? errand(g, want) : [];
