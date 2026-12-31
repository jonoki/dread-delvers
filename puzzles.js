// Rule puzzles: a fixed hero, a fixed fight, and only the player's combat rules decide it.
// Nothing here touches the player's own hero. A puzzle is a small game of its own, made afresh for every try, so the same rules always give the same fight and the same time.
// Off until its release: with the switch off no page, button or saved data of this shows.
import { MONSTERS, MODS, BASES, HERO, TPS, ZONES, LEADERS } from './content.js';
import { PUZZLES } from './puzzle-list.js'; import { STEP } from './skillbal.js';
export const PUZZLE = { on: true,
  ahead: 2, // so many unsolved puzzles are open at once, in the order of the list
  end: { win: 14, lose: 34 }, // moments the picture runs on after the end
  know: 12, // how well the hero knows every kind of monster and modifier: facts, but no perks and no learned rules
};
export { PUZZLES };
const K = {}; export const plug = o => Object.assign(K, o); // sim.js lends its functions
export const puzzleOf = id => PUZZLES.find(p => p.id === id);

const SIZE = 46, copy = x => JSON.parse(JSON.stringify(x));
// The drawing of a puzzle's floor in the middle of the usual map. # is wall, @ the hero, o a place to run to, every other letter an enemy from its list.
export function floorOf(p) {
  const w = Math.max(...p.map.map(l => l.length)), x0 = (SIZE - w) >> 1, y0 = (SIZE - p.map.length) >> 1, grid = new Uint8Array(SIZE * SIZE), rooms = [], foes = []; let start = null;
  p.map.forEach((l, j) => [...l].forEach((c, i) => {
    if (c === '#' || c === ' ') return; const x = x0 + i, y = y0 + j; grid[y * SIZE + x] = 1;
    if (c === '@') start = { x, y }; else if (c === 'o') rooms.push({ x, y }); else if (c !== '.') foes.push({ c, x, y });
  }));
  return { grid, rooms: [start, ...rooms], foes };
}
// The puzzles were tuned when a skill had 12 points. Their heroes know each skill as well as then.
const ranked = l => Object.fromEntries(Object.entries(l).map(([k, n]) => [k, Math.round(1 + (n - 1) / STEP)]));
const make = (g, slot, b, il, st = {}, own) => { g.plain = 1; const it = K.makeItem(g, il, 0, slot, b); delete g.plain; delete it.holes; delete it.br; delete it.rq; if (slot !== 'weapon') delete it.own; it.st = { ...st }; if (own) it.own = { ...own }; else if (it.own) it.own = { pstorm: 5 }; it.hid = false; it.lock = true; return it; };
// A new try with these rules. plan: { rules, flaskAt, vialAt, restAt, and for the screens hits and keep }, or nothing for the rules the puzzle starts with.
export function puzzleGame(id, plan, seed = 0) {
  const p = puzzleOf(id), o = p.hero, g = K.newGame(p.seed + seed, o.cls, true), h = g.hero;
  Object.assign(h, { lvl: o.lvl, xp: 0, sure: 1, /* every hit lands here, so luck decides nothing */ attr: { ...h.attr, ...o.attr }, attrPts: 0, skillPts: 0, skills: ranked(o.skills), gear: {} });
  for (const [slot, b, il, st, own] of o.gear) h.gear[slot] = make(g, slot.replace(/\d/, ''), b, il, st, own);
  g.bag = []; g.gold = 0; g.fetch = 1; g.revival = { on: false, keep: 0 }; g.zone = p.zone; g.unlocked = 0; g.policy = 'route'; g.route = [p.zone]; g.detour = 0; g.auto = null; g.vials = o.vials || 0;
  for (const k in MONSTERS) g.know[k] = PUZZLE.know; for (const k in MODS) if (MODS[k]?.name) g.traits[k] = PUZZLE.know;
  // Practised enough in dodging that a hero with the avoid rule or a roll rule mostly sees blows coming.
  Object.assign(g, copy(plan ? { rules: plan.rules, flaskAt: plan.flaskAt, vialAt: plan.vialAt, restAt: plan.restAt } : startPlan(p)));
  g.puzzle = { id, places: p.places, over: null, start: 0 }; g.d = null; K.attach(g); for (const x of K.learnedRules(g)) K.setLearned(g, x.kind, false); K.startRun(g); g.puzzle.start = g.tick; h.flasks = o.flasks; h.vials = Math.min(g.vials, o.vials || 0); g.gold = 0; g.ev = [];
  return g;
}
export const startPlan = p => ({ rules: copy(p.start), flaskAt: 40, vialAt: 20, restAt: 0, ...(p.set || {}) });
// Called by startRun in place of the usual map.
export function buildRun(g, fresh, spawn, arrive) {
  const p = puzzleOf(g.puzzle?.id || ''); const f = floorOf(p); g.run = { z: p.zone, seed: p.seed, puzzle: p.id, road: null, gates: [], way: null, things: [], grid: f.grid, rooms: f.rooms, mons: [], ...fresh(g) }; arrive(g);
  for (const e of f.foes) {
    const o = p.foes[e.c], lead = o.lead && LEADERS.find(l => l.id === o.lead), m = spawn(g, o.kind, e.x + .5, e.y + .5, o.lvl, o.grp ?? e.c.toLowerCase().charCodeAt(0), { mods: o.mods || [], mod: o.champ ? o.mods[0] : null, lead, minion: !!o.minion });
    if (o.life || p.tough) m.hp = m.max = m.max * (o.life || 1) * (p.tough || 1); if (o.dmg) m.dmg *= o.dmg; if (o.wake) m.wake = true;
  }
  g.run.left = g.run.mons.length;
}
export const secsOf = g => Math.round((g.tick - g.puzzle.start) / TPS * 100) / 100;
export const targetsLeft = g => { const p = puzzleOf(g.puzzle.id); return p.goal === 'mark' ? g.run.mons.filter(m => m.hp > 0 && (m.lead || m.mod || MONSTERS[m.kind].ai === 'boss')).length : g.run.mons.filter(m => m.hp > 0).length; };
// Whether the fight stands still: before its start and after its end.
export const still = g => !!g.puzzle && (g.puzzle.hold || g.puzzle.done);
// After every step. The result counts from the moment itself, and the picture runs on a little.
export function judge(g) {
  const z = g.puzzle; if (!z.over) {
    const secs = secsOf(g), h = g.hero, why = h.dead ? 'fall' : !targetsLeft(g) ? 'win' : secs >= puzzleOf(z.id).limit ? 'time' : null; if (!why) return;
    z.over = { won: why === 'win', why, secs, left: targetsLeft(g), life: Math.max(0, Math.round(100 * h.hp / K.stats(g).maxHp)), src: why === 'fall' ? g.report?.src : null }; z.stop = g.tick + (why === 'win' ? PUZZLE.end.win : why === 'fall' ? PUZZLE.end.lose : 0);
    K.emit(g, { k: 'puzzle', r: z.over });
  }
  if (g.tick >= z.stop) { z.done = true; const { mons, shots, ally } = g.run || { mons: [], shots: [] }; for (const o of [g.hero, ...mons, ...shots, ...(ally ? [ally] : [])]) { o.px = o.x; o.py = o.y; } }
}
// Plays a try to its end at once.
export function runOut(g) { delete g.puzzle.hold; for (let i = 0; i < 400 * TPS && !g.puzzle.done; i++) { K.step(g); if (g.ev?.length > 400) g.ev.length = 0; } return g.puzzle.over; }
export const tryOut = (id, plan, seed) => runOut(puzzleGame(id, plan, seed));
export const starsFor = (p, secs) => secs == null ? 0 : 1 + (secs <= p.times[0]) + (secs <= p.times[1]);

// ---------- what the player has reached ----------
// Kept apart from the heroes, because it belongs to the player. { best: { id: { secs, rules, plan, stars, v } }, plans: { id: ... }, tries: { id: n } }
export const freshLog = () => ({ v: 1, best: {}, plans: {}, tries: {} });
export function openIds(log) { let left = PUZZLE.ahead; return PUZZLES.filter(p => log.best[p.id] || left-- > 0).map(p => p.id); }
// Writes a finished try down. Says what was new about it.
export function note(log, id, plan, over, v) {
  log.tries[id] = (log.tries[id] || 0) + 1; if (!over.won) return { stars: 0 };
  const p = puzzleOf(id), was = log.best[id], stars = starsFor(p, over.secs), first = !was, faster = !was || was.secs == null || over.secs < was.secs;
  if (faster) log.best[id] = { secs: over.secs, count: plan.rules.length, plan: copy(plan), stars: Math.max(stars, was?.stars || 0), v }; else was.stars = Math.max(was.stars, stars);
  return { stars, first, faster, was: was?.secs ?? null };
}
// The game's numbers change between versions, and a time from before could be out of reach. So after an update the best rules fight again, and that time counts. Stars stay.
export const stale = (log, v) => Object.keys(log.best).filter(id => log.best[id].v !== v && puzzleOf(id));
export function refresh(log, v, id) { const b = log.best[id], r = tryOut(id, b.plan); b.secs = r.won ? r.secs : null; b.v = v; }
const num = (v, lo, hi, or) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or;
const three = l => Array.isArray(l) && l.length === 3 && l.every(x => x === null || typeof x === 'string');
const cleanPlan = (p, o) => o && Array.isArray(o.rules) && o.rules.every(r => r && typeof r === 'object') ? { rules: copy(o.rules).slice(0, p.places), flaskAt: num(o.flaskAt, 10, 90, 40), vialAt: num(o.vialAt, 0, 90, 20), restAt: num(o.restAt, 0, 95, 0), ...(three(o.hits) ? { hits: [...o.hits] } : {}), ...(three(o.keep) ? { keep: [...o.keep] } : {}) } : null;
// Reads what was saved, and leaves out whatever does not fit.
export function readLog(o) {
  const log = freshLog(); if (!o || typeof o !== 'object') return log;
  for (const p of PUZZLES) { const b = o.best?.[p.id], plan = cleanPlan(p, b?.plan), now = cleanPlan(p, o.plans?.[p.id]); if (plan) log.best[p.id] = { secs: Number.isFinite(b.secs) ? b.secs : null, count: plan.rules.length, plan, stars: num(b.stars, 1, 3, 1), v: String(b.v || '') }; if (now) log.plans[p.id] = now; const n = o.tries?.[p.id]; if (n > 0) log.tries[p.id] = Math.floor(n); }
  return log;
}
