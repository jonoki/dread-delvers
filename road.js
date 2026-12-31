// Route rules: where a hero goes that is led by its rules. No screen code and nothing from sim.js in here, sim.js plugs in what is needed.
// The list lives in g.road.rules. It is read from the top after every visit, and the first rule that isn't resting, whose conditions hold and that has somewhere to go is the one in use.
// A rule whose ending is reached rests. Once no rule is left, all of them wake and the list starts again from the top.
// One rule: { id, c, n, op, not, more: [{ j: 'and' or 'or', c, n, op, not }], a, u, un, and the fields of its action }
//   When:  c and more, from WHEN.   Do: a, from DO.   Until: u with its number un, from ENDS.
//   push:  nothing else. near: by, under, over, from, to, boss. zones: list (zone numbers), p (a peril, 0 = the one the hero has come to). load: to (the id of another saved route), it takes effect at once.
// The rest of g.road is its memory: rest (ids), at (the rule in use), go { z, p }, lap (stops left), n (what the ending counts), front { p, done, from, won } (the peril it has come to, the zones cleared there, the zone it started from there, and the highest peril it has cleared a zone in: a great win over a boss skips perils), low (levels taken off after a round without a win).
// The page puts in: with (levels of the others in a party), known (ids of the other saved routes), and it takes load (the id of a route to change to).
// Without g.road (puzzles, the daily dungeon, tools) or as somebody's guest, g.policy and g.route decide as they always did.
import { ZONES, HERO, TPS, perilLevel } from './content.js';
import { openStops } from './routewatch.js'; import * as Climb from './climb.js'; import { CLIMB } from './climb.js';

export const MOST = { rules: 12, joined: 4, lap: 8 };
// n: [lowest, highest, step, usual, unit]. op: the usual sign.
export const WHEN = {
  always: { t: 'Always' },
  level: { t: 'My level', n: [1, 100, 1, 20, ''], op: '>=' },
  gap: { t: 'Next new zone is above my level by', n: [0, 50, 1, 3, 'levels'], op: '>' },
  peril: { t: 'Highest open peril', n: [1, 9999, 1, 3, ''], op: '>=' },
  gold: { t: 'My gold', n: [0, 1e7, 500, 5000, ''], op: '<' },
  room: { t: 'Free bag places', n: [0, 100, 1, 5, ''], op: '<' },
  mdown: { t: 'Mercenary has fallen' },
};
export const DO = {
  push: { t: 'Push to new zones', ends: ['lost', 'wins', 'mins', 'level', 'never'] },
  near: { t: 'Clear zones by level', ends: ['round', 'wins', 'lost', 'mins', 'level', 'never'] },
  zones: { t: 'Clear zones I choose', ends: ['round', 'wins', 'lost', 'mins', 'level', 'never'] },
  load: { t: 'Use another saved route', ends: [] },
};
export const ENDS = {
  lost: { t: 'Defeats in a row on one zone', n: [1, 50, 1, 5, 'defeats'] },
  round: { t: 'Each zone is cleared once' },
  wins: { t: 'Zones cleared', n: [1, 500, 1, 5, 'zones'] },
  mins: { t: 'Minutes of play', n: [5, 600, 5, 30, 'minutes'] },
  level: { t: 'Levels gained', n: [1, 20, 1, 1, 'levels'] },
  never: { t: 'Never, it keeps going' },
};
export const BY = { me: 'My level', avg: "Party's average level", low: "Party's lowest level", fix: 'Fixed levels' };
export const SIGNS = ['>', '<', '=', '!=', '<=', '>='];
const SPAN = { under: [0, 50, 3], over: [0, 50, 3], from: [1, 9999, 1], to: [1, 9999, 12] };

let K = {};
export const plug = o => { K = { ...K, ...o }; }; // canReach, reached, perilOpen, setPeril, emit, bagSize

const LAST = ZONES.length - 1, newId = () => Math.random().toString(36).slice(2, 9), own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);
const whole = (v, [lo, hi], or) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : or;
export const same = (a, b) => !!a && !!b && a.z === b.z && a.p === b.p;

// ---------- making and checking rules ----------
export const pushRule = (un = 5) => ({ id: newId(), c: 'always', a: 'push', u: 'lost', un });
export const nearRule = (o = {}) => ({ id: newId(), c: 'always', a: 'near', by: 'me', under: 3, over: 3, from: 1, to: 12, boss: true, u: 'round', ...o });
export const zonesRule = (list, p = 0, u = 'round', un) => ({ id: newId(), c: 'always', a: 'zones', list: [...new Set(list)].sort((a, b) => a - b), p, u, ...(ENDS[u].n ? { un: un ?? ENDS[u].n[3] } : {}) });
export const usual = () => [pushRule(), nearRule()];
// Changes the action, the ending or a condition, with the usual numbers of the new choice.
export function setDo(r, a) { if (!own(DO, a)) return; const keep = { id: r.id, c: r.c, n: r.n, op: r.op, not: r.not, more: r.more }; for (const k of Object.keys(r)) delete r[k]; Object.assign(r, a === 'push' ? pushRule() : a === 'near' ? nearRule() : a === 'zones' ? zonesRule([]) : { a: 'load', to: '' }, JSON.parse(JSON.stringify(keep))); }
export function setEnd(r, u) { if (!DO[r.a]?.ends.includes(u)) return; r.u = u; if (ENDS[u].n) r.un = ENDS[u].n[3]; else delete r.un; }
export function setWhen(c, k) { if (!own(WHEN, k)) return; c.c = k; delete c.not; delete c.n; delete c.op; if (WHEN[k].n) { c.n = WHEN[k].n[3]; c.op = WHEN[k].op; } }
function part(c) { if (!c || typeof c !== 'object' || !own(WHEN, c.c)) return null; const d = WHEN[c.c], o = { c: c.c }; if (d.n) { o.n = whole(c.n, d.n, d.n[3]); o.op = SIGNS.includes(c.op) ? c.op : d.op; } if (c.not === true && c.c !== 'always') o.not = true; return o; }
// Builds one rule again from what anybody may have written, using only the lists above. null: it can't be a rule. A rule still being written keeps an empty condition or action only with draft.
export function tidyRule(r, draft) {
  if (!r || typeof r !== 'object') return null; const open = c => draft && c && c.c === '' ? { c: '' } : part(c), head = open(r), more = (Array.isArray(r.more) ? r.more : []).slice(0, MOST.joined - 1); if (!head || !(own(DO, r.a) || (draft && !r.a))) return null;
  const o = { id: typeof r.id === 'string' && /^[\w-]{1,24}$/.test(r.id) ? r.id : newId(), ...head, a: r.a || '' }; if (more.length) { o.more = []; for (const c of more) { const x = open(c); if (!x) return null; o.more.push({ j: c.j === 'or' ? 'or' : 'and', ...x }); } }
  if (!o.a) return o; if (o.a === 'near') { o.by = own(BY, r.by) ? r.by : 'me'; for (const k in SPAN) o[k] = whole(r[k], SPAN[k], SPAN[k][2]); if (o.from > o.to) [o.from, o.to] = [o.to, o.from]; o.boss = r.boss !== false; }
  if (o.a === 'zones') { o.list = [...new Set((Array.isArray(r.list) ? r.list : []).filter(z => Number.isInteger(z) && z >= 0 && z <= LAST))].sort((a, b) => a - b); o.p = whole(r.p, [0, 9999], 0); if (!o.list.length && !draft) return null; }
  if (o.a === 'load') { o.to = typeof r.to === 'string' ? r.to.slice(0, 24) : ''; return o; }
  o.u = DO[o.a].ends.includes(r.u) ? r.u : DO[o.a].ends[0]; if (ENDS[o.u].n) o.un = whole(r.un, ENDS[o.u].n, ENDS[o.u].n[3]); return o;
}
export const tidyRules = (l, draft) => { const seen = new Set(); return (Array.isArray(l) ? l : []).slice(0, MOST.rules).map(r => tidyRule(r, draft)).filter(Boolean).map(r => { if (seen.has(r.id)) r.id = newId(); seen.add(r.id); return r; }); };
// What a rule still misses. An unfinished one is passed over.
export const missing = r => [[r, ...(r.more || [])].some(c => !c.c) && 'when it applies', !r.a && 'what to do', r.a === 'zones' && !r.list?.length && 'a zone', r.a === 'load' && !r.to && 'a route'].filter(Boolean);

// ---------- a hero's road ----------
const fresh = (g, rules) => ({ rules, rest: [], at: '', go: null, lap: [], n: null, low: 0, front: frontOf(g) });
// front is how far the hero has come: a peril and the zones cleared there. Everything up to the peril `won` counts as cleared, the perils skipped after it don't. An older save tells it by its visits.
function frontOf(g) {
  const top = K.perilOpen(g), won = Object.values(g.records || {}).flat().filter(r => r.peril && !r.lost), p = Math.min(top, Math.max(1, ...won.map(r => r.peril), g.policy === 'advance' ? g.peril : 1)), done = new Set(won.filter(r => r.peril === p).map(r => r.z)); if (p === 1) for (let z = 0; z < g.unlocked; z++) done.add(z);
  if (g.policy === 'advance' && g.peril === p) for (let z = 0; z < g.zone; z++) done.add(z); return { p, done: [...done].sort((a, b) => a - b), from: 0, won: done.size ? p : p - 1 };
}
const front = g => { if (!g.road) return frontOf(g); let f = g.road.front, top = K.perilOpen(g); if (!f || f.p > top) f = frontOf(g); f.from ??= 0; f.won ??= f.done.length ? f.p : f.p - 1; while (f.done.includes(LAST) && f.p < top) f = { p: f.p + 1, done: [], from: 0, won: f.p }; return g.road.front = f; };
const keptFront = f => { if (!f || !Array.isArray(f.done)) return null; const p = whole(f.p, [1, 1e6], 1), done = [...new Set(f.done.filter(z => Number.isInteger(z) && ZONES[z]))]; return { p, done, from: whole(f.from, [0, LAST], 0), won: whole(f.won, [0, p], done.length ? p : p - 1) }; };
export const frontPeril = g => front(g).p;
// After a win over the boss of zone z in peril p that was worth `by` perils: on with the next act, or the first one, as many perils ahead as the win opened and the hero can stand. Before all zones have one level the acts of a peril come one after the other.
function leap(g, z, p, by) {
  const f = g.road.front, from = z === LAST ? 0 : z + 1, most = Math.max(myLevel(g), best(g)) + CLIMB.far; for (let k = Math.min(by, K.perilOpen(g) - p); k > 0; k--) if (perilLevel(from, p + k) <= most) { g.road.front = { p: p + k, done: [], from, won: Math.max(f.won, p) }; return; }
}
export const on = g => !!g.road && !g.guest;
// Gives a hero route rules, or other ones. The next visit goes by them, the one under way is finished first.
export function start(g, rules = usual()) { const old = g.road || {}, f = keptFront(old.front); g.road = fresh(g, tidyRules(rules, true)); if (f) g.road.front = f; for (const k of ['with', 'known']) if (old[k]) g.road[k] = old[k]; turn(g); }
// From a save: what is stored may be damaged, and older saves have none. from: rules made from the older settings.
export function tidyRoad(g, from) { const r = g.road; if (!r || typeof r !== 'object' || !Array.isArray(r.rules)) { start(g, from || older(g)); return; } g.road = { ...fresh(g, tidyRules(r.rules, true)), ...(keptFront(r.front) ? { front: keptFront(r.front) } : {}) }; const ids = g.road.rules.map(x => x.id); g.road.rest = (Array.isArray(r.rest) ? r.rest : []).filter(i => ids.includes(i)); g.road.low = whole(r.low, [0, 999], 0);
  const stop = s => s && K.reached(g, s.z) && Number.isInteger(s.p) && s.p > 0 && s.p <= K.perilOpen(g); if (ids.includes(r.at) && stop(r.go) && r.n && typeof r.n === 'object') Object.assign(g.road, { at: r.at, go: { z: r.go.z, p: r.go.p }, lap: (Array.isArray(r.lap) ? r.lap : []).filter(stop).slice(0, 99), n: Object.fromEntries(['lost', 'here', 'wins', 'all', 'tick', 'lvl'].map(k => [k, whole(r.n[k], [0, 1e12], 0)])) }), carry(g); else turn(g); }
// The three older ways of choosing a route and the older rules of a route, as a list. o: { list, peril, level, turns } as a saved route holds them, or a hero.
export function older(o) {
  const lv = o.level?.on === false ? null : o.level, list = lv ? [] : o.list || (o.policy === 'route' ? o.route : []) || [], turns = (o.turns || []).filter(t => t && (t.c === 'loss' || t.c === 'win')); if (!lv && !list.length) { const t = turns.find(t => t.c === 'loss'); return t?.a === 'route' && t.to ? [pushRule(t.n), { id: newId(), c: 'always', a: 'load', to: t.to }] : usual(); }
  const main = lv ? nearRule({ by: lv.by, under: lv.under, over: lv.over, from: lv.from, to: lv.to, boss: lv.boss, u: 'never' }) : zonesRule(list, o.peril || 0, 'never'), t = turns.find(t => t.a === 'route' ? t.to : !lv); if (!t) return [main];
  Object.assign(main, { u: t.c === 'loss' ? 'lost' : 'wins', un: t.n }); return [main, t.a === 'route' ? { id: newId(), c: 'always', a: 'load', to: t.to } : t.a === 'up' ? pushRule() : zonesRule(list, Math.max(1, (o.peril || 1) - 1))];
}

// ---------- which zones ----------
export const cleared = (g, z, p) => { const f = front(g); return p < f.p && p <= f.won ? K.canReach(g, z, p) : p === f.p && f.done.includes(z); };
// The next zone this hero has not cleared, one peril after the other.
export function next(g) { const f = front(g); let z = f.from; while (z < LAST && f.done.includes(z)) z++; z = Math.min(z, g.unlocked); while (z > 0 && !K.canReach(g, z, f.p)) z--; return { z, p: f.p }; }
const lvlOf = s => perilLevel(s.z, s.p);
// At the highest hero level the hero's own number says nothing any more, so the hardest zone it has cleared stands in for it.
export function best(g) { const f = front(g); let m = 0; for (const p of new Set([Math.max(1, Math.min(f.won, f.p - 1)), f.p])) for (let z = 0; z <= LAST; z++) if (cleared(g, z, p)) m = Math.max(m, perilLevel(z, p)); return m; }
export const myLevel = g => g.hero.lvl >= HERO.maxLevel ? Math.max(g.hero.lvl, best(g)) : g.hero.lvl;
const party = g => (g.road.with || []).filter(n => n > 0);
export const baseOf = (g, by) => { const l = [myLevel(g), ...party(g)]; return by === 'low' ? Math.min(...l) : by === 'avg' ? Math.round(l.reduce((a, b) => a + b) / l.length) : l[0]; };
export const spanOf = (g, r) => { if (r.by === 'fix') return [r.from, r.to]; const n = baseOf(g, r.by) - (g.road.low || 0); return [Math.max(1, n - r.under), Math.max(1, n + r.over)]; };
// The zones a rule goes round, the highest level first. near takes only zones cleared before, and with none in its range the nearest ones to it.
export function stops(g, r) {
  let l = []; if (r.a === 'push') return [next(g)];
  if (r.a === 'zones') { const p = Math.min(r.p || front(g).p, K.perilOpen(g)); l = r.list.filter(z => K.reached(g, z)).map(z => ({ z, p })); }
  if (r.a === 'near') {
    const [lo, hi] = spanOf(g, r), all = []; for (let p = 1, top = front(g).p; p <= top; p++) { if (perilLevel(0, p) > hi && all.length) break; for (let z = 0; z <= LAST; z++) if ((r.boss || !ZONES[z].boss) && K.canReach(g, z, p) && cleared(g, z, p)) all.push({ z, p }); }
    const off = s => Math.max(lo - lvlOf(s), lvlOf(s) - hi, 0), least = Math.min(...all.map(off)); l = all.filter(s => off(s) === least).sort((a, b) => lvlOf(b) - lvlOf(a) || b.p - a.p || a.z - b.z).slice(0, least ? 1 : MOST.lap);
  }
  return l;
}

// ---------- the list at work ----------
const compare = (c, v) => ({ '>': v > c.n, '<': v < c.n, '=': v === c.n, '!=': v !== c.n, '<=': v <= c.n, '>=': v >= c.n })[c.op || WHEN[c.c].op];
function holds(g, c) {
  const h = g.hero, v = { level: () => h.lvl, gap: () => lvlOf(next(g)) - myLevel(g), peril: () => K.perilOpen(g), gold: () => g.gold, room: () => K.bagSize(g) - g.bag.length }[c.c], yes = c.c === 'always' ? true : c.c === 'mdown' ? !!g.merc?.down : !!v && compare(c, v()); return yes !== !!c.not;
}
// Which conditions hold right now, one answer each, for the page.
export const check = (g, r) => [r, ...(r.more || [])].map(c => !!c.c && holds(g, c));
// "And" ties conditions together first, "or" separates the groups, as in every other list of rules.
export function applies(g, r) { if (missing(r).length) return false; const v = check(g, r); let all = v[0]; (r.more || []).forEach((m, i) => { if (m.j === 'or') { if (!all) all = v[i + 1]; else v.length = 0; } else if (v.length) all = all && v[i + 1]; }); return all; }
export const inUse = g => g.road?.rules.find(r => r.id === g.road.at) || null;
// What the route is doing: 'push' (towards a new zone) or 'farm'.
export const mode = g => on(g) ? (inUse(g)?.a || 'push') === 'push' ? 'push' : 'farm' : g.policy === 'route' ? 'farm' : 'push';
const count0 = g => ({ lost: 0, here: 0, wins: 0, all: 0, tick: g.tick || 0, lvl: g.hero.lvl });
function over(g, r) {
  const n = g.road.n; switch (r.u) { case 'lost': return n.lost >= r.un; case 'wins': return n.wins >= r.un; case 'mins': return (g.tick || 0) - n.tick >= r.un * 60 * TPS; case 'round': return !g.road.lap.length;
    case 'level': return g.hero.lvl - n.lvl >= r.un || (g.hero.lvl >= HERO.maxLevel && !g.road.lap.length); default: return false; } // no level comes after the highest, so a round has to do
}
// The stops of a round without the bosses that are gone. With nothing else left they stay, and the hero clears the zones before them until they are back.
const there = (g, l) => l.filter(s => !Climb.waits(g, s.z));
const pick = (g, r) => { let l = stops(g, r); if (r.a !== 'push') { const n = r.a === 'near' ? next(g).z : -1, t = there(g, l), u = t.filter(s => s.z !== n || !ZONES[n].boss); if (t.length) l = u.length ? u : t; } /* training leaves the boss alone that the hero tries next, or it would be gone by then */ return l.length && r.a !== 'push' ? openStops({ ...g, policy: 'route', stops: null }, l) : l; };
// Finds the rule in use and its next zone. Called after each visit and when the player changed a rule.
export function turn(g) {
  const R = g.road; if (!R) return; let to = null, lap = null; const ids = R.rules.map(r => r.id), was = R.at; R.rest = R.rest.filter(i => ids.includes(i));
  const find = () => R.rules.find(r => !R.rest.includes(r.id) && applies(g, r) && (r.a === 'load' ? !R.known || R.known.includes(r.to) : (lap = r.id === R.at && there(g, R.lap).length ? there(g, R.lap) : pick(g, r)).length));
  let r = find(); if (!r && R.rest.length) { R.rest = []; r = find(); }
  if (r?.a === 'load') { R.load = r.to; if (R.go) return; r = null; }
  if (!r) { R.at = ''; R.lap = []; R.n = null; to = next(g); } // nothing fits: the hero pushes on
  else { if (r.id !== R.at || !R.n) { R.at = r.id; R.n = count0(g); R.lap = lap = pick(g, r); } else if (r.a === 'push') lap = pick(g, r); R.lap = [...lap]; to = R.lap[0]; }
  if (R.at !== was || !same(to, R.go)) { if (R.n) { R.n.here = 0; if (r?.a !== 'push' || !same(to, R.go)) R.n.lost = 0; } } R.go = { z: to.z, p: to.p };
  if (R.at !== was && was) K.emit(g, { k: 'road', from: was, to: R.at, zone: to.z, peril: to.p });
  carry(g);
}
// The rest of the game, such as "Drop poor zones" and bounties, reads these.
function carry(g) { const r = inUse(g); g.policy = !r || r.a === 'push' ? 'advance' : 'route'; g.stops = r && r.a !== 'push' ? stops(g, r) : null; g.route = r && r.a !== 'push' ? [...new Set(g.stops.map(s => s.z))].sort((a, b) => a - b) : []; }
// Writes down how a visit ended. Zones cleared by hand count as cleared, defeats by hand don't count. Visits somewhere else, for a bounty or because the player travelled there, leave the rule's own counting alone.
// by: how many perils a win over a boss was worth.
export function note(g, won, by = 0) {
  const R = g.road; if (!on(g)) return; const here = { z: g.zone, p: g.peril }, f = front(g); if (won && here.p > f.p) R.front = { p: here.p, done: [here.z], from: Climb.freeActs(here.p) ? Climb.actStart(here.z) : 0, won: here.p }; else if (won && f.p === here.p) { if (!f.done.includes(here.z)) f.done.push(here.z); f.won = here.p; } else if (won && here.p > f.won) f.won = here.p;
  if (won && by && here.p === R.front.p) leap(g, here.z, here.p, by);
  const r = inUse(g); if (r && R.n && same(here, R.go) && (won || !g.manual)) {
    const n = R.n; n.all++; if (won) { n.wins++; n.lost = 0; n.here = 0; R.low = 0; R.lap.shift(); if (r.a !== 'push') R.lap = there(g, R.lap); } else { n.lost++; n.here++; if (n.lost >= CLIMB.back && here.p === f.p && f.p > f.won + 1 && (r.a === 'push' || !r.p)) { f.p = f.won + 1; f.done = []; R.lap = R.lap.filter(s => s.p <= f.p); } /* it skipped too far */ if (r.a !== 'push' && r.u !== 'lost' && n.here >= 2) { R.lap.shift(); n.here = 0; } }
    if (over(g, r)) { if (r.a === 'near' && !n.wins && !won) R.low += 3; R.rest.push(r.id); R.at = ''; const id = r.id; R.lap = []; R.n = null; turn(g); K.emit(g, { k: 'roadrest', id, to: R.at, zone: R.go.z, peril: R.go.p, why: r.u }); return; }
    if (r.a === 'near' && !n.wins && !R.lap.length) R.low += 3;
  }
  turn(g);
}
// A copy of the hero as it would be with the visit under way won, for looking ahead. Rifts, maps and trials change nothing on the route.
export function ahead(g) {
  const n = { ...g, run: null, ev: null }; if (!on(g) || g.run?.over || g.run?.rift || g.run?.chart || g.run?.trial) return n; n.road = JSON.parse(JSON.stringify(g.road));
  const by = Climb.worth(g.zone, g.peril); n.perils = Math.max(K.perilOpen(g), g.peril + by); if (g.zone < LAST) n.unlocked = Math.max(g.unlocked, g.zone + 1);
  n.trail = { ...g.trail }; n.rests = Object.fromEntries(Object.entries(g.rests || {}).map(([z, r]) => [z, { ...r }])); if (ZONES[g.zone].boss) Climb.bossFell(n); else Climb.zoneCleared(n); note(n, true, by); return n;
}
// Sends the hero to the zone the rules chose. Safe on a copy of the hero that only looks ahead.
export function go(g) { const t = g.road.go || next(g); if (g.zone !== t.z || t.p !== g.peril) g.losses = 0; if (t.p !== g.peril) K.setPeril(g, t.p); g.zone = Climb.wayTo(g, t.z); }
// Puts a rule for one zone at the top: "Farm this zone" on other pages.
export function farm(g, list, p) { const r = zonesRule(list, p, 'never'), at = g.road.rules.find(x => x.a === 'zones' && x.u === 'never' && x.c === 'always' && !x.more?.length); if (at) { at.list = r.list; at.p = p; g.road.rules = [at, ...g.road.rules.filter(x => x !== at)]; } else g.road.rules = [r, ...g.road.rules].slice(0, MOST.rules); g.road.rest = []; g.road.at = ''; g.road.lap = []; turn(g); }
// The player skips to a rule, or wakes one that rests.
export function wake(g, id) { g.road.rest = g.road.rest.filter(i => i !== id); turn(g); }
export function use(g, id) { const R = g.road, i = R.rules.findIndex(r => r.id === id); if (i < 0) return; R.rest = R.rules.slice(0, i).map(r => r.id); R.at = ''; R.lap = []; R.n = null; turn(g); }
// After the player changed a rule: its counting goes on, but its zones are looked up again.
export function changed(g) { if (!g.road) return; g.road.lap = []; const r = inUse(g); if (r && !applies(g, r)) g.road.at = ''; turn(g); }
// How far the rule in use is, for the page: { is, of, k }, or null for one without an end.
export function progress(g, r) {
  const n = g.road.n; if (!r?.u || r.id !== g.road.at || !n) return null; const of = r.un; switch (r.u) { case 'lost': return { k: 'lost', is: n.lost, of }; case 'wins': return { k: 'wins', is: n.wins, of }; case 'mins': return { k: 'mins', is: Math.min(of, Math.floor(((g.tick || 0) - n.tick) / 60 / TPS)), of };
    case 'level': return { k: 'level', is: g.hero.lvl - n.lvl, of }; case 'round': return { k: 'round', is: Math.max(0, n.all && stops(g, r).length - g.road.lap.length), of: Math.max(stops(g, r).length, g.road.lap.length) }; default: return null; }
}
