// Zone maps as loot. A map is one visit to a zone at the level it was found at or above, with modifiers of its own: dangers, which are the handicaps of the pacts, and boons.
// (maps.js builds the floor of a zone, this file has nothing to do with it.) sim.js asks at a few places. While the switch is off no map ever drops, and nothing of it shows.
// Lists and maps are replaced, never changed in place, because the game also asks a copy of itself where it would go next.
import { ZONES, NAMED } from './content.js'; import { PACT, PACT_TEXT, nextPact, worth } from './pact.js';
const K = {}; export const plug = o => Object.assign(K, o);

// on: the switch. from: boss wins before maps drop. drop: the chance for each kill of an ordinary enemy, times `weight` for the others. hold: how many the hero keeps.
// plus: how many levels above its zone a map is found at, and the most it can be raised to. tries: how often one can be entered.
// more: percent more rare items and gold by rarity, on top of what the dangers bring. dangers, boons: how many a map of each rarity has. rolled: chances of a plain, magic and rare map.
// cache: items waiting for whoever clears it, by rarity, rolled like those of a champion.
// cost: prices of raising the level (for each level it then has), of the next rarity, and of other modifiers, in prices of a rare item of that level.
export const CHART = {
  on: true, from: 1, drop: .003, weight: { champion: 3, leader: 8, boss: 25 }, hold: 30, plus: [0, 2], most: 5, tries: 2,
  more: [5, 10, 20], dangers: [0, 1, 3], boons: [0, 1, 2], rolled: [.55, .35, .1], cache: [1, 2, 3], merge: 3,
  cost: { deep: 1.5, rare: [4, 8], turn: 2 }, risky: ['cruel', 'iron', 'thin', 'raw', 'burst', 'swift'],
  boon: { graves: { size: 40 }, host: { times: 2.5 }, hoard: { n: 3 }, gild: { more: 100 }, lore: { more: 30 }, veins: { times: 2.5 }, lair: {} },
};
const B = CHART.boon;
export const BOON_TEXT = {
  graves: ['Full graves', `Packs are ${B.graves.size}% bigger`], host: ['Proud host', `Champions lead packs ${B.host.times} times as often`], hoard: ['Hoard', `${B.hoard.n} more chests`], gild: ['Gilded', `Twice the gold`],
  lore: ['Old lore', `${B.lore.more}% more experience`], veins: ['Deep veins', `Gems and runes drop ${B.veins.times} times as often`], lair: ['Lair', 'A unique enemy is always there'],
};
export const BOONS = Object.keys(B), CHART_RAR = ['Plain', 'Magic', 'Rare'];
export const chartsOpen = g => CHART.on && g.bossKills >= CHART.from;
export const chartsOf = g => g.charts ||= [];
const autoOf = g => g.chartAuto ||= { on: false, over: 2, shun: [] };
export { autoOf as chartAuto };
export const chartName = m => `${ZONES[m.z].name} map`;
export const chartLevel = m => K.zoneLevel(m.z, m.peril) + m.plus;
export const inChart = g => !!(CHART.on && g.chart) || !!g.run?.chart;
export const chartMore = m => CHART.more[m.rar] + worth(m.ids);

// ---------- making and changing one ----------
const some = (r, list, n) => { const l = [...list], out = []; while (n-- > 0 && l.length) out.push(...l.splice(Math.floor(K.rnd(r) * l.length), 1)); return out; };
const boonsFor = z => BOONS.filter(k => k !== 'lair' || NAMED.some(n => n.zone === z));
const roll = (r, m) => ({ ...m, ids: some(r, CHART.risky, CHART.dangers[m.rar]), boons: some(r, boonsFor(m.z), CHART.boons[m.rar]) });
export function makeChart(g, r = g.rng.loot, rar) {
  const zones = ZONES.map((_, i) => i).filter(i => !ZONES[i].boss && K.canReach(g, i)), z = zones[Math.floor(K.rnd(r) * zones.length)], x = K.rnd(r), [p, m] = CHART.rolled, peril = Math.max(1, Math.min(K.perilOpen(g), Math.round(K.perilHere(g))));
  return roll(r, { id: g.nextId++, z, peril, plus: K.int(r, ...CHART.plus), rar: rar ?? (x < p ? 0 : x < p + m ? 1 : 2), tries: CHART.tries });
}
const rank = m => m.rar * 1000 + chartLevel(m), put = (g, m) => { g.charts = [...chartsOf(g), m]; };
export const chartSale = m => K.price({ il: chartLevel(m), rar: m.rar });
// A full case lets go of its worst map for gold.
export function takeChart(g, m) { put(g, m); if (g.charts.length > CHART.hold) { const worst = [...g.charts].sort((a, b) => rank(a) - rank(b))[0]; sellChart(g, worst.id); } K.emit(g, { k: 'chart', z: m.z, rar: m.rar, lvl: chartLevel(m) }); }
export function sellChart(g, id) { const m = chartsOf(g).find(m => m.id === id); if (!m) return 0; g.charts = g.charts.filter(o => o !== m); const n = chartSale(m); g.gold += n; return n; }
const base = m => K.price({ il: chartLevel(m), rar: 2 });
// Gold for one more level, for the next rarity and for other modifiers. null when it can't be done.
export const chartCost = (m, how) => how === 'deep' ? m.plus < CHART.most ? Math.round(base(m) * CHART.cost.deep * (m.plus + 1)) : null : how === 'rare' ? m.rar < 2 ? Math.round(base(m) * CHART.cost.rare[m.rar]) : null : m.rar ? Math.round(base(m) * CHART.cost.turn) : null;
export function workChart(g, id, how) {
  const m = chartsOf(g).find(m => m.id === id), n = m && chartCost(m, how), r = g.rng.shop; if (n == null || g.gold < n) return false;
  g.gold -= n; const now = how === 'deep' ? { ...m, plus: m.plus + 1 } : roll(r, { ...m, rar: m.rar + (how === 'rare' ? 1 : 0) }); g.charts = g.charts.map(o => o === m ? now : o); return true;
}
// Three maps of one rarity become one of the next, for the deepest of their zones. The three lowest go in.
export const mergeable = (g, rar) => rar < 2 && chartsOf(g).filter(m => m.rar === rar).length >= CHART.merge;
export function mergeCharts(g, rar) {
  if (!mergeable(g, rar)) return null; const l = g.charts.filter(m => m.rar === rar).sort((a, b) => rank(a) - rank(b)).slice(0, CHART.merge), top = l.at(-1), made = roll(g.rng.shop, { ...top, id: g.nextId++, rar: rar + 1, tries: CHART.tries });
  g.charts = [...g.charts.filter(m => !l.includes(m)), made]; return made;
}

// ---------- going in and out ----------
const start = (g, m) => { g.chart = { ...m, tries: m.tries - 1, back: { zone: g.zone, peril: g.peril } }; g.charts = g.charts.filter(o => o.id !== m.id); g.zone = m.z; g.peril = m.peril; g.losses = 0; };
export function openChart(g, id) {
  const m = chartsOf(g).find(m => m.id === id); if (!m || !chartsOpen(g) || g.guest) return false; K.leaveRift(g); leaveChart(g); if (g.run) K.leaveLoot(g); g.run = null; g.town = null; start(g, m); K.emit(g, { k: 'chartin', z: m.z }); return true;
}
// The way back: true when the hero was in a map. The route goes on where it stopped.
export function home(g) { const c = g.chart; if (!c) return false; g.zone = c.back.zone; g.peril = c.back.peril; g.chart = null; g.d = null; return true; }
// A defeat, a dead end or leaving early. The map comes back for another try, or is used up.
export function fail(g, why) {
  const c = g.chart; if (!c) return false; home(g); g.run = null; g.losses = 0; const { back, ...m } = c; if (m.tries > 0) put(g, { ...m, sore: K.myLevel(g) }); K.emit(g, { k: 'chartend', why, z: c.z, left: m.tries }); return true;
}
export function leaveChart(g) { if (!g.chart || g.guest) return false; if (g.run) K.leaveLoot(g); g.town = null; return fail(g, 'left'); }
// Changes to the route or the peril while the hero is in a map only count for later.
export function aside(g, change) {
  const { run, town, losses, chart } = g; home(g); const zone = g.zone, out = change(); g.chart = { ...chart, back: { zone: g.zone ?? zone, peril: g.peril } }; Object.assign(g, { run, town, losses, zone: chart.z, peril: chart.peril, d: null }); return out;
}
// A hero on rules opens maps by itself when the player wants that: the lowest first, none with a danger the player avoids, and one that beat it only after a level more.
// At the highest hero level the hardest zone it has cleared stands in for its level, as on the Route page.
export const ready = g => { const a = autoOf(g), mine = K.myLevel(g); return chartsOf(g).filter(m => chartLevel(m) <= mine + a.over && !m.ids.some(k => a.shun.includes(k)) && !(m.sore >= mine)).sort((a, b) => chartLevel(a) - chartLevel(b))[0] || null; };
export function auto(g) { if (!chartsOpen(g) || !g.chartAuto?.on || g.manual || g.guest || g.hard || K.inRift(g)) return; const m = ready(g); if (m) start(g, m); }

// ---------- inside ----------
// What the zone that starts now gets, or null. After it, the pact of the zone: the dangers of the map and what the player took on, each only once.
export const plan = g => { if (!CHART.on || !g.chart || g.guest) return null; const { back, ...m } = g.chart; g.zone = m.z; g.peril = m.peril; return { ...m, to: back.zone }; };
export const bind = (g, m) => { const own = nextPact(g)?.ids || [], ids = Object.keys(PACT.list).filter(k => own.includes(k) || m.ids.includes(k)); return { ids, more: CHART.more[m.rar] + worth(ids) }; };
export const has = (run, k) => run?.chart?.boons.includes(k) ? B[k] : null;
export const size = (run, n) => { const b = has(run, 'graves'); return b ? Math.round(n * (1 + b.size / 100)) : n; };
export const plenty = (g, kind) => { const b = has(g.run, kind === 'gold' ? 'gild' : 'lore'); return b ? 1 + b.more / 100 : 1; };
// One way out, back to the route.
export const wayBack = (gates, to) => { const on = gates.find(l => l.on) || gates.at(-1); return on ? [{ ...on, to, shut: null, on: true, deep: true, chart: true }] : []; };
// More chests, on places the pieces offer.
export function hoard(m, made) {
  const things = [...made.things]; if (!m?.boons.includes('hoard')) return things; let n = B.hoard.n;
  for (const k of ['c', 'p', 's']) for (const p of made.spots) if (n > 0 && p.k === k && K.floor(made.grid, p) && things.every(t => Math.hypot(t.x - p.x, t.y - p.y) > 4)) { things.push({ k: 'chest', x: p.x, y: p.y, side: p.side }); n--; } return things;
}
// Whether this kill drops a map.
export function chartDrop(g, r, kind) { if (!chartsOpen(g)) return null; return K.rnd(r) < CHART.drop * (CHART.weight[kind] || 1) ? makeChart(g, r) : null; }
// What waits for whoever cleared it.
export const cache = run => run.chart ? CHART.cache[run.chart.rar] : 0;
