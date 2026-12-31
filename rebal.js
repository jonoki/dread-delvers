// The item rebalance (Oki, 29 Dec 2026): every modifier an item can roll, where, in which half of the name, and how much. Diablo 2 is the model.
// rebal() runs once over the finished table of content.js. Rows never move or go, because saved items point at them: a modifier that nothing rolls any more is retired, and new rows stand behind all others.
// A tier is [item level, least, most]. `step` lets the last tier go on without end, by so much more every 20 item levels.
const L = [1, 5, 10, 16, 24, 42, 62, 82, 100], seq = (most, at = L.slice(-most.length), first = 1) => most.map((h, i) => [at[i], i ? most[i - 1] + 1 : first, h]);
import { namesOf } from './affixnames.js';
export const ELS = ['fire', 'cold', 'storm', 'blight'];
export const UP = 1.25, SUP = 1.2; // damage and spell power of weapon bases for each common tier after the first. Spells get resistances lowered and damage by type on top, so their base grows less (Oki, 30 Dec 2026)
export const LATE = .7; // how fast damage by type and lowered resistances still grow past item level 100, against before
const slower = q => q.map(x => x * LATE);
// Spell power: every weapon has some, fixed by its base like the damage. A spell does a share of it.
export const POWER = { of: { staff: 1, wand: .75, bow: .25, axe: .25, thrust: .25, great: .25 }, at: l => 20 + .9 * l, ref: 34.4 };
// The plain bolt of a staff or wand, as a part of spell power (Oki, 30 Dec 2026: may rise as long as it stays considerably below normal spells).
export const BOLT = 1.15;
// Armor of the bases next to the old table, [level of the base, share], in a straight line between. Fitted to the damage reduction Oki wants for each kind of gear.
const PLATE = { rest: [[1, .6], [24, .35], [100, .35], [150, .5], [200, .4], [250, .35]], shield: [[1, 1], [24, .8], [100, .8], [150, 1.2], [200, 1.1], [250, .82]] };
const along = (t, x) => { const i = t.findIndex(p => p[0] >= x); if (i === 0) return t[0][1]; if (i < 0) return t.at(-1)[1]; const [a, u] = t[i - 1], [b, v] = t[i]; return u + (v - u) * (x - a) / (b - a); };
export const plateShare = (slot, l) => along(slot === 'offhand' ? PLATE.shield : PLATE.rest, l);
export const OWNED = .7, CUT = .15; // what is left of armor % on pieces other than shields, and of flat damage reduction
// The most that counts for the hero, whatever the gear adds up to, in percent. regen: life a second.
export const MOST = { stunp: 33, cripple: 50, leech: 25, sleech: 10, regen: 5, rend: 50, ignore: 75, attrCrit: 40, focusCrit: 25, focusCritd: 50 };
export const STUN = { secs: 1, again: 4 }; // from modifiers. again: seconds until the same enemy can be stunned that way once more
export const TENTHS = ['regen', 'spkill', 'cut']; // rolled in steps of a tenth
// Some spells do more or less than their old numbers say, so that all of them are worth a point.
export const SHARES = { devil: .55, front: .65, seeds: .75, hail: 1.3 };
// The archer's traps and crows: percent of weapon damage at rank 1.
export const TRAPS = { wire: 300, pitch: 130, deadfall: 420, swarm: 117, wings: 45, murder: 165 }, CROWS = ['swarm', 'wings', 'murder'];
export const FULL = 5; // attribute points for each enemy level that give the whole critical chance


// ---------- the new rows: [stat, slots, 'p' or 's', tiers, step, slower attacks] ----------
// Damage and everything else without a limit: the least roll of a tier is the same share of its most in every tier, and the tiers stand even steps apart (Oki, 30 Dec 2026).
export const LEAST = .81, EVEN = new Set(['ownd', 'spow', 'tfire', 'tcold', 'tstorm', 'tblight', 'tphys', 'big', 'elite', 'aceDmg', 'critd', 'oflat', 'fire', 'cold', 'storm', 'nfire', 'ncold', 'nstorm', 'nblight', 'nphys', 'armp', 'owna', 'life', 'spirit', 'might', 'agility', 'vigour', 'focus', 'hit', 'thorns']);
const even = (top, n = 9) => Array.from({ length: n }, (_, i) => Math.round(top * LEAST ** (n - 1 - i)));
const evenly = t => t.map(([l, , hi], i) => { const lo = Math.max(1, Math.round(hi * LEAST)), last = i ? t[i - 1][2] : 0; return [l, l <= 100 && lo <= last && last - lo < 3 && last < hi ? last + 1 : lo, hi]; });
export const CRITD = 40, CRITUP = 4; // critical damage at item level 100, and more for every tier after that
const ED = seq(even(190), L), SLOW = seq(even(225), L), BIG = seq(even(25, 7), [5, 14, 24, 42, 62, 82, 100]);
const T5 = h => h.map((v, i) => [[2, 24, 62, 100, 150][i], i ? h[i - 1] + 1 : Math.max(1, Math.round(v / 2)), v]), ARMS = ['weapon', 'bow'], ALL = ['weapon', 'spell', 'bow'];
const NEW = [
  ['ownd', ARMS, 'p', ED, [20, 20]], ['ownd', ARMS, 'p', SLOW, [23, 23], [[5, 8], [10, 14]]], ['spow', ['spell'], 'p', ED, [20, 20]],
  ...ELS.flatMap(e => [['t' + e, ['spell'], 'p', BIG, slower([1.5, 2.5])], ['t' + e, ARMS, 'p', BIG, slower([3, 5])], ['t' + e, ['amulet'], 'p', seq(even(20, 7), [5, 14, 24, 42, 62, 82, 100]), slower([2, 4])], ['t' + e, ['ring', 'lamp', 'relic'], 'p', seq(even(12, 6), [14, 24, 42, 62, 82, 100]), slower([1.4, 2.4])]]),
  ['tphys', ARMS, 'p', seq(even(12, 6), [14, 24, 42, 62, 82, 100]), [1.4, 2.4]], ['tphys', ['amulet'], 'p', seq(even(10, 5), [24, 42, 62, 82, 100]), [1, 2]], ['tphys', ['ring'], 'p', [[42, 1, 3], [62, 4, 4], [82, 5, 5], [100, 6, 6]], [.7, 1.2]],
  ['armp', ['amulet'], 'p', T5([6, 11, 16, 20, 25])], ['armp', ['ring', 'charm'], 'p', T5([3, 6, 9, 12, 15])],
  ['big', ALL, 'p', seq([14, 17, 21, 26, 34], [5, 24, 62, 100, 150])], ['big', ['amulet'], 'p', seq([10, 13, 16, 20, 28], [5, 24, 62, 100, 150])], ['big', ['charm'], 'p', seq([4, 6, 8, 10, 14], [5, 24, 62, 100, 150])], ['big', ARMS, 'p', seq([20, 25, 32, 40, 50], [13, 42, 62, 100, 150]), null, [[6, 10], [8, 12]]],
  ['cast', ['spell'], 's', [[2, 8, 14], [16, 15, 22], [42, 23, 31], [82, 32, 40], [150, 41, 50]]], ['cast', ['ring', 'hands', 'lamp', 'relic'], 's', [[5, 4, 7], [24, 8, 11], [82, 12, 15], [150, 16, 20]]], ['cast', ['amulet'], 's', [[2, 5, 9], [24, 10, 16], [82, 17, 23], [150, 24, 30]]],
  ['stunp', ARMS, 's', [[6, 3, 5], [24, 6, 8], [82, 9, 11], [150, 12, 15]]], ['stunp', ['hands'], 's', [[6, 2, 3], [24, 4, 5], [82, 6, 7], [150, 8, 10]]], ['stunp', ARMS, 's', [[6, 6, 10], [24, 11, 14], [82, 15, 18], [150, 19, 23]], null, [[5, 8], [6, 10]]],
  ['aceDmg', ALL, 's', [[3, 5, 10], [24, 11, 17], [62, 18, 24], [100, 25, 30]]], ['aceDmg', ['amulet'], 's', [[3, 3, 5], [24, 6, 8], [62, 9, 11], [100, 12, 15]]], ['aceLife', ['feet', 'belt', 'body'], 's', [[3, 1, 1], [62, 2, 2], [150, 3, 3]]],
  ['aceCd', ['feet'], 's', [[4, 2, 3], [42, 4, 5], [82, 6, 7], [150, 8, 10]]], ['aceCd', ['charm'], 's', [[4, 1, 1], [42, 2, 2], [82, 3, 3], [150, 4, 5]]],
  ['cripple', ARMS, 's', [[3, 3, 5], [24, 6, 8], [82, 9, 11], [150, 12, 15]]], ['cripple', ['hands'], 's', [[3, 2, 3], [24, 4, 5], [82, 6, 7], [150, 8, 10]]], ['rend', ['hands'], 's', [[24, 6, 8], [62, 9, 12], [100, 13, 16], [150, 17, 20]]], ['rend', ARMS, 's', [[4, 4, 7], [24, 8, 13], [62, 14, 18], [100, 19, 24], [150, 25, 30]]],
  ['dodge', ['feet'], 's', [[3, 1, 2], [62, 3, 4], [150, 4, 5]]], ['dodge', ['charm'], 's', [[12, 1, 1], [62, 2, 2], [150, 2, 3]]], ['learn', ['helm'], 's', [[20, 1, 3], [50, 4, 6], [82, 7, 9], [115, 10, 12], [150, 13, 15]]],
  ['regen', ['belt', 'ring', 'body', 'relic'], 's', [[3, .1, .2], [24, .3, .4], [62, .5, .7], [100, .8, 1.4], [150, 1.5, 2]]], ['spkill', ['spell', 'ring', 'helm', 'hands', 'lamp'], 's', [[4, .4, .6], [42, .7, 1], [82, 1.1, 1.5], [150, 1.6, 2]]],
  ['leech', ARMS, 's', [[3, 2, 3], [9, 4, 5], [24, 6, 7], [82, 8, 9], [150, 10, 12]]], ['leech', ['ring'], 's', [[3, 1, 2], [24, 3, 3], [82, 4, 5], [150, 5, 7]]], ['sleech', ['spell'], 's', [[20, 1, 2], [82, 3, 5], [150, 6, 8]]], ['sleech', ['ring'], 's', [[24, 1, 1], [82, 1, 2], [150, 2, 3]]],
  ['holes', ['spell', 'body'], 's', [[30, 1, 1], [60, 1, 2], [100, 2, 3], [150, 3, 4]]], ['holes', [...ARMS, 'helm', 'offhand'], 's', [[30, 1, 1], [60, 1, 2], [100, 2, 3]]], ['acc', ['weapon', 'hands', 'bow'], 'p', [[1, 90, 135], [1, 136, 186], [1, 187, 243], [1, 244, 300]]],
  ['oflat', ARMS, 's', [[1, 1, 1], [5, 2, 3], [10, 4, 5], [16, 6, 8], [24, 9, 12], [42, 13, 18], [62, 19, 27], [82, 28, 38], [100, 39, 52]], [5, 10]],
];
// Lowering an enemy's resistance, and ignoring a part of it. Physical is worth half.
const low = (k, x = 1) => { const q = t => t.map(([l, a, b]) => [l, Math.max(1, Math.round(a * x)), Math.max(1, Math.round(b * x))]);
  NEW.push(['n' + k, x < 1 ? ARMS : ALL, 'p', q([[10, 3, 5], [24, 6, 8], [42, 9, 12], [62, 13, 16], [100, 17, 20], [150, 21, 25]]), slower([2 * x, 3 * x])], ['n' + k, ['amulet'], 'p', q([[14, 2, 3], [42, 4, 6], [82, 7, 10], [150, 11, 15]]), slower([x, 2 * x])], ['n' + k, x < 1 ? ['ring'] : ['ring', 'lamp'], 'p', q([[24, 1, 2], [62, 3, 5], [100, 6, 7], [150, 8, 10]]), slower([x, 1.4 * x])]); };
for (const e of ELS) { low(e); NEW.push(['i' + e, ALL, 's', [[14, 4, 8], [24, 9, 13], [62, 14, 18], [100, 19, 24], [150, 25, 30]]], ['i' + e, ['amulet'], 's', [[24, 4, 6], [62, 7, 10], [100, 11, 15], [150, 16, 20]]], ['i' + e, ['ring', 'lamp'], 's', [[42, 2, 4], [100, 5, 8], [150, 9, 13]]]); }
low('phys', .5);
NEW.push(['nphys', ['hands'], 'p', [[14, 1, 1], [42, 2, 2], [100, 3, 3], [150, 4, 5]], [.5, 1]], ['ias', ARMS, 's', [2, 8, 16, 24, 36, 50, 65, 82, 100, 125, 150].map((l, i) => [l, 6 + 5 * i, 10 + 5 * i])], ['ias', ['hands'], 's', [[2, 1, 4], [24, 5, 8], [50, 9, 12], [82, 13, 16], [115, 17, 20], [150, 21, 25]]], ['ias', ['charm'], 's', [[20, 1, 1], [62, 1, 2], [100, 2, 3], [150, 2, 4]]],
  ['crit', [...ALL, 'hands', 'amulet'], 's', [[2, 2, 3], [16, 4, 5], [42, 6, 8], [82, 9, 11], [150, 12, 15]]]);

// Shields, lamps and reliquaries (Oki, 29 Dec 2026): shields protect, lamps raise spells, reliquaries are in between. A shield's block is at most its base and one of these, about 55%; gems and amulets bring the rest.
NEW.push(['block', ['amulet'], 's', [[42, 2, 2], [100, 3, 4], [150, 4, 5]]], ['elite', ['offhand'], 'p', [[5, 1, 3], [42, 4, 6], [100, 7, 9], [150, 10, 12]]], ['slamRes', ['offhand'], 's', [[5, 2, 4], [42, 5, 7], [100, 8, 11], [150, 12, 15]]],
  ['spow', ['lamp'], 'p', seq(even(95), L), [10, 10]], ['skills', ['lamp', 'relic'], 'p', [[9, 1, 1], [100, 2, 2]]], ['crit', ['lamp'], 's', [[2, 1, 1], [42, 2, 3], [100, 5, 6], [150, 6, 8]]], ['critd', ['lamp'], 's', seq(even(CRITD / 2, 8), [2, 8, 15, 24, 42, 62, 82, 100]), [CRITUP / 2, CRITUP / 2]],
  ['wel', ['relic'], 'p', [[10, 1, 2], [42, 3, 4], [100, 5, 7], [150, 8, 10]]]);
const BLOCK = [[1, 3, 6], [9, 7, 9], [24, 10, 11], [42, 12, 15], [62, 14, 17], [82, 16, 19], [100, 17, 21], [150, 22, 26]]; // on shields, in the row from before

// ---------- what happens to the rows from before ----------
const GONE = new Set(['sunder', 'spellp', 'alld', 'twin', 'pstorm', 'pcold', 'pblight', ...NEW.map(n => n[0]).filter(k => !['acc', 'block', 'elite', 'slamRes', 'skills', 'critd'].includes(k))]);
const GROW = ['owna', 'fire', 'cold', 'storm', 'life', 'spirit', 'might', 'agility', 'vigour', 'focus', 'cut', 'thorns', 'rall', 'rfire', 'rcold', 'rstorm', 'rblight', 'pierce'], ATTR = ['might', 'agility', 'vigour', 'focus'];
const more = (t, lo, hi) => { const top = t.at(-1), out = [...t]; for (let k = 1; top[0] + 20 * k <= 1000; k++) out.push([top[0] + 20 * k, Math.round((top[1] + lo * k) * 10) / 10, Math.round((top[2] + hi * k) * 10) / 10]); return out; };
const grow = a => { const t = a[4].at(-1), up = a[0] === 'owna' ? [.4, .4] : a[0] === 'pierce' ? [.2, .25] : a[0] === 'life' ? [.25, .25 * 5 / 3] : [.12, .2], all = more(a[4], t[2] * up[0], t[2] * up[1]);
  // Attributes grow so that full critical chance by enemy level stays in reach with 10% to spare.
  return ATTR.includes(a[0]) ? all.map(([l, lo, hi]) => l <= 100 ? [l, lo, hi] : [l, t[1] + 7 * Math.min(5, (l - 100) / 20) + 15 * Math.max(0, (l - 200) / 20), t[2] + 12 * Math.min(5, (l - 100) / 20) + 22 * Math.max(0, (l - 200) / 20)]) : all; };
// Modifiers that never stand on one item together, and damage of one kind never next to + to all skills.
const KIND = ['tfire', 'tcold', 'tstorm', 'tblight', 'tphys'], APART = [KIND, ['leech', 'sleech'], ['aceDmg', 'aceLife', 'aceSp', 'aceCd', 'dodge'], ['find', 'gold', 'learn'], ['nfire', 'ncold', 'nstorm', 'nblight', 'nphys'], ['ifire', 'icold', 'istorm', 'iblight', 'rend'], ['stunp', 'cripple']];
export const clashes = (k, st) => APART.some(q => q.includes(k) && q.some(x => x in st)) || (k === 'skills' && KIND.some(x => x in st)) || (KIND.includes(k) && 'skills' in st);
// On weapons the strongest damage and skill modifiers are prefixes, the rest suffixes.
const SIDE = { p: ['ownd', 'spow', 'skills', ...KIND, 'big', 'acc', 'spirit', 'nfire', 'ncold', 'nstorm', 'nblight', 'nphys'], s: ['fire', 'cold', 'storm', 'critd', 'crit', 'cripple', 'ias', 'leech', 'sleech', 'cast', 'might', 'agility', 'focus', 'stunp', 'aceDmg', 'aceSp', 'rend', 'ifire', 'icold', 'istorm', 'iblight', 'pierce', 'holes', 'spkill', 'spregen'] }, WEAPON = ['weapon', 'bow', 'spell'];
const WIDER = [['cut', ['feet', 'belt']], ['spirit', ['feet']], ['find', ['belt', 'hands'], 'charm'], ...ELS.map(e => ['r' + e, ['offhand'], 'helm']),
  ['owna', ['relic'], 'offhand'], ['rall', ['relic'], 'offhand'], ['life', ['relic'], 'offhand'], ['spirit', ['lamp', 'relic'], 'amulet'], ['focus', ['lamp', 'relic'], 'amulet'], ['vigour', ['relic'], 'body'], ['spregen', ['lamp', 'relic'], 'amulet']]; // [modifier, new places, only in the row for this one]
// When the tiers of each modifier open, in item levels before or after the common steps 62, 82, 100, 120, 140 and so on (Oki, 30 Dec 2026: "stagger affixes", the strongest generally later).
// The four elements of a kind open together, because a staff turns its element without a loss (typed in sim.js).
// Half of it at 24, three quarters at 42. Low tiers, sockets, attack speed, experience and hit rating stay where they are, and what ends at 150 opens there at the latest.
export const SHIFT = {
  spirit: -8, find: -8, thorns: -8, gold: -7, rfire: -7, cripple: -6, move: -6, aceLife: -5, rcold: -5, regen: -5, vigour: -5, slamRes: -4, spregen: -4, stunp: -4, rstorm: -3, aceCd: -3, agility: -3, elite: -3, spkill: -2, hit: -2, owna: -2, big: -2, fire: -2,
  rblight: -1, might: -1, leech: -1, armp: 0, life: 0, aceDmg: 0, dodge: 0, focus: 1, cold: 1, cut: 2, oflat: 2, rend: 2, sleech: 2, dmgp: 2, block: 3, cast: 3, ifire: 3, icold: 3, istorm: 3, iblight: 3, storm: 4, rall: 4, pierce: 4, wel: 4,
  crit: 5, nfire: 5, ncold: 5, nstorm: 5, nblight: 5, critd: 6, tfire: 6, tcold: 6, tstorm: 6, tblight: 6, ownd: 7, spow: 7, tphys: 8, nphys: 8, skills: 10,
};
export const STEP = []; // STEP[row of AFFIXES][tier]: the common step a tier belongs to, before the stagger. 100 is Dread I, 120 Dread II, 200 Sovereign I, as in Own.TIERS
const staggered = (k, t) => { const by = SHIFT[k] || 0, ends = t.at(-1)[0] === 150; return t.map(([l, ...v]) => [l < 24 || (ends && l === 150 && by > 0) ? l : l + Math.round(by * (l < 42 ? .5 : l < 62 ? .75 : 1)), ...v]); };

export const BEFORE = []; // the table as it was, for items from then (refit in rebalfit.js)
BEFORE.uniques = {}; BEFORE.words = {};
// What uniques, rune words, gems and runes give of the modifiers that count differently now. Damage reduction is worth less, and spirit for a kill is a share of all spirit.
const SAME = { cut: CUT, spkill: .3 }, tenth = v => Math.max(.1, Math.round(v * 10) / 10);
function fixed(N) {
  const change = (st, keep) => { for (const k in SAME) if (st[k]) { if (keep) keep[k] = st[k]; st[k] = Array.isArray(st[k]) ? st[k].map(v => tenth(v * SAME[k])) : tenth(st[k] * SAME[k]); } };
  for (const u of N.UNIQUES) change(u[4], BEFORE.uniques[u[0]] = {}); for (const w of N.WORDS) change(w.st, BEFORE.words[w.id] = {});
  for (const r of N.RUNES) for (const at of ['weapon', 'armour', 'shield']) if (r[at]) change(r[at]);
  for (const g of Object.values(N.GEMS)) for (const at of ['weapon', 'armour', 'shield']) { change(g[at]); if (g[at].regen) g[at].regen = [.1, .2, .3, .5, .5]; }
}
export function rebal(A, RETIRED, N) {
  fixed(N);
  for (const a of A) BEFORE.push([a[0], [...a[1]], a[2], a[3], a[4], a[5]]);
  A.forEach((a, i) => { if (GONE.has(a[0]) || (a[0] === 'acc' && a[1].includes('weapon'))) { a[1] = []; RETIRED[i] = true; } else if (a[0] === 'block' && a[1].includes('offhand')) { a[3] = a[3].concat(a[3].at(-1)).slice(0, BLOCK.length); a[4] = BLOCK.map(x => [...x]); } else if (GROW.includes(a[0])) { a[4] = grow(a); while (a[5] && a[5].length < a[4].length) a[5].push(a[5].at(-1)); } });
  for (const [k, on, side, t, step, slow] of NEW) { const all = step ? more(t, ...step) : t.map(x => [...x]), row = [k, on, side, null, all]; if (slow) row.push(all.map((_, i) => slow[i < 4 ? 0 : 1])); RETIRED[A.length] = false; A.push(row); }
  for (const a of A) { if (['critd', 'fire', 'cold', 'storm'].includes(a[0])) a[2] = 's'; for (const [k, to, by] of WIDER) if (a[0] === k && a[1].length && (!by || a[1].includes(by))) a[1] = [...new Set([...a[1], ...to])]; }
  A.slice().forEach((a, i) => { if (RETIRED[i]) return; const w = a[1].filter(x => WEAPON.includes(x)), rest = a[1].filter(x => !WEAPON.includes(x)), side = SIDE.p.includes(a[0]) ? 'p' : SIDE.s.includes(a[0]) ? 's' : a[2]; if (!w.length || side === a[2]) return; if (!rest.length) { a[2] = side; return; } a[1] = rest; const row = [...a]; row[1] = w; row[2] = side; RETIRED[A.length] = false; A.push(row); });
  A.forEach((a, i) => { if (RETIRED[i]) return; const x = a[0] === 'cut' ? CUT : a[0] === 'owna' && !a[1].includes('offhand') ? OWNED : 0; if (x) { const q = TENTHS.includes(a[0]) ? 10 : 1, least = 1 / q; a[4] = a[4].map(([l, lo, hi]) => [l, Math.max(least, Math.round(lo * x * q) / q), Math.max(least, Math.round(hi * x * q) / q)]); }
    if (EVEN.has(a[0])) { const n = a[4].filter(t => t[0] <= 100).length; if (a[0] === 'critd' && !a[1].includes('lamp')) { a[4] = a[4].map(([l, lo], j) => [l, lo, even(CRITD, a[4].length)[j]]); a[4] = more(a[4], CRITUP, CRITUP); while (a[5] && a[5].length < a[4].length) a[5].push(a[5].at(-1)); } if (a[0] === 'owna') { const top = a[4][n - 1][2], q = even(top, n); a[4] = a[4].map(([l, lo, hi], j) => [l, lo, j < n ? q[j] : hi]); } a[4] = evenly(a[4]); }
    const steps = STEP[A.indexOf(a)] = a[4].map(t => t[0]); a[4] = staggered(a[0], a[4]);
    a[3] = namesOf(a[0] + (a[5] ? '-' : ''), a[2], steps); });
}
