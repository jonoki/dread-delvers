// Items and gear without any screen code: how a score is made, the shared conditions of the filters and gear sets,
// choosing a set by rule and the optimize buttons.
import { withA } from './words.js';
import { CLASSGEAR } from './class-gear-data.js'; import * as S from './sim.js'; import { isAll, mainOf, allDamage, partsKey, hold } from './allskills.js'; export { ALL, isAll, mainOf, partsKey, partsOf } from './allskills.js';
import { STATS, RARITY, SLOTS, SKILLS, ZONES, MONSTERS, ELEMENTS, LEADERS, HEROES, BASES, RANGED } from './content.js';

// ---------- measuring gear ----------
// The damage goal counts toughness for this much: 10% more damage is worth about 20% more toughness (Oki, 30 Dec 2026), so old armor with a little damage no longer beats armor that keeps the hero alive.
const LEAN = .5;
// Life steal is no toughness, but the goals count it once, like 50% more toughness from the first percent on. In fights past level 300 the first percent fills the hero up after Narrow Escape, and more adds nothing.
const STEAL = { each: .5, most: .5 }, stay = (tough, m, s) => tough * (1 + Math.min(STEAL.most, STEAL.each * ((HEROES[m.hero.cls].calm ? s.sleech : s.leech) || 0)));
export const measured = (g, gear) => ({ ...g, d: null, hero: { ...g.hero, gear } });
// The damage a goal looks at: of one skill, or of all of them.
const hits = (g, gear, el, m) => isAll(el) ? allDamage(g, gear, mainOf(el)) : S.skillDamage(m, el || 'basic')?.dps || 0;
// The same sets of gear come up again and again: in one search, for every goal, and after each find with only one new item. So their numbers are kept while nothing else about the hero changes.
// A set is known by what its pieces are, in their order, so the sums are the same to the last digit. All of this only works inside of remember, where nothing changes the hero.
const toughOf = m => S.power(m).tough, kept = new Map(); let memo = null; // kept: the last few heroes looked at, by S.gearless
const same = g => { let is = memo.is.get(g); if (is === undefined) memo.is.set(g, is = S.gearless(g) === memo.of); return is; };
export function remember(g, f) {
  if (memo && same(g)) return f(); const of = S.gearless(g), was = memo; let o = kept.get(of); kept.delete(of); if (!o || o.sets.size > 20000) o = { of, sets: new Map(), nums: new Map(), goals: new Map(), slots: new Map() }; kept.set(of, o); if (kept.size > 4) kept.delete(kept.keys().next().value);
  memo = { ...o, is: new WeakMap([[g, true]]), seen: new Map(), full: new Map(), parts: new Map(), found: new WeakMap(), all: new Map() }; try { return hold(f); } finally { memo = was; }
}
// Items with the same content have the same number.
function numOf(it) { let n = memo.seen.get(it); if (!n) { const t = JSON.stringify(it); n = memo.nums.get(t); if (!n) memo.nums.set(t, n = memo.nums.size + 1); memo.seen.set(it, n); } return n; }
function setOf(gear) { const had = memo.found.get(gear); if (had) return had;
  let key = ''; for (const k in gear) { const it = gear[k]; if (!it) continue; key += k + numOf(it) + ','; }
  let o = memo.sets.get(key); if (!o) memo.sets.set(key, o = {}); const r = [o, key]; memo.found.set(gear, r); return r;
}
const fresh = (g, gear) => memo && same(g) ? null : measured(g, gear); // a hero for `measure`, which inside of remember makes its own
export function measure(g, gear, k, el, m) {
  if (!memo || !same(g)) return count(g, gear, k, el, m || measured(g, gear)); let as = el ? memo.parts.get(el) : ''; if (as === undefined) memo.parts.set(el, as = partsKey(g, el)); const [o, id] = setOf(gear), key = k + ':' + as, had = o[key]; if (had !== undefined) return had;
  let x = memo.full.get(id); if (!x) { if (memo.full.size > 200) memo.full.clear(); memo.full.set(id, x = { m: measured(g, gear), own: new Map() }); } return o[key] = S.sharing(memo.all, x.own, () => count(g, x.m.hero.gear, k, el, x.m, (k, el) => measure(g, gear, k, el)));
}
// part: asks for one of the numbers below by itself, so that inside of remember each is worked out only once.
function count(g, gear, k, el, m, part = (k, el) => count(g, gear, k, el, m)) {
  if (k === 'lean') return part('dps', el) * part('stay') ** LEAN; if (k === 'both') return Math.sqrt(part('dps', el) * part('stay'));
  const s = S.stats(m); if (RANGED && el && k === 'dps' && !S.armed(m, el)) return 0; // a skill that needs another weapon does nothing
  return k === 'dps' ? hits(g, gear, el, m) : k === 'life' ? s.maxHp : k === 'def' ? s.def : k === 'move' ? s.speed : k === 'tough' ? toughOf(m) : k === 'stay' ? stay(part('tough'), m, s) : k === 'res' ? Math.min(s.rfire, s.rcold, s.rstorm, s.rblight) : s[k];
}
// The skills that do damage, for the hero in play. One shared list, refilled when the hero changes.
export const MAIN = { reaver: 'arc', gale: 'needle', rook: 'bead' };
const HITS = {}, skills = () => HITS, RAISED = {}; // RAISED: what class gear can raise for this hero
export function forHero(cls) { for (const k in HITS) delete HITS[k]; HITS.basic = 'Plain attack'; for (const [k, s] of Object.entries(SKILLS)) if (s.hero === cls && !s.passive && (s.v(1).hit || (s.v(1).dmg && s.aim !== 'self'))) HITS[k] = s.name; for (const k in RAISED) delete RAISED[k]; RAISED.any = 'Any skill'; for (const [k, s] of Object.entries(SKILLS)) if (s.hero === cls) RAISED[k] = s.name; }
forHero('reaver');
// n: [lowest, highest, step, start, unit]
export const MEASURES = {
  find: { t: 'Magic find', icon: 'find', show: v => `+${Math.round(v)}%` }, dps: { t: 'Damage from a skill', icon: 'attack', pick: skills(), n: [5, 2000, 5, 60, ''], show: v => v.toFixed(0) },
  life: { t: 'Life', icon: 'life', n: [50, 3000, 10, 300, ''], show: v => Math.round(v) }, tough: { t: 'Toughness', icon: 'defence', show: v => Math.round(v) }, res: { t: 'Lowest resistance', icon: 'immune', n: [0, 75, 5, 10, '%'], show: v => Math.round(v) + '%' },
  move: { t: 'Movement speed', icon: 'move', n: [4, 7, .1, 4.4, ' paces'], show: v => v.toFixed(1) }, gold: { t: 'Gold found', icon: 'gold', show: v => `+${Math.round(v)}%` }, learn: { t: 'Experience', icon: 'learn', show: v => `+${Math.round(v)}%` }, def: { t: 'Armor', icon: 'defence', n: [10, 2000, 10, 100, ''], show: v => Math.round(v) },
};
export const naming = m => m.k === 'dps' ? isAll(m.el) ? 'damage of all skills' : `${m.el === 'basic' ? 'plain attack' : SKILLS[m.el].name} damage a second` : MEASURES[m.k].t.toLowerCase();

// ---------- conditions ----------
export const TRAITS = { find: 'magic find', life: 'life', ownd: '% damage of the weapon', owna: '% armor of the item', alld: '% total damage', armp: '% total armor', twin: '% total damage, with total armor', dmgp: '% weapon damage from other items', rall: 'all resistances', skills: 'to all skills', crit: 'critical chance', ...(STATS.critd ? { critd: '% critical damage' } : {}), ...(STATS.aceDmg ? { aceDmg: '% damage after a perfect dodge', aceLife: 'life for a perfect dodge', aceSp: 'spirit for a perfect dodge', aceCd: '% less wait after a perfect dodge' } : {}), ias: 'attack speed', leech: 'life returned', ...(STATS.pierce ? { pierce: '% chance for arrows to fly on' } : {}), move: 'movement speed', spellp: '% spell damage', spow: '% spell power of the weapon', oflat: 'damage of the weapon', ...Object.fromEntries(Object.entries({ fire: 'fire', cold: 'cold', storm: 'storm', blight: 'blight', phys: 'physical' }).flatMap(([e, n]) => [['t' + e, `% total ${n} damage`], ['n' + e, `% less ${n} resistance of enemies`], ...(e === 'phys' ? [] : [['i' + e, `% of ${n} resistance ignored`]])])), sleech: 'life returned by spells', cast: 'casting speed', rfire: 'fire resistance', rcold: 'cold resistance', rstorm: 'storm resistance', rblight: 'blight resistance', fire: 'fire damage', cold: 'cold damage', storm: 'storm damage', might: 'Might', vigour: 'Vigour', gold: 'gold found' };
// The signs a condition can use. A condition without one means what it meant before signs could be chosen.
export const SIGNS = { '>': '&gt;', '<': '&lt;', '=': '=', '>=': '≥', '<=': '≤', '!=': '≠' }, SAID = { '>': 'more than', '<': 'less than', '=': 'exactly', '>=': 'at least', '<=': 'at most', '!=': 'anything but' };
export const signOf = (kind, c) => c.op || COND[kind][c.c].sign || '>=';
const meets = (v, c, usual = '>=') => { const op = c.op || usual; return op === '=' ? Math.round(v) === c.n : op === '!=' ? Math.round(v) !== c.n : op === '>' ? v > c.n : op === '<' ? v < c.n : op === '<=' ? v <= c.n : v >= c.n; };
const than = (kind, c, u = '%', plus = '') => `${SIGNS[signOf(kind, c)]} ${plus && c.n > 0 ? plus : ''}${c.n}${u}`;
const change = (what, k, icon) => ({ t: what, icon, n: [-50, 200, 5, 10, '%'], say: c => `change in ${what.toLowerCase()} ${than('equip', c, '%', '+')}`, test: (x, c) => meets(x.change(k, c.el), c) });
// Who rules each zone, by the zone's place in the list.
const BOSS = Object.fromEntries(ZONES.map((z, i) => [i, z.boss ? MONSTERS[z.mons[0]].name : LEADERS.find(l => l.id === z.lead)?.name]).filter(([, n]) => n));
const twin = it => it.rar === 3 || !!it.word;
export const WHO = { damage: 'Damage', survive: 'Survival', even: 'Balanced', find: 'Magic find', 'm:damage': 'Mercenary: Damage', 'm:survive': 'Mercenary: Survival', 'm:even': 'Mercenary: Balanced' };
// What the player owns of the same unique or rune word. The page fills this in: { known, all, less }, less being how many copies are weaker.
// While a teammate's filter is asked, `among` holds what that teammate owns.
export const among = (l, it) => { const same = l.filter(i => i.rar === 3 && i.u === it.u && i !== it); return { known: true, all: same.length, less: same.filter(i => i.gr < it.gr).length }; };
export const COPIES = { of: () => ({ known: false, all: 0, less: 0 }) };
export const COND = {
  loot: {
    rarity: { t: 'Rarity', icon: 'rarity', pick: { 1: 'Magic', 2: 'Rare', 3: 'Unique' }, say: c => c.el === '3' ? 'is unique' : `is ${RARITY[c.el].toLowerCase()} or better`, test: (x, c) => x.it.rar >= +c.el },
    plain: { t: 'Common or magic', icon: 'trait', ...(S.STONES ? { pick: { no: 'Without socketed items', yes: 'Socketed items too' } } : {}), say: c => c.el === 'yes' ? 'is common, magic or socketed' : 'is common or magic', test: (x, c) => x.it.rar < 2 && (c.el === 'yes' || !(x.it.rar === 0 && x.it.holes)) },
    slot: { t: 'Type of item', icon: 'slot', pick: Object.fromEntries(Object.entries(SLOTS).filter(([k]) => !/\d/.test(k))), say: c => `is ${withA(SLOTS[c.el].toLowerCase())}`, test: (x, c) => x.it.slot === c.el },
    grade: { t: 'Roll quality', icon: 'grade', n: [5, 100, 5, 60, '%'], say: c => `roll quality ${than('loot', c)}`, test: (x, c) => !x.it.hid && meets(x.it.gr, c) },
    low: { t: 'Roll quality under', icon: 'weak', sign: '<', n: [5, 100, 5, 40, '%'], say: c => `roll quality ${than('loot', c)}`, test: (x, c) => !x.it.hid && meets(x.it.gr, c, '<') },
    trait: { t: 'Has a trait', icon: 'trait', pick: TRAITS, n: [1, 100, 1, 10, ''], say: c => `${TRAITS[c.el].replace(/^% /, '')} ${than('loot', c, TRAITS[c.el][0] === '%' ? '%' : '')}`, test: (x, c) => !x.it.hid && meets(x.it.st[c.el] || 0, c) },
    ...(CLASSGEAR ? { kit: { t: 'Class gear for a skill', icon: 'level', pick: RAISED, n: [1, 3, 1, 2, ''], say: c => `adds ${than('loot', c, '')} to ${c.el === 'any' ? 'a skill of my class' : SKILLS[c.el]?.name}`, test: (x, c) => !!x.it.sk && !x.it.hid && (c.el === 'any' ? x.it.sk[0] in RAISED : x.it.sk[0] === c.el) && meets(x.it.sk[1], c) } } : {}),
    who: { t: 'Would be worn for', icon: 'body', pick: WHO, say: c => `would be worn for ${c.el?.startsWith('m:') ? `${WHO[c.el].split(': ')[1].toLowerCase()} by a mercenary` : WHO[c.el]?.toLowerCase()}`, test: (x, c) => !!x.helps?.(c.el) },
    owned: { t: 'Uniques I own', icon: 'stash', pick: { no: 'Not owned', yes: 'Owned' }, say: c => c.el === 'yes' ? 'is a unique I own already' : 'is a unique I don\'t own yet', test: (x, c) => { if (!twin(x.it)) return false; const o = COPIES.of(x.it); return c.el === 'yes' ? o.all > 0 : o.known && !o.all; } },
    beat: { t: 'Better than all I own', icon: 'grade', say: () => 'is a unique better than all I own', test: x => { if (!twin(x.it)) return false; const o = COPIES.of(x.it); return o.less === o.all; } },
    beats: { t: 'Better than some I own', icon: 'grade', n: [1, 99, 1, 1, ''], say: c => `is a unique better than ${than('loot', c, '')} I own`, test: (x, c) => twin(x.it) && meets(COPIES.of(x.it).less, c) },
    up: { t: 'Better than worn', icon: 'level', say: () => 'is better than what I wear', test: x => x.better() },
    ...(S.staffEl ? { staff: { t: 'Staff or wand for a damage type', icon: 'staff', pick: { fire: 'Fire', cold: 'Cold', storm: 'Storm', blight: 'Blight' }, say: c => `is a staff or wand that fires ${c.el} bolts`, test: (x, c) => S.staffEl(x.it) === c.el } } : {}),
    ...(S.STONES ? { sock: { t: 'Socketed item', icon: 'trait', say: () => 'is a socketed item', test: x => x.it.rar === 0 && x.it.holes > 0 }, holes: { t: 'Number of sockets', icon: 'trait', n: [1, 6, 1, 2, ''], say: c => `sockets ${than('loot', c, '')}`, test: (x, c) => meets(x.it.holes || 0, c) } } : {}),
    any: { t: 'Anything', icon: 'always', say: () => 'any item', test: () => true },
  },
  equip: {
    dps: { ...change('Skill damage', 'dps', 'attack'), pick: skills(), say: c => `change in ${c.el === 'basic' ? 'plain attack' : SKILLS[c.el].name} damage ${than('equip', c, '%', '+')}` },
    life: change('Life', 'life', 'life'), tough: change('Toughness', 'tough', 'defence'), speed: change('Movement speed', 'move', 'move'),
    res: { t: 'Lowest resistance', icon: 'immune', n: [0, 75, 5, 20, '%'], say: c => `lowest resistance after ${than('equip', c)}`, test: (x, c) => meets(x.after('res'), c) },
    grade: { t: 'Roll quality', icon: 'grade', n: [5, 100, 5, 60, '%'], say: c => `roll quality ${than('equip', c)}`, test: (x, c) => meets(x.it.gr, c) },
  },
  sets: {
    boss: { t: 'Zone boss is', icon: 'boss', pick: BOSS, say: c => `the zone boss is ${BOSS[c.el] || 'gone'}`, test: (x, c) => x.zone === +c.el },
    zone: { t: 'Zone is', icon: 'zone', pick: Object.fromEntries(ZONES.map((z, i) => [i, z.name])), say: c => `the zone is ${ZONES[c.el]?.name || 'gone'}`, test: (x, c) => x.zone === +c.el },
    route: { t: 'Route is', icon: 'move', pick: { push: 'Pushing', farm: 'Farming' }, say: c => `the route is ${c.el === 'farm' ? 'farming' : 'pushing'}`, test: (x, c) => x.mode === c.el },
    element: { t: 'Enemies deal', icon: 'element', pick: ELEMENTS, say: c => `enemies there deal ${ELEMENTS[c.el].toLowerCase()} damage`, test: (x, c) => ZONES[x.zone].mons.some(m => MONSTERS[m].el === c.el) },
    peril: { t: 'Peril', icon: 'tough', n: [1, 9999, 1, 3, ''], say: c => `Peril ${than('sets', c, '')}`, test: (x, c) => meets(x.peril, c) },
    choose: { t: 'Only when I choose', icon: 'hand', say: () => 'only when I choose it', test: () => false },
  },
};
export const GROUP = { loot: { 'The item': ['rarity', 'plain', 'sock', 'slot', 'staff', 'grade', 'low', 'trait', ...(CLASSGEAR ? ['kit'] : []), 'holes', 'who', 'up'], 'Uniques and rune words': ['owned', 'beat', 'beats'], 'No condition': ['any'] }, equip: { 'What changes for you': ['dps', 'life', 'tough', 'speed', 'res'], 'The item': ['grade'] }, sets: { 'Where you go': ['boss', 'zone', 'route', 'element', 'peril'], 'No condition': ['choose'] } };
export const DEED = { loot: { keep: 'Keep while best for a goal', ask: 'Keep while best for a goal, and tell me', always: 'Always keep the best', hold: 'Keep until I sell it', sell: 'Sell it' }, equip: { keep: 'Wear it', ask: 'Ask me first', never: 'Leave it' } };
// "And" ties conditions together first, "or" separates the groups, as in the hero's own rules.
export function each(kind, r, x) { return [r, ...(r.more || [])].map(c => (!!COND[kind][c.c] && !!COND[kind][c.c].test(x, c) !== !!c.not)); }
// A rule that still misses a condition or a decision never counts.
export const finished = (kind, r) => (kind === 'sets' || !!r.a) && [r, ...(r.more || [])].every(c => !!COND[kind][c.c]);
export function fits(kind, r, x) { if (!finished(kind, r)) return false; const v = each(kind, r, x); let all = v[0]; (r.more || []).forEach((m, i) => { if (m.j === 'or') { if (!all) all = v[i + 1]; else v.length = 0; } else if (v.length) all = all && v[i + 1]; }); return all; }
export const verdict = (kind, list, x) => list.find(r => fits(kind, r, x)) || null;
// Why the hero cannot wear an item in a place, or nothing.
export function blocked(g, it, slot = it.slot) {
  if (it.hid) return 'Reveal it first'; const why = S.canWear(g, it);
  return why ? why : slot === 'offhand' && S.twoHanded(g.hero.gear.weapon) ? 'Your weapon needs both hands' : '';
}
// What the filters can ask about an item.
const slotFor = (g, it) => { if (!memo || !same(g)) return S.bestSlot(g, it); const k = setOf(S.planned(g))[1] + '>' + numOf(it), had = memo.slots.get(k); if (had) return had; const s = S.sharing(memo.all, new Map(), () => S.bestSlot(g, it)); memo.slots.set(k, s); return s; };
export function about(g, it, slot = slotFor(g, it)) {
  const gear = { ...g.hero.gear, [slot]: it }; if (S.twoHanded(it)) delete gear.offhand;
  const after = (k, el) => measure(g, gear, k, el), pct = (k, el) => { const a = measure(g, g.hero.gear, k, el); return a ? 100 * (after(k, el) / a - 1) : RANGED && k === 'dps' && after(k, el) > 0 ? 100 : 0; };
  return { it, slot, gear, after, change: pct, better: () => { if (blocked(g, it) || !S.suits(g, it)) return false; const d = pct('dps', 'basic'), t = pct('tough'); return d + t > .5 && Math.min(d, t) > -8; } };
}

// Why a skill does more or less with other gear. The hero's numbers are swapped one group at a time, so the parts add up to the whole change.
// { now, then: { cast, every, crit, critd, land, dps }, parts: [{ k, a, b, d }], idle: [stats on the changed items that this skill does not use] }
const KINDS = ['fire', 'cold', 'storm', 'blight', 'phys'];
const CAUSES = [['skills'], ['plus'], ['weapon', 'min', 'max'], ['more'], ['dmgp'], ['spow', 'spow', 'spbase', 'splamp'], ['spellp'], ['pcold'], ['pstorm'], ['pfire'], ['pblight'], ...KINDS.flatMap(e => [['t' + e], ['n' + e], ...(e === 'phys' ? [] : [['i' + e]])]), ['fire'], ['cold'], ['storm'], ['crit'], ['critd'], ['hit', 'rating', 'armLvl'], ['sunder'], ['rend'], ['ias', 'aps'], ['cast']];
const POWERS = ['ownd', 'dmgp', 'spow', 'spellp', 'pcold', 'pstorm', 'pfire', 'pblight', ...KINDS.flatMap(e => ['t' + e, 'n' + e, ...(e === 'phys' ? [] : ['i' + e])]), 'fire', 'cold', 'storm', 'crit', 'critd', 'acc', 'sunder', 'rend', 'ias', 'cast'];
const seen = (k, d, f, id) => k === 'plus' ? d.plus?.[id] || 0 : k === 'weapon' ? (d.min + d.max) / 2 : k === 'spow' ? d.spbase * (1 + d.spow / 100) + d.splamp : d[f];
export function why(g, gear, id) {
  const base = measured(g, gear), a = { ...S.stats(measured(g, g.hero.gear)) }, b = { ...S.stats(base) }, at = d => S.skillDamage({ ...base, d: { ...d } }, id);
  const face = d => { const q = { ...base, d: { ...d } }, x = S.skillDamage(q, id), f = SKILLS[id] ? S.skillFacts(q, id) : { cast: Math.max(5, Math.round(20 / d.aps)) / 20, cooldown: 0 }, every = Math.max(f.cast, f.cooldown); return { cast: x.dps * every, every, crit: Math.min(100, d.crit), critd: 100 + d.critd, land: 100 * x.land, dps: x.dps }; };
  if (!at(a) || (RANGED && !(S.armed(g, id) && S.armed(base, id)))) return null; const now = face(a), then = face(b), mix = { ...a }, parts = []; let was = now.dps;
  const add = (k, x, y) => { const n = at(mix).dps; if (Math.abs(n - was) > .005) parts.push({ k, a: x, b: y, d: n - was }); was = n; };
  for (const [k, ...l] of CAUSES) { for (const f of l.length ? l : [k]) mix[f] = b[f]; const f = l[0] || k; add(k, seen(k, a, f, id), seen(k, b, f, id)); }
  Object.assign(mix, b); add('other');
  const changed = Object.keys(gear).concat(Object.keys(g.hero.gear)).filter((k, i, l) => l.indexOf(k) === i && gear[k] !== g.hero.gear[k]), its = changed.flatMap(k => [gear[k], g.hero.gear[k]]).filter(i => i && !i.hid);
  // An attribute works through the numbers above, so only its own kind of hero can be told that it does nothing.
  const used = k => { const d = { ...b }; if (k === 'ownd' || k === 'oflat') { d.min *= 3; d.max *= 3; return Math.abs(at(d).dps - then.dps) > .005; } const f = k === 'acc' ? 'rating' : k === 'ias' ? 'aps' : k; if (!(f in d)) return true; d[f] = d[f] * 2 + 50; return Math.abs(at(d).dps - then.dps) > .005; };
  return { now, then, parts: parts.sort((x, y) => Math.abs(y.d) - Math.abs(x.d)), idle: POWERS.filter(k => its.some(i => i.st[k]) && !used(k)), spell: !!SKILLS[id]?.v(1).hit };
}

// ---------- gear sets chosen by rule ----------
// Climbs from several starting sets: first meet every minimum, then raise the wanted number.
// With `hold`, locked pieces stay where they are.
export function choose(g, set, pool, hold) {
  const slots = Object.keys(SLOTS), kind = s => s.replace(/\d/, ''), ids = new Set();
  const worn = Object.values(g.hero.gear);
  pool = pool.filter(i => !i.hid && (worn.includes(i) || S.mayWear(g, i)) && !ids.has(i.id) && ids.add(i.id));
  const rate = (gear, goal) => { const it = fresh(g, gear); let miss = 0; for (const m of set.min) miss += Math.max(0, (m.n - measure(g, gear, m.k, m.el, it)) / Math.max(1, m.n)); return [miss, measure(g, gear, goal.k, goal.el, it) + measure(g, gear, 'stay', undefined, it) * 1e-5 + (measure(g, gear, 'move', undefined, it) * 10 + measure(g, gear, 'find', undefined, it)) * 1e-6]; };
  const beats = (a, b) => a[0] < b[0] - 1e-9 || (a[0] < b[0] + 1e-9 && a[1] > b[1] + 1e-9);
  const climb = (gear, goal, single) => { // single: weapons for one hand only, so a pair with a shield gets its chance
    let at = rate(gear, goal);
    for (let pass = 0; pass < 4; pass++) { let moved = false;
      for (const s of slots) for (const it of pool) {
        if ((hold && (gear[s]?.lock || (it.lock && !worn.includes(it)) || (S.twoHanded(it) && gear.offhand?.lock))) || it.slot !== kind(s) || Object.values(gear).some(x => x?.id === it.id) || (s === 'offhand' && S.twoHanded(gear.weapon)) || (single && S.twoHanded(it))) continue;
        const next = { ...gear, [s]: it }; if (S.twoHanded(it)) delete next.offhand; const r = rate(next, goal); if (beats(r, at)) { gear = next; at = r; moved = true; }
      }
      if (!moved) break; }
    return gear;
  };
  let best = climb({ ...g.hero.gear }, set.best);
  for (const m of set.min) { const other = climb(climb({ ...g.hero.gear }, m), set.best); if (beats(rate(other, set.best), rate(best, set.best))) best = other; }
  for (const m of set.via || []) { const other = climb(climb({ ...g.hero.gear }, m), set.best); if (beats(rate(other, set.best), rate(best, set.best))) best = other; } // ways through a mix, where one side alone leads to a set that can't be worn together
  const big = best.weapon; if (S.twoHanded(big) && !(hold && big.lock) && pool.some(i => i.slot === 'offhand')) for (const first of [set.best, ...set.min]) { const pair = climb(climb({ ...best, weapon: undefined }, first, true), set.best, true); if (pair.weapon && beats(rate(pair, set.best), rate(best, set.best))) best = climb(pair, set.best); }
  return { gear: best, short: set.min.filter(m => measure(g, best, m.k, m.el) < m.n - 1e-6).map(m => ({ ...m, got: measure(g, best, m.k, m.el) })) };
}

// ---------- how hard an enemy is for this hero ----------
// Each step has its own colour and its own arrows, so it reads without colour. up counts arrows: 2 is far above, -2 far below.
export const THREAT = [
  { from: 6, up: 2, col: '#ff7a68', t: 'Far above you', xp: 'Most experience, very dangerous' }, { from: 3, up: 1, col: '#ffb45a', t: 'Above you', xp: 'Bonus experience' }, { from: -2, up: 0, col: '#efe6d6', t: 'Your level', xp: 'Full experience' },
  { from: -5, up: -1, col: '#8fd07a', t: 'Below you', xp: 'Less experience' }, { from: -Infinity, up: -2, col: '#a79aa3', t: 'Far below you', xp: 'Hardly any experience' },
];
export const threat = (level, hero) => THREAT.find(x => level - hero >= x.from);

// The ways to dress the hero in one tap. Damage and survival never give up more than two fifths of the other, and magic find never more than that of either.
// The best whole outfit for a goal, as a key of aimOf. The marks, bag sorting and auto-equip all ask here, so they always agree.
// It looks again from what it found until nothing gets better, so putting it on never uncovers a next step. What is worn stays when the gain is next to nothing.
export const goalGear = (g, key, usual, pool) => remember(g, () => goalFor(g, key, usual, pool));
function goalFor(g, key, usual, pool) {
  const a = aimOf(key, usual), worn = g.hero.gear; pool = shortlist(g, a, pool); const floors = a.strict ? [] : floorsOf(g, a.how, a.el, pool), better = (x, y) => { const p = short(g, floors, x), q = short(g, floors, y); return q < p - 1e-3 || (q <= p + 1e-3 && worth(g, a, x, y)); }; const ids = o => Object.keys(SLOTS).map(k => o[k]?.id || 0).join(); let gear = worn;
  // Most finds don't make the shortlist. Then hero, worn gear and choices are the ones of the last search, and so is its answer.
  const asked = JSON.stringify([key1(g, a), floors, setOf(worn)[1], pool.map(numOf)]), had = memo.goals.get(asked); if (had) { const all = new Map([...pool, ...Object.values(worn)].filter(Boolean).map(i => [numOf(i), i])); return had.worn ? worn : Object.fromEntries(had.l.map(([k, n]) => [k, all.get(n)])); }
  const done = o => { if (memo.goals.size > 200) memo.goals.clear(); memo.goals.set(asked, o === worn ? { worn: true } : { l: Object.entries(o).filter(x => x[1]).map(([k, i]) => [k, numOf(i)]) }); return o; };
  for (let i = 0; i < 4; i++) { const from = { ...g, d: null, hero: { ...g.hero, gear } }, next = (a.strict ? choose(from, { best: a, min: [] }, pool, true) : dress(from, a.how, a.el, pool)).gear; if (ids(next) === ids(gear) || (i && !better(gear, next))) break; gear = next; }
  return done(better(worn, gear) ? gear : worn);
}
const key1 = (g, a) => [a.strict, a.how, a.k, a.el ? partsKey(g, a.el) : ''];
// Only the most promising few for each place are tried together, so a full stash costs no more than a small one.
function shortlist(g, a, pool) {
  const worn = Object.values(g.hero.gear), keep = new Set(worn), by = {}; for (const i of pool) if (!i.hid && !worn.includes(i)) (by[i.slot] ||= []).push(i);
  for (const k in by) {
    const at = Object.keys(SLOTS).find(s => s.replace(/\d/, '') === k), few = k === 'ring' || k === 'charm' ? 6 : 4, light = k === 'weapon' ? by[k].filter(i => !S.twoHanded(i)) : [], one = i => { const gear = { ...g.hero.gear, [at]: i }; if (k === 'offhand' && S.twoHanded(gear.weapon)) delete gear.weapon; if (S.twoHanded(i)) delete gear.offhand; const d = fresh(g, gear), m = (k, el) => measure(g, gear, k, el, d); return [m(a.k, a.el) + m('stay') * 1e-5, m('stay'), a.el ? m('dps', a.el) : 0]; };
    if (by[k].length <= few) { by[k].forEach(i => keep.add(i)); continue; } const l = by[k].map(i => [i, one(i)]);
    for (const n of [0, 1, 2]) { l.sort((x, y) => y[1][n] - x[1][n]); l.slice(0, n ? 2 : few).forEach(x => keep.add(x[0])); l.filter(x => light.includes(x[0])).slice(0, 2).forEach(x => keep.add(x[0])); }
  }
  return pool.filter(i => keep.has(i));
}
// Better at the goal, or as good at it and tougher, or as good at both and faster or luckier.
const worth = (g, a, x, y) => { const at = (o, k, el) => measure(g, o, k, el), [g1, g2, t1, t2] = [at(x, a.k, a.el), at(y, a.k, a.el), at(x, 'stay'), at(y, 'stay')], rest = o => at(o, 'move') * 10 + at(o, 'find'); return g2 > g1 * 1.002 + .001 || (g2 >= g1 * .9995 && (t2 > t1 * 1.002 || (t2 >= t1 * .9995 && rest(y) > rest(x) + .5))); };
export const DRESS = { damage: ['Damage', 'attack'], survive: ['Survival', 'defence'], even: ['Balanced', 'grade'], find: ['Magic find', 'find'] };
// Only the hero's own magic find counts, so mercenaries and what teammates look for have the first three.
export const FIGHTS = Object.fromEntries(Object.entries(DRESS).filter(([k]) => k !== 'find'));
// The other side may fall to 60% of the most the hero's own gear could give, never step by step below that however often this runs.
let most = { key: '' };
function mostOf(g, k, el, pool) {
  const h = g.hero, key = JSON.stringify([h.cls, h.lvl, h.attr, h.skills, pool.map(i => (i.id + (i.cor ? .5 : 0)) * (i.lock ? -1 : 1)).sort((a, b) => a - b)]); if (most.key !== key) most = { key };
  return most[k + partsKey(g, el)] ??= measure(g, choose(g, { best: { k, el }, min: [] }, pool, true).gear, k, el);
}
// Gear that is below it already, such as an old piece kept while everything else grew, has to come up to it.
const HOLDS = { damage: ['stay'], survive: ['dps'], even: [], find: ['dps', 'stay'] }, floorsOf = (g, how, el, pool) => HOLDS[how].map(k => ({ k, el, n: mostOf(g, k, el, pool) * .6 }));
const short = (g, floors, gear) => floors.reduce((n, m) => n + Math.max(0, 1 - measure(g, gear, m.k, m.el) / Math.max(1, m.n)), 0);
export function dress(g, how, el, pool) {
  return choose(g, { best: { k: { damage: 'lean', survive: 'stay', even: 'both', find: 'find' }[how], el: how === 'damage' || how === 'even' ? el : undefined }, min: floorsOf(g, how, el, pool), via: HOLDS[how].length ? [{ k: 'both', el }] : [] }, pool, true);
}

// The one item from the list that helps most, or null. The goal itself has to grow, and the other side may shrink only if the goal grows more for it.
// Every step raises the same sum, so many small upgrades can't slowly wear the other side away.
export function upgradeFor(g, how, el, list) {
  const now = g.hero.gear, log = (a, b) => Math.log(Math.max(b, .01) / Math.max(a, .01)), was = [measure(g, now, 'dps', el), measure(g, now, 'stay'), 100 + measure(g, now, 'find')]; let best = null;
  for (const it of list) for (const slot of Object.keys(SLOTS)) {
    if (it.hid || it.lock || slot.replace(/\d/, '') !== it.slot || now[slot]?.lock || (S.twoHanded(it) && now.offhand?.lock) || blocked(g, it, slot)) continue;
    const x = about(g, it, slot), d = log(was[0], x.after('dps', el)), t = log(was[1], x.after('stay')), f = log(was[2], 100 + x.after('find')), aim = { damage: d + t * LEAN, survive: t, even: d + t, find: f }[how], sum = { damage: d + t * LEAN, survive: t + d / 2, even: d + t, find: f + (d + t) / 2 }[how];
    if (aim > .005 && sum > .005 && (!best || sum > best.sum)) best = { it, slot, sum, d: 100 * (Math.exp(d) - 1), t: 100 * (Math.exp(t) - 1), f: 100 * (Math.exp(f) - 1) };
  }
  return best;
}
// Who would wear what. Every goal, Equip ruleset and gear set picks from all that is owned: worn, bag, stash and `extra`, such as the goods of
// a merchant. Only what it would really put on counts, so of two items for the same goal the better one gets the mark, and two rings can both have it.
// Between equals the worn one stays. Returns small steps, so the page can spread them over several frames; each adds to `out`: item id > keys.
// Keys: a goal of DRESS, `m:` and a goal of FIGHTS for a mercenary, `e:` and a ruleset's id, `set` for gear sets, `later` for what beats the worn gear once it can be worn.
// `goals` names the goals to look at, as the keys of aimOf below; without it every goal counts, with every attack.
export function judges(g, { attacks, equip, sets, goals }, extra = [], out = new Map()) {
  const worn = g.hero.gear, own = Object.values(worn).filter(Boolean), pool = [...own, ...g.bag, ...g.stash.flatMap(t => t.items), ...extra].filter(i => !i.hid), els = [...new Set(attacks)];
  const mark = (key, items) => { for (const it of items) if (it) { const l = out.get(it.id) || []; if (!l.includes(key)) l.push(key); out.set(it.id, l); } }, steps = [];
  const merc = (key, how) => { for (const id in g.mercs || {}) steps.push(() => mark(key, Object.values(S.optimizeMerc({ ...g, bag: pool.filter(i => !own.includes(i) && !heroes(out.get(i.id))), stash: [], merc: { ...g.merc, id } }, MERCHOW[how]).gear))); };
  // With a two-handed weapon no shield counts, so the best one for the same goal is worked out beside a one-handed weapon.
  const shields = pool.filter(i => i.slot === 'offhand' && !own.includes(i) && !blocked({ ...g, hero: { ...g.hero, gear: {} } }, i)), light = pool.filter(i => !S.twoHanded(i)), bare = { ...g, d: null, hero: { ...g.hero, gear: { ...worn, weapon: S.twoHanded(worn.weapon) ? undefined : worn.weapon } } };
  if (goals) for (const k of goals) { if (!aimOf(k, attacks[0])) continue; steps.push(() => { const gear = goalGear(g, k, attacks[0], pool); mark(k, Object.values(gear)); if (S.twoHanded(gear.weapon) && shields.length) steps.push(() => mark('hand', [goalGear(bare, k, attacks[0], light).offhand].filter(i => shields.includes(i)))); }); }
  else { for (const how in DRESS) for (const el of how === 'survive' ? els.slice(0, 1) : els) steps.push(() => mark(how, Object.values(dress(g, how, el, pool).gear))); for (const how in MERCHOW) merc('m:' + how, how); }
  const kind = k => k.replace(/\d/, ''), places = k => Object.keys(SLOTS).filter(x => kind(x) === k), alone = (it, k, el) => { const gear = { ...worn }; for (const x of places(it.slot)) delete gear[x]; gear[places(it.slot)[0]] = it; if (S.twoHanded(it)) delete gear.offhand; return measure(g, gear, k, el); };
  // The best of a list for each kind of place, as many as fit there.
  const top = (list, k, el) => Object.values(Object.groupBy(list, i => i.slot)).flatMap(l => l.map(i => [i, alone(i, k, el), own.includes(i)]).sort((a, b) => Math.abs(b[1] - a[1]) > 1e-6 ? b[1] - a[1] : b[2] - a[2]).slice(0, places(l[0].slot).length).map(x => x[0]));
  for (const { id, list } of equip) if (!goals || goals.includes('e:' + id)) steps.push(() => {
    const aim = list.filter(r => r.a === 'keep').flatMap(r => [r, ...(r.more || [])]).find(c => !c.not && ['dps', 'life', 'tough', 'speed', 'res'].includes(c.c)), fit = pool.filter(i => !own.includes(i) && !blocked(g, i) && verdict('equip', list, about(g, i))?.a === 'keep'); if (!fit.length) return;
    mark('e:' + id, top([...own, ...fit], aim ? { speed: 'move' }[aim.c] || aim.c : 'both', aim?.c === 'dps' ? aim.el : els[0]).filter(i => fit.includes(i)));
  });
  for (const set of sets) if (set.best) steps.push(() => mark('set', Object.values(choose(g, { best: set.best, min: set.min || [] }, pool).gear)));
  const wait = pool.filter(i => !own.includes(i) && S.canWear(g, i, {}));
  if (wait.length) for (const [k, el] of goals ? goals.map(k => aimOf(k, attacks[0])).filter(Boolean).map(a => [a.k, a.el]) : [...els.map(el => ['dps', el]), ['tough'], ['find']]) steps.push(() => { const now = measure(g, worn, k, el); mark('later', top(wait, k, el).filter(i => alone(i, k, el) > now * 1.02 + .01)); });
  if (goals) steps.push(() => { for (const k of goals) if (k.startsWith('m:')) merc(k, k.slice(2)); }); // the hero chooses first, a mercenary gets what is left
  return { steps, out };
}
// Whether the hero has a use for an item, by its keys.
export const heroes = l => !!l?.some(k => !k.startsWith('m:') && k !== 'later');
const MERCHOW = { damage: 'damage', survive: 'survival', even: 'balanced' };
// A goal as a key: one of DRESS, with a skill after a colon if it is not the usual one, or `!` and a measure for the absolute most of that, whatever it costs.
export const RESIST = Object.fromEntries(['fire', 'cold', 'storm', 'blight'].filter(k => ELEMENTS[k]).map(k => ['r' + k, `${ELEMENTS[k]} resistance`.toLowerCase()]));
export function aimOf(key, usual) {
  const [k, el] = key.replace('!', '').split(':'); if (key[0] === '!') return { strict: true, k, el: k === 'dps' ? el || usual : undefined };
  return DRESS[k] ? { how: k, k: { damage: 'lean', survive: 'stay', even: 'both', find: 'find' }[k], el: el || usual } : null;
}
// Whether one item would be put on for a key right away, for the loot filter: better than what is worn now.
export function helps(g, who, it, key) {
  if (it.hid || S.canWear(g, it)) return key.startsWith('m:') && !it.hid && helpsMerc(g, it, key); if (key.startsWith('m:')) return helpsMerc(g, it, key);
  if (key.startsWith('e:')) { const e = who.equip.find(x => 'e:' + x.id === key); return !!e && !blocked(g, it) && verdict('equip', e.list, about(g, it))?.a === 'keep'; }
  return (key === 'survive' ? who.attacks.slice(0, 1) : who.attacks).some(el => !!upgradeFor(g, key, el, [{ ...it, lock: false }]));
}
const helpsMerc = (g, it, key) => Object.keys(g.mercs || {}).some(id => Object.values(S.optimizeMerc({ ...g, bag: [{ ...it, lock: false }], stash: [], merc: { ...g.merc, id } }, MERCHOW[key.slice(2)]).gear).some(i => i?.id === it.id));
// ---------- mercenaries ----------
// How each compares, from 1 to 5: holds enemies, damage, support. Names, auras and numbers come from the game.
export const COMPANY = { hesper: { icon: 'shieldmaid', rate: [5, 2, 2] }, ilse: { icon: 'archerm', rate: [1, 4, 4] }, corvin: { icon: 'lamplighter', rate: [2, 5, 3] } };
