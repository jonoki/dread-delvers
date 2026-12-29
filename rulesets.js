// One saved ruleset as a short text, and back: fight, loot, equip, gear sets or route. No screen code.
// A pasted text or one from a teammate was written by a stranger, so as in share.js every rule is put together anew from the lists of the game.
import { SKILLS, HEROES, ZONES, MAX_RULES } from './content.js';
import * as G from './gear.js'; import * as Road from './road.js'; import { tidyWatch } from './routewatch.js';
import { own, obj, list, num, whole, joined, whenItem, fightRule, itemRule, goalsOf, plainName, encode, decode, fitRules } from './share.js';

export const KINDS = { rules: 'Fight', loot: 'Loot', equip: 'Equip', sets: 'Gear sets', route: 'Route' };
const LIMITS = ['on', 'gold', 'secs', 'deaths', 'visits', 'again'], MOST = 12, LEAST = 4; // rules on every page but Fight, and limits of one gear set
const deals = (k, cls) => k === 'basic' || (own(SKILLS, k) && SKILLS[k].hero === cls && !SKILLS[k].passive && !!(SKILLS[k].v(1).hit || (SKILLS[k].v(1).dmg && SKILLS[k].aim !== 'self')));
// What a gear set goes by: the number it raises, or with `least` one that it keeps.
function measure(m, cls, least) {
  const d = obj(m) && own(G.MEASURES, m.k) && G.MEASURES[m.k]; if (!d || (least && !d.n) || (d.pick && !deals(m.el, cls))) return null;
  return { k: m.k, ...(least ? { n: num(m.n, d.n[0], d.n[1], d.n[3]) } : {}), ...(d.pick ? { el: m.el } : {}) };
}
// A fixed set names the player's own pieces, which nobody else has, so it can't travel.
function gearSet(r, cls) {
  if (!obj(r) || r.gear) return null; const c = joined(r, x => whenItem('sets', x, cls)), best = measure(r.best, cls), min = list(r.min, LEAST).map(m => measure(m, cls, true));
  return c && best && min.every(Boolean) ? { name: plainName(r.name, 'Shared set'), ...c, best, min } : null;
}
// A change to another saved route names a route that only its owner has. Ids are given anew where the route is used.
function roadRule(r) { const o = obj(r) && r.a !== 'load' ? Road.tidyRule(r) : null; if (o) delete o.id; return o; }
const ONE = { rules: fightRule, loot: (r, cls) => itemRule('loot', r, cls), equip: (r, cls) => itemRule('equip', r, cls), sets: gearSet, route: roadRule };
const read = (k, l, cls) => { const all = list(l, 40), good = all.map(r => ONE[k](r, cls)).filter(Boolean).slice(0, k === 'rules' ? MAX_RULES : MOST); return { good, lost: all.length - good.length }; };

// Makes a ruleset out of anything. Gives { set: { k, cls, name, d }, lost } or { why }. d has the form of a stored ruleset.
export function cleanSet(o) {
  if (!obj(o) || !own(KINDS, o.k) || !own(HEROES, o.cls)) return { why: 'This code holds no ruleset that this version of the game knows.' };
  const { k, cls } = o, d = obj(o.d) ? o.d : {}, { good, lost } = read(k, k === 'route' ? d.road : d.list, cls); if (!good.length) return { why: 'There is no rule in it that another player could use.', lost };
  const w = k === 'route' && tidyWatch(d.watch), rest = k === 'rules' ? { list: good, flaskAt: whole(d.flaskAt, 10, 90, 45), vialAt: whole(d.vialAt, 0, 90, 20), restAt: whole(d.restAt, 0, 95, 60) }
    : k === 'route' ? { road: good, watch: Object.fromEntries(LIMITS.map(n => [n, w[n]])), detour: whole(d.detour, 0, 60, 0), goals: goalsOf(d.goals) } : { list: good };
  return { set: { k, cls, name: plainName(o.name, 'Shared rules'), d: rest }, lost };
}
export const setCode = set => encode('R', { v: 1, ...set });
export async function readSet(text) { const r = await decode('R', text); return r.why ? r : cleanSet(r.o); }

// The ruleset as this hero can use it. hits: its three attacks. A rule for an attack goes by the hero's own one, and a fight rule for a talent of another class is left out.
// Where gear is measured by the damage of another class's skill, skill takes its place, the one this hero's gear is measured by. swapped says so.
export function fitSet(g, set, hits, skill) {
  const { k } = set, d = structuredClone(set.d); if (k === 'route') return { d, lost: 0, swapped: false }; let swapped = false;
  if (k === 'rules') for (const r of d.list) if (r.as != null) { if (hits[r.as]) r.a = hits[r.as]; else delete r.as; }
  const swap = m => { if ((m.c || m.k) === 'dps' && skill && own(SKILLS, m.el) && SKILLS[m.el].hero !== g.hero.cls) { m.el = skill; swapped = true; } }; if (k === 'equip' || k === 'sets') for (const r of d.list) [r, ...(r.more || []), ...(r.best ? [r.best, ...r.min] : [])].forEach(swap);
  const { good, lost } = read(k, d.list, g.hero.cls); d.list = k === 'rules' ? fitRules(g, good) : good; return { d, lost, swapped };
}
// Whether it sells items without asking, which a player should know before using it.
export const sells = set => set.k === 'loot' ? set.d.list.filter(r => r.a === 'sell').length : 0;
