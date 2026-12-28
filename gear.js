// Items and gear without any screen code: how a score is made, the shared conditions of the filters and gear sets,
// choosing a set by rule and the optimize buttons.
import * as S from './sim.js';
import { STATS, RARITY, SLOTS, SKILLS, ZONES, MONSTERS, ELEMENTS, LEADERS } from './content.js';

// ---------- measuring gear ----------
export const measured = (g, gear) => ({ ...g, d: null, hero: { ...g.hero, gear } });
export function measure(g, gear, k, el) {
  const m = measured(g, gear), s = S.stats(m);
  return k === 'dps' ? S.skillDamage(m, el || 'basic')?.dps || 0 : k === 'life' ? s.maxHp : k === 'def' ? s.def : k === 'move' ? s.speed : k === 'tough' ? S.power(m).tough : k === 'both' ? Math.sqrt((S.skillDamage(m, el)?.dps || 0) * S.power(m).tough) : k === 'res' ? Math.min(s.rfire, s.rcold, s.rstorm, s.rblight) : s[k];
}
// The skills that do damage, for the hero in play. One shared list, refilled when the hero changes.
export const MAIN = { reaver: 'arc', gale: 'needle' };
const HITS = {}, skills = () => HITS;
export function forHero(cls) { for (const k in HITS) delete HITS[k]; HITS.basic = 'Plain attack'; for (const [k, s] of Object.entries(SKILLS)) if (s.hero === cls && !s.passive && (s.v(1).hit || (s.v(1).dmg && s.aim !== 'self'))) HITS[k] = s.name; }
forHero('reaver');
// n: [lowest, highest, step, start, unit]
export const MEASURES = {
  find: { t: 'Better item chance', icon: 'find', show: v => `+${Math.round(v)}%` }, dps: { t: 'Damage from a skill', icon: 'attack', pick: skills(), n: [5, 2000, 5, 60, ''], show: v => v.toFixed(0) },
  life: { t: 'Life', icon: 'life', n: [50, 3000, 10, 300, ''], show: v => Math.round(v) }, tough: { t: 'Toughness', icon: 'defence', show: v => Math.round(v) }, res: { t: 'Lowest resistance', icon: 'immune', n: [0, 75, 5, 10, '%'], show: v => Math.round(v) + '%' },
  move: { t: 'Movement speed', icon: 'move', n: [4, 7, .1, 4.4, ' paces'], show: v => v.toFixed(1) }, gold: { t: 'Gold found', icon: 'gold', show: v => `+${Math.round(v)}%` }, learn: { t: 'Experience', icon: 'learn', show: v => `+${Math.round(v)}%` }, def: { t: 'Defence', icon: 'defence', n: [10, 2000, 10, 100, ''], show: v => Math.round(v) },
};
export const naming = m => m.k === 'dps' ? `${m.el === 'basic' ? 'plain attack' : SKILLS[m.el].name} damage a second` : MEASURES[m.k].t.toLowerCase();

// ---------- conditions ----------
export const TRAITS = { find: 'better item chance', life: 'life', dmgp: '% damage', rall: 'all resistances', skills: 'to all skills', crit: 'critical chance', ...(STATS.critd ? { critd: '% critical damage' } : {}), ...(STATS.aceDmg ? { aceDmg: '% damage after a perfect dodge', aceLife: 'life for a perfect dodge', aceSp: 'spirit for a perfect dodge', aceCd: '% less wait after a perfect dodge' } : {}), ias: 'attack speed', leech: 'life returned', move: 'movement speed', spellp: '% spell damage', cast: 'casting speed', rfire: 'fire resistance', rcold: 'cold resistance', rstorm: 'storm resistance', rblight: 'blight resistance', fire: 'fire damage', cold: 'cold damage', storm: 'storm damage', might: 'Might', vigour: 'Vigour', gold: 'gold found' };
// The signs a condition can use. A condition without one means what it meant before signs could be chosen.
export const SIGNS = { '>': '&gt;', '<': '&lt;', '=': '=', '>=': '≥', '<=': '≤', '!=': '≠' }, SAID = { '>': 'more than', '<': 'less than', '=': 'exactly', '>=': 'at least', '<=': 'at most', '!=': 'anything but' };
export const signOf = (kind, c) => c.op || COND[kind][c.c].sign || '>=';
const meets = (v, c, usual = '>=') => { const op = c.op || usual; return op === '=' ? Math.round(v) === c.n : op === '!=' ? Math.round(v) !== c.n : op === '>' ? v > c.n : op === '<' ? v < c.n : op === '<=' ? v <= c.n : v >= c.n; };
const than = (kind, c, u = '%', plus = '') => `${SIGNS[signOf(kind, c)]} ${plus && c.n > 0 ? plus : ''}${c.n}${u}`;
const change = (what, k, icon) => ({ t: what, icon, n: [-50, 200, 5, 10, '%'], say: c => `change in ${what.toLowerCase()} ${than('equip', c, '%', '+')}`, test: (x, c) => meets(x.change(k, c.el), c) });
// Who rules each zone, by the zone's place in the list.
const BOSS = Object.fromEntries(ZONES.map((z, i) => [i, z.boss ? MONSTERS.toll.name : LEADERS.find(l => l.id === z.lead)?.name]).filter(([, n]) => n));
export const COND = {
  loot: {
    rarity: { t: 'Rarity', icon: 'rarity', pick: { 1: 'Magic', 2: 'Rare', 3: 'Unique' }, say: c => c.el === '3' ? 'is unique' : `is ${RARITY[c.el].toLowerCase()} or better`, test: (x, c) => x.it.rar >= +c.el },
    plain: { t: 'Common or magic', icon: 'trait', ...(S.STONES ? { pick: { no: 'Without socketed items', yes: 'Socketed items too' } } : {}), say: c => c.el === 'yes' ? 'is common, magic or socketed' : 'is common or magic', test: (x, c) => x.it.rar < 2 && (c.el === 'yes' || !(x.it.rar === 0 && x.it.holes)) },
    slot: { t: 'Type of item', icon: 'slot', pick: Object.fromEntries(Object.entries(SLOTS).filter(([k]) => !/\d/.test(k))), say: c => `is ${SLOTS[c.el].toLowerCase().replace(/^(?!gloves|boots|armour)/, m => 'a ' + m).replace('a amulet', 'an amulet')}`, test: (x, c) => x.it.slot === c.el },
    grade: { t: 'Score', icon: 'grade', n: [5, 100, 5, 60, '%'], say: c => `score ${than('loot', c)}`, test: (x, c) => !x.it.hid && meets(x.it.gr, c) },
    low: { t: 'Score under', icon: 'weak', sign: '<', n: [5, 100, 5, 40, '%'], say: c => `score ${than('loot', c)}`, test: (x, c) => !x.it.hid && meets(x.it.gr, c, '<') },
    trait: { t: 'Has a trait', icon: 'trait', pick: TRAITS, n: [1, 100, 1, 10, ''], say: c => `${TRAITS[c.el].replace(/^% /, '')} ${than('loot', c, TRAITS[c.el][0] === '%' ? '%' : '')}`, test: (x, c) => !x.it.hid && meets(x.it.st[c.el] || 0, c) },
    up: { t: 'Better than worn', icon: 'level', say: () => 'is better than what I wear', test: x => x.better() },
    ...(S.staffEl ? { staff: { t: 'Staff for a damage type', icon: 'staff', pick: { fire: 'Fire', cold: 'Cold', storm: 'Storm', blight: 'Blight' }, say: c => `is a staff with built-in ${c.el} damage`, test: (x, c) => S.staffEl(x.it) === c.el } } : {}),
    ...(S.STONES ? { sock: { t: 'Socketed item', icon: 'trait', say: () => 'is a socketed item', test: x => x.it.rar === 0 && x.it.holes > 0 }, holes: { t: 'Number of sockets', icon: 'trait', n: [1, 6, 1, 2, ''], say: c => `sockets ${than('loot', c, '')}`, test: (x, c) => meets(x.it.holes || 0, c) } } : {}),
    any: { t: 'Anything', icon: 'always', say: () => 'any item', test: () => true },
  },
  equip: {
    dps: { ...change('Skill damage', 'dps', 'attack'), pick: skills(), say: c => `change in ${c.el === 'basic' ? 'plain attack' : SKILLS[c.el].name} damage ${than('equip', c, '%', '+')}` },
    life: change('Life', 'life', 'life'), tough: change('Toughness', 'tough', 'defence'), speed: change('Movement speed', 'move', 'move'),
    res: { t: 'Lowest resistance', icon: 'immune', n: [0, 75, 5, 20, '%'], say: c => `lowest resistance after ${than('equip', c)}`, test: (x, c) => meets(x.after('res'), c) },
    grade: { t: 'Score', icon: 'grade', n: [5, 100, 5, 60, '%'], say: c => `score ${than('equip', c)}`, test: (x, c) => meets(x.it.gr, c) },
  },
  sets: {
    boss: { t: 'Zone boss is', icon: 'boss', pick: BOSS, say: c => `the zone boss is ${BOSS[c.el] || 'gone'}`, test: (x, c) => x.zone === +c.el },
    zone: { t: 'Zone is', icon: 'zone', pick: Object.fromEntries(ZONES.map((z, i) => [i, z.name])), say: c => `the zone is ${ZONES[c.el]?.name || 'gone'}`, test: (x, c) => x.zone === +c.el },
    element: { t: 'Enemies deal', icon: 'element', pick: ELEMENTS, say: c => `enemies there deal ${ELEMENTS[c.el].toLowerCase()} damage`, test: (x, c) => ZONES[x.zone].mons.some(m => MONSTERS[m].el === c.el) },
    peril: { t: 'Peril', icon: 'tough', n: [1, 8, 1, 3, ''], say: c => `Peril ${than('sets', c, '')}`, test: (x, c) => meets(x.peril, c) },
    choose: { t: 'Only when I choose', icon: 'hand', say: () => 'only when I choose it', test: () => false },
  },
};
export const GROUP = { loot: { 'The item': ['rarity', 'plain', 'sock', 'slot', 'staff', 'grade', 'low', 'trait', 'holes', 'up'], 'No condition': ['any'] }, equip: { 'What changes for you': ['dps', 'life', 'tough', 'speed', 'res'], 'The item': ['grade'] }, sets: { 'Where you go': ['boss', 'zone', 'element', 'peril'], 'No condition': ['choose'] } };
export const DEED = { loot: { keep: 'Keep it', ask: 'Keep it and tell me', sell: 'Sell it' }, equip: { keep: 'Wear it', ask: 'Ask me first', never: 'Leave it' } };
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
export function about(g, it, slot = S.bestSlot(g, it)) {
  const gear = { ...g.hero.gear, [slot]: it }; if (S.twoHanded(it)) delete gear.offhand;
  const after = (k, el) => measure(g, gear, k, el), pct = (k, el) => { const a = measure(g, g.hero.gear, k, el); return a ? 100 * (after(k, el) / a - 1) : 0; };
  return { it, slot, gear, after, change: pct, better: () => { if (blocked(g, it)) return false; const d = pct('dps', 'basic'), t = pct('tough'); return d + t > .5 && Math.min(d, t) > -8; } };
}

// Why a skill does more or less with other gear. The hero's numbers are swapped one group at a time, so the parts add up to the whole change.
// { now, then: { cast, every, crit, critd, land, dps }, parts: [{ k, a, b, d }], idle: [stats on the changed items that this skill does not use] }
const CAUSES = [['skills'], ['weapon', 'min', 'max'], ['dmgp'], ['spellp'], ['pcold'], ['pstorm'], ['fire'], ['cold'], ['storm'], ['crit'], ['critd'], ['hit', 'rating'], ['ias', 'aps'], ['cast']];
const POWERS = ['dmgp', 'spellp', 'pcold', 'pstorm', 'fire', 'cold', 'storm', 'crit', 'critd', 'hit', 'ias', 'cast', 'might', 'agility', 'focus'];
export function why(g, gear, id) {
  const base = measured(g, gear), a = { ...S.stats(measured(g, g.hero.gear)) }, b = { ...S.stats(base) }, at = d => S.skillDamage({ ...base, d: { ...d } }, id);
  const face = d => { const q = { ...base, d: { ...d } }, x = S.skillDamage(q, id), f = SKILLS[id] ? S.skillFacts(q, id) : { cast: Math.max(5, Math.round(20 / d.aps)) / 20, cooldown: 0 }, every = Math.max(f.cast, f.cooldown); return { cast: x.dps * every, every, crit: Math.min(100, d.crit), critd: 100 + d.critd, land: 100 * x.land, dps: x.dps }; };
  if (!at(a)) return null; const now = face(a), then = face(b), mix = { ...a }, parts = []; let was = now.dps;
  const add = (k, x, y) => { const n = at(mix).dps; if (Math.abs(n - was) > .005) parts.push({ k, a: x, b: y, d: n - was }); was = n; };
  for (const [k, ...l] of CAUSES) { for (const f of l.length ? l : [k]) mix[f] = b[f]; const f = l[0] || k; add(k, k === 'weapon' ? (a.min + a.max) / 2 : a[f], k === 'weapon' ? (b.min + b.max) / 2 : b[f]); }
  Object.assign(mix, b); add('other');
  const changed = Object.keys(gear).concat(Object.keys(g.hero.gear)).filter((k, i, l) => l.indexOf(k) === i && gear[k] !== g.hero.gear[k]), its = changed.flatMap(k => [gear[k], g.hero.gear[k]]).filter(i => i && !i.hid);
  // An attribute works through the numbers above, so only its own kind of hero can be told that it does nothing.
  const used = k => { const d = { ...b }, f = k === 'hit' ? 'rating' : k === 'ias' ? 'aps' : k; if (!(f in d)) return true; d[f] = d[f] * 2 + 50; return Math.abs(at(d).dps - then.dps) > .005; };
  return { now, then, parts: parts.sort((x, y) => Math.abs(y.d) - Math.abs(x.d)), idle: POWERS.slice(0, 12).filter(k => its.some(i => i.st[k]) && !used(k)), spell: !!SKILLS[id]?.v(1).hit };
}

// ---------- gear sets chosen by rule ----------
// Climbs from several starting sets: first meet every minimum, then raise the wanted number.
// With `hold`, locked pieces stay where they are.
export function choose(g, set, pool, hold) {
  const slots = Object.keys(SLOTS), kind = s => s.replace(/\d/, ''), ids = new Set();
  const worn = Object.values(g.hero.gear);
  pool = pool.filter(i => !i.hid && (worn.includes(i) || !S.canWear(g, i, {})) && !ids.has(i.id) && ids.add(i.id));
  const rate = (gear, goal) => { let miss = 0; for (const m of set.min) miss += Math.max(0, (m.n - measure(g, gear, m.k, m.el)) / Math.max(1, m.n)); return [miss, measure(g, gear, goal.k, goal.el) + measure(g, gear, 'tough') * 1e-5]; };
  const beats = (a, b) => a[0] < b[0] - 1e-9 || (a[0] < b[0] + 1e-9 && a[1] > b[1] + 1e-9);
  const climb = (gear, goal) => {
    let at = rate(gear, goal);
    for (let pass = 0; pass < 4; pass++) { let moved = false;
      for (const s of slots) for (const it of pool) {
        if ((hold && (gear[s]?.lock || (it.lock && !worn.includes(it)) || (S.twoHanded(it) && gear.offhand?.lock))) || it.slot !== kind(s) || Object.values(gear).some(x => x?.id === it.id) || (s === 'offhand' && S.twoHanded(gear.weapon))) continue;
        const next = { ...gear, [s]: it }; if (S.twoHanded(it)) delete next.offhand; const r = rate(next, goal); if (beats(r, at)) { gear = next; at = r; moved = true; }
      }
      if (!moved) break; }
    return gear;
  };
  let best = climb({ ...g.hero.gear }, set.best);
  for (const m of set.min) { const other = climb(climb({ ...g.hero.gear }, m), set.best); if (beats(rate(other, set.best), rate(best, set.best))) best = other; }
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
export const DRESS = { damage: ['Damage', 'attack'], survive: ['Survival', 'defence'], even: ['Balanced', 'grade'], find: ['Magic find', 'find'] };
// Only the hero's own better item chance counts, so mercenaries and what teammates look for have the first three.
export const FIGHTS = Object.fromEntries(Object.entries(DRESS).filter(([k]) => k !== 'find'));
export function dress(g, how, el, pool) {
  const now = g.hero.gear, floor = k => ({ k, el, n: measure(g, now, k, el) * .6 });
  return choose(g, { damage: { best: { k: 'dps', el }, min: [floor('tough')] }, survive: { best: { k: 'tough' }, min: [floor('dps')] }, even: { best: { k: 'both', el }, min: [] }, find: { best: { k: 'find' }, min: [floor('dps'), floor('tough')] } }[how], pool, true);
}

// The one item from the list that helps most, or null. The goal itself has to grow, and the other side may shrink only if the goal grows more for it.
// Every step raises the same sum, so many small upgrades can't slowly wear the other side away.
export function upgradeFor(g, how, el, list) {
  const now = g.hero.gear, log = (a, b) => Math.log(Math.max(b, .01) / Math.max(a, .01)), was = [measure(g, now, 'dps', el), measure(g, now, 'tough'), 100 + measure(g, now, 'find')]; let best = null;
  for (const it of list) for (const slot of Object.keys(SLOTS)) {
    if (it.hid || it.lock || slot.replace(/\d/, '') !== it.slot || now[slot]?.lock || (S.twoHanded(it) && now.offhand?.lock) || blocked(g, it, slot)) continue;
    const x = about(g, it, slot), d = log(was[0], x.after('dps', el)), t = log(was[1], x.after('tough')), f = log(was[2], 100 + x.after('find')), aim = { damage: d, survive: t, even: d + t, find: f }[how], sum = { damage: d + t / 2, survive: t + d / 2, even: d + t, find: f + (d + t) / 2 }[how];
    if (aim > .005 && sum > .005 && (!best || sum > best.sum)) best = { it, slot, sum, d: 100 * (Math.exp(d) - 1), t: 100 * (Math.exp(t) - 1), f: 100 * (Math.exp(f) - 1) };
  }
  return best;
}
// What the bag holds that no goal would wear: not the hero with any of the given attacks, not a mercenary, not a gear set.
// Kept as well: locked and unrevealed items, whatever `held` says is spoken for, and gear for later that would beat what is worn.
export function spare(g, attacks, sets, held) {
  const keep = new Set(), worn = g.hero.gear, bag = g.bag.filter(i => !i.hid), pool = [...bag, ...Object.values(worn).filter(Boolean)], use = gear => Object.values(gear).forEach(i => i && keep.add(i.id));
  const skillsNow = [...new Set(attacks)];
  for (const how in DRESS) for (const el of how === 'survive' ? skillsNow.slice(0, 1) : skillsNow) use(dress(g, how, el, pool).gear);
  for (const set of sets) if (set.best) use(choose(g, { best: set.best, min: set.min || [] }, pool).gear);
  for (const id in g.mercs || {}) for (const how of ['damage', 'survival', 'balanced']) use(S.optimizeMerc({ ...g, merc: { ...g.merc, id } }, how).gear);
  const later = it => skillsNow.some(el => ['dps', 'tough', 'find'].some(k => { const gear = { ...worn, [it.slot]: it }; if (S.twoHanded(it)) delete gear.offhand; return measure(g, gear, k, el) > measure(g, worn, k, el) * 1.02 + .01; }));
  return bag.filter(i => !i.lock && !keep.has(i.id) && !held(i) && !(S.canWear(g, i, {}) && later(i)));
}
// ---------- mercenaries ----------
// How each compares, from 1 to 5: holds enemies, damage, support. Names, auras and numbers come from the game.
export const COMPANY = { hesper: { icon: 'shieldmaid', rate: [5, 2, 2] }, ilse: { icon: 'archerm', rate: [1, 4, 4] }, corvin: { icon: 'lamplighter', rate: [2, 5, 3] } };
