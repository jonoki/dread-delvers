// What hits the hero, what keeps it off, and how many flasks go. Counted for each visit (run.log.harm) and for the hero's whole life (g.tally).
// took: damage taken, by its type. cut: damage kept off, by what did it. used: flasks for life, spirit and the mercenary. merc: the same two sums for the mercenary.
// A blow that never lands counts with the damage it would have done before armor and resistances.
export const KEPT = { armor: 'Armor', res: 'Resistances', miss: 'Blows that missed', block: 'Block', dodge: 'Dodge chance', roll: 'Rolling and stepping away', soak: 'Shields that soak damage', less: 'Other protection', onehit: 'Narrow Escape' };
export const freshTally = () => ({ took: {}, cut: {}, used: {}, merc: { took: 0, cut: 0 }, skills: {}, secs: 0, visits: 0 });
export function count(g, part, k, n) { if (!(n > 0) || g.ghost) return; for (const t of [g.tally ||= freshTally(), g.run && (g.run.log.harm ||= freshTally())]) if (t) t[part][k] = (t[part][k] || 0) + n; }
// skills: how often each was used, and its damage, also by kind of enemy. 'basic' is the plain attack. What burns, poisons or bleeds on, special effects, thorns and the mercenary have their own lines.
export const OTHER = { basic: 'Plain attack', burning: 'Burning', poison: 'Poison', bleeding: 'Bleeding', effects: 'Special effects', thorns: 'Thorns', merc: 'Mercenary' };
const lines = (g, id) => g.ghost ? [] : [g.tally ||= freshTally(), g.run && (g.run.log.harm ||= freshTally())].filter(Boolean).map(t => (t.skills ||= {})[id] ||= { n: 0, dmg: 0, on: {} });
export function used(g, id) { for (const o of lines(g, id)) o.n++; }
export function did(g, id, kind, n) { if (n > 0) for (const o of lines(g, id)) { o.dmg += n; o.on[kind] = (o.on[kind] || 0) + n; } }
// The part of the hero's damage that each skill did lately, for choosing gear. What burns, poisons or bleeds on follows the hits, so it is left out.
// late: slides along with every visit, so the last 20 or so count. by: the parts in use. They change only once one of them is off by more than 5 points, so gear isn't swapped over a little luck.
export const PARTLY = { visits: 5, slide: .05, off: .05, least: .03 };
const partsIn = skills => { const l = Object.entries(skills || {}).filter(([k, x]) => x.dmg > 0 && (k === 'basic' || !(k in OTHER))), sum = l.reduce((n, x) => n + x[1].dmg, 0); return sum ? Object.fromEntries(l.map(([k, x]) => [k, x.dmg / sum])) : null; };
const inUse = l => Object.fromEntries(Object.entries(l).filter(x => x[1] >= PARTLY.least).map(([k, n]) => [k, Math.round(n * 1000) / 1000]));
export const usedParts = t => !t || !(t.visits >= PARTLY.visits) ? null : t.by || (t.by = inUse(partsIn(t.skills) || {}));
function slide(t, skills) {
  const now = partsIn(skills); if (!now) return; const was = t.late || partsIn(t.skills) || now; t.late = {};
  for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) { const v = (was[k] || 0) * (1 - PARTLY.slide) + (now[k] || 0) * PARTLY.slide; if (v > .001) t.late[k] = +v.toFixed(4); }
  const by = usedParts(t); if (by && [...new Set([...Object.keys(by), ...Object.keys(t.late)])].some(k => Math.abs((by[k] || 0) - (t.late[k] || 0)) > PARTLY.off)) t.by = inUse(t.late);
}
// At the end of a visit: whole numbers for its record, and its time for the hero's own sums.
export function closeTally(g, secs) {
  const o = g.run.log.harm || freshTally(), whole = l => Object.fromEntries(Object.entries(l).map(([k, n]) => [k, Math.round(n)])); g.tally ||= freshTally(); g.tally.secs += Math.round(secs); g.tally.visits++; slide(g.tally, o.skills);
  return { took: whole(o.took), cut: whole(o.cut), used: { ...o.used }, merc: whole(o.merc), skills: Object.fromEntries(Object.entries(o.skills).map(([k, x]) => [k, { n: x.n, dmg: Math.round(x.dmg) }])) };
}
export const total = l => Object.values(l || {}).reduce((a, b) => a + b, 0);
// The share of all damage meant for the hero that never arrived, in percent.
export const keptOff = t => { const a = total(t.took), b = total(t.cut); return a + b ? Math.round(100 * b / (a + b)) : 0; };
