// The three actions "highest damage": the hero compares the attacks it knows, with the gear it wears now, against the enemy in front of it.
// best looks among all of them. best1 looks among attacks on one enemy, the plain attack included. bestn looks among those that hit several.
import { SKILLS, STATES, TPS } from './content.js';
import { wide } from './lessons.js';
export const BEST = { best: 'any', best1: 'one', bestn: 'many' };
// An attack in use is kept until another one does this many times as much, so two close ones don't take turns.
export const STEADY = 1.1;
// The primary skill of a suggested build counts for this much more, so a build is seen doing what it is named after.
const OWN = 1.25;
// Aimed at a spot, yet made for one enemy. And one that looks like a shot but goes through everybody.
const ONE = ['bolt', 'swarm', 'wire'], MANY = ['skewer'], last = new WeakMap();
export const kindOf = id => id === 'basic' || id === 'attack' ? 'one' : !SKILLS[id] || SKILLS[id].passive || ['self', 'away'].includes(SKILLS[id].aim) ? null : ONE.includes(id) ? 'one' : MANY.includes(id) || wide(id) ? 'many' : 'one';
export function bests({ knows, skillDamage, duration, cooldown, armed, immune, allows, plain }) {
  // Damage to one enemy for each second the attack itself takes. A long wait doesn't count against it, because the next best one fills that time.
  function worth(g, id, m) {
    const d = skillDamage(g, id, m); if (!d?.hit) return 0; if (id === 'basic') return d.dps;
    const len = duration(g, id), gap = Math.max(len, cooldown(g, id)), st = STATES[SKILLS[id].el];
    return d.dps * gap / len + (d.over || 0) * TPS / Math.max(gap, (st?.secs || 0) * TPS);
  }
  // Every attack of that kind that can hurt the enemy, the strongest first. Waits and missing spirit are left to the caller.
  function rank(g, act, m = null) {
    const kind = BEST[act], h = g.hero, l = [];
    for (const id in SKILLS) if (SKILLS[id].hero === h.cls && knows(g, id) && (kind === 'any' ? kindOf(id) : kindOf(id) === kind) && armed(g, id) && allows(g, id) && !(m && SKILLS[id].el && immune(m, SKILLS[id].el))) { const n = worth(g, id, m) * (h.fav === id ? OWN : 1); if (n > 0) l.push({ id, n }); }
    if (kind !== 'many' && plain(g)) l.push({ id: 'basic', n: worth(g, 'basic', m) });
    return l.sort((a, b) => b.n - a.n || (a.id < b.id ? -1 : 1));
  }
  // The same for a fight: the favorite against this enemy stays in front while it is close.
  function order(g, act, m) {
    const l = rank(g, act, m); let o = last.get(g.run); if (!o) last.set(g.run, o = {}); const was = o[act], i = was && was.m === m?.id ? l.findIndex(x => x.id === was.id) : -1;
    if (i > 0 && l[i].n * STEADY >= l[0].n) l.unshift(...l.splice(i, 1)); if (l.length) o[act] = { m: m?.id, id: l[0].id };
    // The plain attack at the very end is left out: every rule list ends with it anyway, and the next rule may have something better.
    if (l.length > 1 && l.at(-1).id === 'basic') l.pop(); return l.map(x => x.id);
  }
  return { rank, order };
}
