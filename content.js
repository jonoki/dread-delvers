import { rebal, plateShare, UP, SUP, POWER, TENTHS } from './rebal.js';
// Joins the numbers and the names into the tables that the rest of the game reads.
import './act2.js';
import './act3.js';
import './act3-stag-data.js';
import * as N from './numbers.js'; import { tuneSkills } from './skillbal.js';
import * as T from './names.js';
import { RANGED, BOWS, BOW_NAMES, FIRST_BOW } from './ranged-data.js'; export { RANGED };
import { ARMOUR } from './armour.js'; export { ARMOUR };
import { TURNS } from './turns-data.js'; export { TURNS };
import { CLASSGEAR, pieceOf } from './class-gear-data.js'; export { CLASSGEAR }; import { betterBase, betterPower } from './ascend-data.js'; import * as Own from './ownroll.js'; export { Own }; import * as Kinds from './kinds.js'; export { Kinds }; import * as Aim from './aimroll.js'; export { HIT, earlyHit } from './numbers.js'; Own.install(); Aim.install(); // before the tables below are made
export { DEFAULTS } from './numbers.js';
export { BEYOND, beyond, EXTRA, stepChance } from './numbers.js';
export { AVOID, AUTOGAMBLE, BUYER, SCALES, SCALING, GRADES, GAINS, EVADE, STAVES, STAFF, CRIPPLE, STRONG, SOCKETS, PULSE, MOVING, ROAM, ROLL, CUT, GEAR, PRICES, GAMBLE, CORNER, STATES, COST, HARD, RESPEC, REFILL, PICK, TPS, MAX_SKILL, MAX_RULES, MAX_JOINED, ruleSlots, SUGGESTED, F, PERIL, RANK, HERO, HEROES, TIERS, WET, QUEST, MERCS, LIGHTS, HIRE, HIRED, MAPS, CHEST, SHRINES, NAMED_RANK, WEAPONS, PACE, DROPS, LUCK, COOP, LOST, OPTIMIZE, ODDS, STASH, SHOP, CHASE, STUCK, DODGE, LORE, TRAITS, TOWN, WALK, SCENERY, LINKS } from './numbers.js';
export { HIRED_FX, GIVES, STAVES as STAFF_NAMES, STATES as STATE_TEXT, STATUS, HABITS, ROLLS, ROLL_USE, DODGES, TITLE, TOWNSFOLK, PLACES, ELEMENTS, ATTRS, TREES, CONDITIONS, TARGETS, ACTIONS, SLOTS, MERCS as MERC_TEXT, LIGHTS as LIGHT_TEXT, SHRINES as SHRINE_TEXT, POWERS, RARE_A, RARE_B, RARITY, AURAS, STATS, HEROES as HERO_TEXT, WEAPONS as WEAPON_TEXT } from './names.js';
const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
tuneSkills(N.SKILLS);
export const SKILLS = map(N.SKILLS, (s, k) => ({ ...s, req: s.at[0], needs: s.needs || [], syn: s.syn || [], name: T.SKILLS[k][0], text: l => T.SKILLS[k][1](s.v(l)), say: T.SKILLS[k][1] }));
export const MODS = { ...N.MODS }, MOD_IDS = Object.keys(T.MODS); for (const k of MOD_IDS) MODS[k] = { ...N.MODS[k], name: T.MODS[k][0], text: T.MODS[k][1] };
// The perk texts take their numbers from the settings.
export const LEVELS = { ...T.LEVELS, guard: [T.LEVELS.guard[0], T.LEVELS.guard[1].replace('10%', `${N.LORE.guard}%`)], edge: [T.LEVELS.edge[0], T.LEVELS.edge[1].replace('25%', `${N.LORE.edge}%`)], ease: [T.LEVELS.ease[0], T.LEVELS.ease[1].replace('20%', `${N.TRAITS.ease}%`)] };
// The special effects by id: `item` is the name of what brings it, say(v) the text with a number or a range in it.
export const EFFECTS = map(N.EFFECTS, (e, id) => { const [name, text] = T.EFFECTS[id]; return { ...e, id, name, item: T.UNIQUES[e.from]?.[0] || T.WORDS[e.from], say: v => text(v, e) + (e.cool ? T.COOLDOWN(e.cool) : '') + '.' }; });
export const TELLS = map(N.TELLS, (t, k) => ({ ...t, text: T.TELLS[k] }));
export const MONSTERS = map(N.MONSTERS, (m, k) => ({ ...m, name: T.MONSTERS[k] }));
export const ZONES = N.ZONES.map((z, i) => ({ ...z, name: T.ZONES[i][0], blurb: T.ZONES[i][1] })).filter(z => !z.later);
// The neighbours of each zone, the way back first: { to, shut }. The village is -1, and `shut` is the zone that has to be visited first.
{ const at = n => ZONES.findIndex(z => z.theme === n); ZONES.forEach((z, i) => { z.links = N.LINKS.filter(l => l.slice(0, 2).includes(z.theme)).map(([a, b, shut]) => ({ to: at(a === z.theme ? b : a), shut: shut ? at(shut) : null })).filter(l => l.to >= 0 || N.LINKS.some(k => k[0] === 'town' && k[1] === z.theme)).sort((a, b) => (a.shut != null) - (b.shut != null) || a.to - b.to); }); }
export const OPTIMIZE_NAMES = T.OPTIMIZE;
export const LAST = ZONES.findIndex(z => z.boss); // the first act's boss
// The level of zone number z at a peril, and the way back: the peril that a level belongs to, in parts too.
const { PERIL: P } = N, stepAt = p => P.steps[p - 2] ?? 1, lastOf = p => { let l = ZONES.at(-1).lvl; for (let q = 2; q <= p; q++) l += Math.round(stepAt(q) * ZONES.length); return l; };
P.full = 2; while (lastOf(P.full) <= P.cap) P.full++;
export const perilLevel = (z, p) => p >= P.full ? P.cap + p - P.full : p <= 1 ? ZONES[z].lvl : lastOf(p - 1) + Math.round(stepAt(p) * (z + 1));
export const perilOf = lvl => { if (lvl >= P.cap) return Math.max(P.full + lvl - P.cap, 1); let p = 1; while (p + 1 < P.full && perilLevel(0, p + 1) <= lvl) p++; const a = perilLevel(0, p), b = perilLevel(0, p + 1); return p + Math.max(0, Math.min(1, (lvl - a) / (b - a))); };
export const END = ZONES.length - 1; // the last zone there is
export const bossy = m => MONSTERS[m.kind]?.ai === 'boss';
// One leader per zone, in the order of the zones.
export const LEADERS = ZONES.filter(z => z.lead).map(z => ({ ...N.LEADERS.find(l => l.id === z.lead), name: T.LEADERS[z.lead] }));
const META = {}; // what each row is made from, see ownroll.js
const kindAt = (root, n, all) => root < n ? root : n + all.slice(0, root).filter((b, i) => i >= n && Kinds.PLACES.some(s => Kinds.KINDS[s].slice(n).some(k => k[0] === b[0]))).length; // which entry of KINDS a plain row is
const build = (rows, slot, title) => { // [name, level, ...]
  const all = rows.map((b, i) => [title[i], ...b]), M = N.MAKES; if (rows.length < 2) return all; // rings, amulets and charms have no makes
  for (let k = 1; k <= M.count; k++) rows.forEach((b, i) => {
    const l = b[0] + M.up * k, x = slot === 'weapon' ? M.weapon(l) / M.weapon(b[0]) : M.armour(l) / M.armour(b[0]), up = n => Math.round(n * x);
    all.push([`${T.MAKES[k - 1]} ${title[i]}`, l, ...(slot === 'weapon' ? [up(b[1]), up(b[2]), b[3], b[4], ...(b[5] ? [Math.round(b[5] * (1 + .45 * k))] : [])] : [up(b[1]), ...(b[2] ? [b[2] + M.block * k] : [])])]);
  });
  // The swords and their makes. The last number says which picture they have.
  if (slot === 'weapon') for (let k = 0; k <= M.count; k++) N.SWORDS.forEach(([lvl, lo, hi, aps, type], i) => { const l = lvl + M.up * k, x = M.weapon(l) / M.weapon(lvl); all.push([`${k ? T.MAKES[k - 1] + ' ' : ''}${T.SWORDS[i]}`, l, Math.round(lo * x), Math.round(hi * x), aps, type, 0, i % 4 + 1]); });
  if (RANGED && slot === 'weapon') for (let k = 0; k <= M.count; k++) BOWS.forEach(([lvl, lo, hi, aps, type], i) => { const l = lvl + M.up * k, x = M.weapon(l) / M.weapon(lvl); all.push([`${k ? T.MAKES[k - 1] + ' ' : ''}${BOW_NAMES[i]}`, l, Math.round(lo * x), Math.round(hi * x), aps, type, 0, i % 4 + 1]); });
  const top = T.MAKES[M.count - 1], last = T.MAKES[M.last - 1]; // the last make, from the one below it
  for (const b of all.filter(b => b[0].startsWith(top + ' '))) { const l = b[1] + M.up, f = slot === 'weapon' ? M.weapon : M.armour, up = n => Math.round(n * f(l) / f(b[1])), c = [...b]; c[0] = last + b[0].slice(top.length); c[1] = l; c[2] = up(b[2]); if (slot === 'weapon') { c[3] = up(b[3]); if (b[6]) c[6] = Math.round(b[6] * 1.2); } else if (b[3]) c[3] = b[3] + M.block; all.push(c); }
  const kinds = Kinds.KINDS.on && Kinds.KINDS[slot], ref = kinds && Kinds.REF[slot];
  if (kinds) { // the types that came later, behind every row there was
    const add = kinds.slice(rows.length).map(([name, , , l], i) => [name, l, rows[rows.findIndex(b => b[0] === l)][1]]);
    for (let k = 0; k <= M.last; k++) for (const b of add) { const l = b[1] + M.up * k; all.push([`${k ? T.MAKES[(k === M.last ? M.last : k) - 1] + ' ' : ''}${b[0]}`, l, Math.round(b[2] * M.armour(l) / M.armour(b[1]))]); }
  }
  Own.even(all, slot, M, T.MAKES, ref); const meta = META[slot] = Own.tiers(all, slot, M, T.MAKES, ref);
  if (kinds) { all.forEach((b, i) => { b[2] = Math.max(1, Math.round(b[2] * Kinds.KINDS.early[kinds[kindAt(meta.roots[i], rows.length, all)][2]])); });
    for (const i in meta.late) { const [, who, how] = kinds[kindAt(+i, rows.length, all)]; meta.late[i][2] = Math.round(Own.place(ref, M) * Kinds.MEAN * Kinds.KINDS.armor[who][how]); } }
  if (slot !== 'weapon') for (const b of all) if (b[2]) b[2] = Math.max(1, Math.round(b[2] * plateShare(slot, b[1])));
  return all;
};
export const BASES = map(N.BASES, (rows, slot) => build(rows, slot, T.BASES[slot]));
// Lamps and reliquaries (Oki, 29 Dec 2026) stand behind the shields in the same list: [name, level, armor, block, kind, percent less elemental damage]. A shield has no kind.
for (const [kind, rows] of Object.entries(N.HELD.rows)) {
  const shields = META.offhand, at = BASES.offhand.length, all = build(rows, 'offhand', T.HELD[kind].bases), m = META.offhand, late = {}; META.offhand = shields;
  for (const b of [...all, ...Object.values(m.late)]) { b[3] = 0; b[4] = kind; b[5] = kind === 'relic' ? N.HELD.wel(b[1]) : 0; }
  for (const i in m.late) late[+i + at] = m.late[i]; BASES.offhand.push(...all); Object.assign(shields.late, late);
  shields.roots.push(...m.roots.map(i => i + at)); for (const k of ['old', 'spare', 'top']) shields[k].push(...m[k]);
}
// The shield for casters stands behind those, a copy of one plain shield in every make: [..., 6: 'vesper']. It is a shield in everything else, so it has no kind.
{
  const l = BASES.offhand, m = META.offhand, V = N.VESPER, at = l.length, from = m.roots.map((r, i) => i).filter(i => m.roots[i] === V.like), swap = s => s.replace(l[V.like][0], T.VESPER);
  const copy = b => { const c = [...b]; c[0] = swap(b[0]); c[2] = Math.round(b[2] * V.armor); c[4] = undefined; c[5] = 0; c[6] = 'vesper'; return c; }, rows = from.map(i => copy(l[i]));
  m.late[at] = copy(m.late[V.like]); m.roots.push(...from.map(() => at)); m.old.push(...from.map(i => swap(m.old[i]))); for (const k of ['spare', 'top']) m[k].push(...from.map(i => m[k][i])); l.push(...rows);
}
export const { HELD } = T;
// The kind of an offhand item, 'offhand' for a shield. For any other item its slot. tagAt: the kind of item a modifier asks for.
export const offhandKind = it => it.slot === 'offhand' && BASES.offhand[it.b]?.[4] || it.slot;
export const tagAt = (slot, b) => { const arm = slot === 'weapon' && BASES.weapon[b]?.[5]; return arm ? ['staff', 'wand'].includes(arm) ? 'spell' : arm === 'bow' ? 'bow' : slot : offhandKind({ slot, b }); };
// What to call the place of an item: a shield, a lamp or a reliquary by its kind.
export const slotOf = it => T.HELD[offhandKind(it)]?.name || T.SLOTS[it.slot];
// The base of an item with its numbers. Below item level 100 they are those of its row, from there on those of the common tier.
const late = it => META[it.slot] && Own.isLate(it, META[it.slot]) && META[it.slot].late[META[it.slot].roots[it.b]];
export const rawBase = it => betterBase(it, plainBase(it)); // a Celestial item has a better one
const plainBase = it => { const l = late(it); if (!l) return BASES[it.slot][it.b]; const at = Own.startOf(Math.max(Own.TIERS.from, it.il)), x = Math.pow(UP, (at - 100) / 20) * (it.slot === 'weapon' ? 1 : Own.lift(at) / Own.lift(Own.TIERS.from) * plateShare(it.slot, at)); if (x === 1) return l; const c = [...l]; for (const i of it.slot === 'weapon' ? [2, 3] : [2]) if (c[i]) c[i] = Math.round(c[i] * x); return c; };
// Spell power of a weapon's base, fixed for each tier like its damage.
export const spellBase = it => betterPower(it, plainPower(it)), plainPower = it => { const l = late(it), at = l ? Own.startOf(Math.max(Own.TIERS.from, it.il)) : BASES.weapon[it.b][1]; return Math.round(POWER.at(Math.min(100, at)) * POWER.of[BASES.weapon[it.b][5]] * Math.pow(SUP, Math.max(0, at - 100) / 20)); };
// Spell power of a lamp, a share of a staff's.
export const lampBase = it => betterPower(it, plainLamp(it)), plainLamp = it => { const l = late(it), at = l ? Own.startOf(Math.max(Own.TIERS.from, it.il)) : BASES.offhand[it.b][1]; return Math.max(1, Math.round(POWER.at(Math.min(100, at)) * N.HELD.lamp * Math.pow(SUP, Math.max(0, at - 100) / 20))); };
// The same with the item's own base roll, it.br. SPANS: how far the base of each row rolls.
const SPANS = map(BASES, (all, slot) => Own.spans(all, slot)), WIDE = [1 - Own.BASE.top, 1 + Own.BASE.top]; export const spanOf = it => late(it) && it.slot !== 'weapon' ? WIDE : SPANS[it.slot][it.b];
export const baseOf = it => Own.based(rawBase(it), spanOf(it), it.br);
// The tier of an item's base, such as "Dread II", or ''. rootName: the base without it.
export const tierOf = it => META[it.slot] ? Own.tierName(it, META[it.slot], BASES[it.slot][it.b]) : '', tierEndOf = it => META[it.slot] ? Own.tierEnd(it, META[it.slot], BASES[it.slot][it.b]) : it.il;
export const rootName = it => it.sk ? pieceOf(N.SKILLS[it.sk[0]].hero, it.slot) : BASES[it.slot][META[it.slot]?.roots[it.b] ?? it.b][0], fullName = it => `${tierOf(it)} ${rootName(it)}`.trim(), oldName = it => META[it.slot]?.old[it.b] ?? BASES[it.slot][it.b][0];
// The rows an item of this level can come from: the three newest, or from the common tiers on every base there is.
export const dropRows = (slot, il, fits = () => true, all = false) => { const m = META[slot], l = BASES[slot].map((b, i) => i).filter(i => BASES[slot][i][1] <= il + 1 && !m?.spare[i] && fits(BASES[slot][i])).sort((x, y) => BASES[slot][x][1] - BASES[slot][y][1]); if (all) return l; if (m && il >= Own.TIERS.from) return l.filter(i => m.top[i]);
  return Kinds.KINDS.on && Kinds.PLACES.includes(slot) ? l.filter((i, n) => !l.slice(n + 1).some(j => m.roots[j] === m.roots[i])) : slot !== 'offhand' ? l.slice(-3) : [undefined, 'lamp', 'relic', 'vesper'].flatMap(k => l.filter(i => (BASES.offhand[i][6] || BASES.offhand[i][4]) === k).slice(k === 'vesper' ? -1 : -3)); }; // the newest of every type, two for each attribute, and the newest shields, lamps and reliquaries, and the newest shield for casters
// Which type an armor piece is: [name, attribute, 'light' or 'heavy', level], or null.
export const rootOf = it => { const r = META[it.slot]?.roots[it.b] ?? it.b; return Kinds.KINDS.on && Kinds.PLACES.includes(it.slot) ? kindAt(r, N.BASES[it.slot].length, BASES[it.slot]) : r; };
export const typeOf = it => Kinds.kindOf(it.slot, rootOf(it));
// The least and most a modifier rolls in a tier at an item level.
export const spanAt = (stat, t, il) => { if (stat !== 'acc') return TENTHS.includes(stat) ? [t[1], t[2]] : [Math.round(t[1]), Math.round(t[2])]; const x = Aim.grown(stat, il); return Aim.least(stat, [Math.round(t[1] * x), Math.round(t[2] * x)]); }; // only hit rating grows with the item level by itself, the others have tiers for it
// What a staff adds by itself: its kind of damage, and the least and most of the bonus at an item level.
export const staffEl = it => it?.own ? Object.keys(N.STAVES).find(e => N.STAVES[e] in it.own) || null : null;
export const staffRange = (il, arm = 'staff') => { const [a, b] = N.STAFF.top, part = arm === 'wand' ? N.STAFF.wand / 100 : 1; return [Math.min(a, Math.round(N.STAFF.lo(il))), Math.min(b, Math.round(N.STAFF.hi(il)))].map(n => Math.round(n * part)); };
// The weapons whose plain attack is a bolt, each with a kind of damage of its own.
export const CASTER = ['staff', 'wand'];
// The name of the base, with the kind of staff in front.
export const baseName = it => { const el = staffEl(it), n = fullName(it); return el ? `${T.STAVES[el]} ${n}` : n; };
// What the player may know about an item before it is revealed: its rarity and its kind, such as "Unidentified rare two-handed staff".
export const kindOf = it => (it.slot === 'weapon' ? T.WEAPONS[BASES.weapon[it.b][5]][0] : slotOf(it)).toLowerCase();
export const unnamed = it => `Unidentified ${T.RARITY[it.rar].toLowerCase()} ${kindOf(it)}`;
const H = N.HIGHER, sort = k => Object.keys(H.kinds).find(s => H.kinds[s].includes(k)) || 'some';
const higher = (stat, tiers) => { if (H.never.includes(stat)) return tiers; const out = [...tiers], [, , top] = tiers.at(-1); H.at.forEach((l, i) => { const lo = out.at(-1)[2] + 1, x = H[sort(stat)][i]; if (sort(stat) !== 'step') out.push([l, lo, Math.max(lo, Math.round(top * x))]); else if (top + x > out.at(-1)[2]) out.push([l, top + x, top + x]); }); return out; };
const titles = (names, side, more) => [...names, ...more.map(t => T.HIGHER[H.at.indexOf(t[0])])].map((h, i) => i < names.length ? h : side === 'p' ? `${h} ${names.at(-1)}` : names.at(-1).replace(/^of (the )?/, `of the ${h} `));
// A row can end with what it costs: the range of slower attacks for each tier.
export const RETIRED = N.AFFIXES.map(a => Own.RETIRED.includes(a)); // by row
export const AFFIXES = N.AFFIXES.map(([stat, slots, side, tiers, slow], i) => { const all = higher(stat, tiers), names = T.AFFIXES[i][1].slice(0, tiers.length); return [stat, slots, side, titles(names, side, all.slice(tiers.length)), all, ...(slow ? [all.map((t, k) => slow[Math.min(k, slow.length - 1)])] : [])]; });
// The row a modifier of an item came from. `ti.slow` names the modifier that brought the slower attacks.
export const affixOf = (it, k, tag) => AFFIXES.find(a => a[0] === k && a[1].includes(tag) && !!a[5] === (it.ti?.slow === k));
// How good a roll is next to the best one, from 0 to 1. With slower attacks, a fifth of it is how little they slow.
export const worthOf = (a, ti, v, best, slow) => { const n = Math.min(1, v / best); return a[5] ? n * .8 + .2 * a[5][ti][0] / slow : n; };
// Items from before the weapon classes get today's name.
export const renamed = name => { for (const k in T.RENAMED) if (name?.includes(k)) name = name.replace(k, T.RENAMED[k]); return name; };
// The tiers an item of this level can roll: only the latest few, so better places bring better finds.
export const openTiers = (tiers, il) => tiers.map((t, i) => i).filter(i => tiers[i][0] <= il).slice(-H.recent);
// The same for a modifier that is on an item already: one from before the rebalance can have a modifier that opens later now, in its first tier.
export const tiersOn = (tiers, il) => { const l = openTiers(tiers, il); return l.length ? l : [0]; };
// The better makes of a unique: the row of its base, and the range of each stat.
export const uniqueMake = (u, il) => Math.max(0, Math.min(H.at.length, Math.floor((il + 1 - u[3]) / N.MAKES.up)));
// Four uniques became cloth. Copies found before that keep their plate.
export const baseFits = (u, k, b) => uniqueBase(u, k) === b || (u[2] < 2 && Kinds.KINDS.on && ['the-cold-shoulder', 'the-greedy-hearth', 'hat-full-of-crows', 'the-tenant-below'].includes(u[6]) && uniqueBase([...u.slice(0, 2), 2], k) === b);
export const uniqueBase = (u, k) => { if (k > N.MAKES.count) { const i = (META[u[1]]?.old || []).indexOf(`${T.MAKES[N.MAKES.last - 1]} ${BASES[u[1]][u[2]][0]}`); return i < 0 ? u[2] : i; } if (u[1] === 'weapon' && u[2] >= FIRST_BOW) return u[2] + BOWS.length * k; const n = N.BASES[u[1]].length; return u[2] + (BASES[u[1]].length > n ? n * k : 0); };
export const uniqueStats = (u, k, il = 0) => map(u[4], ([lo, hi], s) => { const x = Aim.grown(s, il) * (k && N.GROWS.includes(s) ? H[sort(s) === 'step' ? 'some' : sort(s)][k - 1] : 1); const q = TENTHS.includes(s) ? 10 : 1; return [Math.round(lo * x * q) / q, Math.round(hi * x * q) / q]; });
export const UNIQUES = N.UNIQUES.map(([id, ...u]) => [T.UNIQUES[id][0], ...u, T.UNIQUES[id][1], id]);

export const NAMED = N.NAMED.map(m => ({ ...m, zone: ZONES.findIndex(z => z.theme === m.zone), name: T.NAMED[m.id][0], tale: T.NAMED[m.id][1] })).filter(m => m.zone >= 0);
export { META };
rebal(AFFIXES, RETIRED, N);
