// How the second act's monsters fight. sim.js hands over the few helpers they need, so this file never imports it.
import { REST, rest, usual } from './rest.js';
import { MONSTERS } from './numbers.js';
const TPS = 20;
// The Bellfounder's bronze skin halves every hit. Her great casting spends her: for a while she stands still, the skin glows, and she takes more than usual.
// hard: seconds of whole skin before each casting. cast: seconds of warning. open: seconds she stays soft, `spent` of them without moving. worth: what a hit is worth against a whole and a soft skin.
export const FOUNDER = { first: 9, hard: 13, cast: 2.6, open: 7, spent: 3, worth: [.5, 1.25], hatch: 6 };
// What other players see travels in `phase`: the stage of the fight, and ten more while she is soft.
export const soft = m => m.phase >= 10 && (m.kind === 'founder' || !!MONSTERS[m.kind].skin);
// A slab of stone on top of a shell would leave less than half of a hit, so then the shell counts for nothing.
export const skin = m => { const worth = m.kind === 'founder' ? FOUNDER.worth : MONSTERS[m.kind].skin; return !worth || (worth[0] < 1 && m.mods?.includes('stone') && !soft(m)) ? 1 : worth[soft(m) ? 1 : 0]; };
// Damage and warning of her attacks, for the compendium.
export const HITS = { 'founder-sweep': [1, 18], 'founder-pour': [.8, 18, 'fire'], 'founder-cast': [1.8, FOUNDER.cast * TPS, 'fire'] };
export function fights({ mark, chase, spawn, emit, power, rnd, wound }) {
  const pool = (g, m, x, y, wait, r = 1.15) => mark(g, m, { x, y, r, wait, stay: 70, dmg: power(g, m) * .16, el: 'fire', name: 'Poured bronze' });
  return {
    // Hatches a zealot unless somebody breaks it first.
    mould(g, m) { if ((m.hatch = (m.hatch ?? FOUNDER.hatch * TPS) - 1) > 0) return; const o = spawn(g, 'cinder', m.x, m.y, m.lvl, 99); o.wake = true; g.run.left++; m.hp = 0; m.dead = 1; g.run.left--; emit(g, { k: 'land', x: m.x, y: m.y, r: 1 }); },
    founder(g, m, d) {
      const run = g.run, h = m.on ? run.ally : g.hero, part = m.hp / m.max, stage = part < .33 ? 2 : part < .66 ? 1 : 0;
      if (m.stage == null) { m.stage = 0; m.cast = FOUNDER.first * TPS; m.open = 0; }
      if (m.stage < stage) { m.stage = stage; for (let i = 0; i < 2; i++) { const a = i * 3.14 + .5, o = spawn(g, 'mould', m.x + Math.cos(a) * 4, m.y + Math.sin(a) * 4, m.lvl - (m.up || 0) - 4, 99); o.wake = true; run.left++; } emit(g, { k: 'call' }); }
      if (m.open > 0) m.open--; else if (m.cast > 0) m.cast--;
      m.phase = m.stage + (m.open > 0 ? 10 : 0);
      // In the last third the channels run over: pools near the wall make the floor smaller.
      if (m.stage === 2 && (m.flood = (m.flood || 0) + 1) % (4 * TPS) === 0) for (let i = 0; i < 4; i++) { const a = rnd(g.rng.fight) * 6.283, o = run.rooms[0], c = run.rooms[1], x = (o.x + c.x) / 2 + Math.cos(a) * 7.4, y = (o.y + c.y) / 2 + Math.sin(a) * 7.4; pool(g, m, x, y, 24, 1.4); }
      if (m.act) { const a = m.act; if (++a.t < a.at) return; m.act = null; if (a.k === 'cast') { m.open = Math.round(FOUNDER.open * TPS); m.phase = m.stage + 10; m.cast = FOUNDER.hard * TPS; m.act = { k: 'spent', t: 0, at: FOUNDER.spent * TPS }; emit(g, { k: 'crack', id: m.id, x: m.x, y: m.y }); } return; }
      if (m.cd > 0) return void chase(g, m, 1.8);
      const l = d || 1, x = (h.x - m.x) / l, y = (h.y - m.y) / l; m.fx = x; m.fy = y;
      if (m.cast <= 0 && m.open <= 0) {
        const wait = Math.round(FOUNDER.cast * TPS); m.act = { k: 'cast', t: 0, at: wait }; m.cd = rest(m, REST.founder.cast);
        mark(g, m, { x: m.x, y: m.y, r: 4.4, wait, dmg: power(g, m) * HITS['founder-cast'][0], el: 'fire', name: 'Great casting', tell: 'founder-cast' }); emit(g, { k: 'bell' }); return;
      }
      if (d < 3 && rnd(g.rng.fight) < .65) { const wait = wound(m, 18); m.act = { k: 'slam', t: 0, at: wait + 2 }; m.cd = rest(m, REST.founder.sweep[m.stage]); mark(g, m, { x: m.x + x * 1.5, y: m.y + y * 1.5, r: 2.1, wait, dmg: power(g, m) * HITS['founder-sweep'][0], name: 'Ladle sweep', tell: 'founder-sweep' }); }
      else { const wait = wound(m, 18), n = Math.max(3, Math.min(6, Math.round(d / 1.7) + 1)); m.act = { k: 'ring', t: 0, at: wait + 6 }; m.cd = rest(m, REST.founder.pour[m.stage]); mark(g, m, { x: h.x, y: h.y, r: 1.3, wait, dmg: power(g, m) * HITS['founder-pour'][0], el: 'fire', name: 'Bronze pour', tell: 'founder-pour' }); for (let i = 1; i <= n; i++) pool(g, m, m.x + x * (1 + i * 1.6), m.y + y * (1 + i * 1.6), wait + i * 2); }
    },
  };
}

// The strong attacks of the regular monsters. start: marks the ground and gives the wind-up, or null when there is nothing to do yet. end: what happens after it.
const RUSH = { speed: 11, again: 12 }; // paces a second, and moments of warning before a second rush
export function ways({ mark, spawn, emit, shoot, power, rnd, wound, dist, sees, move, hurt, hurtAlly, notice, autoRoll, judge, more }) {
  const own = (m, o, wait) => ({ wait, el: MONSTERS[m.kind].el, own: m.id, tell: o.id });
  const aim = (g, m, p, o, wait) => { const d = dist(m, p) || 1, x = (p.x - m.x) / d, y = (p.y - m.y) / d; m.fx = x; m.fy = y; mark(g, m, { x: m.x, y: m.y, kind: 'line', dx: x, dy: y, len: o.far + m.r, r: o.r, ...own(m, o, wait), dmg: 0 }); return { x, y }; };
  const WAYS = {
    rush: {
      start: (g, m, p, o, wait) => ({ ...aim(g, m, p, o, wait), left: m.power === 'twice' ? 1 : 0 }),
      end(g, m, p, o, a) { m.act = { k: 'rush', t: 0, at: Math.round(o.far / RUSH.speed * TPS), x: a.x, y: a.y, left: a.left }; },
    },
    // Three arrows, with the gaps between them as the way through.
    fan: {
      start(g, m, p, o, wait) { const to = Math.atan2(p.y - m.y, p.x - m.x); for (const q of [-1, 0, 1]) mark(g, m, { x: m.x, y: m.y, kind: 'line', dx: Math.cos(to + q * o.spread), dy: Math.sin(to + q * o.spread), len: 8, r: o.r, ...own(m, o, wait), dmg: 0 }); return { to }; },
      end(g, m, p, o, a) { for (const q of [-1, 0, 1]) shoot(g, m, Math.cos(a.to + q * o.spread), Math.sin(a.to + q * o.spread), MONSTERS[m.kind].shot, power(g, m) * o.x, MONSTERS[m.kind].el, o.id); },
    },
    twin: { start(g, m, p, o, wait) { const d = dist(m, p) || 1, x = (p.x - m.x) / d, y = (p.y - m.y) / d; for (const q of [0, 2.1]) mark(g, m, { x: p.x + x * q, y: p.y + y * q, r: o.r, ...own(m, o, wait), dmg: power(g, m) * o.x, name: 'Twin flames' }); return {}; } },
    pour: { start(g, m, p, o, wait) { const d = dist(m, p) || 1, x = (p.x - m.x) / d, y = (p.y - m.y) / d; for (let i = 0; i < o.pools; i++) mark(g, m, { x: m.x + x * (m.r + .8 + i * 1.35), y: m.y + y * (m.r + .8 + i * 1.35), r: o.r, ...own(m, o, wait + i * 3), own: undefined, stay: o.stay, dmg: power(g, m) * o.x, name: 'Molten line' }); return {}; } },
    // Rings for one of the fallen. Each of them stands up once, and brings nothing the second time.
    raise: {
      start(g, m, p, o, wait) { const l = g.run.mons.filter(q => q.dead && !q.raised && !q.called && !q.rank && !MONSTERS[q.kind].rises && q.kind !== m.kind && dist(q, m) < o.near && sees(g.run, m, q)); if (!l.length) return null; const q = l.reduce((a, b) => dist(b, m) < dist(a, m) ? b : a); q.called = 1; mark(g, m, { x: q.x, y: q.y, r: o.r, ...own(m, o, wait), dmg: 0, calm: 1, name: 'Grave call' }); emit(g, { k: 'gravecall' }); return { of: q.id }; },
      end(g, m, p, o, a) { const q = g.run.mons.find(q => q.id === a.of); if (q) rise(g, q, o.life, 12); },
    },
  };
  Object.assign(WAYS, more); // the third act's
  function rise(g, m, part, wait) { const o = spawn(g, m.kind, m.x, m.y, m.lvl - (m.up || 0), 99); o.raised = 1; o.max = m.max; o.hp = m.max * part; o.wake = true; o.stun = wait; g.run.left++; emit(g, { k: 'rise', x: m.x, y: m.y }); return o; }
  // The run itself, one moment at a time. It can be rolled out of, and a wall ends it early.
  function rush(g, m) {
    const a = m.act, o = MONSTERS[m.kind].strong, run = g.run, h = g.hero, al = run.ally, v = RUSH.speed / TPS, src = 'Hull rush'; a.t++; m.moving = 3; m.fx = a.x; m.fy = a.y;
    if (!move(run, m, a.x * v, a.y * v, .4)) a.t = a.at;
    if (!g.manual && !a.hit) { notice(g, src, a); const q = (h.x - m.x) * -a.y + (h.y - m.y) * a.x < 0 ? -1 : 1; if (a.late <= 0 && dist(m, h) < 2.6) autoRoll(g, -a.y * q, a.x * q); }
    if (al && !al.dead && !a.hitA && dist(m, al) < m.r + .5) { a.hitA = 1; hurtAlly(g, power(g, m) * o.x, 'phys', m, 1); }
    if (dist(m, h) < 2) a.near = 1;
    if (!a.hit && dist(m, h) < m.r + .5) { a.hit = 1; if (h.roll <= 0) a.struck = 1; hurt(g, power(g, m) * o.x, 'phys', src, 2, false, 1, 1, 1, m.kind); }
    if (a.t < a.at) return;
    if (a.near) judge(g, src, !!a.struck, true, undefined, a.ace);
    const p = m.on && al ? al : h;
    if (a.left > 0) { m.act = { k: 'strong', how: 'rush', t: 0, at: wound(m, RUSH.again), ...aim(g, m, p, o, wound(m, RUSH.again)), left: 0 }; return; }
    m.open = Math.round(o.stuck * TPS); m.phase = 10; m.act = { k: 'stuck', t: 0, at: m.open }; m.cd = usual(m);
  }
  return {
    begin(g, m, p, o, wait) { const a = WAYS[o.how].start(g, m, p, o, wait); return a && { k: 'strong', how: o.how, t: 0, at: wait, ...a }; },
    // Called when a wind-up is over. Orrick's slam also throws shards of bone.
    end(g, m, p, a) {
      const o = MONSTERS[m.kind].strong; if (a.how) WAYS[a.how].end?.(g, m, p, o, a);
      if (m.power === 'shards') for (let i = 0; i < 8; i++) shoot(g, m, Math.cos(i * .785 + .39), Math.sin(i * .785 + .39), 6, power(g, m) * .45, 'phys');
    },
    rush, rise,
    // Silt Gnawers come up around whoever woke them.
    surface(g, m, p, open) { m.up = 1; if (dist(m, p) > 9) return; for (let i = 0; i < 12; i++) { const a = rnd(g.rng.fight) * 6.283, x = p.x + Math.cos(a) * 2.6, y = p.y + Math.sin(a) * 2.6; if (open(g.run, x, y, .3) && sees(g.run, { x, y }, p)) { m.x = m.px = x; m.y = m.py = y; break; } } m.stun = 10; emit(g, { k: 'land', x: m.x, y: m.y, r: .6 }); },
  };
}

// What lies on the floor of a zone (`pits` in ZONES). Tide pools slow everybody who wades through, and storm damage is stronger on monsters in them.
// Bronze channels flare up now and then after a warning glow, and burn monsters as well. dmg is in ordinary hits for the hero and in parts of a common monster's life for them.
export const PITS = { tide: { n: 16, r: [1.3, 2.1], walk: .7, storm: 1.2 }, bronze: { n: 12, r: [.95, .95], long: 3, step: 1.5, every: 8, wait: 1.4, dmg: 1.1, burn: .35, near: 10 } };
// The same places for everybody in a room, because they come from the map and its seed. Never at the way in, at gates or at chests and shrines.
export function pits(run, theme, size) {
  if (run.pits) return run.pits; const P = PITS[theme], l = run.pits = []; if (!P) return l;
  let s = (run.seed ^ 0x51ab3) >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const free = (x, y) => !!run.grid[(y | 0) * size + (x | 0)], keep = [run.rooms[0], ...(run.gates || []), ...(run.things || []), ...(run.way ? [run.way] : [])], far = (x, y) => keep.every(k => Math.hypot(k.x - x, k.y - y) > 4) && l.every(o => Math.hypot(o.x - x, o.y - y) > 5);
  for (let i = 0; i < 900 && l.length < P.n; i++) {
    const mid = P.long ? .5 : rnd(), x = 2 + Math.floor(rnd() * (size - 4)) + mid, y = 2 + Math.floor(rnd() * (size - 4)) + mid, r = P.r[0] + rnd() * (P.r[1] - P.r[0]), a = rnd() < .5 ? 0 : Math.PI / 2, at = Array.from({ length: P.long || 1 }, (_, k) => { const q = (k - ((P.long || 1) - 1) / 2) * (P.step || 0); return { x: x + Math.cos(a) * q, y: y + Math.sin(a) * q }; });
    if (far(x, y) && (!P.long || [-2, -1, 0, 1, 2].every(q => free(x + Math.cos(a) * q, y + Math.sin(a) * q))) && at.every(p => [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([u, v]) => free(p.x + u, p.y + v)))) l.push({ x, y, r, at, theme, t: Math.floor(rnd() * (P.every || 0) * TPS) });
  }
  return l;
}
export const wading = (l, o) => l.some(p => p.theme === 'tide' && (p.x - o.x) ** 2 + (p.y - o.y) ** 2 < p.r * p.r);
// One moment of the channels. Only those near somebody flare, so the far side of the map stays quiet.
export function flares(g, l, { mark, harm, crowd, foes, dmg }) {
  const P = PITS.bronze, wait = Math.round(P.wait * TPS);
  for (const p of l) {
    if (p.theme !== 'bronze' || (p.t = (p.t || 0) + 1) < P.every * TPS) continue;
    if (p.t === P.every * TPS) { if (!crowd.some(h => Math.hypot(h.x - p.x, h.y - p.y) < P.near)) { p.t = 0; continue; } for (const q of p.at) mark(g, { name: 'Bronze channel' }, { x: q.x, y: q.y, r: p.r, wait, dmg: dmg * P.dmg, el: 'fire', name: 'Bronze channel', loose: 1 }); }
    if (p.t >= P.every * TPS + wait) { p.t = 0; for (const m of foes) if (m.hp > 0 && p.at.some(q => Math.hypot(m.x - q.x, m.y - q.y) < p.r + m.r * .5)) harm(m, P.burn); }
  }
}
