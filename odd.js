// Rare surprises: about twice an hour a zone holds something that is not on the map. A creature that runs off with its loot, a merchant who lost his way,
// a sealed door, an old grave, or a rogue hero who fights with the player's own skills.
// sim.js calls these at a few places and hands over the functions it owns through plug(). Nothing here runs while the switch is off.
// In a group the host's game decides what happens, everybody sees the same surprise, and each player gets a reward of their own.
import { ZONES, MONSTERS, SKILLS, TPS } from './content.js'; import { dice, draw } from './replay.js';
export const ODD = { on: true, from: 4, first: [10, 14], gap: [20, 40], // the hero's level, and minutes of play before the first and between two
  see: 10, reach: 1.4, apart: 3, // paces: when it is noticed, when something happens, and how far from other things it lies
  quick: 45, bonus: 2, // seconds in which a player who fights by hand earns `bonus` more gold, in prices of a rare item
  life: 40, keep: 6, // percent of life a hero on rules needs before it starts one, and how many are remembered
  hoarder: { secs: 20, speed: 4.6, run: 2, rest: .9, life: 2.4, gold: 8, items: 2, rare: .3 },
  merchant: { items: 3, above: 2, price: .8, quick: .7, mins: 60 },
  door: { pals: 4, life: 1.7, dmg: 1.1, gold: 2 },
  grave: { mins: 10, life: 4.2, dmg: 1.15, gold: 2, bless: { ember: 10, salt: 10, magpie: 25, candle: 15 } },
  rival: { life: 4.5, dmg: 1.1, gold: 2, every: 2.6, blow: 1.6, wait: 20, flask: .35, heal: .3 },
};
export const KINDS = ['hoarder', 'merchant', 'door', 'grave', 'rival'];
// The answers a hero on rules can give. The first is what everybody starts with.
export const ANSWERS = { hoarder: ['chase', 'let'], merchant: ['wait', 'buy'], door: ['open', 'leave'], grave: ['bless', 'fight', 'leave'], rival: ['fight', 'avoid'] };
export const BLESSINGS = Object.keys(ODD.grave.bless);
const OWNERS = ['Old Hester Vane', 'Tobias Crake', 'The Drowned Bride', 'Father Aldous Mole', 'Black Annick', 'The Nameless Hangman'], RIVALS = ['Isolde Marr', 'Gaunt Perrin', 'Sable Wick', 'Corwin Ashe', 'Dagny Holt', 'Mercy Thorne'];
const GRP = 62, K = {}; export const plug = o => Object.assign(K, o);
const fresh = () => ({ next: null, n: 0, last: [], rules: {}, offer: null, bless: null, met: 0 });
export const oddOf = g => g.odd ||= fresh();
export const answer = (g, k) => { const v = g.odd?.rules[k]; return ANSWERS[k].includes(v) ? v : ANSWERS[k][0]; };
export function setAnswer(g, k, v) { if (ANSWERS[k]?.includes(v)) oddOf(g).rules[k] = v; }
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), hostOf = g => g.host || g, party = g => [g, ...(g.mates || [])], out = p => p.run && !p.town && !p.hero.dead;
const calm = g => !g.run.mons.some(m => m.hp > 0 && m.wake && near(m, g.hero) < 8), purse = (g, lvl, x) => { const n = Math.round(K.price({ il: lvl, rar: 2 }) * x); g.gold += n; g.run.log.gold += n; return n; };
// Someone at the keyboard who got there soon after it was noticed.
const swift = (g, o) => g.manual && g.tick - o.seen < ODD.quick * TPS;
// The surprise of this visit, if it has been noticed, and the enemy that belongs to it.
export const oddHere = g => ODD.on && g.run?.odd?.seen != null ? g.run.odd : null;
export const oddFoe = g => g.run?.odd?.id ? g.run.mons.find(m => m.id === g.run.odd.id && m.hp > 0) || null : null;

// ---------- where and when ----------
const span = (r, [a, b]) => Math.round((a + r() * (b - a)) * 60 * TPS);
// All five come once before any comes again, and never the same twice in a row.
function round(seed, i) { const l = [...KINDS], r = dice(seed, 946, i); for (let j = l.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [l[j], l[k]] = [l[k], l[j]]; } return l; }
export function turnOf(seed, n) { const i = Math.floor((n - 1) / KINDS.length), l = round(seed, i); if (i && round(seed, i - 1).at(-1) === l[0]) [l[0], l[2]] = [l[2], l[0]]; return l[(n - 1) % KINDS.length]; }
// Called when a zone is ready. `made` has the places its pieces offer.
export function place(g, made) {
  if (!ODD.on || g.guest || g.puzzle || g.hard || g.hero.lvl < ODD.from) return; const run = g.run, s = oddOf(g); if (s.next == null) { s.next = g.tick + span(dice(g.seed, 941, 0), ODD.first); return; }
  if (g.tick < s.next || ZONES[run.z].boss || run.rift || run.chart || run.trial) return;
  const r = dice(g.seed, 942, ++s.n), k = turnOf(g.seed, s.n), at = spot(run, made, r, k); s.next = g.tick + span(r, ODD.gap); if (!at) return;
  run.odd = { k, x: at.x, y: at.y, n: s.n, lvl: K.here(g) }; if (k === 'hoarder') hoarder(g, r); if (k === 'rival') rival(g, r);
}
// Away from the way in and the way out, and not on top of a chest or a pack. A door stands against a wall.
function spot(run, made, r, k) {
  const things = [...run.things, ...run.gates, ...(run.way ? [run.way] : []), run.rooms[0]], free = o => K.open(run, o.x, o.y, .45) && things.every(t => near(t, o) > ODD.apart), wall = (x, y) => !run.grid[y * K.size + x];
  const l = []; for (const [i, room] of run.rooms.entries()) if (i > 1 && i !== made.exit) for (let y = room.y - 5; y <= room.y + 5; y++) for (let x = room.x - 5; x <= room.x + 5; x++) {
    if (x < 2 || y < 2 || x > K.size - 3 || y > K.size - 3 || !run.grid[y * K.size + x]) continue; const o = { x: x + .5, y: y + .5 }; if (!free(o)) continue;
    if (k === 'door' ? wall(x, y - 1) && !wall(x, y + 1) && !wall(x, y + 2) : !wall(x - 1, y) && !wall(x + 1, y) && !wall(x, y - 1) && !wall(x, y + 1)) l.push(o);
  }
  const best = l.filter(o => run.mons.every(m => near(m, o) > ODD.apart)); return best.length ? draw(r, best) : l.length ? draw(r, l) : null;
}
const life = (m, x) => { m.hp = m.max = m.max * x; };
function hoarder(g, r) {
  const o = g.run.odd, m = K.spawn(g, 'gnaw', o.x, o.y, o.lvl, GRP), c = ODD.hoarder; Object.assign(m, { odd: 'hoarder', rank: 'odd', title: 'The Hoarder', name: 'The Hoarder', spd: c.speed, r: .42 }); life(m, c.life / MONSTERS.gnaw.hp); o.id = m.id;
}
// Its two skills are the ones the player has put most points into.
export function artsOf(g) {
  const h = g.hero, can = Object.keys(SKILLS).filter(k => SKILLS[k].hero === h.cls && !SKILLS[k].passive && ['melee', 'leap', 'around', 'shot', 'point', 'sparks'].includes(SKILLS[k].aim) && k !== 'dread'), pts = k => h.skills[k] || 0;
  return can.sort((a, b) => pts(b) - pts(a) || SKILLS[a].req - SKILLS[b].req).slice(0, 2);
}
function rival(g, r) {
  const o = g.run.odd, cls = g.hero.cls, c = ODD.rival, m = K.spawn(g, cls === 'reaver' ? 'husk' : 'thorn', o.x, o.y, o.lvl, GRP), name = draw(r, RIVALS);
  Object.assign(m, { odd: 'rival', rank: 'odd', title: `${name}, rogue hero`, name, lvl: o.lvl + 1, spd: 3.4, cls, look: g.hero.gear.weapon?.b ?? 0, arts: artsOf(g), next: 0 }); m.home = { x: m.x, y: m.y }; life(m, c.life / MONSTERS[m.kind].hp); m.dmg = m.dmg / MONSTERS[m.kind].dmg * c.dmg; o.id = m.id; o.name = name;
}

// ---------- in the zone ----------
// Once a moment for a player who is out in the zone.
export function step(g) {
  const run = g.run, o = run.odd, h = g.hero; if (!ODD.on || !o || o.over || h.dead) return; const at = oddFoe(g) || o;
  if (o.seen == null) { if (near(h, at) > ODD.see || !(K.sees(run, h, at) || (o.k === 'door' && run.seen[(o.y | 0) * K.size + (o.x | 0)]))) return; o.seen = g.tick; oddOf(g).met++; K.emit(g, { k: 'odd', how: 'seen', what: o.k, x: at.x, y: at.y, name: o.name }); }
  if (o.asked && near(h, o) > ODD.reach + 2) o.asked = 0; // coming back asks again
  if (o.used || near(h, o) > ODD.reach) return;
  if (o.k === 'merchant') meet(g, o);
  else if (o.k === 'grave' && calm(g)) {
    if (g.manual) { if (!o.asked) { o.asked = 1; K.emit(g, { k: 'odd', how: 'ask', what: 'grave' }); } return; }
    const a = answer(g, 'grave'); if (a === 'bless' || (a === 'fight' && g.guest)) pray(g); else if (a === 'fight' && fit(g)) wake(g);
  }
}
// Once a moment in the game that runs the monsters.
export function host(g) {
  const o = g.run.odd; if (!ODD.on || o.k !== 'door' || o.used || o.over) return;
  for (const p of party(g)) if (out(p) && near(p.hero, o) < ODD.reach && (p !== g || g.manual || (answer(g, 'door') === 'open' && fit(g)))) return burst(g, o);
}
const fit = g => g.hero.hp >= K.stats(g).maxHp * ODD.life / 100;
// Where a hero on rules walks once nobody is around: to what it has noticed and wants.
export function goal(g) {
  const o = oddHere(g); if (!o || o.used || o.over || o.id) return null; const a = answer(g, o.k);
  return a === 'leave' || (o.k !== 'merchant' && !(o.k === 'grave' && a === 'bless') && !fit(g)) ? null : o;
}
// A hoarder a hurt hero no longer runs after.
export const shy = g => { const m = oddFoe(g); return ODD.on && m?.odd === 'hoarder' && !g.manual && !fit(g) ? m : null; };

const tell = (g, e) => { for (const p of g.mates || []) p.out.push(e); heard(g, e); };
// News from the game that runs the monsters, for every player.
export function heard(g, e) {
  const run = g.run, o = run?.odd; if (!o) return;
  if (e.how === 'gone') { const m = run.mons.find(m => m.id === e.id); if (m) { m.hp = 0; m.dead = 1; m.called = 1; } o.over = 'gone'; o.hole = e.hole; if (o.seen != null) done(g, o, 'gone'); K.emit(g, { k: 'odd', how: 'gone', what: o.k, name: o.name, x: e.x, y: e.y }); return; }
  o.used = 1; o.id = e.id; o.name = e.name; if (o.seen == null) { o.seen = g.tick; oddOf(g).met++; } if (!g.town) K.emit(g, { k: 'odd', how: e.how, what: o.k, name: e.name, x: o.x, y: o.y });
}
function pack(g, o, kind, r, { name, title, life: x, dmg, pals }) {
  const run = g.run, mods = K.rollMods(r, 'champion', o.lvl), put = (i, how) => { const a = i * 1.26 + .6, q = i ? 1.1 : .7, m = K.spawn(g, kind, o.x + Math.cos(a) * q, o.y + Math.abs(Math.sin(a) * q) + .2, o.lvl, GRP, how); m.wake = true; run.left++; return m; };
  const m = put(0, { mod: mods[0], mods }); life(m, x / 2.6 / (o.k === 'grave' ? MONSTERS[kind].hp : 1)); m.dmg *= dmg; m.odd = o.k; if (name) Object.assign(m, { rank: 'odd', name, title: title || name }); for (let i = 1; i <= pals; i++) put(i, { mods, minion: true }); run.idle = run.busy = 0; return m;
}
function burst(g, o) {
  const r = dice(g.seed, 943, o.n), kinds = ZONES[g.run.z].mons.filter(k => !MONSTERS[k].buried && MONSTERS[k].hp < 2), m = pack(g, o, draw(r, kinds.length ? kinds : ZONES[g.run.z].mons), r, { life: ODD.door.life * 2.6, dmg: ODD.door.dmg, pals: ODD.door.pals });
  tell(g, { k: 'odd', how: 'opened', id: m.id });
}
export const canWake = g => { const o = oddHere(g); return !!o && o.k === 'grave' && !o.used && !o.over && !g.guest && !g.town && near(g.hero, o) < ODD.reach + 1; };
// The owner of the grave gets up.
export function wake(g) {
  const o = g.run?.odd; if (!canWake(g)) return false; const r = dice(g.seed, 944, o.n), name = draw(r, OWNERS), m = pack(g, o, ZONES[g.run.z].mons.find(k => MONSTERS[k].ai === 'melee' && k !== 'gnaw') || 'husk', r, { name, life: ODD.grave.life, dmg: ODD.grave.dmg, pals: 0 });
  tell(g, { k: 'odd', how: 'woken', id: m.id, name }); return true;
}
export const canPray = g => { const o = oddHere(g); return !!o && o.k === 'grave' && !o.used && !o.over && !g.town && near(g.hero, o) < ODD.reach + 1; };
// A blessing for ten minutes of play. It lasts from zone to zone.
export function pray(g) {
  if (!canPray(g)) return false; const o = g.run.odd, s = oddOf(g), id = draw(dice(g.seed, 945, o.n), BLESSINGS); s.bless = { id, till: g.tick + ODD.grave.mins * 60 * TPS }; o.used = 1; o.over = 'bless'; done(g, o, 'bless', { id }); K.emit(g, { k: 'odd', how: 'bless', what: 'grave', id, x: o.x, y: o.y }); return true;
}
export const blessingOf = g => { const b = ODD.on && g.odd?.bless; return b && b.till > g.tick ? { ...b, n: ODD.grave.bless[b.id], left: (b.till - g.tick) / TPS, of: ODD.grave.mins * 60 } : null; };
export const glow = (g, id) => { const b = blessingOf(g); return b?.id === id ? b.n : 0; };

// ---------- the lost merchant ----------
function meet(g, o) {
  const s = oddOf(g), c = ODD.merchant, quick = swift(g, o), slots = []; while (slots.length < c.items) { const k = K.rareSlot(g.rng.loot, 2); if (!slots.includes(k)) slots.push(k); }
  const items = slots.map(k => Object.assign(K.makeItem(g, o.lvl + c.above, 2, k), { hid: false })); s.offer = { items, till: g.tick + c.mins * 60 * TPS, x: quick ? c.quick : c.price, quick }; o.used = 1; K.emit(g, { k: 'odd', how: 'ask', what: 'merchant', quick }); done(g, o, 'met');
  if (!g.manual && answer(g, 'merchant') === 'buy') for (const it of items) if (K.improves(g, it) && buyOdd(g, it.id)) K.emit(g, { k: 'odd', how: 'bought', what: 'merchant', it });
}
export const offerOf = g => { const f = ODD.on && g.odd?.offer; return f && f.till > g.tick && f.items.length ? f : null; };
export const betterOdd = (g, it) => K.improves(g, it);
export const offerPrice = (g, it) => Math.round(K.asking(it) * (offerOf(g)?.x ?? 1));
// He sells beside his cart, and afterwards in the village.
export const canDeal = g => !!offerOf(g) && (!!g.town || (g.run?.odd?.k === 'merchant' && !g.run.over && !g.hero.dead && near(g.hero, g.run.odd) < 4));
export function buyOdd(g, id) {
  const f = offerOf(g), it = f?.items.find(i => i.id === id); if (!it || !canDeal(g) || g.bag.length >= K.bagSize(g) || g.gold < offerPrice(g, it)) return null;
  K.pay(g, offerPrice(g, it)); f.items.splice(f.items.indexOf(it), 1); it.stay = 1; g.bag.push(it); K.seeItem(g, it); return it;
}

// ---------- enemies with a will of their own ----------
// True when `m` did its thing for this moment. g is the player it has its eye on.
export function acts(g, m, p, d) { return m.odd === 'hoarder' ? flee(g, m) : m.odd === 'rival' ? duel(g, m, p, d) : false; }
function leave(g, m, hole) { const a = hostOf(g); a.run.left--; a.run.idle = 0; tell(a, { k: 'odd', how: 'gone', id: m.id, x: m.x, y: m.y, hole: hole ? { x: m.x, y: m.y } : null }); return true; }
// Runs from whoever is closest, stops now and then for breath, and digs itself in when its time is up.
function flee(g, m) {
  const a = hostOf(g), run = g.run, c = ODD.hoarder, t = a.tick - (m.t0 ??= a.tick); if (!a.manual && answer(a, 'hoarder') === 'let') return leave(g, m, true); if (t >= c.secs * TPS) return leave(g, m, true);
  m.act = null; if (t % Math.round((c.run + c.rest) * TPS) >= c.run * TPS) { m.to = null; return true; }
  if (!m.to || near(m, m.to) < .15) { // the neighbouring floor that is farthest from the hero, never straight back
    const x0 = m.x | 0, y0 = m.y | 0, at = (x, y) => run.flow[y * K.size + x]; let best = -1; m.to = null;
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = x0 + i, y = y0 + j; if (!run.grid[y * K.size + x] || (i && j && !(run.grid[y0 * K.size + x] && run.grid[y * K.size + x0]))) continue; const n = at(x, y), v = (n >= 0 ? n : 0) + near({ x: x + .5, y: y + .5 }, g.hero) * .5 - (m.was === y * K.size + x ? 1.5 : 0); if (v > best) { best = v; m.to = { x: x + .5, y: y + .5 }; } }
    m.was = y0 * K.size + x0; if (!m.to) return true;
  }
  const dx = m.to.x - m.x, dy = m.to.y - m.y, l = Math.hypot(dx, dy) || 1, v = Math.min(l, m.spd * K.legs(m) / TPS); m.fx = dx / l; m.fy = dy / l; m.moving = 3; m.off = a.tick; if (!K.move(run, m, dx / l * v, dy / l * v, .28)) m.to = null; return true;
}
// Ordinary blows, and every few seconds one of the player's own skills, marked on the ground first.
function duel(g, m, p, d) {
  const a = hostOf(g), c = ODD.rival, art = SKILLS[m.arts[0]], far = m.cls !== 'reaver', el = far ? art?.el || 'phys' : 'phys'; if (!a.manual && answer(a, 'rival') === 'avoid') return leave(g, m, false);
  if (!m.drank && m.hp < m.max * c.flask) { m.drank = 1; m.hp += m.max * c.heal; K.emit(a, { k: 'odd', how: 'drink', what: 'rival', name: m.name, x: m.x, y: m.y }); }
  const aim = () => Math.atan2(p.y - m.y, p.x - m.x), fire = (n, x) => { const v = aim(); for (let i = 0; i < n; i++) { const q = v + (i - (n - 1) / 2) * .28; K.shoot(g, m, Math.cos(q), Math.sin(q), 9, K.power(g, m) * x, m.act.el, undefined); } };
  if (m.act) { const s = m.act; if (s.leap && s.at - s.t <= 5) { const q = s.at - s.t; K.move(a.run, m, (s.leap.x - m.x) / q, (s.leap.y - m.y) / q, .28); m.moving = 3; } if (++s.t < s.at) return true; if (s.k === 'fan') fire(5, .8); else if (!s.k) { if (far) fire(1, .8); else if (d < 1.5 + m.r) K.monHit(g, m, .85); } m.act = null; return true; }
  const face = () => { m.fx = (p.x - m.x) / (d || 1); m.fy = (p.y - m.y) / (d || 1); }, see = K.sees(g.run, m, p);
  if (m.arts.length && a.tick >= (m.soon ??= a.tick + 30) && see && d < 7) {
    const id = m.arts[m.next++ % m.arts.length], s = SKILLS[id], e = s.el || 'phys'; m.soon = a.tick + Math.round(c.every * TPS); face();
    if (s.aim === 'shot') { m.act = { k: 'fan', t: 0, at: 14, el: e }; K.emit(a, { k: 'windup', id: m.id, x: m.x, y: m.y }); return true; }
    if (!['point', 'sparks', 'leap'].includes(s.aim) && d > (s.aim === 'around' ? s.range : 2.2)) m.soon = a.tick + 6; // not close enough yet
    else {
      const self = s.aim === 'around', front = s.aim === 'melee', at = self ? { x: m.x, y: m.y } : front ? { x: m.x + m.fx * 1.2, y: m.y + m.fy * 1.2 } : { x: p.x, y: p.y }, R = self ? Math.min(2.8, s.range) : front ? 1.4 : Math.min(2, Math.max(1.3, s.blast || 1.3));
      K.mark(g, m, { ...at, r: R, wait: c.wait, el: e, dmg: K.power(g, m) * c.blow, own: m.id, name: `${s.name} of ${m.name}` }); m.act = { k: 'strong', t: 0, at: c.wait, ...(s.aim === 'leap' ? { leap: at } : {}) }; K.emit(a, { k: 'windup', id: m.id, x: m.x, y: m.y }); return true;
    }
  }
  if (far ? d < 6.5 && see : d < 1.05 + m.r) { if (m.cd <= 0) { m.act = { t: 0, at: 9, el }; m.cd = far ? 30 : 22; face(); } else if (far && d < 3) K.backOff(g, m); } else K.chase(g, m, far ? 5 : .7 + m.r);
  return true;
}

// ---------- the end of it ----------
// An enemy of a surprise fell. Every player gets a reward of their own.
export function slain(g, m) {
  const o = g.run.odd; if (!ODD.on || !o || o.id !== m.id) return; const c = ODD[o.k], r = g.rng.loot, quick = swift(g, o), rare = x => K.drop(g, m, K.makeItem(g, m.lvl, x, K.rareSlot(r, x)));
  if (o.k === 'hoarder') for (let i = 0; i < c.items; i++) rare(K.rnd(r) < c.rare ? 2 : 1); else rare(2);
  const gold = purse(g, o.lvl, c.gold + (quick ? ODD.bonus : 0)); o.used = 1; o.over = 'won'; done(g, o, 'won', { gold, quick }); K.emit(g, { k: 'odd', how: 'won', what: o.k, name: o.name, gold, quick, x: m.x, y: m.y });
}
function done(g, o, how, more) { const s = oddOf(g); s.last = [{ k: o.k, how, z: g.run.z, tick: g.tick, ...(o.name ? { name: o.name } : {}), ...more }, ...s.last].slice(0, ODD.keep); }
