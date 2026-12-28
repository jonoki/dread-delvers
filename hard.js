// Hardcore heroes: one life. sim.js asks here at the few places where that matters. A hero without g.hard is never touched.
import { ZONES, TPS } from './content.js';
import { REPLAY, HARD } from './replay.js';
const K = {}; export const plug = o => Object.assign(K, o);
export const isHard = g => !!g.hard, isOver = g => !!g.hard?.over;
// Makes a new hero a hardcore one. Only before its first fight.
export function harden(g) { if (!REPLAY.hard || g.kills || g.deaths) return false; g.hard = { careful: true, over: null, low: 1, shun: {}, scares: 0 }; g.flaskAt = Math.max(g.flaskAt, HARD.flask); return true; }
export function setCareful(g, on) { if (g.hard) { g.hard.careful = !!on; g.hard.shun = {}; } }
// Called on the way of every step: the least life of this visit.
export function watch(g) { const part = g.hero.hp / K.stats(g).maxHp; if (part < g.hard.low) g.hard.low = part; }
export function end(g) { const r = g.report || {}; g.hard.over = { cls: g.hero.cls, lvl: g.hero.lvl, zone: r.zone, ...(g.lastRun?.rift ? { rift: g.lastRun.rift } : {}), peril: g.peril, src: r.src, kills: g.kills, boss: g.bossKills, secs: Math.round(g.tick / TPS), hand: !!g.manual }; g.run = null; g.town = null; K.emit(g, { k: 'dead', over: g.hard.over }); }
const key = (z, p) => `${z},${p}`, shunned = (g, z, p = g.peril) => g.hard.shun[key(z, p)] > g.hero.lvl;
const guided = g => g.hard?.careful && !g.manual && !g.mates && !g.guest;
// The end of a visit, before the hero moves on. Notes a scare, and starts counting again.
export function visited(g) { const h = g.hard; if (!h) return; h.was = h.low; h.low = 1; if (h.was * 100 < HARD.scare && !g.run?.rift) { h.scares++; h.shun[key(g.zone, g.peril)] = g.hero.lvl + 1; if (guided(g)) K.emit(g, { k: 'scare', zone: g.zone, low: Math.round(h.was * 100) }); } }
// Whether a careful hero has had enough of the rift. It goes home with what it has.
export const turnBack = g => !!guided(g) && g.hard.was * 100 < HARD.safe;
// Where a careful hero goes instead of `to`, the zone its route or its way forward leads to. The peril stays what it is.
export function safer(g, from, to) {
  if (!guided(g)) return to; const ready = z => !shunned(g, z) && g.hero.lvl >= K.zoneLevel(z, g.peril) + (ZONES[z].boss ? HARD.boss : HARD.over);
  if (g.policy === 'advance' && to > from) { if (g.hard.was * 100 >= HARD.safe && ready(to)) return to; to = from; }
  if (ready(to) || (to === from && !shunned(g, to))) return to;
  const list = (g.policy === 'route' && g.route.some(ready) ? g.route : [...ZONES.keys()].filter(z => K.canReach(g, z))).filter(ready); return list.at(-1) ?? 0;
}
export const bonus = (g, n) => g.hard ? Math.round(n * (1 + HARD.xp / 100)) : n;
