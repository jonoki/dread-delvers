// What a player has set up on a hero outlives that hero: rules, saved rulesets, builds, gear sets, bag sorting, automatic switches, mercenary settings and keys. No screen code.
// When a hero retires, all of it is stored with the family as g.family.ways[class] and stays there until a new hero of that class starts and takes it over whole.
// A new hero of another class gets a copy of everything that doesn't depend on the class. A hero that was only waiting keeps its own settings and gets the saved rulesets beside its own.
// Everything in g.ui passes on unless it is named in GONE, so a new setting of the screens is kept by itself. A new setting outside of g.ui has to be added to settings() and putSettings().
import { SKILLS, HIRE, MERCS } from './content.js';
import { MAIN } from './gear.js'; import { freshAttrs } from './grow.js'; import { tidyWatch } from './routewatch.js'; import { fitRules } from './share.js';
import { setRenown } from './renown.js'; import { setEase } from './pact.js'; import { oddOf } from './odd.js';
import * as Road from './road.js'; import * as S from './sim.js';

// These list single items, or what happened to them.
const GONE = ['later', 'gone', 'stowed', 'shared'], ITEMS = ['loot', 'equip', 'sets'], MOST = 5; // rulesets on one page
const twin = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x)), newId = () => Math.random().toString(36).slice(2, 9), obj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const keyOf = g => (g.hard ? 'hard:' : '') + g.hero.cls, 
// A rule that growInto() added and nobody changed since.
  early = r => !!r.early && r.c === 'always' && r.t === 'near' && !Object.keys(r).some(k => !['c', 'a', 't', 'early', 'later', 'as', 'keep'].includes(k)), plain = l => twin(l || []).filter(r => !early(r)).map(r => { delete r.later; delete r.early; return r; });
const without = (o, ...keys) => { const n = twin(o); if (n) for (const k of keys) delete n[k]; return n; };

// ---------- what a hero has set outside of g.ui ----------
function settings(g) {
  return twin({ rules: plain(g.rules), flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt, vials: g.vials, road: g.road?.rules, watch: without(g.watch, 'n', 'aside', 'since'), detour: g.detour, goals: g.goals,
    revival: g.revival, fetch: g.fetch, stoneMin: g.stoneMin, buyer: without(g.buyer, 'log'), autogamble: without(g.autogamble, 'log', 'turn'), chartAuto: g.chartAuto, unlearned: g.unlearned, ruled: g.ruled,
    renown: g.renown?.how, ease: g.pact?.ease, again: g.rift?.again, rift: g.rift && { stop: g.rift.stop, avoid: g.rift.avoid }, follow: g.bounty?.follow, odd: g.odd?.rules, careful: g.hard?.careful,
    lights: { ...g.wants?.lights, ...Object.fromEntries(Object.entries(g.mercs || {}).filter(([, m]) => m?.aura).map(([id, m]) => [id, m.aura])) }, formsOff: [...new Set([...(g.wants?.formsOff || []), ...Object.keys(g.hero.forms || {}).filter(k => !g.hero.forms[k])])] });
}
function putSettings(g, s, own) {
  for (const k of ['flaskAt', 'vialAt', 'restAt', 'detour', 'goals', 'revival', 'fetch', 'stoneMin', 'buyer', 'autogamble', 'chartAuto', 'unlearned']) if (s[k] !== undefined) g[k] = twin(s[k]);
  if (s.watch) g.watch = tidyWatch(s.watch); if (s.road?.length) Road.start(g, twin(s.road)); if (own && s.vials != null) S.setVials(g, s.vials);
  if (s.renown) setRenown(g, s.renown); if (s.ease !== undefined) setEase(g, s.ease); if (s.again !== undefined) S.setRift(g, { again: s.again }); if (s.rift) S.setRift(g, s.rift); if (s.follow !== undefined) S.setFollow(g, s.follow); if (s.odd) oddOf(g).rules = twin(s.odd); if (g.hard && s.careful !== undefined) S.setCareful(g, s.careful);
  g.wants = { lights: twin(s.lights || {}), formsOff: own ? twin(s.formsOff || []) : [] };
}

// ---------- keeping ----------
// Taken before the hero gives away what it owned, because the mercenaries go with it.
export function snapshot(g) { const ui = twin(g.ui || {}); for (const k of GONE) delete ui[k]; for (const k of ['best', 'merc']) if (ui.auto?.[k]) ui.auto[k].no = []; return { cls: g.hero.cls, ui, set: settings(g) }; }
// Stores what this hero had for the next one of its class. Its family passes on to whoever carries on.
export function keep(g, name, now, was = snapshot(g)) { if (g.family && g.ui) (g.family.ways ||= {})[keyOf(g)] = { ...was, name, lvl: g.hero.lvl, at: now }; }
export const keptFor = (g, cls, hard) => g.family?.ways?.[(hard ? 'hard:' : '') + cls] || null;

// ---------- taking over ----------
// Gives a new hero what is kept for its class, or else what the hero that just retired had. from: that hero. usual: the settings of a new hero of this class.
// Returns { name, whole } or null. whole: every setting, also what belongs to one class.
export function takeOver(g, from, usual) {
  const key = keyOf(g), w = g.family?.ways?.[key]; if (w) { delete g.family.ways[key]; whole(g, twin(w)); return { name: w.name, whole: true }; }
  const o = from && g.family?.ways?.[keyOf(from)]; if (!o) return null; common(g, twin(o), usual, o.name); return { name: '', whole: false };
}
function whole(g, w) {
  const start = plain(g.rules); g.ui = w.ui; putSettings(g, w.set, true); g.rules = fitRules(g, w.set.rules); g.ruled = w.set.ruled || {}; g.owed = []; g.heir = 1;
  const s = g.ui.shelves?.rules; if (s?.all.length < MOST) s.all.push({ id: newId(), name: 'New hero', d: { list: start, flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt } });
  g.tutor = { at: 'off', farm: 1 };
}
const foreign = (k, cls) => !!SKILLS[k] && SKILLS[k].hero !== cls;
// Rules about items that measure the damage of a skill go by the main skill of this class instead.
function swapSkills(list, cls) { const m = c => { if (obj(c) && foreign(c.el, cls)) c.el = MAIN[cls]; }; for (const r of list || []) [r, ...(r.more || []), r.best, ...(r.min || [])].forEach(m); return list; }
// What another class can use of a list of fight rules. A rule for one of the three attacks stays, as a plain attack until that attack is chosen.
function commonRules(list, cls) { return plain(list).filter(r => r.as != null || !foreign(r.a, cls)).map(r => { if (foreign(r.a, cls)) r.a = 'attack'; return r; }); }
function common(g, w, usual, name) {
  const cls = g.hero.cls, u = w.ui, aim = k => { if (typeof k !== 'string') return k; const [a, el] = k.split(':'); return foreign(el, cls) ? a[0] === '!' ? `${a}:${MAIN[cls]}` : a : k; }, by = (how, ...no) => no.includes(how) ? 'even' : how, start = plain(g.rules);
  for (const k of ['builds', 'build', 'ownPoints', 'planWas', 'advice', 'keys']) delete u[k]; const ui = g.ui = { ...usual, ...u };
  for (const k of ITEMS) { swapSkills(ui[k], cls); swapSkills(ui.recent?.[k], cls); for (const x of ui.shelves?.[k]?.all || []) swapSkills(x.d?.list, cls); }
  if (foreign(ui.aim, cls)) delete ui.aim; if (ui.goal && foreign(ui.goal.skill, cls)) Object.assign(ui.goal, { skill: MAIN[cls], own: false }); if (ui.clicks) ui.clicks = { ...(ui.clicks.walk === undefined ? {} : { walk: ui.clicks.walk }) };
  if (ui.bag) { ui.bag.main = aim(ui.bag.main); ui.bag.also = [...new Set((ui.bag.also || []).map(aim))].filter(k => k !== ui.bag.main); } if (ui.auto?.best) ui.auto.best.how = aim(ui.auto.best.how);
  if (ui.grow) Object.assign(ui.grow, { how: by(ui.grow.how, 'plan'), skill: MAIN[cls], plan: [], sig: undefined, ...(ui.grow.last ? { last: by(ui.grow.last, 'plan') } : {}) });
  if (ui.attrs) ui.attrs = { ...freshAttrs(cls, by(ui.attrs.how, 'plan', 'steps')), ...(ui.attrs.last ? { last: by(ui.attrs.last, 'plan', 'steps') } : {}) };
  putSettings(g, w.set, false);
  // The new hero fights by the rules of its own class. The general ones of the hero before wait beside them.
  if (ui.shelves) { const at = newId(), old = ui.shelves.rules; ui.shelves.rules = { at, all: [{ id: at, name: 'Main' }] }; for (const x of fightSets(old, w.set)) { const list = commonRules(x.d.list, cls); if (list.some(r => !start.some(o => alike(o, r)))) add(ui.shelves.rules, x.active ? name : x.name, { ...x.d, list }); } }
  g.tutor = { at: 'off', farm: 1 };
}
const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const fightSets = (s, set) => (s?.all || []).map(x => x.id === s.at ? { ...x, active: true, d: { list: set.rules, flaskAt: set.flaskAt, vialAt: set.vialAt, restAt: set.restAt } } : x).filter(x => x.d?.list);
function add(s, name, d) { if (s.all.length >= MOST) return false; const names = s.all.map(x => x.name); let own = String(name).slice(0, 24); for (let i = 2; names.includes(own); i++) own = `${String(name).slice(0, 21)} ${i}`; s.all.push({ id: newId(), name: own, d }); return true; }
// For a hero that waited: the rulesets of the retired one beside its own, as far as there is room and it has none like them. now: what is in use on each page.
export function addSets(g, old, name) {
  const cls = g.hero.cls, u = g.ui, from = twin(old.ui); if (!u?.shelves || !from?.shelves) return;
  for (const k of ITEMS) { const s = u.shelves[k], o = from.shelves[k]; if (!s || !o) continue; for (const x of o.all) { const list = swapSkills(x.id === o.at ? from[k] : x.d?.list, cls); if (!list?.length || [u[k], ...s.all.map(y => y.d?.list)].some(l => l && alike(l, list))) continue; add(s, x.id === o.at ? name : x.name, { list }); } }
}

// ---------- growing into the rules ----------
// Called whenever the hero may have learned something. A hero that took over the rules of a grown one can't follow most of them yet. The places go to those it can,
// and while none of them holds an attack it knows, it gets the usual rule for one it does know (r.early), which goes away again by itself.
export function growInto(g) {
  const w = g.wants; if (w) { for (const id in w.lights || {}) if (g.mercs?.[id] && (g.hero.lvl >= HIRE.second || w.lights[id] === MERCS[id]?.auras[0])) { if (MERCS[id].auras.includes(w.lights[id])) g.mercs[id].aura = w.lights[id]; delete w.lights[id]; }
    if (g.hero.forms) w.formsOff = (w.formsOff || []).filter(k => { if (g.hero.forms[k] === undefined) return true; S.setForm(g, k, false); return false; }); if (!Object.keys(w.lights || {}).length && !w.formsOff?.length) delete g.wants; }
  if (!g.heir) return; const own = g.rules.filter(r => !early(r)), harms = k => S.BEST[k] ? S.bestOf(g, k).some(x => x !== 'basic') : !!g.hero.skills[k] && !SKILLS[k].passive && SKILLS[k].aim !== 'self' && S.skillDamage(g, k)?.hit > 0;
  g.rules = fitRules(g, own); if (g.rules.some(r => harms(r.a) && !(r.later > g.hero.lvl))) { if (own.every(r => !SKILLS[r.a] || g.hero.skills[r.a]) && !g.rules.some(r => r.later)) delete g.heir; return; }
  const best = Object.keys(g.hero.skills).filter(harms).sort((a, b) => S.skillDamage(g, b).dps - S.skillDamage(g, a).dps)[0]; if (!best) return;
  const at = g.rules.findIndex(r => r.c === 'always' && r.a === 'attack'); g.rules.splice(at < 0 ? g.rules.length : at, 0, { c: 'always', a: best, t: 'near', early: 1 });
}
