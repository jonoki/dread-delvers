// How good an item is for any class and build, compared with other finds of its kind and level.
// Every profile is a build: a main attack, and what it wears in the other places (typical good gear, from appraise-data.js). An item is tried on by each of them,
// its result is ranked among many rolled items, and its best rank is ranked once more, so that 1 in 20 finds, and not 1 in 20 for every build, reaches the top 5%.
// tools/appraise-table.mjs measures the numbers in appraise-data.js. Run it again after a change to items, skills or how gear grows. tools/appraise.test.mjs says when that is needed.
import * as S from './sim.js';
import { SKILLS, HEROES, HERO, HERO_TEXT, ZONES, BASES, WEAPON_TEXT, F } from './content.js';
import { beyond, BEYOND } from './numbers.js';
import { DATA } from './appraise-data.js';

// from: the first item level that counts, since before it nearly every find is an upgrade. marks: the overall share, in percent, that a find has to be in for one, two and three stars. show: a build is named when the item is in this share for it.
export const APPRAISE = { on: true, marks: [5, 1, .1], show: 5, from: 10 };
const M = ['might', 'might', 'vigour'], A = ['agility', 'agility', 'vigour'], W = ['focus', 'focus', 'vigour'], B = ['agility', 'agility', 'agility', 'vigour', 'vigour'];
// key: [main attack, weapon type of the typical gear, talents in the order they are raised, attributes, survival instead of damage]
const plan = (main, arm, points, attr, tank) => ({ main, arm, points, attr, tank: !!tank, cls: SKILLS[main].hero });
export const PROFILES = {
  heavy: plan('heavy', 'great', { heavy: 12, craft: 6, arc: 12, lunge: 1 }, M), arc: plan('arc', 'axe', { arc: 12, craft: 6, heavy: 12, wound: 6 }, M), spin: plan('spin', 'axe', { spin: 12, arc: 12, craft: 6, wound: 6 }, M),
  stomp: plan('stomp', 'axe', { stomp: 12, roar: 12, brand: 12, craft: 6 }, M), brand: plan('brand', 'axe', { brand: 12, roar: 12, heavy: 6, craft: 6 }, M), rust: plan('rust', 'axe', { rust: 12, wound: 12, arc: 4, craft: 6 }, M),
  hurl: plan('hurl', 'axe', { hurl: 12, heavy: 12, craft: 6 }, M), topple: plan('topple', 'great', { topple: 12, arc: 12, wound: 6, craft: 6 }, M), stitch: plan('stitch', 'thrust', { stitch: 12, heavy: 12, craft: 6 }, A),
  needle: plan('needle', 'wand', { needle: 12, drench: 6, coat: 1, surge: 4, seeds: 4 }, W), front: plan('front', 'wand', { front: 12, surge: 8, needle: 6, drench: 6, coat: 1, seeds: 8 }, W), hail: plan('hail', 'wand', { hail: 12, needle: 12, seeds: 4, drench: 6, coat: 1 }, W),
  seeds: plan('seeds', 'wand', { seeds: 12, live: 6, burst: 12, coat: 1 }, W), bolt: plan('bolt', 'wand', { bolt: 12, seeds: 4, burst: 8, needle: 8, live: 2, coat: 1 }, W), devil: plan('devil', 'wand', { devil: 12, needle: 1, illwind: 12, tail: 6, coat: 1 }, W), illwind: plan('illwind', 'wand', { illwind: 12, devil: 8, needle: 8, tail: 3, coat: 1 }, W),
  bead: plan('bead', 'bow', { bead: 12, fan: 6, rain: 12, barbs: 6 }, B), pitch: plan('pitch', 'bow', { pitch: 12, deadfall: 12, wire: 6, lime: 4 }, B), swarm: plan('swarm', 'bow', { swarm: 12, murder: 12, wings: 4, bead: 4 }, B),
  reaverT: plan('stitch', 'thrust', { stitch: 12, heavy: 12, craft: 6 }, ['agility', 'vigour', 'vigour'], 1), galeT: plan('needle', 'wand', { needle: 12, drench: 6, coat: 1, surge: 4, seeds: 4 }, ['focus', 'vigour', 'vigour'], 1), rookT: plan('bead', 'bow', { bead: 12, fan: 6, rain: 12, barbs: 6 }, ['agility', 'vigour', 'vigour'], 1),
};
export const KEYS = Object.keys(PROFILES);
const ELEMENT = { needle: 'Frost', hail: 'Frost', front: 'Lightning', seeds: 'Lightning', bolt: 'Lightning', devil: 'Fire', illwind: 'Blight' };
export const nameOf = k => { const p = PROFILES[k], cls = HERO_TEXT[p.cls].name; return p.tank ? `${cls}, survival` : `${ELEMENT[p.main] ? ELEMENT[p.main] + ' ' : ''}${cls}, ${SKILLS[p.main].name}`; };

// ---------- the heroes who try things on ----------
export const LEVELS = [4, 12, 23, 41, 61, 81, 100, 150, 200, 300], ARMOR = ['helm', 'body', 'hands', 'belt', 'feet'];
export const newest = (slot, il, arm) => BASES[slot].map((b, i) => i).filter(i => BASES[slot][i][1] <= il && (!arm || BASES[slot][i][5] === arm)).sort((a, b) => BASES[slot][b][1] - BASES[slot][a][1])[0] ?? 0;
const PLACES = [], places = new Map(); for (let p = 1; p <= 400; p++) for (let z = 0; z < ZONES.length; z++) if (!ZONES[z].boss) PLACES.push([z, p, S.zoneLevel(z, p)]);
// A hero of this build, without gear, at the level that fits item level il.
export function bare(k, il) {
  const p = PROFILES[k], lvl = Math.min(HERO.maxLevel, Math.max(1, il)), g = S.newGame(1, p.cls), h = g.hero, learn = id => { for (const n of SKILLS[id].needs || []) if (!h.skills[n]) learn(n); if (!h.skills[id]) S.learn(g, id); };
  h.gear = {}; g.bag = []; h.lvl = lvl; h.skillPts = lvl - 1 + 2 * Math.min(3, 1 + Math.floor(lvl / 20)); h.attrPts = 5 * (lvl - 1); for (let a = 0; h.attrPts > 0; a++) S.addAttr(g, p.attr[a % p.attr.length]);
  // The main attack always counts, also at levels where it can't be learned yet: a find is kept for later.
  for (const id in p.points) { learn(id); while ((h.skills[id] || 0) < p.points[id] && S.canLearn(g, id)) S.learn(g, id); } if (!h.skills[p.main]) h.skills[p.main] = 1;
  const at = places.get(il) || PLACES.reduce((a, b) => Math.abs(b[2] - il) < Math.abs(a[2] - il) ? b : a); places.set(il, at); g.zone = at[0]; g.peril = at[1]; g.run = null; g.d = null; return g;
}
const mix = (a, b, x) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = (a[k] || 0) * (1 - x) + (b[k] || 0) * x; return o; };
export function worn(k, il) {
  const l = DATA.gear[k], i = Math.max(0, LEVELS.findLastIndex(x => x <= il)), j = Math.min(LEVELS.length - 1, i + 1), x = i === j ? 0 : Math.max(0, Math.min(1, (il - LEVELS[i]) / (LEVELS[j] - LEVELS[i]))), st = mix(l[i], l[j], x), arm = mix(DATA.arms[k][i], DATA.arms[k][j], x), up = Math.max(1, beyond(il) / beyond(LEVELS.at(-1)));
  for (const o of [st, arm]) for (const s in o) if (BEYOND.grows.includes(s)) o[s] *= up; else if (s === 'acc' && il > LEVELS.at(-1)) o[s] *= il / LEVELS.at(-1); return { st, arm };
}
// How much this hero is worth with an item on, as a logarithm, or null when the build has no use for it. Weapon and shield exclude each other as in the game.
const made = new Map();
function trier(k, il) {
  const key = `${k}:${il}`, had = made.get(key); if (had) return had; const p = PROFILES[k], g = bare(k, il), { st, arm } = worn(k, il), at = Math.min(il, 101);
  const plates = { owna: (st.owna || 0) / (S.twoHanded({ slot: 'weapon', b: newest('weapon', at, p.arm) }) ? 5 : 6) }; delete st.owna; // the pool of all pieces, shared out again
  const gear = { charm: { id: -1, slot: 'charm', b: 0, rar: 1, il, st }, weapon: { id: -2, slot: 'weapon', b: newest('weapon', at, p.arm), rar: 2, il, st: arm } }; for (const s of ARMOR) gear[s] = { id: -3, slot: s, b: newest(s, at), rar: 2, il, st: { ...plates } };
  if (!S.twoHanded(gear.weapon)) gear.offhand = { id: -4, slot: 'offhand', b: newest('offhand', at), rar: 2, il, st: { ...plates } };
  const two = { ...gear }; delete two.offhand; const f = it => {
    if (it.slot === 'offhand' && !gear.offhand) return null; if (it.slot === 'weapon' && (!HEROES[p.cls].likes.includes(S.armOf(it)) || !S.armed(g, p.main, { weapon: it }))) return null;
    const own = { ...(it.slot === 'weapon' && S.twoHanded(it) ? two : gear), [it.slot === 'charm' ? 'charm2' : it.slot]: it }, w = S.judged(g, own, p.main); return p.tank ? Math.log(w.tough) + .25 * Math.log(Math.max(w.dps, .01)) : Math.log(Math.max(w.dps, .01)) + .5 * Math.log(w.tough);
  };
  const zero = f({ id: -5, slot: 'charm', b: 0, rar: 1, il, st: {} }); const o = { f, zero }; if (made.size > 1500) made.clear(); made.set(key, o); return o;
}
// What counts is the find as it dropped: stones, rune words and corruption came later.
// A shield is judged as if it could be worn: the builds here don't put points into Might for it.
const found = it => ({ ...it, rq: undefined, st: it.st, set: [], word: undefined, wordSt: undefined, cor: undefined });
// A build can use what asks for an attribute that it raises, and is taken to have enough of it. Shields are judged by everybody.
export function scores(it, il = it.il) { const x = found(it), o = {}, need = it.slot === 'offhand' ? null : S.needsAttr(it); for (const k of KEYS) { if (need && Object.keys(need).some(a => !PROFILES[k].attr.includes(a))) continue; const t = trier(k, il), n = t.f(x); if (n != null && Number.isFinite(n)) o[k] = n - t.zero; } return o; }

// ---------- the ranks ----------
// Marks measured at these item levels, right at the start and the end of each stretch in which the same modifier tiers can roll.
export const GRID = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 28, 31, 33, 37, 41, 42, 46, 51, 56, 61, 62, 66, 71, 76, 81, 82, 86, 91, 99, 100, 105, 115, 120, 125, 140, 150, 170, 200, 300, 500, 1000], FINE = 500; // marks are kept in 1/FINE
export const SHARES = [50, 15, 5, 1.5, .3], TOPS = [20, 10, 5, 2, 1, .3, .1]; // shares in percent
const lg = Math.log10, spot = il => { const t = Math.min(GRID.at(-1), Math.max(1, il)), i = GRID.findLastIndex(x => x <= t), j = Math.min(GRID.length - 1, i + 1); return [i, j, i === j ? 0 : (t - GRID[i]) / (GRID[j] - GRID[i])]; };
// The share of finds that reach v, from marks for some shares. Between marks and past the last one it goes on as a straight line of the logarithm.
export function shareAt(marks, shares, v) {
  let i = marks.findIndex(m => m > v); if (i === 0) return shares[0] * (1 + Math.min(1, (marks[0] - v) / Math.max(1e-6, marks.at(-1) - marks[0]))) ; if (i < 0) i = marks.length - 1;
  const lo = i - 1, a = marks[lo], b = marks[i], gap = Math.max(b - a, (marks.at(-1) - marks[0]) * .02, 1e-5); return Math.max(.001, 10 ** (lg(shares[lo]) + (lg(shares[i]) - lg(shares[lo])) * (v - a) / gap));
}
// Each row is kept as its first mark and the steps from there.
const row = l => { if (!l) return null; let n = 0; return l.map(v => n += v); };
const between = (t, il) => { const [i, j, x] = spot(il), a = row(t[i]), b = row(t[j]); return a && b ? a.map((v, n) => (v * (1 - x) + b[n] * x) / FINE) : null; };
export const buildShares = it => { const o = {}, s = scores(it); for (const k in s) { const m = DATA.marks[it.slot]?.[k], l = m && between(m, it.il); if (l) o[k] = shareAt(l, SHARES, s[k]); } return o; };
export const bestOf = o => -lg(Math.min(100, ...Object.values(o)) / 100);
const fits = it => it && it.st && BASES[it.slot]?.[it.b] && it.il >= APPRAISE.from && it.rar > 0;
const cache = new WeakMap(), sign = it => { let n = it.il * 31 + it.b; for (const k in it.st) n = n * 7 % 1e9 + it.st[k]; return n; };
function rank(it) {
  if (!APPRAISE.on || !fits(it)) return null; const s = sign(it), had = cache.get(it); if (had?.s === s) return had.r;
  let r = null; const o = buildShares(it); if (Object.keys(o).length) { const top = shareAt(between(DATA.tops[it.slot], it.il), TOPS, bestOf(o)); r = { tier: APPRAISE.marks.filter(m => top <= m).length, top, o }; }
  cache.set(it, { s, r }); return r;
}
// Many items at once, as in a full stash, would hold up the picture. peek answers at once: undefined while an item waits for its turn, and then `done` is told.
const queue = new Set(); let timer = 0, done = null; export const plugDone = f => { done = f; };
function work() { const t = performance.now(); timer = 0; for (const it of queue) { queue.delete(it); rank(it); if (performance.now() - t > 6) break; } if (queue.size) timer = setTimeout(work, 12); else done?.(); }
export function peek(it) { if (!APPRAISE.on || !fits(it)) return 0; const had = cache.get(it); if (had?.s === sign(it)) return had.r?.tier || 0; queue.add(it); timer ||= setTimeout(work, 0); return undefined; }
export const tierOf = it => rank(it)?.tier || 0;
// top: the overall share in percent. builds: the builds it is among the best for, best first.
export function appraise(it) { const r = rank(it); return r && !it.hid ? { tier: r.tier, top: r.top, builds: Object.entries(r.o).filter(([, p]) => p <= APPRAISE.show).sort((a, b) => a[1] - b[1]).map(([k, top]) => ({ key: k, name: nameOf(k), top })) } : null; }
