// "Ask an AI": the hero, its gear, rules and last defeats as a text that any AI can read, and the rules an AI suggests, read back. No screen code.
// What comes back is a stranger's text. No rule of it is used as it stands: each is put together anew from the lists of the game (see share.js), and one that
// asks for something unknown is left out and named. Advice only ever holds rules. It can't sell, trade, give, buy or throw away anything, and nothing happens before the player says so.
import { SKILLS, HEROES, HERO, HERO_TEXT, CONDITIONS, TARGETS, ACTIONS, ROLLS, ROLL_USE, DODGE, ELEMENTS, MONSTERS, MODS, TELLS, ZONES, ATTRS, SLOTS, STATS, RARITY, TREES, MERC_TEXT, LEADERS, NAMED, MAX_RULES, MAX_JOINED } from './content.js';
import { says as classBonus } from './class-gear.js'; import * as S from './sim.js'; import * as G from './gear.js';
import { HAZARDS, hazardName } from './avoid.js';
import { KEPT, OTHER } from './tally.js';
import { fightRule, itemRule, waits } from './share.js';
import * as Road from './road.js';

export const ADVICE = { on: true, longest: 60000, question: 400, why: 240 }; // on: the switch. longest: characters of a pasted answer
export const ASK = 'Why does my hero keep dying, and which rules should I change?';
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), obj = o => !!o && typeof o === 'object' && !Array.isArray(o), round = (n, d = 0) => +(+n || 0).toFixed(d);
// Free text from outside: one line, without signs that hide or turn text around. The screen still escapes it.
export const plainText = (t, most) => typeof t === 'string' ? t.slice(0, most * 4).replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, most) : '';

// ---------- rules in the words of the exchange ----------
// { "do", "target", "when": [{ "if", "of", "op", "n", "within", "unit", "not", "or" }] } and a few settings. toRule reads it, fromRule writes it.
const PAIRS = [['min', 'closest'], ['max', 'farthest'], ['step', 'step'], ['dir', 'dir'], ['known', 'known'], ['skip', 'except'], ['way', 'rolls'], ['size', 'rollFor'], ['cut', 'interrupted']];
const fromWhen = (c, op) => ({ if: c.c, ...((c.mod ?? c.st ?? c.el) === undefined ? {} : { of: String(c.mod ?? c.st ?? c.el) }), ...(op ? { op } : {}), ...(c.n === undefined ? {} : { n: c.n }), ...(c.r === undefined ? {} : { within: c.r }), ...(c.u === 'flat' ? { unit: 'flat' } : {}), ...(c.not ? { not: true } : {}) });
export function fromRule(kind, r) {
  const say = c => fromWhen(c, c.n === undefined || (c.c === 'speed' && !['over', 'under'].includes(c.st)) ? undefined : kind === 'fight' ? S.signOf(c) : G.signOf(kind, c)); // the sign is always written out, so a rule without one and the same rule with it count as equal
  const out = { do: r.a, ...(kind === 'fight' && r.t && (r.t !== 'near' || !AIMLESS(r.a)) ? { target: r.t } : {}), when: [say(r), ...(r.more || []).map(m => ({ ...(m.j === 'or' ? { or: true } : {}), ...say(m) }))] };
  if (kind === 'fight') for (const [k, name] of PAIRS) if (r[k] !== undefined && r[k] !== false) out[name] = r[k]; return out;
}
export const AIMLESS = a => ['flee', 'gather', 'town', 'back', 'roll', 'aid', 'visit', 'avoid'].includes(a) || ['self', 'around', 'away'].includes(SKILLS[a]?.aim);
const SIGNS = ['>', '<', '=', '!=', '<=', '>='], named = v => plainText(String(typeof v === 'object' ? 'something else' : v), 30);
const number = v => typeof v === 'number' ? v : typeof v === 'string' && /^\s*[+-]?\d{1,7}(\.\d{1,4})?\s*%?\s*$/.test(v) ? parseFloat(v) : NaN;
// Reads one condition into the game's form, or throws the words that say what is wrong. The check in share.js still follows.
function toWhen(kind, w) {
  const all = kind === 'fight' ? CONDITIONS : G.COND[kind]; if (!obj(w)) throw 'a condition that can\'t be read'; if (!own(all, w.if)) throw `the unknown condition “${named(w.if)}”`; const d = all[w.if], c = { c: w.if }, of = w.of === undefined || w.of === null ? undefined : String(typeof w.of === 'object' ? '' : w.of);
  if (kind === 'fight' ? d.mod || d.st || d.el !== undefined : d.pick) { if (of !== undefined) c[kind !== 'fight' ? 'el' : d.mod ? 'mod' : d.st ? 'st' : 'el'] = of; else if (w.if !== 'plain') throw `the condition “${w.if}” without its “of”`; }
  if (w.op !== undefined && w.op !== null) { if (typeof w.op !== 'string') throw 'a comparison that can\'t be read'; const op = { '≥': '>=', '≤': '<=', '==': '=', '≠': '!=' }[w.op] || w.op; if (!SIGNS.includes(op)) throw `the unknown comparison “${named(w.op)}”`; if (d.n) c.op = op; }
  if (w.unit === 'flat') { if (!d.flat) throw `a flat number for “${w.if}”, which only takes percent`; c.u = 'flat'; }
  if (d.n && !(w.if === 'speed' && ['faster', 'slower'].includes(of))) { c.n = number(w.n); if (!Number.isFinite(c.n)) throw `the condition “${w.if}” without a number`; }
  if (d.r && w.within !== undefined) { c.r = number(w.within); if (!Number.isFinite(c.r)) throw 'a distance that is no number'; }
  if (w.not !== undefined && typeof w.not !== 'boolean') throw 'a “not” that is neither true nor false'; if (w.not) { if (['always', 'dry'].includes(w.if)) throw `“not” with “${w.if}”, which can't be turned around`; c.not = true; } if (w.or !== undefined && typeof w.or !== 'boolean') throw 'an “or” that is neither true nor false'; return c;
}
export function toRule(kind, x, cls) {
  if (!obj(x)) throw 'something that is no rule'; const list = Array.isArray(x.when) ? x.when : obj(x.when) ? [x.when] : x.when === undefined && kind === 'fight' ? [{ if: 'always' }] : null;
  if (!list?.length) throw 'a rule without a condition'; if (list.length > MAX_JOINED) throw `more than ${MAX_JOINED} conditions in one rule`; if (!own(kind === 'fight' ? { ...ACTIONS, ...SKILLS } : G.DEED[kind], x.do)) throw `the unknown action “${named(x.do)}”`;
  if (kind === 'fight' && SKILLS[x.do] && (SKILLS[x.do].hero !== cls || SKILLS[x.do].passive)) throw `${SKILLS[x.do].name}, which ${HERO_TEXT[cls].name} can't use in a rule`;
  const [first, ...more] = list.map(w => toWhen(kind, w)), r = { ...first, a: x.do }; if (more.length) r.more = more.map((c, i) => ({ j: list[i + 1].or === true ? 'or' : 'and', ...c }));
  if (kind === 'fight') {
    r.t = 'near'; if (x.target !== undefined && x.target !== null) { if (!own(TARGETS, x.target)) throw `the unknown target “${named(x.target)}”`; r.t = x.target; }
    for (const [k, name] of PAIRS) if (x[name] !== undefined && x[name] !== null) r[k] = ['min', 'max', 'step'].includes(k) ? number(x[name]) : x[name];
    for (const k of ['min', 'max', 'step']) if (k in r && !Number.isFinite(r[k])) throw 'a distance that is no number'; if (r.min > r.max && r.max > 0) throw 'a closest distance beyond the farthest one'; if ('dir' in r && !own(ROLLS, r.dir)) throw 'an unknown direction for the dodge';
    if (r.skip !== undefined && !(Array.isArray(r.skip) && r.skip.every(k => own(HAZARDS, k)))) throw 'an unknown hazard'; if (r.way !== undefined && !own(ROLL_USE, r.way)) throw 'an unknown way to use the dodge'; if (r.size !== undefined && !DODGE.sizes.includes(r.size)) throw 'a hit size for the dodge that the game does not offer';
  }
  const made = kind === 'fight' ? fightRule(r, cls) : itemRule(kind, r, cls); if (!made) throw `a choice this game doesn't have, in the rule for “${named(x.do)}”`; return made;
}

// ---------- route rules ----------
// { "do", "when", "until": { "is", "n" } } and what the action needs. Another saved route is named by its number, never by the name the player typed. routes: the ids of all saved routes.
const TURN = { '>': '<=', '<=': '>', '<': '>=', '>=': '<', '=': '!=', '!=': '=' }; // a "not" on a number becomes the opposite sign, because the Route page shows no "not" there
const NEAR = [['under', 'below'], ['over', 'above']], FIXED = [['from', 'from'], ['to', 'to']];
export function fromRoute(r, routes = []) {
  const say = c => ({ if: c.c, ...(c.n === undefined ? {} : { op: c.op || Road.WHEN[c.c].op, n: c.n }), ...(c.not ? { not: true } : {}) }), out = { do: r.a };
  if (r.a === 'near') { out.around = r.by; for (const [k, name] of r.by === 'fix' ? FIXED : NEAR) out[name] = r[k]; out.bosses = r.boss; } if (r.a === 'zones') { out.zones = [...r.list]; out.peril = r.p; } if (r.a === 'load') out.route = routes.indexOf(r.to) + 1;
  out.when = [say(r), ...(r.more || []).map(m => ({ ...(m.j === 'or' ? { or: true } : {}), ...say(m) }))]; if (r.u) out.until = { is: r.u, ...(r.un === undefined ? {} : { n: r.un }) }; return out;
}
// Reads one route rule, or throws the words that say what is wrong. Road.tidyRule then builds it again. now: { route, routes, zones: the last zone reached }
export function toRoute(x, now) {
  if (!obj(x)) throw 'something that is no rule'; if (!own(Road.DO, x.do)) throw `the unknown action “${named(x.do)}”`; const list = x.when === undefined || x.when === null ? [{ if: 'always' }] : Array.isArray(x.when) ? x.when : [x.when]; if (!list.length) throw 'a rule without a condition'; if (list.length > Road.MOST.joined) throw `more than ${Road.MOST.joined} conditions in one rule`;
  const whole = (v, what) => { const n = number(v); if (!Number.isFinite(n)) throw `${what} that is no number`; return n; }, flag = (v, what) => { if (v !== undefined && v !== null && typeof v !== 'boolean') throw `${what} that is neither true nor false`; return v; };
  const when = w => { if (!obj(w)) throw 'a condition that can\'t be read'; if (!own(Road.WHEN, w.if)) throw `the unknown condition “${named(w.if)}”`; const d = Road.WHEN[w.if], c = { c: w.if }; if (d.n) { c.n = whole(w.n, `the condition “${w.if}” with a value`); c.op = d.op; if (w.op !== undefined && w.op !== null) { c.op = { '≥': '>=', '≤': '<=', '==': '=', '≠': '!=' }[String(w.op)] || w.op; if (!SIGNS.includes(c.op)) throw `the unknown comparison “${named(w.op)}”`; } } flag(w.or, 'an “or”'); if (flag(w.not, 'a “not”')) { if (w.if === 'always') throw '“not” with “always”, which can\'t be turned around'; if (d.n) c.op = TURN[c.op]; else c.not = true; } return c; };
  const [first, ...more] = list.map(when), r = { ...first, a: x.do }; if (more.length) r.more = more.map((c, i) => ({ j: list[i + 1].or === true ? 'or' : 'and', ...c }));
  if (r.a === 'near') { if (x.around !== undefined && !own(Road.BY, x.around)) throw `“around” with the unknown choice “${named(x.around)}”`; r.by = x.around ?? 'me'; for (const [k, name] of r.by === 'fix' ? FIXED : NEAR) if (x[name] !== undefined && x[name] !== null) r[k] = whole(x[name], `“${name}” with a value`); else if (r.by === 'fix') throw `fixed levels without “${name}”`; r.boss = flag(x.bosses, 'a “bosses”') ?? true; }
  if (r.a === 'zones') { const l = Array.isArray(x.zones) ? x.zones.map(number) : []; if (!l.length) throw 'a rule for chosen zones without a zone'; if (!l.every(z => Number.isInteger(z) && z >= 0 && z <= now.zones)) throw 'a zone that doesn\'t exist or that you haven\'t reached yet'; r.list = l; r.p = x.peril === undefined || x.peril === null ? 0 : whole(x.peril, 'a peril'); }
  if (r.a === 'load') { r.to = (now.routes || [])[number(x.route) - 1]; if (!r.to || !now.route.some(o => o.a === 'load' && o.to === r.to)) throw 'a change to another saved route that your own rules don\'t have'; }
  else { const u = typeof x.until === 'string' ? { is: x.until } : x.until; if (!obj(u)) throw 'a rule without an “until”'; if (!own(Road.ENDS, u.is)) throw `the unknown ending “${named(u.is)}”`; if (!Road.DO[r.a].ends.includes(u.is)) throw `the ending “${u.is}”, which “${r.a}” doesn't have`; r.u = u.is; if (Road.ENDS[u.is].n) r.un = whole(u.n, `the ending “${u.is}” with a value`); }
  const made = Road.tidyRule(r); if (!made || Road.missing(made).length) throw `a choice this game doesn't have, in the rule for “${named(x.do)}”`; return made;
}
// What a list of route rules does that the player may not expect, in words, or ''.
export function routeWarning(list) {
  const ever = list.findIndex(r => r.c === 'always' && !r.more && r.u === 'never'); if (!list.some(r => r.a === 'push' || r.a === 'load')) return 'No rule in this list pushes to new zones, so your hero stays with zones it has cleared.';
  return ever >= 0 && ever < list.length - 1 ? `Rule ${ever + 1} always fits and never ends, so the rules below it won't have a turn.` : '';
}

// ---------- reading an answer ----------
// The JSON in an answer, wherever it stands in the text. The last one counts, because a chat may hold several. The example of the copied text doesn't count.
const SAMPLE = 'One or two sentences for the player.', TAG = 'dread_advice';
function dig(text) {
  const tidy = t => t.replace(/[\u201c\u201d\u201e]/g, '"').replace(/,(\s*[}\]])/g, '$1'), open = t => { try { return JSON.parse(t); } catch { return JSON.parse(tidy(t)); } }; let cut = false;
  const block = (t, i) => { let deep = 0, quote = false; for (let j = i; j < t.length; j++) { const c = t[j]; if (quote) { if (c === '\\') j++; else if (c === '"') quote = false; } else if (c === '"') quote = true; else if (c === '{') deep++; else if (c === '}' && !--deep) return t.slice(i, j + 1); } return null; };
  for (const t of [text, tidy(text)]) for (let at = t.lastIndexOf(TAG), n = 0; at >= 0 && n < 12; at = at ? t.lastIndexOf(TAG, at - 1) : -1, n++) for (let i = t.lastIndexOf('{', at), k = 0; i >= 0 && k < 12; i = i ? t.lastIndexOf('{', i - 1) : -1, k++) {
    const part = block(t, i); if (!part) { cut = true; continue; } if (i + part.length <= at) continue; let o; try { o = open(part); } catch { cut = true; continue; } if (!obj(o) || !own(o, TAG)) continue; if (o.summary === SAMPLE) break; return { o };
  }
  return { why: cut ? 'The suggestion in this answer is damaged or not complete. Copy the whole answer, or ask the AI to send the JSON block once more.' : /DREAD-[A-Z]/.test(text) ? 'This is a code from the game. Builds are pasted on the Builds page.' : 'There are no suggested rules in this text. Ask the AI to end its answer with the JSON block that your copied text describes.' };
}
const bare = ({ as, keep, later, ...r }) => JSON.stringify(fromRule('fight', r)), plain = kind => r => kind === 'route' ? JSON.stringify(fromRoute(r)) + (r.to || '') : kind === 'fight' ? bare(r) : JSON.stringify(fromRule(kind, r));
// Gives { why } or { note, fight, route, loot, equip, lost }. fight: { list, flaskAt, vialAt, restAt }, equip and route: { list }, loot: { list } with the player's own filter and the new rules in it.
// Each part comes with `rows` for the preview: [{ r, how: 'new' | 'same' | 'moved' | 'changed' | 'gone', why, was }]. A part that changes nothing is null.
// now: { rules, flaskAt, vialAt, restAt, loot, equip, hits, route, routes, zones }. route is null while the hero has no route of its own.
export function readAdvice(text, cls, now) {
  if (typeof text !== 'string' || !text.trim()) return { why: 'There is nothing in it.' }; if (text.length > ADVICE.longest) return { why: 'This text is too long. Paste only the last answer of the AI.' };
  const { o, why } = dig(text); if (!o) return { why }; if (o.class !== undefined && o.class !== cls) return { why: own(HEROES, o.class) ? `These rules are for ${HERO_TEXT[o.class].name}, and you are playing ${HERO_TEXT[cls].name}.` : 'These rules are for a class this game doesn\'t have.' };
  const lost = [], read = (kind, l, most) => { if (l === undefined || l === null) return null; if (!Array.isArray(l)) { lost.push({ kind, n: 0, why: 'a list that can\'t be read' }); return null; } const out = []; l.slice(0, 40).forEach((x, i) => { try { if (kind === 'loot' && x?.do === 'sell') throw 'a rule that sells items, which advice may never add'; if (kind === 'loot' && x?.do === 'ask') throw 'a rule with “ask”, which could make the merchant buy things for you'; const r = kind === 'route' ? toRoute(x, now) : toRule(kind, x, cls); if (out.length >= most) throw `more than ${most} rules`; out.push([r, plainText(x.why, ADVICE.why)]); } catch (e) { lost.push({ kind, n: i + 1, why: typeof e === 'string' ? e : 'something that can\'t be read' }); } }); if (l.length > 40) lost.push({ kind, n: 41, why: 'more than 40 rules' }); return out; };
  const res = { note: plainText(o.summary, 600), lost, fight: null, route: null, loot: null, equip: null };
  const f = obj(o.fight) ? o.fight : Array.isArray(o.fight) ? { rules: o.fight } : {}, fight = read('fight', f.rules, MAX_RULES), set = (v, lo, hi, or) => { const n = number(v); return Number.isFinite(n) ? Math.round(Math.max(lo, Math.min(hi, n)) / 5) * 5 : or; };
  const at = { flaskAt: set(f.flask_below, 10, 90, now.flaskAt), vialAt: set(f.spirit_flask_below, 0, 90, now.vialAt), restAt: set(f.rest_until, 0, 95, now.restAt) }, sets = Object.keys(at).filter(k => at[k] !== now[k]);
  // An empty list would leave the hero without any rule, so it counts as no answer.
  if (fight?.length || sets.length) {
    const list = fight?.length ? fight : now.rules.map(r => [structuredClone(r), '']);
    // A rule keeps its tie to one of the three attacks when the player already ties that skill to it.
    if (fight?.length) for (const [r] of list) { const i = now.hits.findIndex((k, i) => k === r.a && now.rules.some(x => x.as === i)); if (i >= 0) r.as = i; }
    const rows = compare('fight', now.rules, list); const always = l => l.some(r => r.c === 'always' && !r.not && !r.more && (r.a === 'attack' || SKILLS[r.a])), l = list.map(([r]) => r); if (sets.length || rows.some(x => x.how !== 'same')) res.fight = { list: l, ...at, sets, rows, idle: always(now.rules) && !always(l) };
  }
  if (o.route !== undefined && o.route !== null) {
    const l = now.route ? read('route', obj(o.route) ? o.route.rules : o.route, Road.MOST.rules) : (lost.push({ kind: 'route', n: 0, why: 'your hero has no route of its own right now' }), null);
    if (l?.length) { const rows = compare('route', now.route, l), list = l.map(([r]) => r); if (rows.some(x => x.how !== 'same')) res.route = { list, rows, warn: routeWarning(list) }; }
  }
  const equip = read('equip', o.equip, 12); if (equip?.length) { const rows = compare('equip', now.equip, equip); if (rows.some(x => x.how !== 'same')) res.equip = { list: equip.map(([r]) => r), rows }; }
  // Loot rules can sell, so the player's own filter stays as it is. New rules that keep something go in right above the first one that sells: whatever another rule keeps or protects stays that way. If a rule that keeps things comes after the first one that sells, they go to the end instead.
  const loot = read('loot', o.loot_add, 12); if (loot?.length) {
    const has = new Set(now.loot.map(plain('loot'))), fresh = loot.filter(([r]) => { const k = plain('loot')(r); return !has.has(k) && has.add(k); }), free = Math.max(0, 12 - now.loot.length); fresh.slice(free).forEach(() => lost.push({ kind: 'loot', n: 0, why: 'a rule your loot filter has no room for' }));
    const add = fresh.slice(0, free), sell = now.loot.findIndex(r => r.a === 'sell'), i = sell < 0 || now.loot.slice(sell).some(r => r.a !== 'sell') ? now.loot.length : sell; if (add.length) res.loot = { list: [...now.loot.slice(0, i), ...add.map(([r]) => r), ...now.loot.slice(i)].map(r => structuredClone(r)), rows: add.map(([r, why]) => ({ r, why, how: 'new' })) };
  }
  if (!res.fight && !res.route && !res.loot && !res.equip && !lost.length && !res.note) return { why: 'This answer suggests no changes to your rules.' }; return res;
}
// What is new, what stays and what goes. Rules that stay but trade places are told apart by the longest run that keeps its order.
export function compare(kind, old, list) {
  const key = plain(kind), left = old.map((r, i) => ({ r, i, k: key(r) })), rows = list.map(([r, why]) => { const at = left.findIndex(x => x.k === key(r)), x = at < 0 ? null : left.splice(at, 1)[0]; return { r, why, how: x ? 'same' : 'new', i: x?.i }; });
  for (const x of rows) if (x.how === 'new') { const at = left.findIndex(y => y.r.a === x.r.a); if (at >= 0) { x.how = 'changed'; x.was = left.splice(at, 1)[0].r; } }
  const kept = rows.filter(x => x.how === 'same'), len = [], from = []; kept.forEach((x, i) => { len[i] = 1; from[i] = -1; for (let j = 0; j < i; j++) if (kept[j].i < x.i && len[j] + 1 > len[i]) { len[i] = len[j] + 1; from[i] = j; } });
  const stay = new Set(); for (let i = len.indexOf(Math.max(0, ...len)); i >= 0; i = from[i]) stay.add(kept[i]); for (const x of kept) if (!stay.has(x)) x.how = 'moved';
  return [...rows, ...left.map(x => ({ r: x.r, how: 'gone', why: '' }))];
}
// What keeps a suggested rule from working yet because the hero doesn't know the enemy well enough, in words, or ''.
export function locked(g, r) {
  for (const c of [r, ...(r.more || [])]) { if (c.c === 'tell' && !S.mastered(g, TELLS[c.el].kind)) return `Waits until you know the ${MONSTERS[TELLS[c.el].kind].name.replace(/^The /, '')} better`; if (c.c === 'modded' && !S.traitKnown(g, c.mod, 'rule')) return `Waits until you have beaten more enemies that are ${MODS[c.mod].name}`; } return '';
}

// The same for a talent not learned yet and a place not open yet.
export const asleep = (g, r) => { const w = waits(g, r); return w ? w.skill ? `Waits until you learn ${SKILLS[w.skill].name}` : `Waits for level ${w.lvl}, when a place for it opens` : locked(g, r); };

// ---------- the text for the AI ----------
const line = (l, sep = ', ') => l.filter(Boolean).join(sep), kindName = k => MONSTERS[k]?.name || k, elName = k => ELEMENTS[k]?.toLowerCase() || k;
// Names of what struck the hero come from the lists of the game. Anything else is not passed on.
const KNOWN = new Set(['Burning', 'Poison', ...LEADERS.map(l => l.name), ...NAMED.map(l => l.name), ...Object.values(MODS).map(m => m.name).filter(Boolean), ...Object.values(MONSTERS).map(m => m.name), ...Object.keys(HAZARDS).flatMap(k => [hazardName(k), ...(HAZARDS[k].by || [])]), ...Object.values(TELLS).map(t => t.src).filter(Boolean)]), source = (n, nem) => nem ? 'the nemesis' : KNOWN.has(String(n).replace(/'s aura$/, '')) ? n : 'a named enemy or hazard';
export const item = it => it.hid ? 'unidentified item' : `${it.name} (${RARITY[it.rar].toLowerCase()} ${Object.hasOwn(it, 'il') ? `item level ${it.il}` : ''}${it.word ? ', rune word' : ''}): ${line([it.sk ? `class bonus ${classBonus(it).text}` : '', ...Object.entries(it.st || {}).filter(([k]) => STATS[k]).map(([k, v]) => STATS[k](v)), ...(S.ownRoll?.(it) || []).filter(x => x.v && STATS[x.k]).map(x => `built in: ${STATS[x.k](x.v)}`), ...(it.set || []).flatMap(id => Object.entries(S.stoneGives(id, it.slot === 'weapon' ? 'weapon' : it.slot === 'offhand' ? 'shield' : 'armour')).map(([k, v]) => `socketed: ${STATS[k](v)}`))].filter(Boolean)) || 'no traits'}`;
function skillLine(g, k) {
  const s = SKILLS[k], have = g.hero.skills[k] || 0, f = S.skillFacts(g, k), d = have && !s.passive ? S.skillDamage(g, k) : null;
  return `- ${k}: ${s.name}${have ? `, ${have} points` : ''}${s.passive ? ', passive, not for rules' : ''}. ${s.text(have || 1)}${s.passive || !have ? '' : ` Costs ${round(f.cost)} spirit, takes ${round(f.cast, 2)} s${f.cooldown ? `, cooldown ${round(f.cooldown, 1)} s` : ''}${f.range ? `, range ${round(f.range, 1)} paces` : ''}${d?.dps ? `, about ${round(d.dps)} damage a second` : ''}.`}${have ? '' : ` Needs level ${s.req}${s.needs.length ? ` and ${s.needs.map(n => SKILLS[n].name).join(', ')}` : ''}.`}`;
}
function fallLine(g, o) {
  const place = `${o.rift ? 'a Rift floor' : o.trial ? 'a class trial' : ZONES[o.zone]?.name || 'a zone'}${o.chart ? ' (zone map)' : ''}, Peril ${o.peril}, enemies level ${o.at}`, near = line(Object.entries(o.near || {}).map(([k, n]) => `${n} ${kindName(k)}`));
  return line([`- Hero level ${o.lvl} in ${place}, after ${o.secs} s, played ${o.manual ? 'by hand' : 'by the rules'}. Killed by ${source(o.src, o.nem)}`, o.by?.length && `damage in the last 10 s came from ${line(o.by.map(([n, p]) => `${source(n)} ${p}%`))}`, o.el?.length && `by type: ${line(o.el.map(([k, p]) => `${elName(k)} ${p}%`))}`, o.marked > 0 && `${o.marked}% was from marked ground or announced strong attacks`, `flasks left: ${o.flasks} life, ${o.vials} spirit`, `spirit ${o.sp}%`, near && `enemies within 6 paces: ${near}${o.elite ? ` (${o.elite} of them special)` : ''}`, o.boss && `the boss had ${o.boss}% life left`, o.rule && `it was doing: ${o.rule[1]}`], '. ') + '.';
}
const limits = d => d.n ? `, n from ${d.n[0]} to ${d.n[1]}${d.n[4] ? ` ${d.n[4]}` : ''}${d.flat ? ` (or "unit":"flat" with ${d.flat[0]} to ${d.flat[1]})` : ''}${d.r ? `, within from ${d.r[0]} to ${d.r[1]} paces` : ''}` : '';
const picks = o => Object.entries(o).map(([k, t]) => `"${k}"${t && t.toLowerCase() !== k ? ` ${t.replace(/^% /, '')}` : ''}`).join(', ');
const STATE = { sick: 'any, fire, blight, cold', ailing: 'any, fire, blight, cold, bleed, wet', style: 'melee, ranged, spell', speed: 'faster, slower (no n), over, under (with n)', doing: 'flee, aim', antlers: 'whole, broken', route: 'push, farm' };
function fightWords(g) {
  const met = k => S.lore(g, k).met, el = Object.keys(ELEMENTS).join(', '), kinds = Object.keys(MONSTERS).filter(met), tells = Object.keys(TELLS).filter(k => S.mastered(g, TELLS[k].kind)), mods = S.modList().filter(k => S.traitKnown(g, k, 'rule')), way = g.way || {};
  return Object.entries(CONDITIONS).flatMap(([k, d]) => { const of = STATE[k] ?? ({ kind: kinds.map(x => `${x} (${kindName(x)})`).join(', '), tell: tells.map(x => `${x} (${kindName(TELLS[x].kind)} is about to ${TELLS[x].text})`).join(', '), modded: mods.map(x => `${x} (${MODS[x].name})`).join(', '), zone: ZONES.map((z, i) => i <= g.unlocked || way[i] ? `${i} (${z.name})` : '').filter(Boolean).join(', ') })[k] ?? (d.el !== undefined ? el : null);
    return of === '' ? [] : [`- ${k}: ${k === 'fresh' ? 'The effect of this skill is not active, on me or on the target' : d.t}${of ? `. "of": ${of}` : ''}${limits(d)}`]; });
}
const itemWords = kind => Object.entries(G.COND[kind]).map(([k, d]) => `- ${k}: ${k === 'rarity' ? 'Rarity, this or better' : kind === 'equip' ? { res: 'Lowest resistance it would leave me with', grade: 'Roll quality of the item' }[k] || `Change in ${d.t.toLowerCase()} against what I wear` : d.t}${d.pick ? `. "of": ${picks(d.pick)}` : ''}${limits(d)}`);
// The route rules as they stand, with what the one in use has done so far, and the words for new ones.
function routeRules(g, words, routes) {
  const at = Road.inUse(g), p = Road.progress(g, at); return g.road.rules.filter(r => !Road.missing(r).length).map((r, i) => `${i + 1}. ${words('route', r)}${r === at ? ` (in use now${p ? `, ${p.is} of ${p.of} so far` : ''})` : g.road.rest.includes(r.id) ? ' (has ended, waits for the next round)' : ''}\n   ${JSON.stringify(fromRoute(r, routes))}`).join('\n') || 'None, so the hero pushes to new zones.';
}
const DEEDS = { push: 'go to the next zone I have not cleared', near: `clear zones I have cleared before whose level fits, each once, up to ${Road.MOST.lap} in a round. "around": ${picks(Road.BY)}. With "fix" give "from" and "to", else "below" and "above" (0 to 50 levels). "bosses": true or false`, zones: 'clear the zones in "zones" (numbers from the list above), one after the other. "peril": a number, or 0 for my highest open one' };
const routeWords = load => `Actions for route rules:
${Object.entries(DEEDS).map(([k, t]) => `- ${k}: ${t}. Endings: ${Road.DO[k].ends.join(', ')}`).join('\n')}${load ? '\n- load: change to another of my saved routes. Repeat such a rule of mine as it is or leave it out. You can\'t add new ones' : ''}
Conditions for route rules:
${Object.entries(Road.WHEN).map(([k, d]) => `- ${k}: ${d.t}${d.n ? `, n from ${d.n[0]} to ${d.n[1]}${d.n[4] ? ` ${d.n[4]}` : ''}` : ''}`).join('\n')}
Endings for "until": {"is": ending, "n": number}:
${Object.entries(Road.ENDS).map(([k, d]) => `- ${k}: ${d.t}${d.n ? `, n from ${d.n[0]} to ${d.n[1]}` : ', no n'}`).join('\n')}`;
// ui: { rules words }: words(kind, rule) says a rule in plain words. routes: the ids of the saved routes. hits: the three attacks. question: the player's own words.
export function adviceText(g, { loot, equip, hits, question, words, routes = [], version = '' }) {
  const h = g.hero, s = S.stats(g), t = g.tally, lvl = S.here(g), mons = ZONES[g.run?.z ?? g.zone].mons, skills = Object.keys(SKILLS).filter(k => SKILLS[k].hero === h.cls), have = skills.filter(k => h.skills[k]), rest = skills.filter(k => !h.skills[k]), ready = r => r.a && r.c && (r.more || []).every(m => m.c);
  const rules = (kind, l) => l.filter(ready).map((r, i) => `${i + 1}. ${words(kind, r)}${kind === 'fight' && asleep(g, r) ? ` (not working yet: ${asleep(g, r).toLowerCase()})` : ''}\n   ${JSON.stringify(fromRule(kind, r))}`).join('\n') || 'None.', total = o => Object.values(o || {}).reduce((a, n) => a + n, 0), share = (o, name) => { const all = total(o); return line(Object.entries(o || {}).filter(([, n]) => n >= all / 100).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${name[k] || k} ${Math.round(100 * n / all)}%`)); };
  const did = t?.skills ? Object.entries(t.skills).filter(([, x]) => x.dmg > 0).sort((a, b) => b[1].dmg - a[1].dmg).slice(0, 8) : [], dealt = did.reduce((n, [, x]) => n + x.dmg, 0), slots = S.rulePlaces(g), places = Object.keys(SLOTS), falls = [...(g.falls || [])].reverse(), m = g.merc;
  const foes = mons.map(k => { const x = S.lore(g, k); return `- ${k}: ${x.met ? line([x.name, x.life && `about ${x.life} life`, x.hit && `hits for ${x.hit.low} to ${x.hit.high} ${elName(x.hit.el)}`, x.weak?.weak && `weak to ${elName(x.weak.weak)}`, x.weak?.immune.length && `resists ${x.weak.immune.map(elName).join(' and ')} almost fully`, x.weak?.half.length && `takes half from ${x.weak.half.map(elName).join(' and ')}`, x.resists?.armour && `armor takes ${Math.round(100 - 100 * x.resists.armour.share)}% off my physical weapon hits, resistances ${Object.entries(x.weak.els).map(([el, n]) => `${elName(el)} ${n >= 100 ? 'immune' : n + '%'}`).join(', ')}`, x.skills && x.skills.habits?.join('; ').toLowerCase()]) : 'not met yet'}`; });
  const zones = p => line(ZONES.map((z, i) => i <= g.unlocked ? `${i} ${z.name}: ${S.zoneLevel(i, p)}${z.boss ? ' (boss)' : ''}` : ''));
  const led = Road.on(g), tour = led ? { route: [{ do: 'push', when: [{ if: 'always' }], until: { is: 'lost', n: 5 }, why: 'One sentence.' }, { do: 'near', around: 'me', below: 3, above: 3, bosses: true, when: [{ if: 'always' }], until: { is: 'round' } }] } : {};
  const example = { dread_advice: 1, class: h.cls, summary: SAMPLE, fight: { rules: [{ do: 'flee', when: [{ if: 'life', op: '<', n: 30 }, { if: 'flasks', op: '<', n: 1 }, { or: true, if: 'life', op: '<', n: 15 }], why: 'One sentence.' }, { do: 'attack', target: 'near', when: [{ if: 'always' }] }], flask_below: g.flaskAt, spirit_flask_below: g.vialAt, rest_until: g.restAt }, ...tour, loot_add: [], equip: [] };
  return `# Help me with my hero in Dread Delvers

Dread Delvers is an action RPG in which one hero fights by itself, following rules the player writes. You are my advisor. Everything you need is in this text.

My question: ${plainText(question, ADVICE.question) || ASK}

## How to answer
1. Tell me in a few plain sentences what goes wrong and what I should change, the most important first. You may also advise on talents, attributes and gear. I do those by hand.
2. If other rules would help, end with ONE JSON code block like the example. I paste your whole answer into the game. It checks every rule, shows me the changes, and I decide. Use straight quotes and no comments in the JSON.
3. Use only the names listed under "Words for rules". The game leaves out a rule with any other name.

\`\`\`json
${JSON.stringify(example, null, 1)}
\`\`\`

- fight.rules replaces my whole list of fight rules, so repeat the ones I should keep, in order. Leave "fight", ${led ? '"route", ' : ''}"loot_add" or "equip" out if nothing changes there. Give each new rule a short "why".
- The hero reads fight rules from the top about 20 times a second and does the first one that fits and can be done now. Melee attacks walk the hero up to the target; ranged and area skills are skipped while out of range. If no rule fits, the hero walks up and uses the plain attack. I have ${slots} places for fight rules${slots < MAX_RULES ? `, and ${MAX_RULES} at higher levels` : ''}.
- Conditions in "when" are joined by "and". A condition with "or": true starts a new group, so the example means (life < 30 and no flasks) or (life < 15). "not": true turns a condition around, except always and dry. At most ${MAX_JOINED} in one rule.
- loot_add adds rules that keep items. My own list may also use "ask" (keep and tell me) and "sell", but advice can't add those. Advice can't sell, buy, trade or delete anything.
- equip replaces my list of equip rules.${led ? `
- route replaces my list of route rules, which choose the next zone after every visit. The first rule that is not resting, whose "when" holds and that has somewhere to go is in use until its "until" is reached. Then it rests. When no rule is left, all wake and the list starts again. If none fits, the hero pushes on. At most ${Road.MOST.rules} rules with ${Road.MOST.joined} conditions each.` : ''}

## My hero
- Class: ${HERO_TEXT[h.cls].name} (${h.cls}), level ${h.lvl}. ${HERO_TEXT[h.cls].role}
- Attributes: ${line(Object.entries(h.attr).map(([k, n]) => `${ATTRS[k][0]} ${n}`))}. Unspent: ${h.attrPts} attribute points, ${h.skillPts} talent points.
- Life ${round(s.maxHp)}, recovers ${round(s.hpRegen, 1)} a second. Spirit (mana) ${round(s.maxSp)}, recovers ${round(s.spRegen, 1)} a second.
- Armor ${round(s.def)}, block ${round(s.block)}%, dodge ${round(s.dodge, 1)}%, speed ${round(s.speed, 1)} paces a second. Resistances: ${line(['fire', 'cold', 'storm', 'blight'].map(e => `${e} ${round(s['r' + e])}%`))}.
- Critical hits ${round(s.crit)}% for ${round(100 + s.critd)}% damage. Life flasks ${h.flasks} of ${S.places(g)}, spirit flasks ${h.vials || 0} of ${g.vials || 0}. Flasks refill slowly by themselves and faster with kills, champions give one, and the town sells them for ${S.flaskPrice(g)} gold each. I have ${Math.round(g.gold)} gold.
- Attacks: ${line(['primary', 'secondary', 'alternate'].map((n, i) => hits[i] ? `${n} ${hits[i] === 'attack' ? 'plain attack' : SKILLS[hits[i]].name}` : ''))|| 'none chosen'}.
- Mercenary: ${m ? `${MERC_TEXT[m.id][0]}, ${MERC_TEXT[m.id][1].toLowerCase()}. ${MERC_TEXT[m.id][2]}` : 'none'}
- ${g.kills} kills, ${g.runs} zones cleared, ${g.deaths} defeats.

## Where I am
${g.run?.rift || g.run?.trial ? 'A special place outside my route' : ZONES[g.run?.z ?? g.zone].name}, Peril ${g.peril}, enemies level ${lvl}. ${Road.mode(g) === 'farm' ? 'The hero farms chosen zones.' : 'The hero pushes on to new zones.'} What I know about the enemies here:
${foes.join('\n')}
Zones open to me by number, with the level of their enemies at Peril ${g.peril}: ${zones(g.peril)}.${g.peril > 1 ? ` At Peril ${g.peril - 1}: ${zones(g.peril - 1)}.` : ''} ${led ? `My route rules choose the zone and the peril (1 to ${Math.max(g.peril, S.perilOpen(g))}). Other fight rules can't make up for enemies far above my level, so change the route if I should fight somewhere else first.` : `I choose the zone and the peril (1 to ${Math.max(g.peril, S.perilOpen(g))}) by hand. Rules can't make up for enemies far above my level, so say so if I should fight somewhere else first.`}

## Talents I have
${have.map(k => skillLine(g, k)).join('\n') || 'None.'}

## Talents I could learn
${rest.map(k => skillLine(g, k)).join('\n') || 'None.'}

## Gear I wear
${places.filter(k => h.gear[k]).map(k => `- ${SLOTS[k]}: ${item(h.gear[k])}`).join('\n') || 'None.'}

## My fight rules
${rules('fight', g.rules)}
Always on: drink a life flask below ${g.flaskAt}% life, a spirit flask below ${g.vialAt}% spirit, and rest between fights until ${g.restAt}% life.

${led ? `## My route rules
${routeRules(g, words, routes)}

` : ''}## My loot filter
${rules('loot', loot)}

## My equip rules
${rules('equip', equip)}

## My last defeats, newest first
${falls.map(o => fallLine(g, o)).join('\n') || (g.report ? `- In ${ZONES[g.report.zone]?.name || 'a zone'}. Killed by ${source(g.report.src, g.report.nem)}. Details are kept from now on.` : 'None yet.')}

## Damage so far
${t && total(t.took) ? `- Taken: ${share(t.took, ELEMENTS)}.\n- Kept off by: ${share(t.cut, KEPT) || 'nothing'}.\n- Dealt by: ${line(did.map(([k, x]) => `${SKILLS[k]?.name || OTHER[k] || 'other'} ${Math.round(100 * x.dmg / dealt)}%${x.n ? ` in ${x.n} uses` : ''}`)) || 'nothing yet'}.` : 'Nothing counted yet.'}

## Words for rules
"op" is one of > < >= <= = !=.
Actions for "do" in fight rules, besides the ids of my active talents above:
${Object.entries(ACTIONS).map(([k, n]) => `- ${k}: ${n}`).join('\n')}
"target", for attacks: ${picks(TARGETS)}.
Optional in a fight rule: "closest" and "farthest" (the target's distance, 1 to 12 paces), "step" (paces, for back), "dir" (for roll: ${picks(ROLLS)}), "known": true (only explored ground), "except" (for avoid, a list of hazards to ignore: ${Object.keys(HAZARDS).map(k => `${k} (${hazardName(k)})`).join(', ')}), "rolls" (for avoid: ${Object.entries(ROLL_USE).map(([k, t]) => `${k} (${t[0]})`).join(' or ')}, left out: walks when there is time and rolls when there isn't), "rollFor" (for avoid: rolls only out of a hit that costs at least this percent of life, one of ${DODGE.sizes.join(', ')}, left out: ${DODGE.size}), "interrupted" (for town and slow casts: {"again": tries, "rest": seconds or "calm", "life": give up below this percent}).
Conditions for fight rules:
${fightWords(g).join('\n')}
${led ? `${routeWords(g.road.rules.some(r => r.a === 'load'))}
` : ''}Actions for loot_add: "keep" (while it is the best I own for a goal I collect for, sold after that), "always" (the best of each kind is never sold), "hold" (every match is kept until I sell it myself; use it only for few items, since the stash is limited). Conditions:
${itemWords('loot').join('\n')}
Actions for equip: ${picks(G.DEED.equip)}. Conditions:
${itemWords('equip').join('\n')}

(${version ? `Game version ${version}. ` : ''}This text holds no names of players, room codes or chat.)
`;
}
