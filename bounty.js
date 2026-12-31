// Bounties and target farming. Jobs are made from the zones and monsters the game has, so new ones join in by themselves.
// sim.js reports what happened through mark(), and asks wish() what a drop should become. Nothing here runs while the switch is off.
import { manyOf, midName } from './words.js';
import { ZONES, MONSTERS, LEADERS, NAMED, UNIQUES, HEROES, HERO, BASES, TPS, SOCKETS } from './content.js';
import { REPLAY, RIFT, BOUNTY, JOB_TEXT, PLURAL, dice, draw } from './replay.js';
import { riftOpen } from './rift.js'; import { waits } from './climb.js';
const K = {}; export const plug = o => Object.assign(K, o);

const fresh = () => ({ jobs: [], made: 0, done: 0, want: null, follow: false, last: [] });
export const bountiesOpen = g => REPLAY.bounties && g.unlocked >= BOUNTY.from;
export const bountiesOf = g => { const b = g.bounty ||= fresh(); if (bountiesOpen(g)) while (b.jobs.length < BOUNTY.most) b.jobs.push(newJob(g, b)); return b; };
const kindsIn = z => ZONES[z].mons.filter(k => !MONSTERS[k].boss && ZONES[z].boss !== true);
const plural = k => PLURAL[k] || manyOf(MONSTERS[k].name);

function newJob(g, b) {
  const r = dice(g.seed, 77, b.made++), n = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)), zones = ZONES.map((_, i) => i).filter(i => !ZONES[i].boss && K.reached(g, i)), boss = ZONES.map((_, i) => i).filter(i => ZONES[i].boss && g.bossKills > 0 && K.reached(g, i));
  const taken = new Set(b.jobs.map(j => j.kind + (j.of ?? ''))), can = Object.entries(BOUNTY.kinds).filter(([k]) => (k !== 'boss' || boss.length) && (k !== 'floors' || (riftOpen(g) && g.hero.lvl >= RIFT.from - 6)));
  for (let i = 0; ; i++) {
    let x = r() * can.reduce((s, [, k]) => s + k.weight, 0); const [kind, k] = can.find(([, k]) => (x -= k.weight) < 0) || can[0], j = { id: b.made, kind, have: 0, at: g.tick, moved: g.tick, need: n(...k.need), zone: null, of: null };
    if (kind === 'clear') j.zone = j.of = draw(r, zones);
    if (kind === 'boss') j.zone = j.of = draw(r, boss);
    if (kind === 'leader') { const z = draw(r, zones.filter(i => ZONES[i].lead)); if (z == null) continue; j.zone = z; j.of = ZONES[z].lead; }
    // A kind of monster is hunted where most of a zone's packs are of that kind.
    if (kind === 'kill') { j.of = draw(r, [...new Set(zones.flatMap(kindsIn))]); const share = z => kindsIn(z).filter(k => k === j.of).length / kindsIn(z).length; j.zone = [...zones].sort((a, b) => share(b) - share(a) || b - a)[0]; const [lo, hi] = MONSTERS[j.of].pack; if ((lo + hi) / 2 < 3) j.need = Math.round(j.need * .4); }
    if (taken.has(kind + (j.of ?? '')) && i < 30) continue;
    const y = r(); j.pay = y < BOUNTY.item ? 'item' : y < BOUNTY.item + BOUNTY.stone ? 'stone' : 'gold'; return j;
  }
}
export const jobText = j => JOB_TEXT[j.kind](j.need, j.kind === 'kill' ? plural(j.of) : j.kind === 'leader' ? midName(LEADERS.find(l => l.id === j.of)?.name || '') : j.kind === 'boss' ? midName(MONSTERS[ZONES[j.of].mons[0]].name) : j.of != null ? ZONES[j.of].name : '');
const worth = g => K.price({ il: K.here(g), rar: 2 });
export const jobGold = (g, j) => Math.round(worth(g) * BOUNTY.gold * (j.pay === 'gold' ? 2 : 1));
const MIN = 60 * TPS; export const rerollPrice = (g, j) => j && g.tick - j.at > BOUNTY.old * MIN ? 0 : Math.round(worth(g) * BOUNTY.reroll);
export function reroll(g, id) { const b = bountiesOf(g), i = b.jobs.findIndex(j => j.id === id), p = rerollPrice(g, b.jobs[i]); if (i < 0 || g.gold < p) return false; g.gold -= p; const [old] = b.jobs.splice(i, 1); b.jobs.splice(i, 0, newJob(g, { ...b, jobs: [...b.jobs, old], get made() { return b.made; }, set made(n) { b.made = n; } })); return true; }

// Something happened that may count: 'kill' with the monster, 'clear' with the zone, 'open', 'floors'. A clear without every enemy dead doesn't come here.
export function mark(g, what, x) {
  if (!bountiesOpen(g)) return; const b = bountiesOf(g), done = [];
  for (const j of b.jobs) {
    const elite = what === 'kill' && !x.minion && (x.mod || x.lead || x.named);
    const hit = j.kind === 'kill' ? what === 'kill' && x.kind === j.of : j.kind === 'elite' ? elite : j.kind === 'leader' ? what === 'kill' && x.lead === j.of : j.kind === 'boss' ? what === 'kill' && x.rank === 'boss' && x.kind === ZONES[j.of].mons[0] : j.kind === 'clear' ? what === 'clear' && x === j.of : what === j.kind;
    if (hit) { j.moved = g.tick; if (++j.have >= j.need) done.push(j); }
  }
  if (b.jobs.some(j => g.tick - j.moved > BOUNTY.stale * MIN)) { b.jobs = b.jobs.filter(j => g.tick - j.moved <= BOUNTY.stale * MIN); bountiesOf(g); }
  for (const j of done) finish(g, b, j);
}
function finish(g, b, j) {
  const gold = jobGold(g, j), il = K.here(g), at = { x: g.hero.x, y: g.hero.y }; b.jobs = b.jobs.filter(o => o !== j); b.done++; g.gold += gold; if (g.run) g.run.log.gold += gold; let it = null;
  if (j.pay === 'item') { it = made(g, il); K.drop(g, at, it); } if (j.pay === 'stone') K.dropStone(g, at, K.pickStone(K.rnd(g.rng.loot) < SOCKETS.bounty ? 'rune' : 'gem', il, K.rnd(g.rng.loot)));
  b.last = [{ text: jobText(j), pay: j.pay, gold }, ...b.last].slice(0, 5); bountiesOf(g); K.emit(g, { k: 'bounty', text: jobText(j), pay: j.pay, gold, slot: it?.slot });
}
function made(g, il) { const w = g.bounty.want, r = g.rng.loot, uniq = K.rnd(r) < BOUNTY.unique; if (w?.kind === 'unique') { const u = UNIQUES.find(u => u[6] === w.id); if (uniq && u && u[3] <= il + 1) return K.makeUnique(g, il, u); return K.makeItem(g, il, 2, u?.[1]); } return w ? K.itemOf(g, il, uniq ? 3 : 2, w.id) : K.makeItem(g, il, uniq ? 3 : 2); }

// ---------- where the hero goes ----------
// The zone of the first job that has one, for a hero that farms a route and follows its bounties. The one it is in comes first, so it doesn't walk back and forth.
export function goal(g) {
  const b = g.bounty; if (!b?.follow || !bountiesOpen(g) || g.policy !== 'route' || g.mates || g.guest) return null; const l = b.jobs.filter(j => j.zone != null && K.canReach(g, j.zone) && !waits(g, j.zone) && !(j.rest > g.hero.lvl) && !(j.till > g.runs)); return (l.find(j => j.zone === g.zone) || l[0])?.zone ?? null;
}
// The hero lost twice where a job sent it.
export function giveUp(g) { const b = g.bounty; if (!b?.follow || !bountiesOpen(g)) return; let n = 0; for (const j of b.jobs) if (j.zone === g.zone) { if (g.hero.lvl >= HERO.maxLevel) j.till = g.runs + BOUNTY.pause; else j.rest = g.hero.lvl + BOUNTY.rest; n++; } if (n && g.policy === 'route' && g.route.length && !g.route.includes(g.zone)) { g.zone = g.route[0]; g.losses = 0; } }
export const setFollow = (g, on) => { bountiesOf(g).follow = !!on; };

// ---------- the one thing the player wants ----------
// { kind: 'slot', id: a slot or a class of weapon } or { kind: 'unique', id }.
export const wants = g => [...new Set([...HEROES[g.hero.cls].likes, ...Object.keys(BASES).filter(k => k !== 'weapon')])];
export function setWant(g, w) { const b = bountiesOf(g); if (w && !(w.kind === 'unique' ? UNIQUES.some(u => u[6] === w.id) : wants(g).includes(w.id))) return false; b.want = w ? { kind: w.kind, id: w.id } : null; return true; }
// The lowest monster level that can drop it, and the named enemies that love its slot.
export function wantFrom(w) {
  const u = w.kind === 'unique' ? UNIQUES.find(u => u[6] === w.id) : null, slot = u ? u[1] : BASES[w.id] ? w.id : 'weapon', arm = BASES[w.id] || u ? null : w.id;
  return { lvl: u ? Math.max(1, u[3] - 1) : arm ? Math.max(1, Math.min(...BASES.weapon.filter(b => b[5] === arm).map(b => b[1])) - 1) : 1, slot, named: NAMED.filter(n => n.loves.includes(slot)).map(n => ({ id: n.id, name: n.name, zone: n.zone })) };
}
// The open zone and peril that suit the hero best and can drop it: the highest level that is not above the hero's own.
export function wantPlace(g) {
  const w = g.bounty?.want; if (!w) return null; const { lvl } = wantFrom(w), all = []; for (let p = 1; p <= K.perilOpen(g); p++) for (const z of ZONES.keys()) if (!ZONES[z].boss && K.canReach(g, z, p)) all.push({ z, p, lvl: K.zoneLevel(z, p) });
  const best = Math.max(lvl, g.hero.lvl, g.hero.lvl >= HERO.maxLevel ? K.zoneLevel(g.zone, g.peril) : 0), ok = all.filter(o => o.lvl >= lvl).sort((a, b) => a.lvl - b.lvl); return ok.filter(o => o.lvl <= best).at(-1) || ok[0] || null;
}
// What a drop turns into, or null to leave it alone. loves: the drop is already of a kind its owner loves. Charms are never rare, so a rare drop stays what it is.
export function wish(g, il, rar, loves) {
  const w = bountiesOpen(g) && g.bounty?.want; if (!w) return null; const u = w.kind === 'unique' && UNIQUES.find(u => u[6] === w.id), x = K.rnd(g.rng.loot) * 100;
  if (rar === 3 && u) return u[3] <= il + 1 && x < BOUNTY.want.one ? K.makeUnique(g, il, u) : null;
  return !u && !loves && !(rar === 2 && w.id === 'charm') && x < BOUNTY.want.slot && (il >= wantFrom(w).lvl) ? K.itemOf(g, il, rar, w.id) : null;
}
