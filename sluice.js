// The Sluicekeeper, boss of the first act. sim.js and draw.js hand over the few helpers this needs, so it never imports them.
// His current pushes everybody but him across the floor. Coffins drift down it in marked lanes. He turns the water at his wheel now and then, and while he does it is still.
// A coffin that runs into him stops there and hurts him, so whoever stands downstream of him is safe.
import { REST, rest } from './rest.js';
const TPS = 20;
// push: paces a second in each stage. every: seconds of one current. turn: seconds at the wheel. walk: seconds he takes to get there at most. lanes: how many coffins at once.
// pace: of a coffin, in paces a second. gap: between two marked circles. knock: part of his life a coffin costs him, if he stands within `wide` of the middle of its lane.
export const SLUICE = { push: [.8, 1, 1.2], every: 10, turn: 1.5, walk: 3, lanes: [1, 2, 3], pace: 7, gap: 2.1, apart: 2.7, knock: .03, wide: 1.1, dazed: 1 };
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Damage and warning of his attacks, for the compendium.
export const SLUICE_HITS = { 'toll-slam': [1.3, 20], 'toll-coffin': [1.4, 22], 'toll-burst': [1.1, 22, 'cold'] };
// What other players see travels in `phase`: the stage of the fight, and ten for each direction. No tens: the water is still.
export const flowOf = m => { const d = m.fight === 'sluice' || m.kind === 'toll' ? DIRS[Math.floor(m.phase / 10) - 1] : null; return d && m.wake && m.hp > 0 ? { x: d[0], y: d[1], v: SLUICE.push[m.phase % 10] } : null; };
export const current = run => { for (const m of run.mons) if (m.kind === 'toll') { const f = flowOf(m); if (f) return f; } return null; };
// Rules and avoid lists from Old Toll's time speak of his attacks. They now mean the closest ones of the Sluicekeeper.
export const oldTells = text => text.replace(/\btoll-(charge|ring|bells)\b/g, (_, k) => k === 'charge' ? 'toll-coffin' : 'toll-burst');
export function sluice({ mark, chase, spawn, emit, power, rnd, wound, open }) {
  function coffins(g, m, h) {
    const [x, y] = DIRS[m.dir], run = g.run, wait = wound(m, SLUICE_HITS['toll-coffin'][1]), one = rnd(g.rng.fight) < .5 ? 1 : -1;
    for (const off of [0, one, -one].slice(0, SLUICE.lanes[m.stage])) {
      // From the water's edge upstream, through where the target stands, to the edge downstream.
      const p = { x: h.x - y * off * SLUICE.apart, y: h.y + x * off * SLUICE.apart }; if (!open(run, p.x, p.y, .3)) continue; let up = 0, len = 0;
      while (up < 10 && open(run, p.x - x * (up + .5), p.y - y * (up + .5), .3)) up += .5; const s = { x: p.x - x * up, y: p.y - y * up };
      while (len < 18 && open(run, s.x + x * (len + .5), s.y + y * (len + .5), .3)) len += .5;
      const at = (m.x - s.x) * x + (m.y - s.y) * y, side = Math.abs((m.x - s.x) * y - (m.y - s.y) * x), time = n => wait + Math.round(n / SLUICE.pace * TPS);
      if (side < SLUICE.wide && at > 0 && at < len) { len = Math.max(0, at - m.r); m.boxes.push(time(len)); }
      mark(g, m, { kind: 'line', coffin: 1, x: s.x, y: s.y, dx: x, dy: y, len, r: .85, lead: wait, wait: time(len), dmg: 0 });
      const dmg = power(g, m) * SLUICE_HITS['toll-coffin'][0]; for (let n = .9; n < len; n += SLUICE.gap) mark(g, m, { x: s.x + x * n, y: s.y + y * n, r: .85, wait: time(n), dmg, name: 'Drifting coffin', tell: 'toll-coffin', drift: 1 });
    }
  }
  function step(g, m, d) {
    const h = m.on ? g.run.ally : g.hero, run = g.run, part = m.hp / m.max, stage = part < .33 ? 2 : part < .66 ? 1 : 0;
    if (m.stage == null) { m.stage = 0; m.dir = Math.floor(rnd(g.rng.fight) * 4); m.still = 1; m.next = 0; m.boxes = []; }
    if (m.stage < stage) { m.stage = stage; for (let i = 0; i < 4; i++) { const o = spawn(g, 'drowned', m.x + (i % 2 ? 3 : -3), m.y + (i < 2 ? 3 : -3), m.lvl - (m.up || 0) - 3, 99); o.wake = true; run.left++; } emit(g, { k: 'call' }); }
    if (m.boxes.length) { m.boxes = m.boxes.map(t => t - 1); if (m.boxes.some(t => t <= 0)) { m.boxes = m.boxes.filter(t => t > 0); m.hp = Math.max(1, m.hp - m.max * SLUICE.knock); emit(g, { k: 'land', x: m.x, y: m.y, r: 1.2 }); if (!m.act) m.act = { k: 'dazed', t: 0, at: SLUICE.dazed * TPS }; } }
    if (m.next > 0) m.next--;
    if (m.act) {
      const a = m.act; if (++a.t < a.at) return; m.act = null;
      if (a.k === 'wheel') { m.dir = (m.dir + 1 + Math.floor(rnd(g.rng.fight) * 3)) % 4; m.still = 0; m.next = SLUICE.every * TPS; m.cd = 12; emit(g, { k: 'sluice' }); } return;
    }
    if (m.next <= 0) { // back to the wheel, whoever is in the way
      m.walk = (m.walk || SLUICE.walk * TPS) - 1; const far = Math.hypot(m.x - m.home.x, m.y - m.home.y);
      if (far > .8 && m.walk > 1) { const was = m.lure; m.lure = m.home; chase(g, m, .6); m.lure = was; return; }
      m.walk = 0; m.still = 1; m.act = { k: 'wheel', t: 0, at: SLUICE.turn * TPS }; return;
    }
    if (m.cd > 0) return void chase(g, m, 1.7);
    const roll = rnd(g.rng.fight), l = d || 1, x = (h.x - m.x) / l, y = (h.y - m.y) / l; m.fx = x; m.fy = y; 
    if (d < 3 && roll < .42) { m.cd = rest(m, REST.toll[m.stage]); const [n, wait] = SLUICE_HITS['toll-slam']; m.act = { k: 'slam', t: 0, at: wound(m, wait + 2) }; mark(g, m, { x: m.x + x * 1.5, y: m.y + y * 1.5, r: 2, wait: wound(m, wait), dmg: power(g, m) * n, name: 'Gate slam', tell: 'toll-slam' }); }
    else if (roll < .75) { m.cd = rest(m, REST.toll[m.stage]); m.act = { k: 'coffin', t: 0, at: 26 }; coffins(g, m, h); emit(g, { k: 'coffins' }); }
    else { const [n, wait, el] = SLUICE_HITS['toll-burst']; m.act = { k: 'burst', t: 0, at: 18 }; m.cd = wound(m, wait + (2 + m.stage) * 4) - 18 + rest(m, REST.toll[m.stage]); for (let i = 0; i < 3 + m.stage; i++) mark(g, m, { x: h.x + (i ? rnd(g.rng.fight) * 6 - 3 : 0), y: h.y + (i ? rnd(g.rng.fight) * 6 - 3 : 0), r: 1.25, wait: wound(m, wait + i * 4), dmg: power(g, m) * n, el, name: 'Burst drain', tell: 'toll-burst' }); }
  }
  return (g, m, d) => { step(g, m, d); m.phase = m.stage + (m.still ? 0 : 10 * (m.dir + 1)); };
}

// ---------- drawing ----------
const OUT = '#150f18';
// The water over the floor: pale streaks that run with the current, or lie still.
export function drawWater(c, run, iso, time, calm, SIZE) {
  const m = run.mons.find(m => m.kind === 'toll' && m.wake && m.hp > 0); if (!m) return; const f = flowOf(m), t = calm ? 0 : time;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const a = Math.sin(i * 127.1) * 43758.5, b = Math.sin(i * 311.7) * 24634.6, u = (a - Math.floor(a)) * 20, v = (b - Math.floor(b)) * 20, go = f ? t * f.v * 2.2 : 0, X = 12 + (u + (f ? f.x : 0) * go + 2000) % 20, Y = 12 + (v + (f ? f.y : 0) * go + 2000) % 20;
    if (!run.grid[(Y | 0) * SIZE + (X | 0)]) continue; const w = f ? .55 : .2, dx = f ? f.x : .7, dy = f ? f.y : -.7, A = iso(X - dx * w, Y - dy * w), B = iso(X + dx * w, Y + dy * w);
    c.strokeStyle = i % 3 ? 'rgba(120,190,205,.34)' : 'rgba(205,238,240,.5)'; c.lineWidth = i % 3 ? 3 : 2; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke();
    if (f && i % 3 === 0) { const h = iso(X + dx * w - dx * .28 - dy * .2, Y + dy * w - dy * .28 + dx * .2), k = iso(X + dx * w - dx * .28 + dy * .2, Y + dy * w - dy * .28 - dx * .2); c.beginPath(); c.moveTo(...h); c.lineTo(...B); c.lineTo(...k); c.stroke(); }
  }
  c.restore();
}
// A coffin on its way down the lane. k is the mark of the lane, t its moment.
export function drawCoffin(c, k, t, iso, time) {
  const n = Math.min(k.len, Math.max(0, (t - k.lead) / TPS * SLUICE.pace)), x = k.x + k.dx * n, y = k.y + k.dy * n, up = Math.sin(time * 5) * 1.5 + 5, P = (a, b, z) => { const q = iso(x + k.dx * a - k.dy * b, y + k.dy * a + k.dx * b); return [q[0], q[1] - z - up]; };
  const shape = z => [[1, .24], [.45, .46], [-.85, .3], [-.85, -.3], [.45, -.46], [1, -.24]].map(([a, b]) => P(a, b, z)), path = l => { c.beginPath(); l.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); };
  c.save(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = OUT; const low = shape(0), top = shape(9);
  c.fillStyle = 'rgba(205,238,240,.35)'; c.beginPath(); c.ellipse(...iso(x, y), 34, 16, 0, 0, 7); c.fill();
  c.fillStyle = '#3d2a20'; for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; path([low[i], low[j], top[j], top[i]]); c.fill(); c.stroke(); }
  c.fillStyle = '#6b4a33'; path(top); c.fill(); c.stroke(); c.strokeStyle = '#a57c55'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(...P(.7, 0, 9)); c.lineTo(...P(-.6, 0, 9)); c.moveTo(...P(.35, .25, 9)); c.lineTo(...P(.35, -.25, 9)); c.stroke(); c.restore();
}
// His wheel, flat on the floor. It turns while he works it.
export function drawWheel(c, run, iso, time) {
  const m = run.mons.find(m => m.kind === 'toll' && m.hp > 0); if (!m?.home) return; const { x, y } = m.home, q = m.act?.k === 'wheel' ? time * 5 : .3, at = (a, r) => iso(x + Math.cos(a) * r, y + Math.sin(a) * r), ring = r => { c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(...at(i * .2618, r)); c.closePath(); };
  c.save(); for (const [col, w] of [[OUT, 11], ['#7d6a4c', 6]]) { c.strokeStyle = col; c.lineWidth = w; ring(1.25); c.stroke(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(...iso(x, y)); c.lineTo(...at(q + i * 1.0472, 1.5)); c.stroke(); } } c.fillStyle = '#4f9a86'; c.strokeStyle = OUT; c.lineWidth = 3; ring(.3); c.fill(); c.stroke(); c.restore();
}
