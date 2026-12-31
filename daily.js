// The daily dungeon. The date alone decides its map, monsters, boss and the hero with its gear, so everyone gets the same one without a server. The player brings talents and rules.
// It is a game of its own with g.puzzle.day, so everything that keeps puzzles apart from the player's hero holds here too. No screen code.
// Off until its release: with the switch off no page, button or saved data of this shows.
import { ZONES, MONSTERS, MODS, MOD_IDS, HEROES, HERO, SKILLS, TPS } from './content.js';
import * as S from './sim.js';
import { BUILDS } from './autoplay.js';
import { dice, draw } from './replay.js'; import { riftOf } from './rift.js'; import { seeItem } from './compendium.js';
import { steadily } from './steady.js';
import { madeHero } from './ready.js';
import { pointsFor, cleanBuild, encode, decode, plainName, fitRules } from './share.js';

export const DAILY = { on: true,
  levels: [20, 25, 30, 35, 40], // the hero's level, one of these
  floors: [{ packs: 6, lvl: 0, life: 1.3, dmg: 1.6 }, { packs: 6, lvl: 2, life: 1.3, dmg: 1.6, omen: true }, { boss: true, packs: 1, lvl: 2, life: 1.2, dmg: 1.4 }],
  class: { reaver: 1.1, gale: 1, rook: .8 }, // enemies' damage by the class of the day, so that no class has the easy days
  kinds: 3, // how many kinds of monster a floor mixes, from all zones
  flasks: 5, vials: 2, more: 2, // life and spirit flasks at the start, and life flasks found on each next floor
  limit: 900, idle: 120, // seconds until the dungeon closes, and until a hero that gets nowhere gives up
  end: { win: 14, lose: 34, floor: 24 }, // moments the picture runs on
  know: 12, // how well the hero knows every monster, as in a puzzle
  glass: 20, // riftglass for finishing. A rare item comes with it
  keep: 60, // days in the history
};
const copy = x => JSON.parse(JSON.stringify(x)), num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or;
export const dayOf = (ms = Date.now()) => Math.floor(ms / 864e5), dateOf = day => new Date(day * 864e5), nextIn = (ms = Date.now()) => (dayOf(ms) + 1) * 864e5 - ms; // a day begins at midnight UTC for everyone
export const dailyOpen = g => DAILY.on && g.bossKills > 0;

// ---------- what the date decides ----------
const CLASSES = Object.keys(HEROES).filter(k => HEROES[k].likes), REF = { reaver: 'arc', gale: 'storm', rook: 'quill' }, known = new Map();
// The classes take turns, so nobody waits long for a favourite.
export function dayPlan(day) {
  if (known.has(day)) return known.get(day); const r = dice(day, 0xda11), cls = CLASSES[((day % CLASSES.length) + CLASSES.length) % CLASSES.length], lvl = draw(r, DAILY.levels), seed = 1 + Math.floor(r() * 1e9), used = [], floors = DAILY.floors.map((f, i) => {
    const q = dice(day, 0xf100, i), zone = draw(q, ZONES.map((_, n) => n).filter(n => !!ZONES[n].boss === !!f.boss && !used.includes(n))), at = lvl + f.lvl, mons = []; used.push(zone);
    if (!f.boss) { const pool = [...new Set(ZONES.filter(z => !z.boss).flatMap(z => z.mons))]; while (mons.length < DAILY.kinds) mons.push(draw(q, pool.filter(k => !mons.includes(k) && !(MONSTERS[k].im?.length && mons.some(o => MONSTERS[o].im?.length))))); } // only one kind that some damage does nothing to
    return { d: i + 1, zone, boss: !!f.boss, omen: f.omen ? draw(q, MOD_IDS.filter(k => MODS[k].name && MODS[k].from <= at)) : null, mons: f.boss ? ZONES[zone].mons : mons, packs: f.packs, things: -1e9, lvl: at, life: f.life, dmg: f.dmg * (DAILY.class[cls] || 1), seed: 1 + Math.floor(q() * 1e9) };
  });
  const p = { day, cls, lvl, seed, floors }; known.set(day, p); if (known.size > 12) known.delete(known.keys().next().value); return p;
}
// Talents for a hero of a level when nobody chose any: the order that the class's usual build learns them in.
export function usual(cls, lvl) {
  const sk = BUILDS[REF[cls]].sk, want = {}; const g = S.newGame(1, cls, true); Object.assign(g.hero, { lvl, skills: {}, skillPts: lvl }); for (let i = 0; g.hero.skillPts > 0 && i < sk.length * 12; i++) { const k = sk[i % sk.length]; if (S.canLearn(g, k)) { g.hero.skills[k] = (g.hero.skills[k] || 0) + 1; g.hero.skillPts--; want[k] = g.hero.skills[k]; } } return want;
}
const attrsAt = (cls, lvl) => { const at = BUILDS[REF[cls]].at, o = {}; for (let i = 0; i < HERO.perLevel.attr * (lvl - 1); i++) o[at[i % at.length]] = (o[at[i % at.length]] || 0) + 1; return o; };
const heroes = new Map(); // made once a day, because choosing its gear takes a moment
export const dayGear = day => gearOf(dayPlan(day)).gear; // what the hero of the day wears, to look at. A copy, so nothing done with it reaches the dungeon
function gearOf(p) { if (!heroes.has(p.day)) { heroes.clear(); heroes.set(p.day, steadily(() => { const g = madeHero({ cls: p.cls, lvl: p.lvl, skills: usual(p.cls, p.lvl), attr: attrsAt(p.cls, p.lvl), seed: p.seed }); return { gear: g.hero.gear, attr: g.hero.attr, next: g.nextId }; })); } return copy(heroes.get(p.day)); }

// ---------- what the player brings ----------
// { skills, rules, flaskAt, vialAt, restAt, hits, keep }. Points beyond the hero's level and talents out of reach are left out.
export function fitPlan(day, o) {
  const p = dayPlan(day), { build: b } = cleanBuild({ cls: p.cls, lvl: p.lvl, skills: o?.skills, hits: o?.hits, keep: o?.keep, fight: { list: o?.rules, flaskAt: o?.flaskAt, vialAt: o?.vialAt, restAt: o?.restAt } }), g = S.newGame(1, p.cls, true); Object.assign(g.hero, { lvl: p.lvl, skills: {}, skillPts: p.lvl });
  g.hero.skills = pointsFor(g, { ...b, attr: {} }).skills; const rules = fitRules(g, b.fight.list).filter(r => !r.later); return { skills: g.hero.skills, rules, flaskAt: b.fight.flaskAt, vialAt: b.fight.vialAt, restAt: b.fight.restAt, hits: b.hits, keep: b.keep };
}
export function usualPlan(day) { const p = dayPlan(day), g = S.newGame(1, p.cls, true), skills = usual(p.cls, p.lvl); Object.assign(g.hero, { lvl: p.lvl, skills: { ...skills } }); return fitPlan(day, { skills, rules: S.classRules(g, [null, null, null]), flaskAt: 45, vialAt: 20, restAt: 60 }); }

// ---------- playing ----------
// The same plan led by rules always gives the same end.
export function dailyGame(day, plan, { hand = false } = {}) {
  return steadily(() => {
    const p = dayPlan(day), it = gearOf(p), g = S.newGame(p.seed, p.cls, true), h = g.hero; Object.assign(h, { lvl: p.lvl, xp: 0, attr: it.attr, attrPts: 0, skills: { ...plan.skills }, gear: it.gear }); h.skillPts = Math.max(0, p.lvl - Object.values(plan.skills).reduce((a, n) => a + n, 0)); g.nextId = it.next;
    g.bag = []; g.gold = 0; g.fetch = 1; g.revival = { on: false, keep: 0 }; g.unlocked = 0; g.policy = 'route'; g.route = [p.floors[0].zone]; g.zone = p.floors[0].zone; g.detour = 0; g.auto = null; g.vials = DAILY.vials;
    for (const k in MONSTERS) g.know[k] = DAILY.know; for (const k in MODS) if (MODS[k]?.name) g.traits[k] = DAILY.know;
    Object.assign(g, copy({ rules: plan.rules, flaskAt: plan.flaskAt, vialAt: plan.vialAt, restAt: plan.restAt })); g.puzzle = { id: 'daily', day, floor: 0, floors: p.floors.length, hand, over: null, start: 0 }; g.d = null; for (const x of S.learnedRules(g)) S.setLearned(g, x.kind, false);
    h.flasks = DAILY.flasks; h.vials = DAILY.vials; S.enterDaily(g); h.flasks = DAILY.flasks; h.vials = DAILY.vials; g.gold = 0; g.puzzle.start = g.tick; g.ev = []; return g;
  });
}
// For startRun: the floor that comes next, with luck of its own, so that a floor is the same however the one before went.
export function floorPlan(g) { const z = g.puzzle, f = dayPlan(z.day).floors[z.floor], luck = S.newGame(f.seed, g.hero.cls, true).rng; Object.assign(g.rng, { map: luck.map, fight: luck.fight, loot: luck.loot }); return f; }
export const secsOf = g => Math.round((g.tick - g.puzzle.start) / TPS * 100) / 100;
// How far a run came, in parts of a floor.
const share = g => { const m = g.run?.mons.filter(m => !m.raised) || []; if (!m.length) return 0; return ZONES[g.run.z].boss ? 1 - m[0].hp / m[0].max : m.filter(o => o.hp <= 0).length / m.length; };
export function judge(g) {
  const z = g.puzzle, run = g.run, h = g.hero; if (!z.over) {
    const secs = secsOf(g), clear = run.left <= 0 && !h.dead, last = z.floor === z.floors - 1; if (clear && !last) { if ((run.gone = (run.gone || 0) + 1) < DAILY.end.floor) return; z.floor++; h.flasks = Math.min(HERO.flasks.most - g.vials, h.flasks + DAILY.more); h.vials = Math.min(g.vials, h.vials + 1); const had = [h.flasks, h.vials]; g.run = null; g.zone = dayPlan(z.day).floors[z.floor].zone; S.enterDaily(g); [h.flasks, h.vials] = had; return; }
    const why = h.dead ? 'fall' : clear ? 'win' : secs >= DAILY.limit ? 'time' : !g.manual && run.idle > DAILY.idle * TPS ? 'stuck' : null; if (!why) return;
    z.over = { won: why === 'win', why, secs, floor: z.floor + 1, part: why === 'win' ? 1 : Math.floor(share(g) * 100) / 100, life: Math.max(0, Math.round(100 * h.hp / S.stats(g).maxHp)), src: why === 'fall' ? g.report?.src : null }; z.stop = g.tick + (why === 'win' ? DAILY.end.win : why === 'fall' ? DAILY.end.lose : 0);
    if (g.manual) S.setManual(g, false); g.ev.push({ k: 'puzzle', r: z.over });
  }
  if (g.tick >= z.stop) { z.done = true; const { mons, shots, ally } = g.run || { mons: [], shots: [] }; for (const o of [g.hero, ...mons, ...shots, ...(ally ? [ally] : [])]) { o.px = o.x; o.py = o.y; } }
}
export function runOut(g) { return steadily(() => { delete g.puzzle.hold; for (let i = 0; i < (DAILY.limit + 60) * TPS && !g.puzzle.done; i++) { S.step(g); if (g.ev?.length > 400) g.ev.length = 0; } return g.puzzle.over; }); }
export const playOut = (day, plan) => runOut(dailyGame(day, plan));
// Whether a is the better result: a finished dungeon before an unfinished one, then the faster, or else the one that came further.
export const better = (a, b) => !b ? !!a : !a ? false : a.won !== b.won ? a.won : a.won ? a.secs < b.secs : a.floor + a.part > b.floor + b.part;

// ---------- what the player has reached ----------
// { days: { day: { rules, hand: the best result of each kind, runs: { rules, hand }: how many were finished, friends } }, plans: { class }, paid: the last day that paid, owed: a reward that waits }. It belongs to the player and not to a hero.
export const freshLog = () => ({ v: 1, days: {}, plans: {}, paid: 0, owed: 0 });
export const dayLog = (log, day) => log.days[day] ||= { rules: null, hand: null, runs: { rules: 0, hand: 0 }, friends: [] };
const won = (log, day, r) => { if (r?.won && day > log.paid) { log.paid = day; log.owed = 1; return true; } return false; }; // once a day, and turning the clock back pays nothing
// Writes down a run that came to its end. There is no limit to them: the best one of each kind stands for the day. Gives whether this one is the best now, the best before it, and whether it earned the reward.
export function record(log, day, how, r, v, plan) { const d = dayLog(log, day), was = d[how], up = better(r, was); d.runs[how]++; if (up) d[how] = { won: r.won, why: r.why, secs: r.secs, floor: r.floor, part: r.part, v, ...(plan ? { plan: copy(plan) } : {}) }; trim(log); return { up, was, paid: won(log, day, r) }; }
function trim(log) { for (const k of Object.keys(log.days).map(Number).sort((a, b) => b - a).slice(DAILY.keep)) delete log.days[k]; }
// Days in a row on which the dungeon was finished, up to today or yesterday.
export function streak(log, day) { let n = 0, d = day; const ok = d => log.days[d]?.rules?.won || log.days[d]?.hand?.won; if (!ok(d)) d--; while (ok(d)) { n++; d--; } return n; }
const WHY = ['win', 'fall', 'time', 'stuck', 'left'], cleanResult = r => r && typeof r === 'object' ? { won: r.won === true, why: WHY.includes(r.why) ? r.why : r.won === true ? 'win' : 'left', secs: num(r.secs, 0, DAILY.limit + 1, 0), floor: Math.round(num(r.floor, 1, DAILY.floors.length, 1)), part: num(r.part, 0, 1, 0), v: plainName(r.v) } : null;
// Up to version 2026-12-29.43 a day had one scored run of each kind and `tries` for the best practice. The better of the two is kept.
export function readLog(o) {
  const log = freshLog(); if (!o || typeof o !== 'object') return log; log.paid = Math.floor(num(o.paid, 0, 1e6, 0)); log.owed = o.owed ? 1 : 0;
  for (const c of CLASSES) if (o.plans && Object.hasOwn(o.plans, c) && o.plans[c]) { const day = CLASSES.indexOf(c), { build: b } = cleanBuild({ ...o.plans[c], cls: c, lvl: HERO.maxLevel, fight: { ...o.plans[c], list: o.plans[c].rules } }); if (b && day >= 0) log.plans[c] = { skills: b.skills, rules: b.fight.list, flaskAt: b.fight.flaskAt, vialAt: b.fight.vialAt, restAt: b.fight.restAt, hits: b.hits, keep: b.keep }; }
  if (o.days && typeof o.days === 'object') for (const k of Object.keys(o.days).filter(k => /^\d{1,6}$/.test(k))) { const d = o.days[k] || {}, n = dayLog(log, +k); for (const how of ['rules', 'hand']) { n[how] = cleanResult(d[how]); if (n[how] && how === 'rules' && d.rules.plan) n.rules.plan = fitPlan(+k, d.rules.plan); const t = cleanResult(d.tries?.[how]); if (better(t, n[how])) n[how] = t; n.runs[how] = Math.floor(num(d.runs?.[how], 0, 1e6, n[how] ? 1 : 0)); } n.friends = (Array.isArray(d.friends) ? d.friends : []).slice(0, 20).map(cleanFriend).filter(Boolean); }
  trim(log); return log;
}

// ---------- results to compare ----------
// A result by rules carries talents and rules, so another player's game of the same version plays it again and sees for itself. One by hand can only be believed.
const cleanFriend = f => { const r = cleanResult(f?.r); return r && ['rules', 'hand'].includes(f.how) ? { name: plainName(f.name, 'Someone'), how: f.how, r, sure: f.sure === true } : null; };
export const resultCode = (day, how, r, name) => encode('D', { v: 1, day, how, name: plainName(name, 'A friend'), g: r.v, r: { won: r.won, why: r.why, secs: r.secs, floor: r.floor, part: r.part }, ...(how === 'rules' && r.plan ? { plan: r.plan } : {}) });
// Gives { day, name, how, r, plan, sure } or { why }. sure: true when this game got the same result from the rules, false when it couldn't check.
export async function readResult(text, v) {
  const c = await decode('D', text); if (c.why) return c; const o = c.o, day = Number.isInteger(o?.day) && o.day > 0 && o.day < 1e6 ? o.day : null, how = o?.how === 'hand' ? 'hand' : o?.how === 'rules' ? 'rules' : null, r = cleanResult({ ...o?.r, v: o?.g }); if (!day || !how || !o.r || !r) return { why: 'This code holds no result that this version of the game knows.' };
  const f = { day, name: plainName(o.name, 'Someone'), how, r, sure: false, plan: null }; if (how === 'hand' || !o.plan) return f; f.plan = fitPlan(day, o.plan); if (r.v !== plainName(v)) return { ...f, old: true };
  const real = playOut(day, f.plan); if (real.won !== r.won || Math.abs(real.secs - r.secs) > .005 || real.floor !== r.floor) return { ...f, r: { ...cleanResult(real), v: r.v }, sure: true, wrong: true }; return { ...f, sure: true };
}
export function addFriend(log, f) { const d = dayLog(log, f.day), i = d.friends.findIndex(o => o.name === f.name && o.how === f.how); if (i >= 0) d.friends.splice(i, 1); d.friends.push(cleanFriend(f)); d.friends = d.friends.slice(-20); }
// The reward for a finished day goes to the hero that asks for it: riftglass and a rare item of its level.
export function takeReward(g, log) { if (!log.owed || g.puzzle || g.bag.length >= S.bagSize(g)) return null; log.owed = 0; riftOf(g).glass += DAILY.glass; const it = S.makeItem(g, g.hero.lvl, 2, draw(dice(g.tick, g.nextId), ['weapon', 'offhand', 'helm', 'body', 'hands', 'belt', 'feet', 'ring', 'amulet'])); it.hid = false; g.bag.push(it); seeItem(g, it); return it; }
S.plugDaily({ floorPlan, judge });
