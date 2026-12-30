// Spending talent points without the player: maximize one skill, keep a balance, or follow a planned route. No screen code.
import * as S from './sim.js';
import { BUILDS } from './autoplay.js';
import { PLANS, planNext } from './plans.js';
import { SKILLS, MAX_SKILL, HERO, HEROES } from './content.js';

const copy = (g, hero) => ({ ...g, ev: null, d: null, hero: { ...g.hero, ...hero, skills: { ...g.hero.skills, ...hero?.skills } } });
const plus = (g, id) => copy(g, { skills: { [id]: (g.hero.skills[id] || 0) + 1 } });
const open = g => Object.keys(SKILLS).filter(k => S.canLearn(g, k));
// The first thing to learn on the way to a skill, or nothing if the way is clear.
function onTheWay(g, id) { for (const n of SKILLS[id].needs) if (!g.hero.skills[n]) return onTheWay(g, n) || n; return null; }

// A balanced hero follows an order that mixes attacks, damage and staying alive. A point waits when the next new skill is close.
const ORDER = { reaver: BUILDS.arc.sk, gale: BUILDS.storm.sk, rook: BUILDS.quill?.sk };
function even(g, can) {
  const have = { ...g.hero.skills }, list = ORDER[g.hero.cls];
  for (let i = 0; i < list.length * 8; i++) { const k = list[i % list.length]; if (have[k]-- > 0) continue; if (can.includes(k)) return k; const gap = SKILLS[k].req - g.hero.lvl; if (!g.hero.skills[k] && gap > 0 && gap < 5) return null; }
  return can[0];
}

// The skill the next point goes into, or null to keep the point for later. how: max, even or plan.
export function next(g, { how, skill, plan }) {
  if (how === 'plan') { const have = { ...g.hero.skills }, id = plan.find(k => !(have[k]-- > 0)); return id && S.canLearn(g, id) ? id : null; }
  const can = open(g); if (!can.length) return null;
  if (how === 'max' && PLANS[skill] && SKILLS[skill].hero === g.hero.cls) return planNext(g, skill) || even(g, can);
  if (how === 'max' && (g.hero.skills[skill] || 0) < MAX_SKILL) {
    if (can.includes(skill)) return skill; const way = onTheWay(g, skill); if (way) { if (can.includes(way)) return way; }
    const now = S.skillDamage(g, skill).dps, gain = can.map(k => [k, S.skillDamage(plus(g, k), skill).dps - now]).sort((a, b) => b[1] - a[1])[0];
    return gain[1] > 1e-6 ? gain[0] : null;
  }
  return even(g, can);
}
// Spends what there is. Returns the skills that got a point.
export function spend(g, grow) { const out = []; if (grow.how !== 'me') for (let id; g.hero.skillPts > 0 && (id = next(g, grow));) { S.learn(g, id); out.push(id); } return out; }

// ---------- attribute points ----------
// how: me, damage, survive, even, steps or plan. Values are the hero's own points, without bonuses from gear.
// steps: [{ k, n }] raises k until it is n, one step after the other, then `rest` (an attribute, 'even' or 'keep').
// plan: [{ k, n }] adds n points to k, one after the other, counted from a new hero. So a plan also works after a reset.
const SHARE = { reaver: { might: 2, vigour: 2, agility: 1 }, gale: { focus: 2, vigour: 1 }, rook: { agility: 2, vigour: 1 } };
const shared = g => Object.entries(SHARE[g.hero.cls]).sort((a, b) => g.hero.attr[a[0]] / a[1] - g.hero.attr[b[0]] / b[1])[0][0];
const most = (g, rate) => { const now = rate(copy(g)), l = Object.keys(g.hero.attr).map(k => [k, rate(copy(g, { attr: { ...g.hero.attr, [k]: g.hero.attr[k] + 5 } })) - now]).sort((a, b) => b[1] - a[1])[0]; return l[1] > 1e-9 ? l[0] : shared(g); };
export const freshAttrs = (cls, how = 'me') => ({ how, steps: cls === 'rook' ? [{ k: 'agility', n: 40 }, { k: 'vigour', n: 40 }] : cls === 'gale' ? [{ k: 'focus', n: 40 }, { k: 'vigour', n: 40 }] : [{ k: 'might', n: 40 }, { k: 'vigour', n: 40 }], rest: 'even', plan: [] });
export function attrNext(g, a, skill) {
  const own = g.hero.attr;
  if (a.how === 'damage') return most(g, x => S.skillDamage(x, skill)?.dps || 0);
  if (a.how === 'survive') return most(g, x => S.power(x).tough);
  if (a.how === 'even') return shared(g);
  if (a.how === 'steps') { const s = a.steps.find(s => own[s.k] < s.n); return s ? s.k : a.rest === 'even' ? shared(g) : a.rest === 'keep' ? null : a.rest; }
  if (a.how === 'plan') { const need = { ...HEROES[g.hero.cls].attr }; for (const r of a.plan) { need[r.k] += r.n; if (own[r.k] < need[r.k]) return r.k; } }
  return null;
}
export function spendAttrs(g, a, skill) { const out = {}; for (let k; g.hero.attrPts > 0 && (k = attrNext(g, a, skill));) { S.addAttr(g, k); out[k] = (out[k] || 0) + 1; } return out; }
// What the next levels bring: runs of points, each with the levels it spans, and the values after them.
export function attrsAhead(g, a, skill, levels) {
  const n = copy(g, { attr: { ...g.hero.attr } }), out = [], end = Math.min(HERO.maxLevel, g.hero.lvl + levels);
  for (;;) { const k = n.hero.attrPts > 0 ? attrNext(n, a, skill) : null;
    if (k) { n.hero.attr[k]++; n.hero.attrPts--; n.d = null; const r = out.at(-1); if (r?.k === k) { r.n++; r.to = n.hero.lvl; } else out.push({ k, n: 1, from: n.hero.lvl, to: n.hero.lvl }); }
    else { if (n.hero.attrPts > 0 || n.hero.lvl >= end) break; n.hero.lvl++; n.hero.attrPts += HERO.perLevel.attr; n.d = null; } }
  return { runs: out, attr: n.hero.attr, lvl: n.hero.lvl };
}
// A plan starts from the points the hero has already spent.
export const startAttrs = g => Object.entries(HEROES[g.hero.cls].attr).map(([k, n]) => ({ k, n: g.hero.attr[k] - n })).filter(r => r.n > 0);

// The points to come, each with the hero level it arrives at. Points from zone leaders come on top and are not counted.
export function ahead(g, grow, most) {
  const out = [], n = copy(g); while (out.length < most) {
    const id = n.hero.skillPts > 0 ? next(n, grow) : null;
    if (id) { n.hero.skills[id] = (n.hero.skills[id] || 0) + 1; n.hero.skillPts--; n.hero.put = id; n.d = null; out.push({ id, lvl: n.hero.lvl }); } else { if (n.hero.lvl >= HERO.maxLevel) break; n.hero.lvl++; n.hero.skillPts++; n.d = null; }
  }
  return out;
}
// Points each skill has once the plan is done, and whether one more tap on a skill still fits.
export const planned = (g, plan) => { const need = {}, out = { ...g.hero.skills }; for (const k of plan) need[k] = (need[k] || 0) + 1; for (const k in need) out[k] = Math.max(out[k] || 0, need[k]); return out; };
export function canPlan(g, plan, id) { const p = planned(g, plan); return SKILLS[id].hero === g.hero.cls && (p[id] || 0) < MAX_SKILL && SKILLS[id].needs.every(n => p[n]) && ahead(g, { how: 'plan', plan: [...plan, id] }, 99).length > ahead(g, { how: 'plan', plan }, 99).length; }
// A plan starts from what the hero already knows, so the first new tap is the first new point.
export const startPlan = g => Object.entries(g.hero.skills).flatMap(([k, n]) => Array(n).fill(k));
