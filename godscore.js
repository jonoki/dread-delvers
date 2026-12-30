// The item score (Oki, 30 Dec 2026): what an item brings, next to the best item of its kind that could exist at its level. 100 points for each item level, so a perfect rare of item level 100 has 10,000.
// Three scores: damage, survival and balanced. The best item is looked for each time from the game's own tables: the best base, 3 prefixes and 3 suffixes that may stand together, each in its best tier at its highest roll (a charm: one of each).
// Helms, body armor and weapons of a class count with their class skill at its most, so no plain rare can pass the best one.
// So new modifiers, tiers and values count by themselves. Used by the item box, and by the simulations as a yardstick: score, best, setScore.
import * as S from './sim.js';
import { SKILLS, HERO, EFFECTS, HEROES, ZONES, MONSTERS, BASES, AFFIXES, RETIRED, Own, STAVES, dropRows, openTiers, spanAt, offhandKind, rootOf, staffEl, staffRange } from './content.js';
import { pair } from './kinds.js';
import { CLASSGEAR, GEAR } from './class-gear-data.js'; import { classesFor, skillsFor } from './class-gear.js';
import { PLANS, planNext } from './plans.js';
import { PROFILES, KEYS, ARMOR, bare, worn, nameOf, newest } from './appraise.js';

// All numbers here are Claude's suggestions.
export const SCORE = {
  on: true, each: 100, // points for each item level
  // elite: the part of a fight that goes against champions, leaders and bosses. ace: the part of the damage right after a perfect dodge. Both measured in simulated visits.
  elite: .2, ace: .05,
  leech: .06, leechMost: .6, // toughness for each percent of damage returned as life, and the most of it
};
// Which part of a hero's damage each skill of a build does, and `all`: the whole damage next to the main skill's calculated damage a second. Measured in fights against one and five standing targets
// at levels 50 to 200 by future/item-score/shares.mjs. Burning, poison and bleeding are left out, since they follow the hits. Measure again after a change to skills or suggested builds.
const PARTS = {
  heavy: { all: 1.6, heavy: 0.62, spin: 0.20, lunge: 0.09, stomp: 0.07, brand: 0.03 },
  arc: { all: 5.0, spin: 0.36, arc: 0.25, stomp: 0.14, heavy: 0.14, brand: 0.11 },
  spin: { all: 6.9, spin: 0.40, arc: 0.23, stomp: 0.14, heavy: 0.11, brand: 0.11 },
  stomp: { all: 7.4, stomp: 0.43, spin: 0.29, heavy: 0.28 },
  brand: { all: 3.0, brand: 0.53, stomp: 0.18, arc: 0.16, heavy: 0.13 },
  rust: { all: 3.8, rust: 0.40, heavy: 0.15, hurl: 0.14, stomp: 0.12, brand: 0.10, arc: 0.08 },
  hurl: { all: 1.5, hurl: 0.61, spin: 0.21, lunge: 0.09, stomp: 0.08 },
  topple: { all: 9.4, topple: 0.34, arc: 0.20, heavy: 0.20, stomp: 0.14, brand: 0.12 },
  stitch: { all: 3.0, stitch: 0.45, arc: 0.18, heavy: 0.16, lunge: 0.09, stomp: 0.07, brand: 0.05 },
  needle: { all: 2.4, needle: 0.48, front: 0.35, hail: 0.09, seeds: 0.05, surge: 0.03 },
  front: { all: 8.2, front: 0.52, needle: 0.24, hail: 0.14, seeds: 0.06, surge: 0.04 },
  hail: { all: 7.9, hail: 0.35, front: 0.31, needle: 0.25, surge: 0.10 },
  seeds: { all: 8.1, burst: 0.29, front: 0.25, seeds: 0.22, needle: 0.16, hail: 0.08 },
  bolt: { all: 6.8, bolt: 0.57, front: 0.19, needle: 0.11, hail: 0.07, burst: 0.07 },
  devil: { all: 8.2, devil: 0.33, front: 0.31, needle: 0.18, hail: 0.13, surge: 0.05 },
  illwind: { all: 16.8, devil: 0.43, front: 0.19, illwind: 0.17, needle: 0.12, hail: 0.10 },
  bead: { all: 1.3, bead: 0.59, fan: 0.23, rain: 0.18 },
  pitch: { all: 8.9, deadfall: 0.41, pitch: 0.27, wire: 0.25, bead: 0.04, swarm: 0.03 },
  swarm: { all: 1.5, bead: 0.40, swarm: 0.35, rain: 0.16, pin: 0.09 },
};
// Effects of uniques that no formula for a skill knows: [skills, how much more]. The one of Sick Day counts by its roll, for a hero whose enemies are nearly always poisoned and soaked or burning.
const BESIDE = { 'hear-ye': [null, () => .15], 'going-round': [null, v => v / 100 * 1.6, 'illwind'], 'first-thunder': [['needle'], () => .25], 'left-behind': [['wire'], () => .3] };
export const GOALS = ['damage', 'survival', 'balanced'];
const FIGHTERS = KEYS.filter(k => !PROFILES[k].tank);
export const BUILDS = { damage: FIGHTERS, survival: KEYS.filter(k => PROFILES[k].tank), balanced: FIGHTERS };
// Survival builds come with one weapon type only, so weapons are judged by every build for it.
const buildsFor = (it, goal) => goal === 'survival' && it.slot === 'weapon' ? KEYS : BUILDS[goal];
const VALUE = { damage: w => w.dps, survival: w => w.tough, balanced: w => w.dps * w.tough };

// What an item is compared with: weapons with their own type, shields, lamps and reliquaries each with their own, everything else with its place.
export const kindOf = it => it.slot === 'weapon' ? S.armOf(it) : it.slot === 'offhand' ? offhandKind(it) : it.slot;
const slotFor = kind => BASES[kind] ? kind : ['lamp', 'relic', 'offhand'].includes(kind) ? 'offhand' : 'weapon';
const MOBS = [...new Set(ZONES.filter(z => !z.boss).flatMap(z => z.mons))], PLAIN = MOBS.find(k => { const t = MONSTERS[k]; return !t.im?.length && !t.half?.length && t.el === 'phys'; });

// ---------- the hero who tries things on: a build in typical good gear of the item's level ----------
// The build with the points of the game's own plan for its main skill.
const pupils = new Map();
function taught(k, il) {
  const p = PROFILES[k], g = bare(k, il), h = g.hero; if (p.tank || !PLANS[p.main]) return g; const key = `${k}:${h.lvl}`, had = pupils.get(key); if (had) { h.skills = { ...had }; h.skillPts = 0; g.d = null; return g; }
  h.skills = {}; h.skillPts = h.lvl - 1 + 2 * Math.min(3, 1 + Math.floor(h.lvl / 20)); g.d = null; for (let id, n = 0; h.skillPts > 0 && n < 400 && (id = planNext(g, p.main)); n++) { S.learn(g, id); h.put = id; g.d = null; }
  if (!h.skills[p.main]) h.skills[p.main] = 1; g.d = null; pupils.set(key, { ...h.skills }); return g;
}
const heroes = new Map();
export function trier(k, il, kind) {
  const key = `${k}:${il}:${kind}`, had = heroes.get(key); if (had) return had; const p = PROFILES[k], slot = slotFor(kind), g = taught(k, il), { st, arm } = worn(k, il), at = Math.min(il, 101), typical = slot === 'weapon' ? kind : p.arm;
  const main = { id: -2, slot: 'weapon', b: newest('weapon', at, typical), rar: 2, il, st: arm }, two = S.twoHanded(main), plates = { owna: (st.owna || 0) / (two ? 5 : 6) }, rest = { ...st }; delete rest.owna;
  const gear = { charm: { id: -1, slot: 'charm', b: 0, rar: 1, il, st: rest }, weapon: main }; for (const s of ARMOR) gear[s] = { id: -3, slot: s, b: newest(s, at), rar: 2, il, st: { ...plates } }; if (!two) gear.offhand = { id: -4, slot: 'offhand', b: newest('offhand', at), rar: 2, il, st: { ...plates } };
  // An item for the other hand is tried with a weapon that leaves the hand free.
  if (slot === 'offhand' && two) gear.weapon = null;
  const place = slot === 'charm' ? 'charm2' : slot; delete gear[place]; const foe = { kind: PLAIN, lvl: Math.max(1, il), fix: MOBS, mods: [], hp: 1, max: 1 };
  const parts = p.tank ? null : PARTS[k], ids = parts ? Object.keys(parts).filter(id => id !== 'all' && (id === p.main || g.hero.skills[id])) : [p.main], share = Object.fromEntries(ids.map(id => [id, parts ? parts[id] : 1])), sum = ids.reduce((n, id) => n + share[id], 0);
  // What each skill does in a second. Changed skills count for that skill alone.
  const each = w => ids.map(id => { const m = w.m; if (!S.armed(m, id)) return 0; let n = S.skillDamage(m, id, foe)?.dps || 0; const turn = w.s.turn?.[id]; if (turn?.id) n *= 1 + (EFFECTS[turn.id].crowd || 0); for (const e in BESIDE) { const [l, f, only] = BESIDE[e], v = w.s.fx?.[e]; if (v && (!l || l.includes(id)) && (!only || m.hero.skills[only])) n *= 1 + f(v); } return n; });
  const usual = each(S.tested(g, { ...gear, weapon: main }, false)), first = usual[ids.indexOf(p.main)] * (parts?.all || 1) || 1;
  // The whole hero's damage, 1 for the typical one. Every skill counts by its part.
  const whole = w => { const l = each(w); return l.reduce((n, x, i) => n + (usual[i] ? share[ids[i]] / sum * x / usual[i] : 0), 0) + w.s.blast / first; };
  const see = (it, goal) => { const w = S.tested(g, it ? { ...gear, [place]: it } : gear, goal !== 'damage'), s = w.s; return { dps: goal === 'survival' ? 1 : Math.max(1e-6, whole(w) * (1 + SCORE.elite * (s.big || 0) / 100) * (1 + SCORE.ace * (s.aceDmg || 0) / 100)), tough: w.tough * (1 + Math.min(SCORE.leechMost, SCORE.leech * (PROFILES[k].cls === 'gale' ? s.sleech : s.leech))) }; };
  const o = { g, see, none: see(null, 'balanced') }; if (heroes.size > 400) heroes.clear(); heroes.set(key, o); return o;
}
// What an item adds for a goal, as a share of what the hero has without it.
export const gain = (t, it, goal) => VALUE[goal](t.see(it, goal)) / VALUE[goal](t.none) - 1;
const usable = (k, it) => { const p = PROFILES[k]; if (it.slot === 'weapon' && (!HEROES[p.cls].likes.includes(S.armOf(it)) || SKILLS[p.main].arms && !SKILLS[p.main].arms.includes(S.armOf(it)))) return false; if (it.slot === 'offhand' && S.twoHanded({ slot: 'weapon', b: newest('weapon', 1, p.arm) })) return false; const need = it.slot === 'offhand' ? null : S.needsAttr({ ...it, rq: 1 }); return !need || Object.keys(need).every(a => p.attr.includes(a)); };

// ---------- the best item there could be ----------
const bests = new Map(), clash = (k, st) => k in st || Own.clash(k, st);
export function best(k, kind, il, goal) {
  const key = `${k}:${kind}:${il}:${goal}`, had = bests.get(key); if (had !== undefined) return had; const slot = slotFor(kind), t = trier(k, il, kind), cap = slot === 'charm' ? 1 : 3, rar = slot === 'charm' ? 1 : 2;
  const rows = (slot === 'weapon' ? dropRows(slot, il, x => x[5] === kind) : dropRows(slot, il)).filter(b => kindOf({ slot, b }) === kind), shells = [];
  for (const b of rows) {
    const it = { id: -9, slot, b, rar, il, st: {}, ti: {}, ed: 2, ...(slot !== 'weapon' && BASES[slot][b][2] ? { br: 100 } : {}) }; if (!usable(k, it)) continue;
    const owns = slot === 'weapon' && ['staff', 'wand'].includes(kind) ? Object.keys(STAVES).map(e => ({ [STAVES[e]]: staffRange(il, kind)[1] })) : pair(slot, rootOf(it)) || [null]; for (const own of owns) shells.push(own ? { ...it, own } : it);
  }
  if (!shells.length) { bests.set(key, null); return null; }
  const value = it => gain(t, it, goal), top = l => l.reduce((a, b) => b[1] > a[1] ? b : a);
  const fill = shell => {
    const tag = S.itemTag(slot, shell.b), el = slot === 'weapon' && staffEl(shell), all = []; AFFIXES.forEach((a, i) => { if (RETIRED[i] || !a[1].includes(tag) || a[0] === 'holes' || a[4][0][0] > il) return; const ti = openTiers(a[4], il).at(-1); if (kind === 'staff' && /^[tni](fire|cold|storm|blight)$/.test(a[0]) && a[0].slice(1) !== el) return; all.push({ k: a[0], side: a[2], v: spanAt(a[0], a[4][ti], il)[1], ti, slow: a[5]?.[ti][0] }); });
    const made = l => { const it = { ...shell, st: {}, ti: {} }; for (const x of l) { it.st[x.k] = x.v; it.ti[x.k] = x.ti; if (x.slow != null) { it.st.slow = x.slow; it.ti.slow = x.k; } } return it; }, plain = value(shell);
    // Modifiers that do nothing for this goal by themselves are left out. A few only work next to others, such as critical damage, so they are tried on a full item too.
    const alone = all.map(x => [x, value(made([x])) - plain]).filter(x => x[1] > 1e-7).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const fits = (l, x) => l.filter(y => y.side === x.side).length < cap && !(x.slow != null && l.some(y => y.slow != null)) && !clash(x.k, made(l).st);
    const climb = l => { let v = value(made(l)); for (let turn = 0; turn < 8; turn++) { let to = null;
      for (const x of alone) { if (l.some(y => y === x)) continue; if (fits(l, x)) { const w = value(made([...l, x])); if (w > (to?.v ?? v) + 1e-9) to = { v: w, l: [...l, x] }; }
        else for (let i = 0; i < l.length; i++) { const r = l.filter((_, j) => j !== i); if (!fits(r, x)) continue; const w = value(made([...r, x])); if (w > (to?.v ?? v) + 1e-9) to = { v: w, l: [...r, x] }; } }
      if (!to) break; ({ l, v } = to); } return [made(l), v]; };
    const first = side => { const l = []; for (const x of alone) if (x.side === side && fits(l, x)) l.push(x); return l; }, greedy = []; for (const x of alone) if (fits(greedy, x)) greedy.push(x);
    return top([climb(greedy), climb([...first('s'), ...first('p')])]);
  };
  // The class version of a piece also brings the most levels it can have, to the skill that gains most from them.
  if (CLASSGEAR && il >= GEAR.from) { const cls = PROFILES[k].cls; for (const it of [...shells]) if (classesFor(slot, it.b).includes(cls)) { const l = skillsFor(cls, slot, il).map(id => { const x = { ...it, sk: [id, GEAR.most] }; return [x, value(x)]; }); if (l.length) shells.push(top(l)[0]); } }
  // The bases are told apart bare first, and only those close to the best one get modifiers.
  const bare1 = shells.map(x => [x, value(x)]).sort((a, b) => b[1] - a[1]), l = bare1.filter((x, i) => !i || i < 3 && 1 + x[1] > .97 * (1 + bare1[0][1])).map(x => fill(x[0])), r = top(l), o = r[1] > 1e-6 ? { it: r[0], gain: r[1] } : null; if (bests.size > 6000) bests.clear(); bests.set(key, o); return o;
}

// ---------- the score ----------
// The item without the stones in its sockets, which can go into any item. A rune word and corruption belong to it.
const plain = it => ({ ...it, rq: undefined, ...(it.word ? {} : { set: [] }) });
export const fits = it => !!(SCORE.on && it && !it.hid && it.st && BASES[it.slot]?.[it.b] && (it.rar > 0 || it.word));
// One goal of one build: { v, part, over, build }. v: 0 to 100 times the item level. part: next to the best item. Uniques, rune words, corrupted and Celestial items can pass a perfect rare: v stays at the most,
// and over says how much stronger the whole hero is with it than with the best one, as a share (for balanced: the mean of damage and toughness).
export function scoreFor(it, goal, k) {
  if (!usable(k, it) || it.sk && !S.suits(bare(k, it.il), it)) return null; const kind = kindOf(it), b = best(k, kind, it.il, goal), now = 1 + gain(trier(k, it.il, kind), plain(it), goal);
  // Where no rare brings anything for a goal, such as damage on boots, only something that clearly does has a score.
  if (!b && now < 1.05) return null; const part = b ? Math.max(0, (now - 1) / b.gain) : 2, up = now / (1 + (b?.gain || 0)); return { v: Math.round(SCORE.each * it.il * Math.min(1, part)), part, over: part > 1 ? (goal === 'balanced' ? Math.sqrt(up) : up) - 1 : 0, build: k };
}
const ahead = (a, b) => a.v - b.v || a.over - b.over;
// { damage, survival, balanced }, each { v, part, build } for the build it is best for, or null. builds: only these, such as the one a simulated hero plays.
export function score(it, builds = null) { if (!fits(it)) return null; const o = {}; for (const goal of GOALS) o[goal] = (builds || buildsFor(it, goal)).map(k => scoreFor(it, goal, k)).filter(Boolean).reduce((a, b) => !a || ahead(b, a) > 0 ? b : a, null); return o; }
// A whole set for one build: the average of its items, for each goal. A yardstick for tests: 100 times the item level is a set of perfect rares.
export function setScore(gear, k) { const l = Object.values(gear).filter(fits), o = { n: l.length }; for (const goal of GOALS) { const v = l.map(it => scoreFor(it, goal, k)).filter(Boolean); o[goal] = v.length ? Math.round(v.reduce((n, x) => n + x.v, 0) / v.length) : 0; } return o; }
export { nameOf };

// ---------- for tests: the best set there could be ----------
// Every place filled with the best item for a goal, for the class's build k with weapon type arm: { weapon, helm, ... }. The items are judged one by one, so a set tuned as a whole can be a little better.
export function bestSet(k, il, goal = 'balanced', arm = PROFILES[k].arm) {
  const kinds = { weapon: arm, helm: 'helm', body: 'body', hands: 'hands', belt: 'belt', feet: 'feet', amulet: 'amulet', ring: 'ring', ring2: 'ring', charm: 'charm', charm2: 'charm', charm3: 'charm' }, out = {}; let id = 8e8;
  const add = (s, kind) => { const b = best(k, kind, il, goal) || best(k, kind, il, 'balanced'); if (b) out[s] = { ...structuredClone(b.it), id: id++, name: 'Best possible', gr: 100, hid: false }; }; for (const s in kinds) add(s, kinds[s]);
  if (!S.twoHanded(out.weapon)) { const l = ['offhand', 'lamp', 'relic'].map(x => [x, best(k, x, il, goal)]).filter(x => x[1]).sort((a, b) => b[1].gain - a[1].gain); if (l[0]) add('offhand', l[0][0]); } return out;
}

// ---------- for the item box ----------
// The first look at an item takes up to a second of searching, so it is done in small steps. peek answers at once: undefined while an item waits for its turn, and then `done` is told.
const known = new WeakMap(), sign = it => JSON.stringify([it.slot, it.b, it.il, it.rar, it.br, it.st, it.own, it.sk, it.fx, it.word, it.wordSt, it.cor, it.asc]);
const queue = new Map(); let timer = 0, done = null; export const plugScored = f => { done = f; };
function work() {
  const t = performance.now(); timer = 0; do { const [it, q] = queue.entries().next().value || []; if (!it) break; const [goal, k] = q.jobs.pop() || []; if (goal) { let x = null; try { x = scoreFor(it, goal, k); } catch { /* an item from another version has no score */ } if (x && (!q.o[goal] || ahead(x, q.o[goal]) > 0)) q.o[goal] = x; } if (!q.jobs.length) { queue.delete(it); known.set(it, { s: q.s, o: q.o }); } } while (performance.now() - t < 12);
  if (queue.size) timer = setTimeout(work, 4); else done?.();
}
export function peekScore(it) {
  if (!fits(it)) return null; const s = sign(it), had = known.get(it); if (had?.s === s) return had.o;
  if (queue.get(it)?.s !== s) queue.set(it, { s, o: Object.fromEntries(GOALS.map(k => [k, null])), jobs: GOALS.flatMap(goal => buildsFor(it, goal).map(k => [goal, k])) }); timer ||= setTimeout(work, 0); return undefined;
}
const TITLE = { damage: 'Damage', survival: 'Survival', balanced: 'Balanced' }, num = v => v.toLocaleString('en-US'), past = x => x ? Math.round(100 * x.over) : 0;
// The three scores in a row, for the item box.
export function scoreRow(it) {
  if (!fits(it)) return ''; const o = peekScore(it);
  return `<div class="gods" role="group" aria-label="Item score">${GOALS.map(k => { const x = o?.[k]; return `<span class="${past(x) ? 'past' : ''}"><small>${TITLE[k]}</small><b>${o === undefined ? '…' : x ? num(x.v) : '–'}${past(x) ? ` <em>+${past(x)}%</em>` : ''}</b><i><u style="width:${x ? Math.min(100, Math.round(100 * x.part)) : 0}%"></u></i></span>`; }).join('')}</div>`;
}
// The same with words, under "How it scores".
export function scoreSays(it) {
  if (!fits(it)) return ''; const o = peekScore(it), kind = it.slot === 'charm' ? 'charm' : 'rare item';
  return `<p class="soft small">The item score is ${SCORE.each} points for each item level, so the best ${kind} of this type that could drop at item level ${it.il} would have ${num(SCORE.each * it.il)}. It counts all skills of a build, each by its usual part of the damage. When a unique or rune word is better than that, the percent says how much stronger the whole hero is with it. Movement speed, magic find and the like don't count.${o ? ` ${GOALS.filter(k => o[k]?.v > 0).map(k => `${TITLE[k]}: ${past(o[k]) ? `${past(o[k])}% stronger than with the best` : `${Math.round(100 * Math.min(1, o[k].part))}% of the best`}, for ${nameOf(o[k].build)}.`).join(' ')}` : ''}</p>`;
}
