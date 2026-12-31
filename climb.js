// How a hero climbs through the perils, and how long a beaten boss stays away (Oki, 30 Dec 2026). All numbers are in CLIMB. Nothing from sim.js and no screen code in here.
//
// Perils whose zones are still below the highest hero level: every zone and every boss in order, in that peril, and the last boss opens one more peril.
// From the first peril on where all zones have that level: the first zone of each act is open, the others open one by one, and beating any boss there opens every zone of that peril
//   and more perils: 1, with all four scores at A 3, without taking any damage 5. The best one counts, they don't add up. It counts from the peril the boss was beaten in.
// A beaten boss is gone for a while, in every peril at once. Each cleared zone without a boss makes the wait shorter.
//
// On the hero: trail { peril: a bit for each zone cleared there }, whole (perils up to this one were open before these rules and stay open completely),
//   rests { zone: { at, lvl } }: the tick at which its boss is back, and the level of its zone when it was beaten.
import { ZONES, HERO, TPS, perilLevel } from './content.js';

// boss, aces, clean: the perils a win opens. far: a leading hero skips ahead only to zones at most this many levels above its own or the hardest it has cleared.
// back: defeats in a row, in a peril it skipped to and cleared nothing in yet, after which it takes the perils one by one again.
// quick: seconds for a boss visit. A zone's speed is judged by enemies a second, which says nothing about a boss that stands almost alone.
// rest: minutes a beaten boss is gone. cut: minutes each cleared zone takes off. near: zones more than this many levels below the boss's zone take nothing off.
export const CLIMB = { boss: 1, aces: 3, clean: 5, far: 5, back: 2, quick: { A: 30, B: 45, C: 75 }, rest: 10, cut: 3, near: 12 };
const LAST = ZONES.length - 1, BOSSES = ZONES.reduce((m, z, i) => z.boss ? m | 1 << i : m, 0), own = g => !g.guest && !g.run?.rift && !g.run?.trial && !g.run?.chart;

// ---------- which zones are open ----------
// Whether the acts of a peril can be played in any order: all its zones have the highest hero level.
export const freeActs = p => perilLevel(0, p) >= HERO.maxLevel;
export const actStart = z => { while (z > 0 && !ZONES[z - 1].boss) z--; return z; };
const did = (g, z, p) => (g.trail?.[p] || 0) >> z & 1;
// The first peril has its own count (g.unlocked), so it is always true here.
export function zoneOpen(g, z, p) {
  if (p <= 1 || p <= (g.whole || 0)) return true; if (freeActs(p)) return !!((g.trail?.[p] || 0) & BOSSES) || z === actStart(z) || !!did(g, z - 1, p); return z === 0 || !!did(g, z - 1, p);
}
// The perils a win over the boss of zone z in peril p is worth.
export const worth = (z, p, why = 'boss') => !ZONES[z].boss ? 0 : freeActs(p) ? CLIMB[why] : z === LAST ? 1 : 0;

// ---------- bosses that are gone ----------
// Ticks until the boss of a zone is back, 0 when it is there.
export const waits = (g, z) => g.guest || !ZONES[z]?.boss ? 0 : Math.max(0, (g.rests?.[z]?.at || 0) - (g.tick || 0));
// A boss has fallen.
export function bossFell(g) { if (!own(g)) return; mark(g); (g.rests ||= {})[g.zone] = { at: (g.tick || 0) + CLIMB.rest * 60 * TPS, lvl: perilLevel(g.zone, g.peril) }; }
// An ordinary zone is cleared.
export function zoneCleared(g) {
  if (!own(g) || ZONES[g.zone].boss) return; mark(g); const lvl = perilLevel(g.zone, g.peril);
  for (const z in g.rests) { const r = g.rests[z]; if (lvl >= r.lvl - CLIMB.near) r.at -= CLIMB.cut * 60 * TPS; if (r.at <= (g.tick || 0)) delete g.rests[z]; }
}
function mark(g) { if (g.peril > 1 && g.peril > (g.whole || 0)) (g.trail ||= {})[g.peril] = (g.trail[g.peril] || 0) | 1 << g.zone; }
// Where a hero goes that wants to a zone: there, or as long as it is closed or its boss is gone, the zone before it, which opens it or brings the boss back sooner.
export function wayTo(g, z, p = g.peril) { if (g.guest) return z; while (z > 0 && (!zoneOpen(g, z, p) || waits(g, z))) z--; return z; }
// From a save, which may be damaged. An older one has none of it: all its perils stay open.
export function tidyClimb(out, g) {
  const n = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null, obj = v => v && typeof v === 'object' ? Object.entries(v) : []; out.whole = Math.min(n(g.whole) ?? out.perils, out.perils);
  out.trail = Object.fromEntries(obj(g.trail).filter(([p, m]) => +p > 1 && +p <= out.perils && n(m)).map(([p, m]) => [p, n(m) & (1 << ZONES.length) - 1]));
  out.rests = Object.fromEntries(obj(g.rests).filter(([z, r]) => ZONES[z]?.boss && r && n(r.at) > (out.tick || 0)).map(([z, r]) => [z, { at: Math.min(n(r.at), (out.tick || 0) + CLIMB.rest * 60 * TPS), lvl: n(r.lvl) ?? 0 }]));
}

// ---------- how good a win was ----------
const grade = v => v >= .85 ? 'A' : v >= .65 ? 'B' : v >= .4 ? 'C' : 'D', timed = secs => Object.keys(CLIMB.quick).find(k => secs <= CLIMB.quick[k]) || 'D';
// The scores of one visit, as the reports show them: [[name, letter]]. r: a visit from g.records, boss: whether the zone is a boss's.
export const scores = (r, maxHp, boss) => [['Speed', r.lost ? 'D' : boss ? timed(r.secs) : grade(r.kills / Math.max(1, r.secs) / .55)], ['Dodging', r.faced ? grade(r.dodged / r.faced + .15) : 'A'], ['Safety', r.lost ? 'D' : grade(1.1 - r.taken / maxHp / 8)], ['Profit', grade((r.gold + r.worth - (r.cost || 0)) / Math.max(1, r.secs) / 1.6)]];
// What a won boss visit is worth: 'clean', 'aces' or 'boss'. clean: nothing had hurt the hero when the boss fell.
export const winKind = (r, maxHp, clean) => clean ? 'clean' : scores(r, maxHp, true).every(([, l]) => l === 'A') ? 'aces' : 'boss';

// ---------- words ----------
export const WIN_WHY = { clean: 'You took no damage', aces: 'All your scores were A', boss: '' };
const FREE = Array.from({ length: 99 }, (_, i) => i + 1).find(freeActs);
export const RULE_SAY = `Up to Peril ${FREE - 1}, clear every zone and boss in order, and the last boss opens the next peril. From Peril ${FREE} on you can start with any act, and any boss opens the next peril and every zone of its own. There, an A in every score opens ${CLIMB.aces} perils, and taking no damage ${CLIMB.clean}.`;
export const REST_SAY = `A beaten boss is gone for ${CLIMB.rest} minutes in every peril. Each zone you clear takes ${CLIMB.cut} minutes off, unless it is more than ${CLIMB.near} levels below the boss's zone.`;
export const waitSay = (g, z) => { const s = Math.ceil(waits(g, z) / TPS); return s ? `Boss is back in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; };
