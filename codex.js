// The relic codex: one page for every unique there is. The first copy opens a page, further copies raise its level, and each level gives a small bonus to all heroes of the account.
// The counts are in g.codex { id: copies }. Every hero carries a copy, and gather() brings them together when a hero comes into play. A count never falls, so the highest one is right.
// This file reads the tables only and never imports sim.js, because compendium.js and sim.js import it.
import { UNIQUES } from './content.js';

// on: the switch. Off, nothing is counted or shown and no number of the game changes.
// steps: how many copies each page level needs. gives: what one level of a page adds, by the slot of its unique: [stat, how much]. A new unique gets its page by itself.
export const CODEX = {
  on: true, steps: [1, 2, 4, 7, 11],
  gives: { weapon: ['more', .2], offhand: ['defp', 4], body: ['defp', 4], helm: ['lifep', .4], belt: ['lifep', .4], hands: ['elite', .4], feet: ['learn', .5], amulet: ['find', 1], ring: ['gold', 2], charm: ['find', 1] },
};
export const CODEX_TEXT = {
  more: n => `${n}% more damage`, defp: n => `+${n}% defense`, lifep: n => `+${n}% maximum life`, elite: n => `Champions, leaders and bosses strike you for ${n}% less`,
  learn: n => `+${n}% experience`, find: n => `+${n}% magic find`, gold: n => `+${n}% gold`,
};
const SLOT = Object.fromEntries(UNIQUES.map(u => [u[6], u[1]])), round = n => Math.round(n * 100) / 100;
const list = o => Array.isArray(o) ? o : o && typeof o === 'object' ? Object.values(o) : [];

export const pageLevel = n => CODEX.steps.filter(s => n >= s).length;
// One page: how many copies, its level, the copies the next level needs (null at the top), and what it gives now and with one more level.
export function codexPage(g, id) {
  const n = g.codex?.[id] || 0, level = pageLevel(n), [stat, each] = CODEX.gives[SLOT[id]];
  return { id, n, level, most: CODEX.steps.length, from: CODEX.steps[level - 1] || 0, next: CODEX.steps[level] ?? null, stat, now: round(each * level), then: round(each * Math.min(CODEX.steps.length, level + 1)) };
}
// Everything the codex adds, by stat. Unknown ids, from a newer version of the game, count for nothing.
export function codexStats(book) {
  const out = {}; if (!CODEX.on || !book) return out;
  for (const id in book) if (Object.hasOwn(SLOT, id)) { const [stat, each] = CODEX.gives[SLOT[id]], l = pageLevel(book[id]); if (l) out[stat] = round((out[stat] || 0) + each * l); }
  return out;
}

const counts = it => it?.rar === 3 && !it.hid && !it.cx && Object.hasOwn(SLOT, it.u);
// A unique was identified, bought, won or made. Each one counts once. One from another player (tr) opens its page but never raises it, or two players could pass one back and forth.
export function relic(g, it) {
  if (!CODEX.on || !counts(it)) return; it.cx = 1; const book = g.codex ||= {}, was = pageLevel(book[it.u] || 0);
  book[it.u] = it.tr ? Math.max(1, book[it.u] || 0) : (book[it.u] || 0) + 1;
  const level = pageLevel(book[it.u]); if (level > was) { g.d = null; g.ev?.push({ k: 'relic', id: it.u, name: it.name, level }); }
}
const isHard = k => k.startsWith('hard:');
// Brings the copies of the codex together for the hero that comes into play. rest: the waiting heroes as saved texts, by name. Hardcore heroes have a codex of their own.
// A hero from before the codex is counted once: a page for each unique it has ever found, and one copy for each it still owns.
export function gather(g, rest = {}) {
  if (!CODEX.on) return g; const book = {}, seen = new Set(), add = {}, side = !!g.hard;
  const join = b => { for (const id in b || {}) if (Number.isFinite(b[id])) book[id] = Math.max(book[id] || 0, b[id]); };
  const count = (o, items) => { for (const it of items) if (counts(it)) { it.cx = 1; if (it.tr) seen.add(it.u); else add[it.u] = (add[it.u] || 0) + 1; } if (!o.codexIn) { o.codexIn = 1; for (const id of [...Object.keys(o.seen?.unique || {}), ...Object.keys(o.uniques || {})]) if (Object.hasOwn(SLOT, id)) seen.add(id); } };
  const own = o => [...list(o.hero?.gear), ...list(o.bag), ...list(o.mercs).flatMap(m => list(m?.gear))];
  for (const k in rest) if (!k.startsWith('$') && isHard(k) === side) {
    let o; try { o = JSON.parse(rest[k]); } catch { continue; } join(o.codex);
    if (!o.codexIn) { count(o, own(o)); rest[k] = JSON.stringify(o); } // its stash is an old copy of the shared one, so it is left out
  }
  if (side) join(rest.$hardcodex); join(g.codex);
  count(g, [...own(g), ...list(g.stash).flatMap(t => list(t?.items))]);
  for (const id in add) book[id] = (book[id] || 0) + add[id]; for (const id of seen) book[id] ||= 1;
  g.codex = book; g.d = null; return g;
}
