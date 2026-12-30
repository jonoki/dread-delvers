// Build sharing: a build as a short text, and back. No screen code.
// Whatever comes out of a pasted text was written by a stranger. So nothing of it is used as it stands: every rule, number and name is put together
// anew from the lists of the game, and what they don't know is left out and counted. A name is the only free text, and it carries no markup.
import { oldTells } from './sluice.js'; import { unworn } from './unworn.js';
import { SKILLS, HEROES, HERO, CONDITIONS, TARGETS, ELEMENTS, MONSTERS, MODS, TELLS, ZONES, ATTRS, SLOTS, BASES, STATS, UNIQUES, MAX_RULES, MAX_JOINED, MAX_SKILL, ACTIONS, ROLLS, ROLL_USE, DODGE, ruleSlots } from './content.js';
import * as S from './sim.js'; import * as G from './gear.js';
import { HAZARDS } from './avoid.js';
import { attrPoints, orderOf, attrOrder } from './ready.js';

export const SHARE = { on: true, sets: true, longest: 12000, unpacked: 60000, name: 24 }; // on: the switch for builds. sets: the one for single rulesets. longest: characters of a code. unpacked: the most it may hold
export const PARTS = { points: 'Talents and attributes', plan: 'Plan for later points', rules: 'Fight rules', loot: 'Loot filter', equip: 'Equip filter', goals: 'Route goals' };

// ---------- checking ----------
export const own = (o, k) => (typeof k === 'string' || typeof k === 'number') && Object.hasOwn(o, k), obj = o => !!o && typeof o === 'object' && !Array.isArray(o), list = (l, most) => Array.isArray(l) ? l.slice(0, most) : [];
export const num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : or, whole = (v, lo, hi, or) => Math.round(num(v, lo, hi, or));
export const plainName = (t, or = '') => (typeof t === 'string' ? t.replace(/[^\p{L}\p{N} .,'!?()+\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, SHARE.name) : '') || or;
const SIGNS = ['>', '<', '=', '!=', '<=', '>=', 'over', 'under'];
const STATE = { sick: ['any', 'fire', 'blight', 'cold'], ailing: ['any', 'fire', 'blight', 'cold', 'bleed', 'wet'], style: ['melee', 'ranged', 'spell'], speed: ['faster', 'slower', 'over', 'under'], doing: ['flee', 'aim'], antlers: ['whole', 'broken'], route: ['push', 'farm'] };
const about = { kind: k => own(MONSTERS, k), tell: k => own(TELLS, k), zone: k => own(ZONES, k) && /^\d+$/.test(k) };
// One condition of a fight rule, or null.
function when(c) {
  if (!obj(c) || !own(CONDITIONS, c.c)) return null; const d = CONDITIONS[c.c], out = { c: c.c };
  if (d.mod) { if (!own(MODS, c.mod) || !MODS[c.mod].name) return null; out.mod = c.mod; }
  if (d.st) { if (!STATE[c.c]?.includes(c.st)) return null; out.st = c.st; }
  if (d.el !== undefined) { const el = String(c.el); if (!(about[c.c] ? about[c.c](el) : own(ELEMENTS, el))) return null; out.el = el; }
  if (d.flat && c.u === 'flat') out.u = 'flat';
  if (d.n) { const [lo, hi, , or] = out.u ? d.flat : d.n; out.n = num(c.n, lo, hi, or); }
  if (d.r && c.r !== undefined) out.r = whole(c.r, d.r[0], d.r[1], d.r[3]);
  if (SIGNS.includes(c.op)) out.op = c.op; if (c.not === true) out.not = true; return out;
}
// The same for the filters, whose conditions are listed in gear.js.
export function whenItem(kind, c, cls) {
  const all = G.COND[kind]; if (!obj(c) || !own(all, c.c)) return null; const d = all[c.c], out = { c: c.c };
  if (d.pick && !(c.c === 'plain' && c.el === undefined)) { const el = String(c.el); if (!(c.c === 'dps' ? el === 'basic' || (own(SKILLS, el) && SKILLS[el].hero === cls && !SKILLS[el].passive) : own(d.pick, el))) return null; out.el = el; }
  if (d.n) out.n = num(c.n, d.n[0], d.n[1], d.n[3]); if (['>', '<', '=', '!=', '<=', '>='].includes(c.op)) out.op = c.op; if (c.not === true) out.not = true; return out;
}
// The conditions of a rule. If one of them is unknown the whole rule goes, because without it the rule would mean something else.
export function joined(r, one) {
  const first = one(r), more = []; if (!first) return null; if (r.more !== undefined && (!Array.isArray(r.more) || r.more.length >= MAX_JOINED)) return null;
  for (const m of r.more || []) { const c = one(m); if (!c) return null; more.push({ j: m.j === 'or' ? 'or' : 'and', ...c }); } return more.length ? { ...first, more } : first;
}
export function fightRule(r, cls) {
  const out = obj(r) && joined(r, when); if (!out) return null; const skill = own(SKILLS, r.a) && SKILLS[r.a].hero === cls && !SKILLS[r.a].passive; if (!skill && !own(ACTIONS, r.a)) return null;
  out.a = r.a; out.t = own(TARGETS, r.t) ? r.t : 'near'; if ([0, 1, 2].includes(r.as)) out.as = r.as;
  for (const [k, hi] of [['min', 12], ['max', 12], ['step', 12]]) if (r[k] !== undefined) { const n = num(r[k], 0, hi, 0); if (n > 0) out[k] = n; }
  if (r.known === true) out.known = true; if (own(ROLLS, r.dir)) out.dir = r.dir;
  const skip = list(r.skip, 60).filter((k, i, l) => own(HAZARDS, k) && l.indexOf(k) === i); if (skip.length) out.skip = skip; if (out.a === 'avoid') { if (own(ROLL_USE, r.way)) out.way = r.way; if (DODGE.sizes.includes(r.size)) out.size = r.size; }
  if (obj(r.cut)) out.cut = { again: whole(r.cut.again, 0, 9, 0), rest: r.cut.rest === 'calm' ? 'calm' : whole(r.cut.rest, 0, 120, 5), life: whole(r.cut.life, 0, 90, 0) };
  return out;
}
// What to do in each zone. The usual way needs no line.
export function goalsOf(o) { const goals = {}; if (obj(o)) for (const z of ZONES.keys()) { const x = own(o, z) && o[z]; if (obj(x)) { const n = { way: x.way === 'advance' ? 'advance' : 'full', ...(x.elites === true ? { elites: true } : {}), ...(x.shrines === true ? { shrines: true } : {}) }; if (n.way !== 'full' || n.elites || n.shrines) goals[z] = n; } } return goals; }
export function itemRule(kind, r, cls) { const out = obj(r) && own(G.DEED[kind], r.a) && joined(r, c => whenItem(kind, c, cls)); return out ? { ...out, a: r.a, ...(kind === 'loot' && r.a === 'always' && Number.isInteger(r.top) && r.top > 0 && r.top < 11 ? { top: r.top } : {}) } : null; }
const skillsOf = (o, cls) => obj(o) ? Object.fromEntries(Object.keys(SKILLS).filter(k => SKILLS[k].hero === cls && own(o, k)).map(k => [k, whole(o[k], 0, MAX_SKILL, 0)]).filter(([, n]) => n > 0)) : {};
const attrsOf = (o, lvl) => { let left = attrPoints(lvl) + 100; return Object.fromEntries(Object.keys(ATTRS).map(k => { const n = Math.min(left, whole(obj(o) && own(o, k) ? o[k] : 0, 0, 999, 0)); left -= n; return [k, n]; }).filter(([, n]) => n > 0)); };
const hit = (k, cls) => k === 'attack' || (own(SKILLS, k) && SKILLS[k].hero === cls && !SKILLS[k].passive) ? k : null;
// Gear is a wish: which kind of thing in which place, and the traits that matter. Never an item.
function wish(x) {
  if (!obj(x) || !own(SLOTS, x.slot)) return null; const slot = x.slot, kind = slot.replace(/\d/, ''), u = typeof x.u === 'string' && UNIQUES.find(u => u[6] === x.u && u[1] === kind), w = typeof x.w === 'string' && (S.WORDS || []).find(w => w.id === x.w);
  const b = Number.isInteger(x.b) && x.b >= 0 && x.b < BASES[kind].length ? x.b : null; if (!u && b === null) return null;
  return { slot, ...(b === null ? {} : { b }), rar: whole(x.rar, 0, 3, 0), ...(u ? { u: u[6] } : {}), ...(w ? { w: w.id } : {}), st: list(x.st, 5).filter((k, i, l) => own(STATS, k) && l.indexOf(k) === i) };
}
// Makes a build out of anything. Gives { build, lost }, lost being how many rules this version of the game can't read, or { why } when there is no build in it.
export function cleanBuild(o) {
  if (!obj(o) || !own(HEROES, o.cls)) return { why: 'This code holds no build that this version of the game knows.' };
  const cls = o.cls, lvl = whole(o.lvl, 1, HERO.maxLevel, 1); let lost = 0; const rules = (l, one, most) => { const all = list(l, 40), good = all.map(one).filter(Boolean); lost += all.length - good.length; return good.slice(0, most); };
  const f = obj(o.fight) ? o.fight : {}, goals = goalsOf(o.goals);
  const build = {
    cls, lvl, name: plainName(o.name, 'Shared build'), skills: skillsOf(o.skills, cls), attr: attrsOf(o.attr, lvl), plan: list(o.plan, 160).filter(p => Array.isArray(p) && own(SKILLS, p[0]) && SKILLS[p[0]].hero === cls).flatMap(([k, n]) => Array(whole(n, 0, MAX_SKILL, 0)).fill(k)).slice(0, 160),
    hits: [0, 1, 2].map(i => hit(list(o.hits, 3)[i], cls)), keep: [0, 1, 2].map(i => ['any', 'min', 'max'].includes(list(o.keep, 3)[i]) ? o.keep[i] : 'any'),
    fight: { list: rules(f.list, r => fightRule(r, cls), MAX_RULES), flaskAt: whole(f.flaskAt, 10, 90, 45), vialAt: whole(f.vialAt, 0, 90, 20), restAt: whole(f.restAt, 0, 95, 60) },
    loot: rules(o.loot, r => itemRule('loot', r, cls), 12), equip: rules(o.equip, r => itemRule('equip', r, cls), 12), goals, detour: whole(o.detour, 0, 60, 0),
    gear: list(o.gear, 13).map(wish).filter((x, i, l) => x && l.findIndex(y => y?.slot === x.slot) === i),
  };
  return { build, lost };
}

// ---------- the build of a hero ----------
const TOP = 5;
// ui: the filters of the hero's screens. b: the build in use there, { hits, keep }.
export function buildOf(g, ui, b, name) {
  const h = g.hero, start = HEROES[h.cls].attr, planned = ui.grow?.how === 'plan' ? ui.grow.plan : [], runs = []; for (const k of planned) if (runs.at(-1)?.[0] === k) runs.at(-1)[1]++; else runs.push([k, 1]);
  const raw = { cls: h.cls, lvl: h.lvl, name, skills: h.skills, attr: Object.fromEntries(Object.keys(start).map(k => [k, h.attr[k] - start[k]])), plan: runs, hits: b.hits, keep: b.keep, fight: { list: g.rules, flaskAt: g.flaskAt, vialAt: g.vialAt, restAt: g.restAt }, loot: ui.loot, equip: ui.equip, goals: g.goals, detour: g.detour,
    gear: Object.entries(h.gear).filter(([, it]) => it).map(([slot, it]) => ({ slot, b: it.b, rar: it.rar, u: it.u, w: typeof it.word === 'string' ? it.word : undefined, st: Object.keys(it.st || {}).filter(k => STATS[k] && k !== 'slow').slice(0, TOP) })) };
  return cleanBuild(raw).build; // the same check on the way out, so a code never holds what its reader would refuse
}

// ---------- the text ----------
const HEAD = 'DREAD', sum = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return h.toString(36).padStart(7, '0').slice(-6); };
const to64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const from64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function squeeze(bytes, how, most) { // reads piece by piece and stops at the limit, so a small text can't unfold into a huge one
  const out = [], r = new Blob([bytes]).stream().pipeThrough(how).getReader(); let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); throw new Error('too long'); } out.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const p of out) { all.set(p, at); at += p.length; } return all;
}
// kind: a letter for what is inside, 'B' for a build, 'R' for a ruleset, 'D' for a daily result. Browsers without the packing give a longer text that reads everywhere all the same.
export async function encode(kind, o) {
  const bytes = new TextEncoder().encode(JSON.stringify(o)); let how = '1', body = bytes; try { body = await squeeze(bytes, new CompressionStream('deflate-raw'), 1e6); } catch { how = '0'; body = bytes; }
  const t = `${kind}${how}${to64(body)}`; return `${HEAD}-${t}-${sum(t)}`;
}
// Gives { o } or { why }. Spaces and line breaks from a chat window do no harm, and neither does text around the code.
export async function decode(kind, text) {
  const no = why => ({ why }); if (typeof text !== 'string' || !text.trim()) return no('There is nothing in it.'); if (text.length > SHARE.longest) return no('This text is too long to be a code from this game.');
  const m = /DREAD-([A-Z])([01])([\w-]+)-([a-z0-9]{6})(?![\w-])/.exec(text.replace(/\s+/g, '')) || /DREAD-([A-Z])([01])([\w-]+)-([a-z0-9]{6})/.exec(text);
  if (!m) return no(/DREAD-/.test(text) ? 'The code is not complete. Copy all of it, from DREAD to its last letter.' : 'There is no code from this game in this text.');
  if (sum(m[1] + m[2] + m[3]) !== m[4]) return no('The code is damaged or not complete. Copy it once more.'); if (m[1] !== kind) return no(m[1] === 'B' ? 'This is the code of a build. It belongs on the Builds page.' : m[1] === 'D' ? 'This is a result from the daily dungeon. It belongs on that page.' : m[1] === 'R' ? 'This is the code of a ruleset. Paste it on a page with rules, such as Fight or Loot.' : 'This code is from a newer version of the game.');
  if (m[2] === '1' && typeof DecompressionStream === 'undefined') return no('This browser is too old to read codes. Update it and try again.');
  try { const b = from64(m[3]), raw = m[2] === '1' ? await squeeze(b, new DecompressionStream('deflate-raw'), SHARE.unpacked) : b; return { o: unworn(JSON.parse(oldTells(new TextDecoder().decode(raw)))) }; } catch { return no('The code is damaged, so it can\'t be read.'); }
}
export const buildCode = b => encode('B', { v: 1, ...b, plan: b.plan.reduce((l, k) => { if (l.at(-1)?.[0] === k) l.at(-1)[1]++; else l.push([k, 1]); return l; }, []) });
export async function readBuild(text) { const r = await decode('B', text); return r.why ? r : cleanBuild(r.o); }

// ---------- using it ----------
export const learned = (g, r) => !SKILLS[r.a] || !!g.hero.skills[r.a];
// The hero has only so many places for rules. Rules beyond them are kept and wait for the level that opens their place: r.later.
// What keeps a hero alive and its last attack for any moment get a place first, then the others from the top, and talents it hasn't learned come last.
export function fitRules(g, rules) {
  const l = structuredClone(rules), places = S.rulePlaces(g), always = l.findLast(r => r.c === 'always' && !['avoid', 'gather', 'visit', 'aid', 'back', 'roll'].includes(r.a) && learned(g, r)), rank = r => r === always || ['flee', 'avoid', 'town'].includes(r.a) ? 0 : learned(g, r) ? 1 : 2;
  [...l].sort((a, b) => rank(a) - rank(b)).forEach((r, i) => { if (i >= places) r.later = placeLevel(i + 1); else delete r.later; }); return l;
}
const placeLevel = n => { let l = 1; while (l < HERO.maxLevel && ruleSlots(l) < n) l++; return l; };
// What keeps a rule waiting, or null: { skill } not learned yet, { lvl } the level that opens a place for it.
export const waits = (g, r) => !learned(g, r) ? { skill: r.a } : r.later > g.hero.lvl ? { lvl: r.later } : null;
// Talents and attributes as far as this hero's own points go, in the order of the plan. Nothing is changed. free: points nobody asked for.
export function pointsFor(g, b) {
  const h = g.hero, n = S.newGame(1, h.cls), sum0 = o => Object.values(o).reduce((a, x) => a + x, 0), start = HEROES[h.cls].attr; Object.assign(n.hero, { lvl: h.lvl, skills: {}, skillPts: h.skillPts + sum0(h.skills), attrPts: h.attrPts + sum0(h.attr) - sum0(start) });
  const want = { ...b.skills }; for (let on = true; on;) { on = false; for (const k of orderOf(h.cls, want)) if ((n.hero.skills[k] || 0) < b.skills[k] && want[k] > 0 && S.canLearn(n, k)) { n.hero.skills[k] = (n.hero.skills[k] || 0) + 1; n.hero.skillPts--; want[k]--; on = true; } }
  const attr = { ...start }; for (const { k, n: x } of attrOrder(b.attr)) { const add = Math.min(x, n.hero.attrPts); attr[k] += add; n.hero.attrPts -= add; }
  return { skills: n.hero.skills, attr, missing: sum0(want), free: { skills: n.hero.skillPts, attr: n.hero.attrPts } };
}
// The plans for the points to come: the one that was shared, or an order that leads to the same talents.
export const plansFor = b => ({ grow: b.plan.length ? [...b.plan] : orderOf(b.cls, b.skills), attrs: attrOrder(b.attr) });
