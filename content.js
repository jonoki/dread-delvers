// Joins the numbers and the names into the tables that the rest of the game reads.
import * as N from './numbers.js';
import * as T from './names.js';
export { MOVING, ROAM, ROLL, GEAR, CORNER, STATES, COST, RESPEC, REFILL, PICK, TPS, MAX_SKILL, MAX_RULES, MAX_JOINED, ruleSlots, SUGGESTED, F, RANK, HERO, HEROES, TIERS, WET, QUEST, MERCS, LIGHTS, HIRE, MAPS, CHEST, SHRINES, NAMED_RANK, WEAPONS, DROPS, COOP, LOST, OPTIMIZE, ODDS, STASH, SHOP, CHASE, STUCK, DODGE, LORE, TRAITS, TOWN, WALK, SCENERY, LINKS } from './numbers.js';
export { STATES as STATE_TEXT, HABITS, ROLLS, TITLE, TOWNSFOLK, PLACES, ELEMENTS, ATTRS, TREES, CONDITIONS, TARGETS, ACTIONS, SLOTS, MERCS as MERC_TEXT, LIGHTS as LIGHT_TEXT, SHRINES as SHRINE_TEXT, POWERS, RARE_A, RARE_B, RARITY, AURAS, STATS, HEROES as HERO_TEXT, WEAPONS as WEAPON_TEXT } from './names.js';
const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v, k)]));
export const SKILLS = map(N.SKILLS, (s, k) => ({ ...s, req: s.at[0], needs: s.needs || [], syn: s.syn || [], name: T.SKILLS[k][0], text: l => T.SKILLS[k][1](s.v(l)), say: T.SKILLS[k][1] }));
export const MODS = { ...N.MODS }, MOD_IDS = Object.keys(T.MODS); for (const k of MOD_IDS) MODS[k] = { ...N.MODS[k], name: T.MODS[k][0], text: T.MODS[k][1] };
// The perk texts take their numbers from the settings.
export const LEVELS = { ...T.LEVELS, guard: [T.LEVELS.guard[0], T.LEVELS.guard[1].replace('10%', `${N.LORE.guard}%`)], edge: [T.LEVELS.edge[0], T.LEVELS.edge[1].replace('15%', `${N.LORE.edge}%`)], ease: [T.LEVELS.ease[0], T.LEVELS.ease[1].replace('20%', `${N.TRAITS.ease}%`)] };
export const TELLS = map(N.TELLS, (t, k) => ({ ...t, text: T.TELLS[k] }));
export const MONSTERS = map(N.MONSTERS, (m, k) => ({ ...m, name: T.MONSTERS[k] }));
export const ZONES = N.ZONES.map((z, i) => ({ ...z, name: T.ZONES[i][0], blurb: T.ZONES[i][1] })).filter(z => !z.later);
// The neighbours of each zone, the way back first: { to, shut }. The village is -1, and `shut` is the zone that has to be visited first.
{ const at = n => ZONES.findIndex(z => z.theme === n); ZONES.forEach((z, i) => { z.links = N.LINKS.filter(l => l.slice(0, 2).includes(z.theme)).map(([a, b, shut]) => ({ to: at(a === z.theme ? b : a), shut: shut ? at(shut) : null })).filter(l => l.to >= 0 || N.LINKS.some(k => k[0] === 'town' && k[1] === z.theme)).sort((a, b) => (a.shut != null) - (b.shut != null) || a.to - b.to); }); }
export const OPTIMIZE_NAMES = T.OPTIMIZE;
export const LAST = ZONES.length - 1; // the boss
// One leader per zone, in the order of the zones.
export const LEADERS = ZONES.filter(z => z.lead).map(z => ({ ...N.LEADERS.find(l => l.id === z.lead), name: T.LEADERS[z.lead] }));
export const BASES = map(N.BASES, (rows, slot) => rows.map((b, i) => [T.BASES[slot][i], ...b])); // [name, level, ...]
// What the player may know about an item before it is revealed: its rarity and its kind, such as "Unidentified rare two-handed staff".
export const kindOf = it => (it.slot === 'weapon' ? T.WEAPONS[N.BASES.weapon[it.b][4]][0] : T.SLOTS[it.slot]).toLowerCase();
export const unnamed = it => `Unidentified ${T.RARITY[it.rar].toLowerCase()} ${kindOf(it)}`;
export const AFFIXES = N.AFFIXES.map(([stat, slots, side, tiers], i) => [stat, slots, side, T.AFFIXES[i][1], tiers]);
export const UNIQUES = N.UNIQUES.map(([id, ...u]) => [T.UNIQUES[id][0], ...u, T.UNIQUES[id][1], id]);

export const NAMED = N.NAMED.map(m => ({ ...m, zone: ZONES.findIndex(z => z.theme === m.zone), name: T.NAMED[m.id][0], tale: T.NAMED[m.id][1] })).filter(m => m.zone >= 0);
