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
// At the end of a visit: whole numbers for its record, and its time for the hero's own sums.
export function closeTally(g, secs) {
  const o = g.run.log.harm || freshTally(), whole = l => Object.fromEntries(Object.entries(l).map(([k, n]) => [k, Math.round(n)])); g.tally ||= freshTally(); g.tally.secs += Math.round(secs); g.tally.visits++;
  return { took: whole(o.took), cut: whole(o.cut), used: { ...o.used }, merc: whole(o.merc), skills: Object.fromEntries(Object.entries(o.skills).map(([k, x]) => [k, { n: x.n, dmg: Math.round(x.dmg) }])) };
}
export const total = l => Object.values(l || {}).reduce((a, b) => a + b, 0);
// The share of all damage meant for the hero that never arrived, in percent.
export const keptOff = t => { const a = total(t.took), b = total(t.cut); return a + b ? Math.round(100 * b / (a + b)) : 0; };
