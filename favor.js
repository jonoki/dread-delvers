// Death's Favor: what a retired hero's Renown becomes when it doesn't go into the gift. It buys items for the heroes that follow, one bank for all of them (g.family.favor).
// The base is settled before the player pays, so the page can say whether the hero can wear the item yet. sim.js imports this file, so it never imports sim.js.
import { uniqueFor, classOf } from './class-gear.js'; import { HELD, offhandKind, Own, BASES, WEAPONS, HEROES, HERO, UNIQUES, affixOf, openTiers, tiersOn, spanAt, dropRows, uniqueMake, uniqueBase } from './content.js'; import { TENTHS } from './rebal.js';
import { FAMILY, familyOf, favorOf } from './family.js';
const K = {}; export const plug = o => Object.assign(K, o);

// above: item levels over the hero's. roll: the least overall roll, in percent. unique: the chance of a unique. A God-Chosen item can't come out, since only drops make those.
// tries: how often an item is rolled anew before the weakest modifiers of the best one are improved instead. Reaching 80% by luck alone takes from 30 to more than 12,000 tries, by kind and level.
export const FAVOR = { on: true, cost: lvl => Math.max(1, Math.ceil(lvl / 4)), above: 5, roll: 80, unique: .05, tries: 400 };

export const favorOn = g => FAVOR.on && FAMILY.on && !g.puzzle && !g.hard;
// Rooms keep the family chest shut, and this too.
const opens = g => favorOn(g) && !g.guest && !g.mates;
export const craftLevel = g => g.hero.lvl + FAVOR.above;
export const craftCost = g => FAVOR.cost(g.hero.lvl);
// What can be made: each class of weapon the hero uses, and every other place but charms.
export const crafts = g => [...HEROES[g.hero.cls].likes, ...Object.keys(BASES).filter(k => k !== 'weapon' && k !== 'charm').flatMap(k => k === 'offhand' ? Object.keys(HELD) : k)];
const slotOf = what => WEAPONS[what] ? 'weapon' : HELD[what] ? 'offhand' : what, asks = (slot, b) => Math.min(HERO.maxLevel, BASES[slot][b][1]);
// Always the same choice until something was made, so nobody can look for another base by opening the page again.
const settle = (g, what, n) => { let z = (g.family?.made || 0) + 1; for (const c of `${g.seed}${what}`) z = Math.imul(z ^ c.charCodeAt(0), 0x01000193) >>> 0; return ((z ^ z >>> 15) >>> 0) % n; };
// { what, slot, b, il, cost, level, why }: level is what the item asks for, why says what keeps this hero from wearing it right now, or ''.
// now: the same for the best base the hero can wear by its level, when the first one has to wait.
export function quote(g, what) {
  if (!crafts(g).includes(what)) return null; const slot = slotOf(what), il = craftLevel(g), fits = x => slot === 'weapon' ? x[5] === what : slot !== 'offhand' || (x[4] || slot) === what, best = most => {
    const may = b => BASES[slot][b][1] <= il && asks(slot, b) <= most, meets = b => !K.canWear({ ...g, hero: { ...g.hero, lvl: HERO.maxLevel } }, { id: 0, slot, b, il, rar: 2, st: {}, rq: 1 }), first = l => { const m = l.filter(meets); return m.length ? m : l; }, // types whose attribute the hero has come first
      late = first(il >= Own.TIERS.from ? dropRows(slot, il, fits).filter(may) : []), all = first(dropRows(slot, il, fits, true).filter(may)), top = Math.max(...all.map(b => BASES[slot][b][1])); // from item level 100 on all bases of a place are about equal
    const same = late.length ? late : all.filter(b => BASES[slot][b][1] === top); return same.length ? same[settle(g, what, same.length)] : null; };
  const say = b => { const it = { id: 0, slot, b, il, rar: 2, st: {}, rq: 1 }, level = K.needsLevel(it), rest = K.canWear({ ...g, hero: { ...g.hero, lvl: HERO.maxLevel } }, it); return { what, slot, b, il, cost: craftCost(g), level, why: [level > g.hero.lvl && `needs level ${level}`, rest && rest[0].toLowerCase() + rest.slice(1)].filter(Boolean).join(' and ') }; };
  const b = best(Infinity); if (b == null) return null; const q = say(b); if (q.level > g.hero.lvl) { const x = best(g.hero.lvl); if (x != null) q.now = say(x); } return q;
}
export function craftNo(g, what) { if (!opens(g)) return 'Not here'; const q = quote(g, what); return !q ? 'Not possible' : favorOf(g) < q.cost ? `You need ${q.cost} Favor` : g.bag.length >= K.bagSize(g) ? 'Your bag is full' : ''; }
// The uniques that can come out: none that asks for more than the hero's level or what the player was told.
const uniquesFor = (g, q) => UNIQUES.filter(u => uniqueFor(u[6], g.hero.cls) && u[1] === q.slot && u[3] <= q.il + 1).filter(u => { const b = uniqueBase(u, uniqueMake(u, q.il)); return asks(q.slot, b) <= Math.max(g.hero.lvl, q.level) && (q.slot === 'weapon' ? BASES.weapon[b][5] : offhandKind({ slot: q.slot, b })) === q.what; });

// Rolls until the item is good enough, and keeps the best one.
function reroll(make, tries) { let top = null; for (let i = 0; i < tries; i++) { const it = make(); if (!top || it.gr > top.gr) top = it; if (top.gr >= FAVOR.roll) break; } return top; }
// Rolls the weakest modifier again, better each time, until the whole item is good enough. Every value stays one that the item could have dropped with.
function improve(g, it) {
  const r = g.rng.loot, tag = K.itemTag(it.slot, it.b);
  for (let i = 0; i < 60 && it.gr < FAVOR.roll; i++) {
    const l = K.rolls(it).lines.filter(l => l.v < l.best && affixOf(it, l.k, tag)).sort((a, b) => a.part - b.part)[0]; if (!l) break; const a = affixOf(it, l.k, tag), top = tiersOn(a[4], it.il).at(-1), [lo, hi] = spanAt(l.k, a[4][top], it.il);
    it.st[l.k] = TENTHS.includes(l.k) ? Math.min(hi, Math.max(Math.round(l.v * 10 + 1) / 10, K.int(r, lo, hi))) : Math.max(l.v + 1, K.int(r, lo, hi)); (it.ti ||= {})[l.k] = top; if (a[5]) it.st.slow = Math.min(it.st.slow, a[5][top][1]) < a[5][top][0] ? a[5][top][0] : Math.min(it.st.slow, a[5][top][1]); if (l.k === 'holes') it.holes = it.st.holes; it.gr = K.gradeOf(it);
  }
  if (it.gr < FAVOR.roll && it.br != null) { it.br = Math.max(it.br, 80 + K.int(r, 0, 20)); it.gr = K.gradeOf(it); } return it;
}
// Makes the item and pays for it. early: on the base the hero can wear by its level already. Gives the item, which is in the bag, or null.
export function craft(g, what, early) {
  if (craftNo(g, what)) return null; let q = quote(g, what); if (early) q = q.now || q; const f = familyOf(g), r = g.rng.loot, id = g.nextId; let it = null;
  if (K.rnd(r) < FAVOR.unique) { const can = uniquesFor(g, q); if (can.length) { const u = K.lot(r, can); it = reroll(() => K.makeUnique(g, q.il, u), FAVOR.tries); } }
  if (!it) { const full = () => { let x; do x = K.makePlain(g, q.il, 2, q.slot, q.b); while (x.sk && classOf(x) !== g.hero.cls); return x; }; it = reroll(full, FAVOR.tries); if (it.gr < FAVOR.roll) { for (let i = 0; i < 40 && K.rolls(it).open; i++) { const x = full(); if (K.rolls(x).lines.length > K.rolls(it).lines.length) it = x; } improve(g, it); } }
  it.id = id; g.nextId = id + 1; f.favor -= q.cost; f.made = (f.made || 0) + 1; it.hid = false; it.stay = 1; g.bag.push(it); K.seeItem(g, it); return it;
}
