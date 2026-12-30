// The nemesis: an enemy that made its name by beating the hero. It takes some gold, grows with every win and comes looking for the hero until it is beaten.
// It only ever takes gold, and all of it comes back: when it falls, or by itself once it gives up. So a hero left alone never loses anything for good.
// sim.js calls these at a few places and hands over the functions it owns through plug(). Nothing here runs while the switch is off.
import { ZONES, MONSTERS, MODS, MOD_IDS, LEADERS, NAMED, TELLS, TPS, bossy } from './content.js';
import { REPLAY, NEMESIS, NEMESIS_TEXT, dice, draw } from './replay.js'; import { wish } from './bounty.js'; import { fate } from './ascend.js';
const K = {}; export const plug = o => Object.assign(K, o);

const fresh = () => ({ now: null, made: 0, seen: 0, calm: 0, beaten: 0, best: 0, last: [] });
export const nemesisOf = g => g.nemesis ||= fresh();
export const nemesisOpen = g => REPLAY.nemesis && g.hero.lvl >= NEMESIS.from;
// Only a hero that plays alone in a usual zone. A hardcore hero has nobody left to hunt.
const alone = g => !g.mates && !g.guest && !g.hard && !g.puzzle && !g.trial, hunts = g => alone(g) && !g.run.rift && !g.run.chart && !ZONES[g.run.z].boss;
export const titleOf = n => `${n.name} ${n.by}`;
// The lowest zone level it still bothers with, so a hero that steps back is left in peace.
export const nemesisFrom = n => Math.max(1, n.lvl - NEMESIS.reach);
// The one walking about in this visit, if any.
export const hunter = g => g.run?.nem?.id ? g.run.mons.find(m => m.id === g.run.nem.id && m.hp > 0) || null : null;

// ---------- how one is made ----------
const KIND = Object.fromEntries([...Object.entries(MONSTERS).map(([k, t]) => [t.name, k]), ...[...LEADERS, ...NAMED].map(l => [l.name, l.kind]), ...Object.values(TELLS).filter(t => t.src).map(t => [t.src, t.kind])]);
const near = (g, m) => Math.hypot(m.x - g.hero.x, m.y - g.hero.y);
// The hero just fell to `src`. `by` says who did how much of the last damage. Returns the name for the report when the nemesis did it.
export function robbed(g, src, by) {
  if (!nemesisOpen(g) || !alone(g) || g.run.rift) return null; const s = nemesisOf(g), kind = KIND[src] || KIND[Object.entries(by).sort((a, b) => b[1] - a[1])[0]?.[0]], m = hunter(g);
  if (m?.wake && s.now && (kind === m.kind || near(g, m) < NEMESIS.close)) { won(g, s); return titleOf(s.now); }
  if (s.now || g.runs < s.calm) return null; const r = dice(g.seed, 911, ++s.made), boss = g.run.mons.find(o => bossy(o));
  // A boss has no use for a purse. One of the scavengers from the way there takes it.
  if (boss) { if (r() >= NEMESIS.boss) return null; let z = g.run.z - 1; while (z > 0 && ZONES[z].boss) z--; if (z < 0 || ZONES[z].boss) return null; return void rise(g, s, r, draw(r, ZONES[z].mons), [], K.zoneLevel(z, g.peril), 'boss', boss.name); }
  const elite = g.run.mons.filter(o => o.hp > 0 && o.wake && !o.minion && (o.mod || o.aura || o.named) && o.kind === kind).sort((a, b) => near(g, a) - near(g, b))[0];
  if (elite) rise(g, s, r, elite.kind, elite.mods, K.zoneLevel(g.run.z, g.peril), 'champion'); else if (kind && !MONSTERS[kind].boss && MONSTERS[kind].ai !== 'boss' && r() < NEMESIS.common) rise(g, s, r, kind, [], K.zoneLevel(g.run.z, g.peril), 'common'); return null;
}
function rise(g, s, r, kind, mods, lvl, from, boss) {
  const old = s.last.map(l => l.name.split(' ')[0]), free = NEMESIS_TEXT.names.filter(n => !old.includes(n));
  const n = s.now = { id: s.made, name: draw(r, free), by: draw(r, NEMESIS_TEXT.by), kind, mods: mods.slice(0, NEMESIS.mods), lvl: lvl + 1, rank: 1, wins: 0, purse: 0, from, zone: g.run.z, peril: g.peril, runs: g.runs, tick: g.tick, rest: NEMESIS.rest, tries: 0, call: false };
  if (!n.mods.length) more(n, r, lvl); const took = rob(g, n); K.emit(g, { k: 'nemesis', how: 'born', name: titleOf(n), kind, took, from, ...(boss ? { boss } : {}) });
}
// One modifier more, never two that would leave no answer.
function more(n, r, lvl) { if (n.mods.length >= NEMESIS.mods) return; const can = MOD_IDS.filter(k => MODS[k].from <= lvl && !n.mods.includes(k) && !MODS.never.some(p => p.includes(k) && p.some(o => n.mods.includes(o)))); if (can.length) n.mods = [...n.mods, draw(r, can)]; }
// A part of the gold, never more than a few rare items are worth.
function rob(g, n) { const took = Math.max(0, Math.min(Math.floor(g.gold * NEMESIS.share), Math.round(K.price({ il: n.lvl, rar: 2 }) * NEMESIS.most))); g.gold -= took; n.purse += took; return took; }
function won(g, s) {
  const n = s.now, r = dice(g.seed, 912, n.id, ++n.wins); n.rank++; n.lvl = Math.max(n.lvl, Math.min(n.lvl + 1, K.here(g) + NEMESIS.over)); /* never so far above the zone that it would lose interest */ n.rest = NEMESIS.rest; n.tries = 0; n.call = false; more(n, r, n.lvl); const took = rob(g, n);
  K.emit(g, { k: 'nemesis', how: 'won', name: titleOf(n), kind: n.kind, took, rank: n.rank });
}

// ---------- the hunt ----------
// Once a moment while the hero is out in a zone.
export function stalk(g) {
  const run = g.run, s = g.nemesis, n = s?.now; if (!n) return;
  if (run.nem === undefined) { run.nem = null; if (tired(g, n)) { part(g, s, 'left'); return; } plan(g, n); }
  const h = g.hero, p = run.nem; if (!p || h.dead) return;
  if (p.id) { const m = hunter(g); // after a trip to town it needs a moment to find the hero again
    if (m && !m.wake && (p.lost = (p.lost || 0) + 1) > NEMESIS.again * TPS) { p.lost = 0; m.back = null; m.wake = true; } if (m?.wake) leap(g, m, p); return; }
  if (run.left <= 0 || 1 - run.left / run.mons.length < p.at || h.act?.id === 'portal') return;
  // It waits for the end of a fight, but not forever.
  if (run.mons.some(m => m.hp > 0 && m.wake && near(g, m) < 9) && ++p.wait < NEMESIS.wait * TPS) return; come(g, n, p);
}
// One that fights up close rushes in from a distance, so running and shooting alone don't beat it. The rush itself does no harm.
function leap(g, m, p) {
  if (['ranged', 'pool'].includes(MONSTERS[m.kind].ai) || m.act || m.push || m.stun > 0 || (p.leap = (p.leap ?? NEMESIS.leap.every * TPS / 2) - 1) > 0) return; const h = g.hero, d = near(g, m); if (d < NEMESIS.leap.from || d > NEMESIS.leap.to || !K.sees(g.run, m, h)) return;
  p.leap = NEMESIS.leap.every * TPS; const v = NEMESIS.leap.speed / TPS; m.push = { x: (h.x - m.x) / d * v, y: (h.y - m.y) / d * v, t: Math.max(1, Math.round((d - 1.2) / v)) }; m.fx = (h.x - m.x) / d; m.fy = (h.y - m.y) / d; K.emit(g, { k: 'pushed' });
}
const tired = (g, n) => !REPLAY.nemesis || n.wins >= NEMESIS.wins || g.runs - n.runs >= NEMESIS.zones || g.tick - n.tick >= NEMESIS.mins * 60 * TPS;
function plan(g, n) {
  if (!hunts(g) || K.here(g) < nemesisFrom(n)) return; if (n.rest > 0 && !n.call) { n.rest--; return; }
  const r = dice(g.seed, 913, n.id, n.wins, ++n.tries); if (!n.call && r() >= NEMESIS.chance * n.tries) return; g.run.nem = { at: NEMESIS.at[0] + r() * (NEMESIS.at[1] - NEMESIS.at[0]), wait: 0, id: 0 };
}
function come(g, n, p) {
  const run = g.run, [lo, hi] = NEMESIS.far, at = []; for (let y = 1; y < K.size - 1; y++) for (let x = 1; x < K.size - 1; x++) { const o = { x: x + .5, y: y + .5 }, d = K.steps(run, o); if (d >= lo && d <= hi && K.open(run, o.x, o.y, .35)) at.push(o); }
  if (!at.length) return; const o = draw(dice(g.seed, 914, n.id, g.tick), at), here = K.here(g), lvl = Math.max(n.lvl, here + n.rank, Math.min(g.hero.lvl + n.rank - 1, here + NEMESIS.over)), up = NEMESIS.up, m = K.spawn(g, n.kind, o.x, o.y, lvl, 99, { mod: n.mods[0], mods: n.mods }), x = NEMESIS.power;
  Object.assign(m, { lvl, nem: n.rank, title: titleOf(n), spd: Math.max(m.spd, NEMESIS.speed), wake: true }); m.hp = m.max = m.max / K.champion.life * x.life * (1 + up.life * (n.rank - 1)); m.dmg = m.dmg / K.champion.dmg * x.dmg * (1 + up.dmg * (n.rank - 1));
  // A few of its kind come along, more with every rank.
  const pals = Math.min(NEMESIS.gang[1], NEMESIS.gang[0] + n.rank - 1); for (let i = 0; i < pals; i++) { const a = i / pals * 6.283, o = K.spawn(g, n.kind, m.x + Math.cos(a) * .8, m.y + Math.sin(a) * .8, here, 99, { mods: n.mods.slice(0, 1), minion: true }); o.wake = true; o.pal = m.id; run.left++; }
  n.lvl = lvl; n.call = false; n.tries = 0; n.rest = NEMESIS.pause; run.left++; run.idle = run.busy = 0; p.id = m.id; nemesisOf(g).seen++; K.emit(g, { k: 'nemesis', how: 'here', name: titleOf(n), kind: n.kind, rank: n.rank });
}
// The rules can't beat it and it can't beat the hero: it leaves for now. True when that was why the zone stood still.
export function bored(g) { const m = hunter(g); if (!m?.wake) return false; m.hp = 0; m.dead = 1; g.run.left--; g.run.idle = g.run.busy = 0; g.run.nem = null; g.nemesis.now.rest = NEMESIS.rest; K.emit(g, { k: 'nemesis', how: 'off', name: m.title }); return true; }

// ---------- the end of it ----------
export function slain(g, m) {
  const s = nemesisOf(g), n = s.now; if (!n) return; const r = g.rng.loot, p = (NEMESIS.unique + NEMESIS.uniqueUp * (n.rank - 1)) * K.dropLuck(g, 'unique'), god = fate(g, m.lvl, x => x < p), uniq = K.rnd(r) < p, rar = god || (uniq ? 3 : 2);
  for (let i = 0; i < 1 + (n.rank >= NEMESIS.second ? 1 : 0); i++) { const x = i ? 2 : rar; K.drop(g, m, wish(g, m.lvl, x) || K.makeItem(g, m.lvl, x, K.rareSlot(r, x)), i ? 0 : god); }
  s.beaten++; s.best = Math.max(s.best, n.rank); part(g, s, 'slain');
}
// Ends the hunt. Whatever happened, the gold goes back.
function part(g, s, how) {
  const n = s.now; g.gold += n.purse; s.last = [{ name: titleOf(n), kind: n.kind, rank: n.rank, lvl: n.lvl, purse: n.purse, how, hand: !!g.manual }, ...s.last].slice(0, NEMESIS.keep); s.now = null; s.calm = g.runs + NEMESIS.calm;
  if (g.run) g.run.nem = null; K.emit(g, { k: 'nemesis', how, name: titleOf(n), kind: n.kind, took: n.purse, rank: n.rank });
}
// The player wants to settle it: it comes on the next visit to a zone it bothers with.
export function callOut(g) { const n = g.nemesis?.now; if (!n || !REPLAY.nemesis || !alone(g)) return false; n.call = true; if (g.run && g.run.nem === null && !g.run.over) plan(g, n); return true; }
