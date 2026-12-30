import { clashes } from './rebal.js';
// Percent rolls that count for their own item only (Oki, 29 Dec 2026): "of this weapon" raises that weapon's damage, "of this item" that piece's armor, before anything else is counted.
// Amulets and charms can raise the total damage or the total armor of the hero instead, never both, or a little of both with one roll. Rings can raise total armor.
// Stats: ownd, owna: percent of the own item. alld, armp: percent of the total. twin: percent of total damage, and OWN.pair times as much of total armor.
import * as N from './numbers.js';
import * as T from './names.js';

export const OWN = {
  pair: 3, // armor percent for each damage percent of a combined roll
  // How far own rolls go past their last early tier, at the levels of HIGHER. They don't grow past item level 100, because the item itself does.
  higher: { ownd: [1.08, 1.16, 1.24, 1.34, 1.46], owna: [1.2, 1.45, 1.7, 2, 2.3] },
  weapon: [[1, 8, 16], [5, 17, 29], [10, 30, 44], [16, 45, 58]],
  slowed: [[1, 16, 25], [5, 30, 42], [10, 48, 62], [16, 66, 80]],
  armour: [[1, 8, 18], [5, 19, 35], [10, 36, 55], [16, 56, 75]],
  shield: [[1, 8, 18], [8, 19, 75]],
  // What uniques, rune words and stones keep of the numbers they had when these percents were added to those of attributes and talents.
  unique: { ownd: .6, owna: .7 },
  // How much more armor the bases of better armor have than the plain table says: [item level, times]. In between it goes in a straight line.
  lift: [[1, 1], [36, 1], [100, 1.8], [190, 5.2], [1000, 6.5]],
};
export const ONE = ['alld', 'armp', 'twin']; // an item has one of these at most
// Armor pieces roll their base too, evenly between so far below and so far above the table, below item level 100 at most a little into the range of the next better base. Weapons keep the damage of their base (Oki, 29 Dec 2026).
export const BASE = { armour: .12, least: .05, top: .1 };
// The tiers of a base (Oki, 29 Dec 2026). Below `from` a base keeps its own levels, 20 apart, and is named after the band it falls in. From there on every base has the same tier at the same item level, a new one every `every` levels, and the last name goes on without end.
export const TIERS = { from: 100, every: 20, early: ['Tempered', 21], late: [['Dread', 5], ['Sovereign', 5], ['Ageless', Infinity]],
  apart: [1, 1.015, 1.03, 1.045] }; // how far the armors of a place differ from there on, from the lightest to the heaviest. Shields the other way round, because heavier ones block more.
const roman = n => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, t]) => { while (n >= v) { s += t; n -= v; } return s; }, '');
export const stepOf = il => Math.floor((il - TIERS.from) / TIERS.every), startOf = il => TIERS.from + TIERS.every * stepOf(il); // which of the common tiers, from 0, and the item level it starts at
export const lateName = il => { let n = stepOf(il); for (const [name, count] of TIERS.late) { if (n < count) return `${name} ${roman(n + 1)}`; n -= count; } };
export const earlyName = l => l >= TIERS.early[1] ? `${TIERS.early[0]} ${roman(Math.floor((l - 1) / TIERS.every))}` : '';
// Makes a list of bases ready: which plain base each row comes from, today's name, and the rows of the common tiers. Rows never move, because items are saved with the number of theirs.
export function tiers(all, slot, M, makes, ref) {
  const plain = b => makes.reduce((n, m) => n.startsWith(m + ' ') ? n.slice(m.length + 1) : n, b[0]), old = all.map(b => b[0]), made = all.map(b => makes.some(m => b[0].startsWith(m + ' '))), roots = all.map(b => all.findIndex((x, i) => !made[i] && x[0] === plain(b)));
  const late = {}, best = i => all.filter((b, j) => roots[j] === i).reduce((a, b) => b[1] > a[1] ? b : a), first = all.filter((b, i) => !made[i]).sort((a, b) => a[1] - b[1]);
  all.forEach((b, i) => { if (made[i] || !b[1]) return; const c = [...best(i)]; c[0] = b[0]; c[1] = TIERS.from;
    if (slot === 'weapon') { const x = dpsOf(all, b[5], M, made) * M.weapon(TIERS.from) / dps(c); c[2] = Math.round(c[2] * x); c[3] = Math.round(c[3] * x); if (c[6]) c[6] = Math.max(...all.filter(x => x[5] === b[5]).map(x => x[6] || 0)); }
    else { const n = first.indexOf(b), top = ref || first.at(-1); c[2] = Math.round(top[2] / M.armour(top[1]) * M.armour(TIERS.from) * lift(TIERS.from) * TIERS.apart[slot === 'offhand' ? first.length - 1 - n : n]); } late[i] = c; });
  if (slot !== 'weapon') for (const b of all) b[2] = Math.round(b[2] * lift(b[1])); // better armor protects more than its level alone would give
  const spare = all.map(b => b[1] >= TIERS.from); // the last make of a late base comes when the common tiers begin, so it is the same as those and nothing drops it
  all.forEach((b, i) => { if (made[i]) b[0] = `${spare[i] ? lateName(TIERS.from) : earlyName(b[1])} ${all[roots[i]][0]}`; if (spare[i]) b[1] = TIERS.from; });
  return { roots, old, late, spare, top: all.map((b, i) => !spare[i] && !all.some((x, j) => !spare[j] && roots[j] === roots[i] && x[1] > b[1])) };
}
// Whether an item has one of the common tiers, the name of its tier, and the last item level of it.
export const isLate = (it, meta) => it.il >= TIERS.from || meta.spare[it.b];
export const tierName = (it, meta, b) => !b[1] ? '' : isLate(it, meta) ? lateName(Math.max(TIERS.from, it.il)) : meta.roots[it.b] === it.b ? '' : earlyName(b[1]);
export const tierEnd = (it, meta, b) => isLate(it, meta) ? startOf(Math.max(TIERS.from, it.il)) + TIERS.every - 1 : Math.max(it.il, Math.min(TIERS.from - 1, TIERS.every * Math.ceil(b[1] / TIERS.every)));
const PLATED = ['offhand', 'helm', 'body', 'hands', 'belt', 'feet'];
export const keyOf = (slot, k) => slot === 'weapon' && k === 'dmgp' ? 'ownd' : PLATED.includes(slot) && k === 'defp' ? 'owna' : k;
export const lift = l => { const t = OWN.lift, i = Math.max(0, t.findLastIndex(x => x[0] <= l)), [a, x] = t[i], [b, y] = t[i + 1] || [a + 1, x]; return x + (y - x) * Math.min(1, (l - a) / (b - a)); };
const dps = b => (b[2] + b[3]) / 2 * b[4];
// The damage a second that a class of weapons usually has for its level.
const dpsOf = (all, arm, M, made) => { const q = all.filter((b, i) => b[5] === arm && !made[i] && b[1] >= 8).map(b => dps(b) / M.weapon(b[1])).sort((a, b) => a - b); return q[q.length >> 1]; };
// Makes used to start below the best plain base, so better levels brought worse armor. Now every one is as strong as its level says, measured by the best plain base (armor) or the usual damage a second of its class (weapons).
// ref: the plain base to measure armor by, instead of the best one.
export const place = (ref, M) => ref[2] / M.armour(ref[1]) * M.armour(TIERS.from) * lift(TIERS.from);
export function even(all, slot, M, makes, ref) {
  const made = b => makes.some(m => b[0].startsWith(m + ' ')), first = l => l.reduce((a, b) => b[1] > a[1] ? b : a);
  if (slot !== 'weapon') { const top = ref || first(all.filter(b => !made(b))), v = top[2] / M.armour(top[1]); for (const b of all) if (made(b)) b[2] = Math.round(v * M.armour(b[1])); return all; }
  for (const arm of new Set(all.map(b => b[5]))) {
    const l = all.filter(b => b[5] === arm), plain = l.filter(b => !made(b)), c = dpsOf(all, arm, M, all.map(made));
    for (const b of l) if (made(b)) { const x = c * M.weapon(b[1]) / dps(b); b[2] = Math.round(b[2] * x); b[3] = Math.round(b[3] * x); }
    const top = first(plain); if (top[6]) { const at = l.filter(b => b[0].endsWith(' ' + top[0]) || b === top).sort((a, b) => a[1] - b[1]); for (const b of l) if (made(b)) { const i = Math.max(0, at.findLastIndex(x => x[1] <= b[1])), a = at[i], z = at[i + 1]; if (z && b !== a) b[6] = Math.round(a[6] + (z[6] - a[6]) * (b[1] - a[1]) / (z[1] - a[1])); } }
  }
  return all;
}
// How far the base of each row rolls, as [least, most] next to the number in the table.
export function spans(all, slot) {
  if (slot === 'weapon') return all.map(() => [1, 1]); const l = [...new Set(all.map(b => b[2]))].sort((a, b) => a - b);
  return all.map(b => { const v = b[2], i = l.indexOf(v); if (!v) return [1, 1]; const w = Math.max(1, Math.min(v * BASE.armour, Math.max(v * BASE.least, Math.min(...[l[i - 1], l[i + 1]].filter(x => x).map(x => Math.ceil(Math.abs(x - v) / 2) - 1))))); return [Math.round(v - w) / v, Math.round(v + w) / v]; });
}
// A base with its roll x, 0 to 100. Items from before have none, and the number of the table, which is the middle.
export function based(b, [lo, hi], x) { if (x == null || lo === hi || !b[2]) return b; const f = x < 50 ? lo + (1 - lo) * x / 50 : 1 + (hi - 1) * (x - 50) / 50, c = [...b]; c[2] = Math.max(1, Math.round(c[2] * f)); return c; }
// The roll of a new item's base, from where the luck of finds stands, without using any of it up.
export const baseLuck = s => { let z = (s[0] ^ Math.imul(s[1], 0x85ebca6b) ^ Math.imul(s[2], 0xc2b2ae35) ^ s[3]) >>> 0; z = Math.imul(z ^ z >>> 16, 0x9e3779b1); z = Math.imul(z ^ z >>> 13, 0x85ebca6b); return ((z ^ z >>> 16) >>> 0) % 101; };
// The armor and the damage of an item with its own percents. st: everything the item gives, b: its base with the numbers of its level.
export const plate = (b, st) => Math.round(b[2] * (1 + (st.owna || 0) / 100)), edge = (b, st) => [b[2], b[3]].map(v => Math.round((v * (1 + (st.ownd || 0) / 100) + (st.oflat || 0)) * 10) / 10);
// The two halves of a combined roll go to the totals.
export const pooled = s => { s.more += s.alld + s.twin; s.defp += s.armp + OWN.pair * s.twin; };
// Whether a modifier can't join the ones an item has.
export const clash = (k, st) => clashes(k, st) || ONE.includes(k) && ONE.some(x => x in st);
export const OLD = { tiers: {}, uniques: {}, words: {} }; // the ranges before, for items from then

const ROWS = [
  [['armp', ['amulet'], 'p', [[2, 6, 9], [12, 10, 15], [30, 16, 21], [60, 22, 28], [90, 29, 36]]], ['Warding', 'Sheltering', 'Bulwark', 'Rampart', 'Citadel']],
  [['armp', ['ring'], 'p', [[2, 4, 6], [12, 7, 10], [30, 11, 14], [60, 15, 19], [90, 20, 24]]], ['Warding', 'Sheltering', 'Bulwark', 'Rampart', 'Citadel']],
  [['armp', ['charm'], 'p', [[1, 2, 4], [12, 5, 7], [30, 8, 10], [60, 11, 12], [90, 13, 15]]], ['Warding', 'Sheltering', 'Bulwark', 'Rampart', 'Citadel']],
  [['alld', ['amulet'], 'p', [[2, 2, 3], [12, 4, 5], [30, 6, 7], [60, 8, 9], [90, 10, 12]]], ['Baleful', 'Ruinous', 'Merciless', 'Doom-Bringing', 'World-Ending']],
  [['alld', ['charm'], 'p', [[1, 1, 1], [12, 2, 2], [30, 3, 3], [60, 4, 4], [90, 5, 5]]], ['Baleful', 'Ruinous', 'Merciless', 'Doom-Bringing', 'World-Ending']],
  [['twin', ['amulet'], 'p', [[4, 1, 1], [12, 2, 2], [30, 3, 3], [60, 4, 4], [90, 5, 5]]], ['Veteran', 'Champion', 'Warlord', 'Conquering', 'Undefeated']],
  [['twin', ['charm'], 'p', [[4, 1, 1], [60, 2, 2]]], ['Veteran', 'Warlord']],
];
export const RETIRED = []; // rows that nothing rolls any more. They stay, because items have them.
const times = (o, x) => o.map(v => Math.max(1, Math.round(v * x)));
const swap = (st, slot, old) => { const o = {}; for (const k in st) { const n = keyOf(slot, k); if (n !== k) old[k] = st[k]; o[n] = n === k ? st[k] : times([].concat(st[k]), OWN.unique[n]); if (n !== k && !Array.isArray(st[k])) o[n] = o[n][0]; } return o; };
// Runs once, after all other tables are together.
let done = false;
export function install() {
  if (done) return; done = true;
  for (const a of N.AFFIXES) {
    const weapon = a[1].includes('weapon'), shield = a[1].includes('offhand');
    if (a[0] === 'dmgp' && weapon) { const k = a[4] ? 'slowed' : 'weapon'; OLD.tiers[k] = a[3]; a[0] = 'ownd'; a[3] = OWN[k]; }
    else if (a[0] === 'dmgp' && a[1].includes('charm')) RETIRED.push(a);
    else if (a[0] === 'defp') { const k = shield ? 'shield' : 'armour'; OLD.tiers[k] = a[3]; a[0] = 'owna'; a[3] = OWN[k]; }
  }
  N.AFFIXES.forEach((a, i) => { if (T.AFFIXES[i]) T.AFFIXES[i][0] = a[0]; });
  for (const [row, words] of ROWS) { N.AFFIXES.push(row); T.AFFIXES.push([row[0], words]); }
  for (const u of N.UNIQUES) u[4] = swap(u[4], u[1], OLD.uniques[u[0]] = {});
  for (const w of N.WORDS) w.st = swap(w.st, w.on.some(x => N.WEAPONS[x]) ? 'weapon' : w.on[0], OLD.words[w.id] = {});
  for (const s of N.RUNES) for (const [where, slot] of [['weapon', 'weapon'], ['shield', 'offhand']]) if (s[where]) s[where] = swap(s[where], slot, {});
  for (const k in OWN.higher) { N.HIGHER[k] = OWN.higher[k]; N.HIGHER.kinds[k] = [k]; } N.HIGHER.never.push(...ONE); N.GROWS.push('ownd', 'owna'); Object.assign(N.ODDS.rare, { alld: 6, armp: 7, twin: 5 });
  const more = v => String(v).replace(/[\d.]+/g, n => String(+(OWN.pair * n).toFixed(1)));
  Object.assign(T.STATS, { ownd: v => `+${v}% damage of this weapon`, owna: v => `+${v}% armor of this item`, alld: v => `+${v}% total damage`, armp: v => `+${v}% total armor`, twin: v => `+${v}% total damage and +${more(v)}% total armor` });
}
