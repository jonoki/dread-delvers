// How a trial runs: a fight of its own, away from the route, for one hero alone. Numbers and texts are in trials-data.js.
// sim.js calls these at a few places and hands over what it owns through plug(). g.trial is there only while a trial is on; what a hero has won stays on the hero.
import { ZONES, SKILLS } from './content.js';
import { TRIALS_ON, TRIALS, FORM, artsOf } from './trials-data.js';
const K = {}; export const plug = o => Object.assign(K, o);

const HURTS = k => !!(k.dmg || k.hit); // whether a skill does damage, by its numbers
export const trialOf = id => TRIALS[id];
export const inTrial = g => !!g.trial && !g.guest;
const bossZone = kind => ZONES.findIndex(z => z.boss && z.mons[0] === kind);
// The boss a trial waits for: whoever is in it has to be beaten once before. Trials without a boss open with the first one.
export const gateKeeper = t => t.foe === 'founder' ? 'founder' : 'toll';
export const trialsOpen = (g, id) => { const t = TRIALS[id]; return TRIALS_ON && !!t && t.cls === g.hero.cls && g.bossKills > 0 && (gateKeeper(t) === 'toll' || !!g.bosses?.[gateKeeper(t)]); };
export const trialArts = (g, id) => artsOf(TRIALS[id]).filter(k => g.hero.skills[k]);
// Why a trial can't begin, or null: 'closed', 'group', 'skills' when the hero has learned nothing there that does damage, 'busy' in another one.
export function trialWhy(g, id) {
  if (!trialsOpen(g, id)) return 'closed'; if (g.guest || g.mates) return 'group'; if (inTrial(g)) return 'busy';
  return TRIALS[id].plain || trialArts(g, id).some(k => HURTS(K.valuesOf(g.hero, k, 1))) ? null : 'skills';
}
// Everything startRun needs to know, or null outside a trial.
export function trialPlan(g) {
  if (!g.trial || g.guest) return null; const t = TRIALS[g.trial.id], lvl = Math.max(t.lvl, g.hero.lvl), boss = typeof t.foe === 'string', f = boss ? null : t.foe, zone = boss ? bossZone(t.foe) : ZONES.findIndex(z => z.theme === f.theme);
  return { id: g.trial.id, zone, lvl, mons: boss ? ZONES[zone].mons : f.mons, packs: boss ? 1 : f.packs, life: t.life + t.grow * (lvl - t.lvl), dmg: t.dmg, pacts: t.pacts };
}
export function enterTrial(g, id) {
  if (trialWhy(g, id)) return false; K.leaveRift(g); if (g.run) K.leaveLoot(g);
  g.trial = { id, back: g.zone, losses: g.losses }; g.zone = trialPlan(g).zone; g.losses = 0; g.run = null; g.town = null; K.emit(g, { k: 'trial', id }); return true;
}
// why: 'fall', 'stuck' or 'left'. The hero goes back to where it was, and nothing is lost but the time.
export function endTrial(g, why) { const t = g.trial; if (!t) return; g.trial = null; g.zone = t.back; g.losses = t.losses; g.run = null; g.town = null; K.emit(g, { k: 'trialend', id: t.id, why, r: g.lastRun }); }
export const leaveTrial = g => { if (!inTrial(g)) return false; if (g.run?.over) { g.zone = g.trial.back; g.trial = null; g.run = null; g.town = null; } else endTrial(g, 'left'); return true; };
// A change to the route during a trial only counts for later.
export function aside(g, change) { const { run, town, zone, losses, trial } = g; g.trial = null; g.zone = trial.back; const out = change(); g.trial = { ...trial, back: g.zone }; Object.assign(g, { run, town, zone, losses }); return out; }
// Won: the version of the skill is the hero's for good, and works from now on.
export function trialDone(g, log) {
  const id = g.run.trial.id, h = g.hero, skill = TRIALS[id].gives, won = h.trials ||= {}, was = won[id], now = { n: (was?.n || 0) + 1, secs: was ? Math.min(was.secs, log.secs) : log.secs, lvl: h.lvl, hand: !!log.hand };
  won[id] = now; if (!was) { (h.forms ||= {})[skill] = 1; g.d = null; } K.emit(g, { k: 'trialwon', id, first: !was, secs: log.secs, best: !!was && log.secs < was.secs });
}
export function setForm(g, skill, on) { const h = g.hero; if (h.forms?.[skill] === undefined || !FORM[skill]) return false; h.forms[skill] = on ? 1 : 0; g.d = null; return true; }

// ---------- what works in a trial ----------
const now = g => g.run?.trial && TRIALS[g.run.trial.id];
export const allows = (g, id) => { const t = now(g); return !t || SKILLS[id].tree === t.tree; };
export const plain = g => { const t = now(g); return !t || !!t.plain; };
// The player's rules, and behind them two more kinds: the usual rule for each other skill of the branch that has none, and every attack of the branch whenever it is ready, slow ones first.
// Otherwise a hero whose own rules are about other skills, or about crowds, would only stand before a boss.
export function rulesOf(g) {
  const t = g.run.trial, of = g.rules.map(r => r.a).join(); // worked out again only when a rule has changed
  if (t.of !== of) {
    const all = trialArts(g, t.id), hits = all.filter(k => HURTS(K.valuesOf(g.hero, k, 1))).sort((a, b) => SKILLS[b].cd - SKILLS[a].cd);
    Object.assign(t, { of, more: [...all.filter(k => !hits.includes(k) && !g.rules.some(r => r.a === k)).map(k => K.usual(g, k)).filter(Boolean).map(r => ({ ...r })), ...hits.map(k => ({ c: 'always', a: k, t: K.usual(g, k)?.t || 'near' }))] });
  }
  return [...g.rules, ...t.more];
}
