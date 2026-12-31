// A hero made on the spot: a class, a level, talents and attributes, with gear that fits them. No time is played for it, so any level is ready at once.
// The same seed and the same choices always give the same hero.
import * as S from './sim.js';
import { HEROES, HERO, SKILLS, BASES, ZONES, HIRE } from './content.js';

const total = o => Object.values(o || {}).reduce((n, x) => n + x, 0);
export const attrPoints = lvl => HERO.perLevel.attr * (lvl - 1);
// Points in the order a growing hero could have spent them: each level takes the wanted skill that is furthest behind. What can't be learned at all stays out.
export function orderOf(cls, skills, lvl = HERO.maxLevel) {
  const g = S.newGame(1, cls), h = g.hero, out = [], left = { ...skills }; Object.assign(h, { skills: {}, lvl: 1, skillPts: 1 });
  for (; h.lvl <= lvl && total(left) > 0; h.lvl++, h.skillPts++) while (h.skillPts > 0) {
    const can = Object.keys(left).filter(k => left[k] > 0 && SKILLS[k] && S.canLearn(g, k)).sort((a, b) => SKILLS[b].req * 9 + left[b] - SKILLS[a].req * 9 - left[a])[0]; if (!can) break;
    h.skills[can] = (h.skills[can] || 0) + 1; h.skillPts--; left[can]--; out.push(can);
  }
  return out;
}
// Attribute points in small portions, so that a growing hero gets a bit of each.
export function attrOrder(points, step = 5) { const left = { ...points }, out = []; while (total(left) > 0) for (const k in left) if (left[k] > 0) { const n = Math.min(step, left[k]); left[k] -= n; if (out.at(-1)?.k === k) out.at(-1).n += n; else out.push({ k, n }); } return out; }

// The skill to choose gear for: the first of the attacks that does damage.
export const mainOf = (g, hits = []) => hits.find(k => SKILLS[k] && g.hero.skills[k] && S.skillDamage(g, k)?.hit) || Object.keys(g.hero.skills).filter(k => !SKILLS[k].passive && S.skillDamage(g, k)?.hit).sort((a, b) => g.hero.skills[b] - g.hero.skills[a])[0] || 'basic';
// Rare gear for every place: of `tries` finds the one that is best for damage and for staying alive together.
export function dressUp(g, main, il, tries = 10) {
  const h = g.hero, arms = SKILLS[main]?.arms || HEROES[h.cls].likes, worth = gear => { const w = S.judged(g, gear, main); return Math.max(w.dps, .01) * w.tough; };
  for (const slot of ['weapon', 'offhand', 'body', 'helm', 'hands', 'belt', 'feet', 'amulet', 'ring', 'ring2', 'charm', 'charm2', 'charm3']) {
    if (slot === 'offhand' && S.twoHanded(h.gear.weapon)) continue; const kind = slot.replace(/\d/, ''); let best = null, most = -1;
    let at = il, bases = kind === 'weapon' ? weaponBases(g, arms, il) : [];
    for (let i = 0; i < tries || (!best && i < tries * 8); i++) {
      // Nothing this hero can wear at this item level: look lower.
      if (i && i % tries === 0) { at = Math.max(1, Math.round(il * (1 - .13 * i / tries))); if (kind === 'weapon') bases = weaponBases(g, arms, at); }
      const it = S.makeItem(g, at, 2, kind, bases.length ? bases[i % bases.length] : undefined); it.hid = false; if (S.canWear(g, it) || !S.suits(g, it)) continue;
      const n = worth({ ...h.gear, [slot]: it }); if (n > most) { most = n; best = it; }
    }
    if (best) h.gear[slot] = best;
  }
  g.d = null;
}
// The four newest weapons that this hero is able to hold.
function weaponBases(g, arms, il) { return BASES.weapon.map((b, n) => n).filter(n => arms.includes(BASES.weapon[n][5]) && BASES.weapon[n][1] <= Math.min(il, g.hero.lvl)).sort((a, b) => BASES.weapon[b][1] - BASES.weapon[a][1]).filter(n => { const it = S.makeItem(g, il, 0, 'weapon', n); return !S.canWear(g, it) && S.suits(g, it); }).slice(0, 4); }

// o: { cls, lvl, skills, attr: points above the start, hits, seed }
export function madeHero({ cls, lvl, skills = {}, attr = {}, hits = [], seed = 1, main }) {
  const g = S.newGame(seed, cls), h = g.hero; Object.assign(h, { lvl, xp: 0, skills: {}, gear: {} }); g.bag = [];
  for (const k of Object.keys(attr)) if (k in h.attr) h.attr[k] += attr[k];
  // Zone leaders and bosses give talent points besides the levels, so a build may hold a few more than its level alone.
  h.skillPts = Math.max(lvl, Math.min(total(skills), lvl + 24)); S.usePoints(g, { skills, attr: h.attr }); h.skillPts = 0; h.attrPts = 0;
  dressUp(g, main || mainOf(g, hits), lvl); return g;
}
// The door of the hardest usual zone that is still no higher than the hero.
export function sendOut(g, under = 1) {
  const all = ZONES.flatMap((z, i) => z.boss ? [] : Array.from({ length: 40 }, (_, p) => ({ z: i, p: p + 1, lvl: S.zoneLevel(i, p + 1) }))), want = Math.max(1, g.hero.lvl - under), at = all.filter(x => x.lvl <= want).sort((a, b) => b.lvl - a.lvl || a.p - b.p)[0] || all[0];
  g.unlocked = ZONES.length - 1; for (const z in ZONES) g.way[z] = 1; g.bossKills = 1; g.whole = g.perils = Math.max(2, at.p); S.setPeril(g, at.p); g.policy = 'route'; g.route = [at.z]; g.zone = at.z; g.run = null; return at;
}
// A companion with gear of the same level.
export function bringHelp(g, id = 'hesper') { if (!S.hire(g, id)) return; for (const slot of HIRE.slots) for (let i = 0; i < 6; i++) { const it = S.makeItem(g, g.hero.lvl, 2, slot); it.hid = false; if (S.mercFits(id, it)) { g.bag.push(it); S.giveGear(g, it.id); break; } } g.bag = []; }
