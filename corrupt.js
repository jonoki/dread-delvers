// Item corruption: at an altar in the village one item is changed for good, for riftglass. The rules, the numbers and the names.
// sim.js lends what it needs here. While the switch is off there is no altar, and an item can't carry a mark.
import { BASES } from './content.js';
import { moving, gradeOf } from './village.js';
import { wordOf, wordSpans } from './sockets.js';
import { rollFx } from './effects.js';
const K = {}; export const plug = o => Object.assign(K, o);

export const CORRUPT = {
  on: true,
  from: 12, // the lowest item level the altar takes
  // What can happen, in percent. It is shown before the player pays.
  odds: { gain: 25, roll: 25, none: 35, turn: 15 },
  // Riftglass: the base, and one more for every `per` item levels up to `top`. Uniques and rune words cost `dear` times as much.
  cost: { base: 15, per: 4, top: 100, dear: 1.5 },
  at: [26, 27], // where the altar stands in the village
};
// The modifiers only corruption gives: the stat, and for each kind of item the least and the most.
// Damage stays small on purpose. The best full set of `more` adds 10%, and a hero who finds that has been very lucky.
export const GIFTS = {
  hunger: { name: 'Red Hunger', k: 'more', on: { weapon: [3, 4], hands: [1, 2], amulet: [1, 2], ring: [1, 1] } },
  breath: { name: 'Last Breath', k: 'cull', on: { weapon: [6, 9], hands: [4, 6] } },
  crowns: { name: 'Hatred of Crowns', k: 'big', on: { weapon: [6, 9], helm: [3, 5], ring: [2, 4] } },
  heart: { name: 'Second Heart', k: 'lifep', on: { body: [5, 8], belt: [3, 5], charm: [1, 2] } },
  skin: { name: 'Dead Skin', k: 'ward', saved: 'less', /* the key in saved items, from before it was a stat of its own */ on: { body: [3, 5], offhand: [3, 5], feet: [2, 3] } },
  veil: { name: 'Black Veil', k: 'cap', on: { offhand: [1, 3], helm: [1, 2], amulet: [1, 2] } },
  weight: { name: 'Buried Weight', k: 'capphys', on: { offhand: [2, 4], body: [2, 4] } },
  shadow: { name: 'Borrowed Shadow', k: 'rollCd', on: { feet: [8, 12], hands: [5, 8] } },
  fear: { name: 'Old Fear', k: 'elite', on: { helm: [5, 8], belt: [4, 6] } },
  luck: { name: 'Grave Luck', k: 'find', on: { ring: [10, 15], belt: [10, 15], charm: [4, 6] } },
  lesson: { name: 'Cruel Lesson', k: 'learn', on: { helm: [4, 6], amulet: [4, 6], charm: [1, 2] } },
  haste: { name: 'Hurried Dead', k: 'move', on: { feet: [4, 6], charm: [1, 2] } },
};
export const giftsFor = slot => Object.keys(GIFTS).filter(id => GIFTS[id].on[slot]);
// Without total damage for an item that raises total armor.
export const giftsOf = it => giftsFor(it.slot).filter(id => GIFTS[id].k !== 'more' || !('armp' in it.st || 'twin' in it.st));
// The gift an item has, as { id, name, k, v, lo, hi }, or null.
export function giftOf(it) { const id = it?.cor?.id, x = GIFTS[id]; if (!x) return null; const [lo, hi] = x.on[it.slot]; return { id, name: x.name, k: x.k, v: it.cor.st[x.saved || x.k], lo, hi }; }

export const altarOpen = g => CORRUPT.on && K.riftOpen(g) && !g.puzzle;
export const corruptCost = it => Math.round((CORRUPT.cost.base + Math.min(it.il, CORRUPT.cost.top) / CORRUPT.cost.per) * (it.rar === 3 || it.word ? CORRUPT.cost.dear : 1));
// Why the altar does not take an item, or ''.
export const corruptNo = it => it.cor ? 'Already corrupted' : it.hid ? 'Reveal it first' : !it.rar && !it.word ? 'Common items hold nothing to corrupt' : it.il < CORRUPT.from ? `Needs item level ${CORRUPT.from}` : it.lock ? 'Unlock it first' : '';

// Every number that can come out differently, as [least, most, write]. The sockets, and a bonus built into a staff, stay.
function numbers(it) {
  if (it.word) { return Object.entries(wordSpans(wordOf(it.word), it)).filter(([, [lo, hi]]) => hi > lo).map(([k, [lo, hi]]) => [lo, hi, v => { it.wordSt[k] = v; }]); }
  return moving(it).flatMap(l => [l, ...(l.with || []).filter(x => x.hi > x.lo)]).map(l => [l.lo, l.hi, v => { it.st[l.k] = v; }]);
}
// An item whose numbers are all fixed has nothing to roll again: that part of the chance goes to "nothing changes".
export function corruptOdds(it) { const o = { ...CORRUPT.odds }; if (!numbers(it).length) { o.none += o.roll; o.roll = 0; } return o; }

function rollAgain(it, roll) {
  for (const [lo, hi, set] of numbers(it)) set(roll(lo, hi));
  if (it.fx) it.fx = rollFx(it.word || it.u, roll); it.gr = gradeOf(it);
}
// Another item of the same kind at the same level: rare, or magic for a charm, because there are no rare ones. Without sockets, which nothing could go into any more.
function another(g, it) {
  const what = it.slot === 'weapon' ? BASES.weapon[it.b][5] : it.slot, loot = g.rng.loot; let x; g.rng.loot = g.rng.shop;
  for (let i = 0; i < 40 && (!x || x.st.holes); i++) x = K.itemOf(g, it.il, 2, what); g.rng.loot = loot; if (x.st.holes) return null; x.hid = false; return x;
}
// Where an item lies: the list or the gear it is in, and its place there. Only what the hero wears or carries goes on the altar.
function spot(g, id) { const i = g.bag.findIndex(x => x.id === id); if (i >= 0) return [g.bag, i]; const s = Object.keys(g.hero.gear).find(k => g.hero.gear[k]?.id === id); return s ? [g.hero.gear, s] : null; }
export const corruptible = g => [...Object.values(g.hero.gear).filter(Boolean), ...g.bag].filter(it => !it.hid && !it.cor && (it.rar || it.word));
// What is missing right now, or ''. Worn gear needs a free place in the bag, because what it turns into may not fit the hero.
export function corruptWait(g, it) {
  return !g.town ? 'Your hero has to be in town' : K.riftOf(g).glass < corruptCost(it) ? `You need ${corruptCost(it) - K.riftOf(g).glass} more riftglass` : spot(g, it.id)?.[0] === g.hero.gear && g.bag.length >= K.bagSize(g) ? 'Worn gear needs one free place in your bag' : '';
}
// Changes an item for good. Gives { how, it, was } or null when it can't be done, and then nothing was paid.
export function corrupt(g, id) {
  const at = altarOpen(g) && spot(g, id), it = at && at[0][at[1]]; if (!it || corruptNo(it) || corruptWait(g, it)) return null;
  // First everything is worked out on a copy. Only then it is paid for and changed, so an error on the way costs nothing.
  const r = g.rng.shop, odds = corruptOdds(it), was = structuredClone(it), roll = (lo, hi) => K.int(r, lo, hi), cost = corruptCost(it);
  let x = K.rnd(r) * 100, how = Object.keys(odds).find(k => (x -= odds[k]) < 0) || 'none', now = it, next = structuredClone(it);
  if (how === 'turn') { const o = another(g, it); if (o) now = next = o; else how = 'none'; }
  next.cor = { k: how };
  if (how === 'gain') { const l = giftsOf(it), gift = l[K.int(r, 0, l.length - 1)], x = GIFTS[gift]; next.cor.id = gift; next.cor.st = { [x.saved || x.k]: roll(...x.on[it.slot]) }; }
  if (how === 'roll') rollAgain(next, roll);
  // Judged beside the rest of the worn gear, in the place of the old item. It is of the same class, so it needs as many hands as that one.
  const off = how === 'turn' && at[0] === g.hero.gear && !!K.canWear(g, now, { ...g.hero.gear, [at[1]]: now }); K.riftOf(g).glass -= cost;
  if (how === 'turn') { if (!it.word) K.giveBack(g, it.set || []); if (off) { delete g.hero.gear[at[1]]; g.bag.push(now); } else at[0][at[1]] = now; K.seeItem(g, now); } else Object.assign(it, next);
  if (g.anvil?.id === id) g.anvil = null; if (now !== it) for (const s in g.wait) if (g.wait[s] === id) delete g.wait[s]; delete now.heat; K.fresh(g); K.emit(g, { k: 'corrupt', how, it: now, was }); return { how, it: now, was };
}

// Puts the altar on the map of the village.
export function placeAltar(g, place, size) {
  if (!altarOpen(g)) return place; const [x, y] = CORRUPT.at; place.props.push({ k: 'altar', x, y }); place.grid[y * size + x] = 0;
  place.people.push({ who: 'altar', id: 'altar', site: 1, name: 'Broken Altar', up: 58, x: x + .5, y: y + .5 }); return place;
}

// The mark of an item that came from another player: only what this altar could have made. Writes it on `out`, or gives false.
export function checkCor(o, out) {
  const c = o.cor; if (c == null) return true; if (typeof c !== 'object' || out.hid || out.il < CORRUPT.from || !(out.rar || out.word) || !Object.hasOwn(CORRUPT.odds, c.k)) return false;
  if (c.k === 'turn' && (out.rar !== (out.slot === 'charm' ? 1 : 2) || out.holes)) return false; if (c.k !== 'gain') { if (c.id != null || c.st != null) return false; out.cor = { k: c.k }; return true; }
  const x = Object.hasOwn(GIFTS, c.id) && GIFTS[c.id], span = x && x.on[out.slot], key = x?.saved || x?.k, v = c.st?.[key]; if (!span || Object.keys(c.st).length !== 1 || !Number.isInteger(v) || v < span[0] || v > span[1]) return false;
  out.cor = { k: 'gain', id: c.id, st: { [key]: v } }; return true;
}
