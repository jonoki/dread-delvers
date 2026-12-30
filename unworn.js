// Gear no longer wears down (Oki, 30 Dec 2026). Rules from before may still ask for it, in saves and shared builds: this takes that part out and keeps the rest of the rule.
// Nothing is ever worn, so "wear above 60%" is never true and goes with everything joined to it by "and". "Wear below 60%" is always true, and only that part goes.
const FIRST = ['c', 'n', 'el', 'mod', 'st', 'op', 'u', 'r', 'not'], asks = r => !!r && typeof r === 'object' && [r, ...(Array.isArray(r.more) ? r.more : [])].some(c => c?.c === 'wear');
const met = c => { const n = +c.n || 0; return ({ '<': 0 < n, '<=': 0 <= n, under: 0 <= n, '=': n === 0, '!=': n !== 0, '>=': 0 >= n, over: 0 >= n }[c.op] ?? 0 > n) !== !!c.not; };
// One rule, or null when nothing of it is left.
export function unwornRule(r) {
  if (!asks(r)) return r; const parts = [[Object.fromEntries(FIRST.filter(k => r[k] !== undefined).map(k => [k, r[k]]))]];
  for (const { j, ...c } of r.more || []) if (j === 'or') parts.push([c]); else parts.at(-1).push(c);
  const left = parts.filter(l => l.every(c => c.c !== 'wear' || met(c))).map(l => l.filter(c => c.c !== 'wear')); if (!left.length) return null;
  const rest = Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'more' && !FIRST.includes(k))); if (left.some(l => !l.length)) return { c: 'always', ...rest };
  const [first, ...more] = left.flatMap((l, i) => l.map((c, k) => i && !k ? { j: 'or', ...c } : { j: 'and', ...c })); delete first.j; return { ...first, ...rest, ...(more.length ? { more } : {}) };
}
// Every list of rules anywhere inside, changed in place. Gives back what it was given.
export function unworn(o) {
  if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) if (asks(o[i])) { const r = unwornRule(o[i]); if (r) o[i] = r; else o.splice(i, 1); } for (const x of o) unworn(x); }
  else if (o && typeof o === 'object') for (const k in o) { if (asks(o[k])) o[k] = unwornRule(o[k]); else unworn(o[k]); } return o;
}
