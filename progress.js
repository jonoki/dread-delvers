// What a hero has done so far: totals, the last 100 runs, the best finds and the achievements. A run is one visit to a zone, a Rift floor or a map, won or lost.
// sim.js calls note(), stamp() and ran(). This file never imports sim.js. The page and everything that needs the hero's build are in progress-page.js.
import { UNIQUES, ZONES, TPS, bossy } from './content.js';
import { LORE } from './numbers.js';

// on: the switch. runs: how many runs are kept. top: how many finds each list shows. rare: how much the rarity counts for a find, from common to unique. eye: boss wins that open the upgrade odds.
export const PROGRESS = { on: true, runs: 100, windows: [10, 100], top: 3, rare: [1, 1.6, 2.6, 3.4], eye: 1 };
export const GOALS4 = { damage: ([d, t]) => d + t / 2, survive: ([d, t]) => t + d / 2, even: ([d, t]) => d + t, find: ([d, t, f]) => f + (d + t) / 2 };
const AIM = { damage: g => g[0], survive: g => g[1], even: g => g[0] + g[1], find: g => g[2] };

// The hero's build is known to the screens only, so they say how to measure what a find adds: (g, it) -> [damage, toughness, magic find], as logarithms, or null.
let gain = null; export const plugGain = f => { gain = f; };

const SUMS = ['runs', 'lost', 'secs', 'kills', 'items', 'rare', 'unique', 'gold', 'cost', 'dealt', 'taken'];
export const fresh = g => ({ from: g?.runs || 0, n: 0, sum: Object.fromEntries(SUMS.map(k => [k, 0])), streak: 0, bestStreak: 0, clean: 0, roll: 0, log: [], finds: [] });
export const progressOf = g => g.prog ||= fresh(g);

// ---------- the best finds ----------
// Item level, rarity and roll in one number. Ten levels are added, so that rarity and roll already count at the start.
export const findScore = it => Math.round((it.il + 10) * PROGRESS.rare[it.rar] * (.5 + Math.max(0, Math.min(100, it.gr || 0)) / 100));
// How much a find helps a goal, or 0 when it doesn't. The goal itself has to grow.
export const gainFor = (f, goal) => f.g && AIM[goal](f.g) > .005 ? Math.max(0, GOALS4[goal](f.g)) : 0;
const inside = (p, f, n) => f.r > p.n - n;
// The best finds of the last n runs and the one under way. goal: one of GOALS4, or nothing for the overall score. n: Infinity for all of them.
export function bestFinds(g, n, goal, most = PROGRESS.top) {
  const p = progressOf(g), rate = goal ? f => gainFor(f, goal) : f => f.s; return p.finds.filter(f => inside(p, f, n) && rate(f) > 0).sort((a, b) => rate(b) - rate(a) || b.r - a.r).slice(0, most);
}
// Forgets every find that can never be shown again: enough later ones are at least as good, in every list it could stand in.
function prune(p) {
  const l = p.finds, keep = new Set(), look = (rate, n) => { const seen = []; for (let i = l.length - 1; i >= 0; i--) { const f = l[i], v = rate(f); if (v <= 0 || !inside(p, f, n)) continue; if (seen.filter(x => x >= v).length < PROGRESS.top) keep.add(f); seen.push(v); } };
  look(f => f.s, Infinity); for (const k in GOALS4) look(f => gainFor(f, k), PROGRESS.runs); p.finds = l.filter(f => keep.has(f));
}
const slim = it => { const { hid, run, lock, stay, auto, cx, seen, no, key, ...o } = it; return structuredClone(o); };
// An unidentified find remembers its run until it is revealed.
export function stamp(g, it) { if (!PROGRESS.on || g.puzzle) return; if (it.hid) it.run = progressOf(g).n + 1; else note(g, it); }
// A find the hero can read. What another player gave doesn't count.
export function note(g, it) {
  if (!PROGRESS.on || g.puzzle || !it || it.hid) return; const p = progressOf(g), r = it.run || p.n + 1; delete it.run; if (it.tr || !it.rar) return;
  if (it.rar > 1) p.roll = Math.max(p.roll, it.gr || 0);
  let v = null; try { v = gain?.(g, it) || null; } catch { /* a build that can't be measured leaves the find in the overall list */ }
  p.finds.push({ r, s: findScore(it), g: v && v.map(x => Math.round(Math.max(-1.4, Math.min(1.4, x)) * 1e4) / 1e4), lvl: g.hero.lvl, z: g.run?.z ?? g.zone, pr: g.peril, it: slim(it) });
  p.finds.sort((a, b) => a.r - b.r); prune(p); check(g);
}

// ---------- runs ----------
// r: the record of a visit from sim.js. A run in the log is [seconds, kills, items, rares, uniques, gold with the worth of the items, 1 when lost].
export function ran(g, r) {
  if (!PROGRESS.on || g.puzzle || r.trial) return; const p = progressOf(g), s = p.sum, n = k => Number.isFinite(r[k]) ? r[k] : 0, gold = Math.round(n('gold') + n('worth') - n('cost'));
  p.n++; s.runs++; s.lost += r.lost ? 1 : 0; for (const k of SUMS.slice(2)) s[k] += Math.round(n(k));
  if (r.lost) p.streak = 0; else if (!r.passed) p.bestStreak = Math.max(p.bestStreak, ++p.streak);
  if (!r.lost && !r.passed && r.kills >= 10 && n('taken') < 1) p.clean++;
  p.log.push([n('secs'), n('kills'), n('items'), n('rare'), n('unique'), gold, r.lost ? 1 : 0]); if (p.log.length > PROGRESS.runs) p.log.shift(); prune(p); check(g);
}
// Averages of the last n runs.
export function lately(g, n) {
  const l = progressOf(g).log.slice(-n), sum = i => l.reduce((a, r) => a + r[i], 0), k = l.length || 1, secs = sum(0);
  return { runs: l.length, won: 100 * (1 - sum(6) / k), secs: secs / k, kills: sum(1) / k, items: sum(2) / k, rare: sum(3) / k, unique: sum(4), hour: secs ? sum(5) / secs * 3600 : 0 };
}

// ---------- achievements ----------
const vals = o => Object.values(o || {}), add = l => l.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0), size = o => Object.keys(o || {}).length;
// [id, name, icon, what the number is, steps, how to read it from a hero]
export const DEEDS = {
  Battle: [
    ['kills', 'Gravefiller', 'attack', 'enemies killed', [100, 1000, 10000, 100000], g => g.kills],
    ['champs', 'Champion breaker', 'strong', 'champions killed', [10, 100, 1000], g => g.champs],
    ['leaders', 'Headhunter', 'leader', 'zone leaders and named enemies killed', [5, 50, 500], g => add(vals(g.leaders)) + add(vals(g.met).map(m => m?.[1]))],
    ['bosses', 'Crownbreaker', 'boss', 'act boss wins', [1, 10, 50, 250], g => g.bossKills],
    ['hand', 'By my own hand', 'hand', 'enemies killed while you play', [50, 500, 5000], g => add(vals(g.book).map(b => b?.hand))],
    ['perfect', 'Not today', 'dodge', 'perfect dodges', [10, 100, 1000], g => add(vals(g.book).map(b => b?.perfect))],
    ['streak', 'On a roll', 'level', 'wins in a row', [10, 50, 200], g => g.prog?.bestStreak],
    ['clean', 'Not a scratch', 'defence', 'zones cleared without losing any life', [1, 10, 50], g => g.prog?.clean],
    ['nemesis', 'Old scores', 'devil', 'nemeses beaten', [1, 5, 25], g => g.nemesis?.beaten],
  ],
  Journey: [
    ['level', 'Seasoned', 'hero', 'hero level', [10, 25, 50, 75, 100], g => g.hero.lvl],
    ['renown', 'Renowned', 'grade', 'Renown rank', [10, 50, 200], g => g.renown?.rank],
    ['runs', 'Long road', 'world', 'zones cleared', [10, 100, 1000, 5000], g => g.runs],
    ['zones', 'Pathfinder', 'move', 'zones reached', [3, ZONES.length], g => (g.unlocked || 0) + 1],
    ['perils', 'Into the dark', 'tough', 'highest peril opened', [2, 5, 10, 50, 100], g => g.perils],
    ['rifts', 'Below the below', 'wind', 'highest level of a finished Rift', [40, 50, 65, 95], g => g.rift?.beat],
    ['trials', 'Proven', 'talents', 'class trials won', [1, 3], g => size(g.hero.trials)],
    ['jobs', 'Hired blade', 'coins', 'bounties finished', [5, 50, 250], g => g.bounty?.done],
  ],
  Treasure: [
    ['rares', 'Magpie', 'rarity', 'rare items found', [10, 100, 1000], g => g.prog?.sum.rare],
    ['uniques', 'Relic hunter', 'find', 'unique items found', [1, 10, 100], g => g.prog?.sum.unique],
    ['codex', 'Archivist', 'book', 'different uniques discovered', [5, 15, 30, UNIQUES.length], g => size(g.codex)],
    ['roll', 'Close to perfect', 'grade', '% best roll on a rare or unique find', [60, 75, 90, 97], g => g.prog?.roll],
    ['gold', 'Heavy pockets', 'gold', 'gold earned on runs', [1000, 50000, 1000000], g => g.prog?.sum.gold],
    ['words', 'Runesmith', 'trait', 'different rune words made', [1, 5, 12], g => size(g.seen?.word)],
  ],
  Home: [
    ['lore', 'Student of monsters', 'search', 'enemy kinds with the damage bonus', [1, 5, 10], g => Object.entries(g.know || {}).filter(([kind, n]) => n >= (bossy({ kind }) ? LORE.few : LORE.steps).edge).length],
    ['village', 'Good neighbor', 'town', 'village building levels', [3, 10, 20], g => add(vals(g.village?.built))],
    ['family', 'Bloodline', 'group', 'ancestors in the family', [1, 3, 5], g => g.family?.folk?.length],
  ],
};
export const ALL = Object.values(DEEDS).flat().map(([id, name, icon, what, steps, read]) => ({ id, name, icon, what, steps: [...new Set(steps)].sort((a, b) => a - b), read }));
const whole = n => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
export const stepsOf = (d, n) => d.steps.filter(s => n >= s).length;
// One achievement: what this hero has, the most any hero has had, and the steps that earned.
export function deed(g, d) { const now = whole(d.read(g)), best = Math.max(now, whole(g.deeds?.[d.id])); return { ...d, now, best, step: stepsOf(d, best), next: d.steps[stepsOf(d, best)] ?? null }; }
export const earned = g => ALL.reduce((n, d) => n + deed(g, d).step, 0), possible = ALL.reduce((n, d) => n + d.steps.length, 0);
// Writes down new bests and tells about new steps. The first look at a hero is quiet, so an old save doesn't start with thirty messages.
export function check(g, quiet) {
  if (!PROGRESS.on || g.puzzle) return; const first = !g.deeds, book = g.deeds ||= {};
  for (const d of ALL) { const n = whole(d.read(g)), was = whole(book[d.id]); if (n <= was) continue; book[d.id] = n; const a = stepsOf(d, was), b = stepsOf(d, n); if (b > a && !first && !quiet) g.ev?.push({ k: 'deed', id: d.id, step: b, at: d.steps[b - 1] }); }
}
// Achievements belong to the player: what one hero earned goes along to the next.
export function carry(g, old) { if (!PROGRESS.on || !old?.deeds) return; const book = g.deeds ||= {}; for (const k in old.deeds) book[k] = Math.max(whole(book[k]), whole(old.deeds[k])); }
export const eyeOpen = g => PROGRESS.on && Math.max(g.bossKills || 0, whole(g.deeds?.bosses)) >= PROGRESS.eye;
export const playTime = g => g.tick / TPS;
