// The data behind the compendium: where things come from, what the consumables do, and what a hero has found.
// Reads the tables only. It must never import sim.js, because sim.js imports this file.
import { tagAt, dropRows, AFFIXES, RETIRED, UNIQUES, BASES, META, Own, SKILLS, ZONES, LEADERS, NAMED, openTiers } from './content.js';
import { relic } from './codex.js';
import { perilLevel } from './content.js'; import { TPS, PERIL, RANK, NAMED_RANK, HERO, REFILL, RESPEC, DROPS, CHEST, SHOP, TOWN } from './numbers.js';

// ---------- where things come from ----------
// makeItem gets the level of the monster itself. A chest uses the level of its zone, the merchant that of the newest open zone plus SHOP.above.
const ZONE_LEVELS = ZONES.flatMap((_, z) => Array.from({ length: PERIL.full }, (_, i) => perilLevel(z, i + 1)));
const LEVELS = Array.from({ length: Math.max(...ZONE_LEVELS) + Math.max(RANK.champion.lvl, RANK.leader.lvl, NAMED_RANK.lvl, RANK.boss.lvl) }, (_, i) => i + 1);
const tagOf = tagAt;
// The kinds of item that can drop at a level, by the newest bases that makeItem picks from.
const tagsAt = il => new Set(Object.keys(BASES).flatMap(slot => BASES[slot].map((b, i) => i).filter(i => BASES[slot][i][1] <= il + 1).sort((x, y) => BASES[slot][x][1] - BASES[slot][y][1]).slice(slot === 'weapon' ? -6 : -3).concat(slot === 'offhand' ? dropRows(slot, il) : []).map(b => tagOf(slot, b))));
const TAGS = LEVELS.map(tagsAt);
function span(can) {
  const l = LEVELS.filter(can); if (!l.length) return null; const lvl = l[0], top = l.at(-1) === LEVELS.at(-1) ? null : l.at(-1), fits = n => n >= lvl && (top == null || n <= top);
  return { lvl, top, only: null, ways: ['drop', ...(ZONE_LEVELS.some(fits) ? ['chest'] : []), ...(ZONE_LEVELS.some(n => fits(n + SHOP.above)) ? ['shop'] : [])] };
}
const AFFIX = AFFIXES.map(a => span(il => a[1].some(t => TAGS[il - 1].has(t)) && openTiers(a[4], il).length > 0));
const UNIQUE = Object.fromEntries(UNIQUES.map(u => [u[6], span(il => u[3] <= il + 1)]));
// Shards fall from zone leaders, named enemies and the boss only. zone: the lowest zone level that has one of them.
const SHARD_FROM = [
  ...ZONES.flatMap(z => z.lead ? [{ kind: 'leader', id: z.lead, zone: z.lvl, lvl: z.lvl + RANK.leader.lvl }] : []),
  ...NAMED.map(n => ({ kind: 'named', id: n.id, zone: ZONES[n.zone].lvl, lvl: ZONES[n.zone].lvl + NAMED_RANK.lvl })),
  ...ZONES.filter(z => z.boss).map(z => ({ kind: 'monster', id: z.mons[0], zone: z.lvl, lvl: z.lvl + RANK.boss.lvl })),
];
const GOOD = {
  life: { lvl: 1, top: null, only: null, ways: ['drop', 'chest', 'shop'] }, spirit: { lvl: 1, top: null, only: null, ways: ['drop', 'chest', 'shop'] },
  shard: { lvl: Math.min(...SHARD_FROM.map(o => o.lvl)), top: null, zone: Math.min(...SHARD_FROM.map(o => o.zone)), only: SHARD_FROM.map(({ kind, id }) => ({ kind, id })), ways: ['drop'] },
};
// Gems and runes fall from every monster of at least their level, and from chests. `list` is all stones.
const stoneSource = (s, list) => ({ lvl: s.from, top: null, only: null, ways: ['drop', 'chest', ...(list.some(x => x.next === s.id) ? ['merge'] : [])] });

// lvl: the lowest level of a monster that can drop it. top: the highest, or null. only: the enemies it is limited to, or null, as { kind: 'named' | 'leader' | 'monster', id }.
export function sources(kind, id, { stones = [], words = [] } = {}) { // words are made, never dropped
  const s = kind === 'affix' ? AFFIX[id] : kind === 'unique' && Object.hasOwn(UNIQUE, id) ? UNIQUE[id] : kind === 'goods' && Object.hasOwn(GOOD, id) ? GOOD[id] : null;
  if (s) return { ...s, only: s.only && s.only.map(o => ({ ...o })), ways: [...s.ways] };
  if (kind === 'stone') { const x = stones.find(x => x.id === id); return x ? stoneSource(x, stones) : null; }
  return null;
}

// ---------- consumables ----------
const pct = n => `${Math.round(n * 100)}%`, SIP = 1.5; // seconds a flask works for, as in drink() in sim.js
const supply = `You carry up to ${HERO.flasks.most} flasks and choose how many are life and how many are spirit. An empty place refills in ${REFILL.secs} seconds, and each kill takes ${REFILL.kill} seconds off. About 1 enemy in ${Math.round(1 / DROPS.flask)} drops a flask, and so do ${pct(CHEST.flask)} of chests. In town one costs ${TOWN.flask(1)} gold at level 1 and ${TOWN.flask(2) - TOWN.flask(1)} more for each level after that.`;
export const GOODS = [
  { id: 'life', name: 'Life flask', icon: 'flasks', col: '#dc4f48', text: `Restores ${HERO.flask}% of your life over ${SIP} seconds and clears poison at once. You can also hand one to your mercenary. ${supply}` },
  { id: 'spirit', name: 'Spirit flask', icon: 'vials', col: '#4f97f0', text: `Restores ${HERO.vial}% of your spirit over ${SIP} seconds. ${supply}` },
  { id: 'shard', name: 'Memory shard', icon: 'charm', col: '#ff8f5a', text: `Pays for one reset of your attribute and talent points. ${RESPEC.free ? 'Resets are free at the moment, so your shards are kept for later. ' : ''}Zone leaders and named enemies drop one ${pct(DROPS.shard.leader)} of the time, the boss ${pct(DROPS.shard.boss)}. Bad luck runs out: the ${DROPS.shard.sure}th leader or named enemy without a shard always drops one, and the boss counts as ${DROPS.shard.bossWorth}.` },
];

// ---------- the tier pages of base items and modifiers ----------
// Page 0 holds the plain bases, 1 to 4 the Tempered ones, and from item level 100 on every named tier has its own page, without end. A tier of a modifier stands on the page of the level it starts at.
export const TESTING = { reveal: false }; // "Reveal all entries" on these pages. Set to false for a live release: players then only see what they found
const { TIERS } = Own, EARLY = TIERS.from / TIERS.every;
export const PAGE_LAST = EARLY - 1 + TIERS.late.reduce((n, [, c]) => n + (c === Infinity ? 5 : c), 0); // what a reveal shows: up to the fifth of the last name, Ageless V
export const pageAt = l => l >= TIERS.from ? EARLY + Own.stepOf(l) : Math.floor((Math.max(1, l) - 1) / TIERS.every);
export const pageFrom = n => n >= EARLY ? TIERS.from + TIERS.every * (n - EARLY) : TIERS.every * n + 1;
export const pageTo = n => n === EARLY - 1 ? TIERS.from - 1 : pageFrom(n + 1) - 1;
export const pageName = n => n >= EARLY ? Own.lateName(pageFrom(n)) : Own.earlyName(pageFrom(n)) || 'Plain';
// Which base an item has, as 'helm-3' by the row of its plain base, or 'helm-reaver' for class gear, and which tier of it.
export const baseId = it => `${it.slot}-${it.sk ? SKILLS[it.sk[0]]?.hero : META[it.slot]?.roots[it.b] ?? it.b}`;
export const basePage = it => { const m = META[it.slot]; return !m || !BASES[it.slot][it.b]?.[1] ? 0 : Own.isLate(it, m) ? pageAt(Math.max(TIERS.from, it.il)) : m.roots[it.b] === it.b ? 0 : pageAt(BASES[it.slot][it.b][1]); };

// ---------- what a hero has found ----------
const isMap = o => !!o && typeof o === 'object' && !Array.isArray(o), list = o => Array.isArray(o) ? o : isMap(o) ? Object.values(o) : [];
export function see(g, kind, id) {
  if (!g || id == null || id === '') return false;
  if (!isMap(g.seen)) g.seen = {}; if (!Object.hasOwn(g.seen, kind) || !isMap(g.seen[kind])) g.seen[kind] = {};
  const s = g.seen[kind]; if (Object.hasOwn(s, id) && s[id]) return false; s[id] = 1; return true;
}
// Marks all an identified item shows. True when anything on it was new.
export function seeItem(g, it, owned) { // owned: it was there already, as when a save is loaded
  if (!it || typeof it !== 'object' || it.hid) return false; let fresh = false; if (!owned) relic(g, it); const mark = (kind, id) => { if (see(g, kind, id)) fresh = true; };
  if (it.rar === 3) mark('unique', it.u || UNIQUES.find(u => u[0] === it.name)?.[6]); // very old saves have only the name
  else if (it.rar && isMap(it.st)) { const tag = tagOf(it.slot, it.b); AFFIXES.forEach((a, i) => { if (a[1].includes(tag) && Object.hasOwn(it.st, a[0]) && !!a[5] === (it.ti?.slow === a[0]) && (!isMap(it.ti) || Object.hasOwn(it.ti, a[0]))) { mark('affix', i); if (Number.isInteger(it.ti?.[a[0]]) && a[4][it.ti[a[0]]]) see(g, 'tier', `${i}-${it.ti[a[0]]}`); } }); }
  if (BASES[it.slot]?.[it.b]) see(g, 'base', `${baseId(it)}-${basePage(it)}`);
  if (it.word) mark('word', it.word); for (const id of list(it.set)) mark('stone', id);
  return fresh;
}
// Marks all the hero owns by now. For loading a save, also one from before g.seen.
export function seeAll(g) {
  if (!g) return; if (!isMap(g.seen)) g.seen = {}; const h = g.hero || {};
  for (const it of [...list(h.gear), ...list(g.bag), ...list(g.stash).flatMap(t => list(t?.items)), ...list(g.mercs).flatMap(m => list(m?.gear))]) seeItem(g, it, true);
  // Modifiers found before their tiers were recorded: the first tier stands for them.
  const tiered = new Set(Object.keys(isMap(g.seen.tier) ? g.seen.tier : {}).map(k => k.split('-')[0])); for (const i in g.seen.affix || {}) if (AFFIXES[i] && !RETIRED[i] && !tiered.has(i)) see(g, 'tier', `${i}-0`);
  for (const id in g.uniques || {}) if (Object.hasOwn(UNIQUE, id)) see(g, 'unique', id);
  for (const id in g.stones || {}) if (g.stones[id] > 0) see(g, 'stone', id);
  if (h.flasks > 0) see(g, 'goods', 'life'); if (h.vials > 0) see(g, 'goods', 'spirit'); if (g.shards > 0) see(g, 'goods', 'shard');
}
