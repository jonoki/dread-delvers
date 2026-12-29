// How the third act's ordinary monsters fight, and what lies on the floor of its zones. sim.js hands over its helpers, so this file never imports it.
import { strong } from './rest.js';
import { MONSTERS } from './numbers.js';
const TPS = 20;
// What everybody in a room sees of them travels in `phase`.
export const UNDER = 1, HANGS = 2, SOLID = 3;
const TURN = .09; // how fast a row turns its shields, in radians a moment: about 100 degrees a second
// Whoever still stands in the row beside this one.
export const inRow = (g, m) => { const r = MONSTERS[m.kind].row; return !!r && !(m.stun > 0) && g.run.mons.some(o => o !== m && o.hp > 0 && o.wake && MONSTERS[o.kind].row && !(o.stun > 0) && (o.x - m.x) ** 2 + (o.y - m.y) ** 2 < r * r); };
// What is left of a hit: never less than half, and a slab of stone on top of that would leave less, so then this counts for nothing.
export function cover(g, m, ally) {
  const t = MONSTERS[m.kind]; if (!t.act3 || m.mods?.includes('stone')) return 1; if ((t.dives && m.phase === UNDER) || (t.sets && m.phase === SOLID)) return .5;
  if (!inRow(g, m)) return 1; const from = ally ? g.run.ally : g.hero; if (!from) return 1; const x = from.x - m.x, y = from.y - m.y, l = Math.sqrt(x * x + y * y) || 1, a = m.face ?? Math.atan2(m.fy, m.fx);
  return (x * Math.cos(a) + y * Math.sin(a)) / l > .5 ? .5 : 1;
}
export const SHOTS = { piper: 'piper-shard', rimearcher: 'rimearcher-arrow', hangfrost: 'hangfrost-fan' };
export const CLAWS = { pikeman: 'pikeman-jab', drifthound: 'drifthound-bite', hangfrost: 'hangfrost-stab', snowgnaw: 'snowgnaw-bite', palehusk: 'palehusk-claw', gravebound: 'gravebound-cuff' };

export function hush({ mark, emit, power, rnd, dist, sees, move, chase, open, windUp, steps }) {
  const own = (m, o, wait) => ({ wait, el: MONSTERS[m.kind].el, own: m.id, tell: o.id }), toward = (m, p) => { const d = dist(m, p) || 1; return [(p.x - m.x) / d, (p.y - m.y) / d]; };
  // The strong attacks, in the shape of those in act2-fight.js.
  const ways = {
    // Everybody in the row who isn't busy thrusts in the same moment. One blow, wider and harder the more there are.
    row: { start(g, m, p, o, wait) { const l = g.run.mons.filter(q => q !== m && q.kind === m.kind && q.hp > 0 && q.wake && !q.act && !(q.stun > 0) && dist(q, m) < 3 && dist(q, p) < 4); for (const q of l) { const [x, y] = toward(q, p); q.act = { k: 'strong', how: 'row', t: 0, at: wait }; q.cd = strong(q); q.turn = 0; q.fx = x; q.fy = y; } mark(g, m, { x: p.x, y: p.y, r: o.r + Math.min(3, l.length) * .12, ...own(m, o, wait), dmg: power(g, m) * (o.x + Math.min(3, l.length) * .2), name: 'Pike row' }); return {}; },
      end(g, m) { const x = m.fx * .45, y = m.fy * .45; move(g.run, m, x, y, .28); } },
    burst: { start(g, m, p, o, wait) { m.phase = UNDER; mark(g, m, { x: p.x, y: p.y, r: o.r, ...own(m, o, wait), dmg: power(g, m) * o.x, name: 'Snow burst' }); return { leap: { x: p.x, y: p.y } }; }, end(g, m) { m.phase = 0; m.stay = 24; } },
    // Chills everyone near, and hurries the others. It ends with the Piper: a stun or its death stops the tune.
    tune: { start(g, m, p, o, wait) { if (dist(m, p) > o.far) return null; mark(g, m, { x: m.x, y: m.y, r: o.r, ...own(m, o, wait), dmg: power(g, m) * o.x, name: 'Chilling tune' }); return {}; },
      end(g, m, p, o) { for (const q of g.run.mons) if (q !== m && q.hp > 0 && q.wake && MONSTERS[q.kind].ai !== 'boss' && dist(q, m) < o.far) q.brisk = o.brisk * TPS; emit(g, { k: 'tune', x: m.x, y: m.y, r: o.far }); } },
    frost: { start(g, m, p, o, wait) { const at = { x: p.x, y: p.y, r: o.r }; mark(g, m, { ...at, ...own(m, o, wait), dmg: power(g, m) * o.x, name: 'Ice burst' }); mark(g, m, { ...at, r: o.r * .85, wait: wait + 2, stay: o.stay, dmg: power(g, m) * .1, el: 'cold', name: 'Frost patch' }); return {}; } },
    spikes: { start(g, m, p, o, wait) { const [x, y] = toward(m, p); for (let i = 0; i < o.spikes; i++) mark(g, m, { x: m.x + x * (m.r + .7 + i * 1.25), y: m.y + y * (m.r + .7 + i * 1.25), r: o.r, ...own(m, o, wait + i * 3), dmg: power(g, m) * o.x, name: 'Ice spikes' }); return {}; } },
  };
  // One moment of a monster before the usual rules get to it. True when nothing else happens now. p is who it is after, d how far away.
  function step(g, m, p, d) {
    const t = MONSTERS[m.kind], run = g.run; if (m.brisk > 0) { m.brisk--; }
    if (t.hangs && !m.up) {
      if (m.drop == null) { m.drop = Math.round(t.hangs * TPS); m.phase = HANGS; const s = [.6, -.6].find(v => open(run, p.x + v, p.y, .3)); if (d < 9 && s) { m.x = m.px = p.x + s; m.y = m.py = p.y; } mark(g, m, { x: m.x, y: m.y, r: 1.2, wait: m.drop, el: 'phys', dmg: power(g, m) * 1.2, tell: 'hangfrost-drop', name: 'Ceiling drop' }); return true; }
      if (--m.drop > 0) return true; m.up = 1; m.phase = 0; m.stun = 8; emit(g, { k: 'land', x: m.x, y: m.y, r: 1.2 }); return true;
    }
    if (t.row) { const want = Math.atan2(p.y - m.y, p.x - m.x); m.face ??= want; const q = Math.atan2(Math.sin(want - m.face), Math.cos(want - m.face)); m.face += Math.max(-TURN, Math.min(TURN, q)); }
    if (t.sets && !m.set && m.hp < m.max * t.sets) { m.set = 1; m.ice = 28; m.phase = SOLID; m.act = null; emit(g, { k: 'freeze', id: m.id, x: m.x, y: m.y }); }
    if (m.ice > 0) { if (--m.ice <= 0) m.phase = 0; return true; }
    if (t.rings && !m.go) {
      // Each has a place of its own around the hero. They attack together once most have arrived, or after two seconds, or when somebody hits them.
      m.wait = (m.wait || 0) + (d < 5 ? 1 : 0); if (m.hp < m.max || m.wait > 2 * TPS || (d < 5 && m.wait > 10 && run.mons.filter(o => o.grp === m.grp && o.hp > 0 && !o.go).every(o => dist(o, p) < t.rings + .8))) { for (const o of run.mons) if (o.grp === m.grp && o.kind === m.kind) o.go = 1; return false; }
      if (d >= 5 || !sees(run, m, p)) return false; const a = m.id * 2.4, x = p.x + Math.cos(a) * t.rings - m.x, y = p.y + Math.sin(a) * t.rings - m.y, l = Math.sqrt(x * x + y * y) || 1, v = Math.min(l, m.spd / TPS); m.fx = (p.x - m.x) / (d || 1); m.fy = (p.y - m.y) / (d || 1); if (l > .3 && move(run, m, x / l * v, y / l * v, .28)) m.moving = 3; return true;
    }
    if (t.dives) {
      if (m.stay > 0) m.stay--; if (m.act) { if (!m.act.k && m.act.t + 1 >= m.act.at) m.past = 8; return false; }
      if (m.past > 0) { m.past--; const v = m.spd * 1.2 / TPS; if (!move(run, m, m.fx * v, m.fy * v, .28)) m.past = 0; m.moving = 3; return true; }
      if (m.phase !== UNDER) { if (d > t.dives && !(m.stay > 0)) { m.phase = UNDER; emit(g, { k: 'dive', x: m.x, y: m.y }); } return false; }
      if (d < 5 && m.cd <= 0 && (m.turn ?? m.id % t.strong.every) >= t.strong.every - 1 && sees(run, m, p) && windUp(g, m, p, d)) return true;
      if (d < 1.5) { m.phase = 0; m.stay = 30; emit(g, { k: 'dive', x: m.x, y: m.y }); return false; } chase(g, m, 1.1); return true;
    }
    return false;
  }
  return { ways, step };
}

// ---------- what lies on the floor ----------
// slide: snow comes down from a marked ledge now and then, on monsters as well. crack: the ice breaks where somebody walks and soldiers climb out, once each. guest: some of the frozen guests wake, the others are statues.
// Same meaning of the numbers as PITS in act2-fight.js, which draws up where they lie. rouse: who comes, how many, and after how many seconds. near: how close somebody has to be.
export const PITS = { slide: { n: 10, r: [1.1, 1.1], long: 3, step: 1.5, every: 9, wait: 1.7, dmg: 1.1, burn: .35, near: 9 }, crack: { n: 5, r: [1, 1], near: 3.2, rouse: ['palehusk', 2, 1.8] }, guest: { n: 9, r: [.6, .6], near: 2.6, rouse: ['palehusk', 1, 1.2] } };
export const wakes = p => p.theme !== 'guest' || (Math.floor(p.x) * 7 + Math.floor(p.y) * 13) % 5 < 2;
export function stirs(g, l, { mark, harm, crowd, foes, dmg, lvl, spawn, emit, quiet }) {
  for (const p of l) {
    const P = PITS[p.theme]; if (!P) continue; const close = () => crowd.some(h => Math.hypot(h.x - p.x, h.y - p.y) < P.near);
    if (!P.rouse) {
      const every = P.every * TPS, wait = Math.round(P.wait * TPS); if (g.guest || (p.t = (p.t || 0) + 1) < every) continue;
      if (p.t === every) { if (!close()) { p.t = 0; continue; } for (const q of p.at) mark(g, { name: 'Snow slide' }, { x: q.x, y: q.y, r: p.r, wait, dmg: dmg * P.dmg, el: 'cold', name: 'Snow slide', loose: 1 }); }
      if (p.t >= every + wait) { p.t = 0; for (const m of foes) if (m.hp > 0 && p.at.some(q => Math.hypot(m.x - q.x, m.y - q.y) < p.r + m.r * .5)) harm(m, P.burn); } continue;
    }
    // Everybody's own game counts along, so a guest sees the crack too. Only the host brings the monsters.
    const at = P.rouse[2] * TPS; if (!p.go) { if (quiet || !wakes(p) || !close()) continue; p.go = 1; p.t = 0; emit(g, { k: 'crackle', x: p.x, y: p.y }); }
    if (p.t < at && ++p.t >= at && !g.guest && !quiet) for (let i = 0; i < P.rouse[1]; i++) { const o = spawn(g, P.rouse[0], p.x + (i ? .5 : -.2), p.y + (i ? .3 : 0), lvl, 99); o.wake = true; o.stun = 10; g.run.left++; emit(g, { k: 'rise', x: p.x, y: p.y }); }
  }
}
// How far a crack or a waking guest has come, from 0 to 1, for the picture.
export const stirred = p => p.go ? Math.min(1, p.t / (PITS[p.theme].rouse[2] * TPS)) : 0;
