// What the account knows about enemies: mastery (know), modifiers (traits), roll training (lessons) and the counts behind them (book, marks). All heroes share it.
// Each hero's save keeps a copy, marked `pooled`. The numbers only ever grow, so the highest copy is the newest one. ui.js calls pool() whenever a hero comes into play.
export const SHARED = { on: true };
const FIELDS = ['know', 'traits', 'lessons'], RECORDS = ['book', 'marks'], good = n => Number.isFinite(n) && n > 0, own = k => k !== '__proto__';
const MOST = (a, b) => Math.max(a, b), ADD = (a, b) => a + b, LEAST = (a, b) => Math.min(a, b);
// In a record, the hardest hit and the fastest kill are never added up.
const HOW = { top: MOST, fastest: LEAST };
function join(to, from, how) { for (const k in from || {}) if (own(k) && good(from[k])) { const f = HOW[k] || how; to[k] = good(to[k]) ? f(to[k], from[k]) : from[k]; } return to; }
function merge(list, how) {
  const out = {}; for (const f of FIELDS) { out[f] = {}; for (const o of list) for (const k in o[f] || {}) if (own(k) && good(o[f][k])) out[f][k] = how(out[f][k] || 0, o[f][k]); }
  for (const f of RECORDS) { out[f] = {}; for (const o of list) for (const k in o[f] || {}) if (own(k) && o[f][k] && typeof o[f][k] === 'object') { const to = out[f][k] ||= Object.fromEntries(Object.keys(o[f][k]).filter(own).map(x => [x, 0])); join(to, o[f][k], how); } }
  return out;
}
const isHard = k => k.startsWith('hard:');
// Gives the hero in play what all heroes know. rest: the waiting heroes as saved texts, by name. Hardcore heroes share only with each other, like their stash.
// The first time, everything the heroes learned by themselves is added up. From then on nothing is added again, so loading an old save can't count twice.
export function pool(g, rest = {}) {
  if (!SHARED.on || g.puzzle) return g; tallyOf(g); const list = [g], side = !!g.hard;
  for (const k in rest) if (!k.startsWith('$') && isHard(k) === side) try { const o = JSON.parse(rest[k]); if (o && typeof o === 'object') list.push(o); } catch { /* a save that can't be read has nothing to add */ }
  if (side && rest.$hardknown) list.push(rest.$hardknown);
  Object.assign(g, merge(list, list.some(o => o.pooled) ? MOST : ADD)); g.pooled = 1; return g;
}
// What a hero leaves behind when it retires and its save goes.
export const knownOf = g => ({ pooled: 1, ...Object.fromEntries([...FIELDS, ...RECORDS].map(f => [f, g[f]])) });
export function takeKnown(g, old) { if (!SHARED.on || !!g.hard !== !!old.hard) return; tallyOf(g); Object.assign(g, merge([g, old], MOST)); g.pooled = 1; }
// What this hero did itself, for its place in the family tree: kills by hand, and defeats by kind. A hero from before takes it from its own record, before that is shared.
export function tallyOf(g) {
  return g.did ||= { hand: Object.values(g.book || {}).reduce((n, b) => n + (b?.hand || 0), 0), falls: Object.fromEntries(Object.entries(g.book || {}).filter(([, b]) => b?.deaths > 0).map(([k, b]) => [k, b.deaths])) };
}
