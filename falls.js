// The last defeats, kept in the save as g.falls, so that the player (or an AI the player asks) can look for what they have in common.
import { TPS } from './content.js';
export const FALLS = 8;
// Called by sim.js when the hero falls, once g.report is there. el, sum, marked: the damage of the last ten seconds by type, in all, and from marked ground. at: the level of the enemies. sp: the most spirit.
export function noteFall(g, { el, sum, marked, at, sp }) {
  const { run, report: r, hero: h } = g, near = run.mons.filter(m => m.hp > 0 && Math.hypot(m.x - h.x, m.y - h.y) < 6), kinds = {}; for (const m of near) kinds[m.kind] = (kinds[m.kind] || 0) + 1;
  const pct = n => sum > 0 ? Math.round(100 * n / sum) : 0, o = { zone: r.zone, peril: g.peril, lvl: h.lvl, at, src: r.src, by: r.by.filter(([, n]) => n > 0), el: Object.entries(el).map(([k, n]) => [k, pct(n)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]), marked: pct(marked),
    secs: Math.round((g.tick - run.start) / TPS), flasks: h.flasks, vials: h.vials || 0, sp: Math.round(100 * h.sp / Math.max(1, sp)), near: kinds, elite: near.filter(m => m.mod || m.named || m.lead).length, manual: !!r.manual };
  for (const k of ['chart', 'rift', 'trial', 'nem', 'boss']) if (r[k]) o[k] = r[k]; if (!r.manual && r.rule?.i >= 0) o.rule = [r.rule.i, r.rule.a];
  g.falls = [...(g.falls || []), o].slice(-FALLS);
}
