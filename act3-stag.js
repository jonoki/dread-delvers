// The fights of the third act that need rules of their own: the Hollow Stag with his king, and the powers of Varrick, Whitemaw and Malgrave.
// sim.js hands over the helpers it needs, so this file never imports it.
import { REST, rest, strong } from './rest.js';
import { HITS } from './act2-fight.js';
const TPS = 20;
// antlers: their life, in parts of his. worth: what a hit is worth once they are broken. faster: his speed from then on.
// The Stopped Hour: first and every in seconds, long: how long it lasts, crack: damage that ends it early, in parts of his life. saddle: how far the king has to walk.
export const STAG = { antlers: .1, worth: 1.3, faster: 1.4, first: 7, every: 15, long: 4, crack: .07, saddle: 6, auto: true };
export const MUSTER = { share: .5, near: 9 }, SNOW = { every: 7, wait: 22, far: 5, speed: 10, hit: 1.1 }, FEAST = { most: 3, near: 9, wait: 40, heal: .08, more: 1.12, drop: .14, knives: 6 };
// Damage and warning of his attacks, for the compendium.
export const STAG_HITS = { 'stag-rake': [1.25, 22], 'stag-icicle': [.9, 24, 'cold'], 'stag-hour': [1.25, STAG.long * TPS, 'cold'], 'stag-leap': [.6, 15], 'stag-kick': [.85, 15], 'stag-stamp': [.8, 20, 'cold'] };
Object.assign(HITS, STAG_HITS);
// What other players see travels in `phase`: ten from the moment the antlers break.
export const broken = m => m.kind === 'stag' && m.phase >= 10, whole = m => m.kind === 'stag' && m.phase < 10;
export const bared = m => broken(m) ? STAG.worth : 1;
export const stopped = m => m.kind === 'stag' && ['hour', 'held'].includes(m.act?.k);
// Whether an attack that starts now goes for the antlers. A rule that aims at them says yes. With no rule about them at all, the hero decides by itself.
const about = r => r.t === 'antlers' || [r, ...(r.more || [])].some(c => c.c === 'antlers');
export function aims(g, t) {
  if (!t || t.kind !== 'stag') return false; if (g.manual) return g.input?.horn ?? STAG.auto; const r = g.rules[g.hero.rule]; if (r?.t === 'antlers') return true;
  return STAG.auto && !g.rules.some(r => r.a && about(r));
}
// Where a hit on the Stag goes: into the hour while it stands still, into the antlers when they are aimed at, or into his life (false).
export function taken(g, m, n) {
  if (m.kind !== 'stag') return false; const horn = g.hero.horn && whole(m) && m.horns > 0;
  if (stopped(m)) { if (horn) m.hornStore = (m.hornStore || 0) + n; else m.store = (m.store || 0) + n; return true; }
  if (horn) { m.horns -= n; return true; } return false;
}
export const hornLife = m => ({ now: Math.max(0, m.horns ?? 0), most: m.max * STAG.antlers });

export function stagFights({ mark, chase, spawn, emit, power, rnd, wound, dist, move, open, shoot, hurt, hurtAlly, notice, autoRoll, judge, die }) {
  const T = STAG_HITS, blow = (id, name, wait, k) => ({ wait, el: T[id][2] || 'phys', name, tell: id, ...k });
  // The damage that hung in the air lands at once.
  function release(g, m, shattered) {
    m.act = null; m.hour = STAG.every * TPS; m.cd = Math.max(m.cd, 14); const n = m.store || 0, k = m.hornStore || 0; m.store = m.hornStore = 0; m.horns -= k; m.hp -= n; m.hitAt = g.tick;
    if (n + k > 0) emit(g, { k: 'hit', x: m.x, y: m.y, n: Math.round(n + k), crit: true, id: m.id, el: 'cold' });
    if (shattered) emit(g, { k: 'shatter', id: m.id, x: m.x, y: m.y }); if (m.hp <= 0) { die(g, m); return true; } return false;
  }
  // Icicles over the hero and all around it. They fall when the hour ends by itself. `who` calls it: the king on his back, or the king on foot.
  function hour(g, m, who, shards) {
    const at = Math.round(STAG.long * TPS), run = g.run, h = g.hero, c = { x: (run.rooms[0].x + run.rooms[1].x) / 2 + .5, y: (run.rooms[0].y + run.rooms[1].y) / 2 + .5 }; m.store = m.hornStore = 0; m.act = { k: shards ? 'held' : 'hour', t: 0, at };
    const spots = [{ x: h.x, y: h.y }]; for (let i = 0; i < 40 && spots.length < 9; i++) { const a = rnd(g.rng.fight) * 6.283, d = 1.5 + rnd(g.rng.fight) * 7, q = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d }; if (open(run, q.x, q.y, .3) && spots.every(o => dist(o, q) > 2.6)) spots.push(q); }
    for (const q of spots) mark(g, m, { ...q, r: 1.35, dmg: power(g, m) * T['stag-hour'][0], hour: m.id, hang: shards ? 'antlersmall' : 'icicle', ...blow('stag-hour', 'Stopped Hour', at - 1) });
    emit(g, { k: 'hour', id: who.id, x: who.x, y: who.y });
  }
  // The antlers burst: the king is thrown, and what is left of the Stag runs wild.
  function shed(g, m) {
    const run = g.run; m.horns = 0; m.phase = 10; m.spd *= STAG.faster; m.act = null; m.cd = 16; emit(g, { k: 'antlers', id: m.id, x: m.x, y: m.y });
    let to = null, far = -1; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = { x: m.x + Math.cos(a) * STAG.saddle, y: m.y + Math.sin(a) * STAG.saddle }, d = dist(q, g.hero); if (open(run, q.x, q.y, .5) && d > far) { far = d; to = q; } } to ||= { x: run.rooms[1].x + .5, y: run.rooms[1].y + .5 };
    const l = dist(to, m) || 1, k = spawn(g, 'hushking', m.x + (to.x - m.x) / l * 1.4, m.y + (to.y - m.y) / l * 1.4, m.lvl - (m.up || 0), 99); k.wake = true; k.stun = 20; k.saddle = to; run.left++; m.king = k.id;
    mark(g, m, { x: to.x, y: to.y, r: .6, wait: 1e6, dmg: 0, calm: 1, lies: 'lostsaddle', name: 'The empty saddle' });
  }
  function leap(g, m, h, left, first) {
    const wait = wound(m, first ? T['stag-leap'][1] : 14), d = dist(m, h) || 1, x = (h.x - m.x) / d, y = (h.y - m.y) / d; m.fx = x; m.fy = y;
    const far = Math.min(d, 7), to = { x: m.x + x * far, y: m.y + y * far }; m.act = { k: 'leap', t: 0, at: wait, to, left }; m.cd = rest(m, REST.stag.leap); mark(g, m, { ...to, r: 1.6, dmg: power(g, m) * T['stag-leap'][0], ...blow('stag-leap', 'Leap', wait) });
  }
  return {
    stag(g, m, d) {
      const run = g.run, h = m.on ? run.ally : g.hero, l = d || 1, x = (h.x - m.x) / l, y = (h.y - m.y) / l;
      if (m.horns == null) { m.horns = m.max * STAG.antlers; m.hour = STAG.first * TPS; }
      if (stopped(m)) {
        const a = m.act, king = m.king && run.mons.find(o => o.id === m.king), over = (m.store || 0) + (m.hornStore || 0) >= m.max * STAG.crack || (a.k === 'held' && !(king?.hp > 0));
        if (++a.t < a.at && !over) return; if (release(g, m, over)) return;
      }
      if (m.phase < 10 && m.horns <= 0) return void shed(g, m);
      if (m.phase < 10 && m.hour > 0) m.hour--;
      if (m.act) {
        const a = m.act; if (a.k === 'leap' && a.at - a.t <= 8) { const q = Math.max(1, a.at - a.t); move(run, m, (a.to.x - m.x) / q, (a.to.y - m.y) / q, .3); m.moving = 3; }
        if (++a.t < a.at) return; m.act = null; if (a.k === 'leap' && a.left > 0) leap(g, m, h, a.left - 1); return;
      }
      if (m.phase >= 10) {
        if (m.cd > 0) {
          // Whoever stands behind him gets both hooves.
          if (d < 2.6 && !m.kicked && x * m.fx + y * m.fy < -.35) { const wait = wound(m, T['stag-kick'][1]); m.kicked = 1; m.act = { k: 'kick', t: 0, at: wait }; m.cd = rest(m, REST.stag.kick); mark(g, m, { x: m.x - m.fx * 1.7, y: m.y - m.fy * 1.7, r: 1.5, dmg: power(g, m) * T['stag-kick'][0], ...blow('stag-kick', 'Back kick', wait) }); return; }
          return void chase(g, m, 1.7);
        }
        m.kicked = 0;
        if (d < 3 && rnd(g.rng.fight) < .5) {
          const wait = wound(m, T['stag-stamp'][1]); m.act = { k: 'stamp', t: 0, at: wait }; m.cd = rest(m, REST.stag.stamp); m.fx = x; m.fy = y; mark(g, m, { x: m.x + x * .6, y: m.y + y * .6, r: 1.9, dmg: power(g, m) * T['stag-stamp'][0], ...blow('stag-stamp', 'Antler shards', wait) });
          const at = rnd(g.rng.fight) * 6.283; for (let i = 0; i < 5; i++) { const q = at + i * 1.257; mark(g, m, { x: m.x + Math.cos(q) * 3.9, y: m.y + Math.sin(q) * 3.9, r: .9, dmg: power(g, m) * .55, rises: 'antlerspikes', ...blow('stag-stamp', 'Antler shards', wait + 6) }); }
        } else leap(g, m, h, 2, true);
        return;
      }
      if (m.hour <= 0) return void hour(g, m, m, false);
      if (m.cd > 0) return void chase(g, m, 1.9);
      if (d < 3.4 && rnd(g.rng.fight) < .7) {
        // He turns his flank to the hero and rakes both sides at once. In front of him and behind him is room.
        const wait = wound(m, T['stag-rake'][1]), s = rnd(g.rng.fight) < .5 ? 1 : -1; m.fx = -y * s; m.fy = x * s; m.act = { k: 'rake', t: 0, at: wait }; m.cd = rest(m, REST.stag.rake);
        for (const q of [-1, 1]) mark(g, m, { x: m.x + x * q * 2.1, y: m.y + y * q * 2.1, r: 1.85, dmg: power(g, m) * T['stag-rake'][0], ...blow('stag-rake', 'Antler rake', wait) });
      } else {
        const wait = wound(m, T['stag-icicle'][1]); m.fx = x; m.fy = y; m.act = { k: 'call', t: 0, at: wait }; m.cd = rest(m, REST.stag.icicle);
        for (let i = 0; i < 3; i++) mark(g, m, { x: h.x + (i ? rnd(g.rng.fight) * 5 - 2.5 : 0), y: h.y + (i ? rnd(g.rng.fight) * 5 - 2.5 : 0), r: 1.2, dmg: power(g, m) * T['stag-icicle'][0], hang: 'icicle', ...blow('stag-icicle', 'Falling icicle', wait + i * 5) });
      }
    },
    // The king on foot limps to his saddle. There he stops the hour once more.
    hushking(g, m) {
      const run = g.run, stag = run.mons.find(o => o.kind === 'stag' && o.hp > 0), to = m.saddle; if (!stag || !to || m.sat) return; const d = dist(m, to);
      if (d < .3) { if (stopped(stag) || stag.act) return; m.sat = 1; hour(g, stag, m, true); return; }
      const v = Math.min(d, m.spd / TPS); m.fx = (to.x - m.x) / d; m.fy = (to.y - m.y) / d; m.moving = 3; const was = [m.x, m.y]; if (!move(run, m, m.fx * v, m.fy * v, .25) || Math.abs(m.x - was[0]) + Math.abs(m.y - was[1]) < .001) { m.x += m.fx * v; m.y += m.fy * v; }
    },
  };
}

export function stagTricks({ mark, emit, power, rnd, wound, dist, move, open, sees, shoot, hurt, hurtAlly, notice, autoRoll, judge, die }) {
  // One of three trails in the snow, one moment at a time.
  function burrow(g, m) {
    const a = m.act, run = g.run, h = g.hero, al = run.ally, v = SNOW.speed / TPS, src = 'Snow trail'; a.t++; m.moving = 3; if (a.t < a.from) return; m.fx = a.x; m.fy = a.y;
    if (!move(run, m, a.x * v, a.y * v, .3)) a.t = a.at; const left = a.t - a.from; if (left > 5) m.phase = 0;
    if (!g.manual && !a.hit) { notice(g, src, a); const q = (h.x - m.x) * -a.y + (h.y - m.y) * a.x < 0 ? -1 : 1; if (a.late <= 0 && dist(m, h) < 2.4) autoRoll(g, -a.y * q, a.x * q); }
    if (al && !al.dead && !a.hitA && dist(m, al) < m.r + .5) { a.hitA = 1; hurtAlly(g, power(g, m) * SNOW.hit, 'cold', m, 1); }
    if (dist(m, h) < 2) a.near = 1; if (!a.hit && dist(m, h) < m.r + .5) { a.hit = 1; if (h.roll <= 0) a.struck = 1; hurt(g, power(g, m) * SNOW.hit, 'cold', src, 2, false, 1, 1, 1, m.kind); }
    if (a.t < a.at) return; if (a.near) judge(g, src, !!a.struck, true, undefined, a.ace); m.phase = 0; m.act = null; m.cd = strong(m);
  }
  return {
    // Half of what hits Varrick goes to the Pikemen who still stand. Nothing of it is lost.
    muster(g, m, n, loss) {
      const l = g.run.mons.filter(o => o !== m && o.hp > 0 && o.grp === m.grp && dist(o, m) < MUSTER.near); if (!l.length) return n; const each = n * MUSTER.share / l.length;
      for (const o of l) { o.hp -= each; o.hitAt = g.tick; loss?.(o, each); if (o.hp <= 0) die(g, o); } return n * (1 - MUSTER.share);
    },
    // True while the trick is all the monster does in this moment.
    act(g, m, d) {
      const run = g.run, h = m.on ? run.ally : g.hero;
      if (m.power === 'trails') {
        if (m.act?.k === 'trail') { burrow(g, m); return true; }
        if ((m.dive = (m.dive ?? 2.5 * TPS) - 1) > 0 || m.act || d > 7) return false; const at = rnd(g.rng.fight) * 6.283, ways = [];
        for (const far of [SNOW.far, 3.6]) for (let i = 0; i < 12 && ways.length < 3; i++) { const a = at + (i % 3) * 2.094 + (i > 2 ? i * .37 : 0), q = { x: h.x + Math.cos(a) * far, y: h.y + Math.sin(a) * far, far }; if (open(run, q.x, q.y, .3) && sees(run, q, h) && ways.every(o => dist(o, q) > 2)) ways.push(q); }
        m.dive = (ways.length ? SNOW.every : 1) * TPS; if (!ways.length) return false; const wait = wound(m, SNOW.wait), true1 = Math.floor(rnd(g.rng.fight) * ways.length);
        for (const [i, q] of ways.entries()) { const x = (h.x - q.x) / q.far, y = (h.y - q.y) / q.far; mark(g, m, { x: q.x, y: q.y, kind: 'line', dx: x, dy: y, len: i === true1 ? q.far + 2 : q.far - 1.2, r: .5, wait: i === true1 ? wait : wait - 7, dmg: 0, el: 'cold', snow: i === true1 ? 2 : 1, own: m.id }); if (i === true1) { m.x = m.px = q.x; m.y = m.py = q.y; m.act = { k: 'trail', t: 0, from: wait, at: wait + Math.round((q.far + 2) / SNOW.speed * TPS), x, y }; } }
        m.phase = 5; m.moving = 3; emit(g, { k: 'dive', x: m.x, y: m.y }); return true;
      }
      if (m.power === 'feast') {
        m.ate ||= 0; const a = m.act;
        if (a?.k === 'eat') { if (a.hp - m.hp >= m.max * FEAST.drop) { m.act = null; m.cd = 20; emit(g, { k: 'plate', x: m.x, y: m.y }); return true; } if (++a.t < a.at) return true; m.act = null; m.ate++; m.dmg *= FEAST.more; const n = m.max * FEAST.heal; m.hp = Math.min(m.max, m.hp + n); m.cd = 14; emit(g, { k: 'feast', x: m.x, y: m.y }); return true; }
        // The knives that stuck in the floor fly back to him.
        if (m.knives?.length && --m.back2 <= 0) { for (const q of m.knives) { const l = dist(q, m) || 1; shoot(g, { ...m, x: q.x, y: q.y }, (m.x - q.x) / l, (m.y - q.y) / l, 7, power(g, m) * .45, 'phys', 'malgrave-knives'); } m.knives = null; }
        if (m.ate < FEAST.most && !m.act) {
          const dead = run.mons.filter(o => (o.dead || o.hp <= 0) && !o.eaten && !o.raised && o.id !== m.id && o.grp === m.grp && dist(o, m) < FEAST.near); if (dead.length) { const q = dead.reduce((a, b) => dist(b, m) < dist(a, m) ? b : a), l = dist(q, m);
            if (l < 1) { q.eaten = 1; m.act = { k: 'eat', t: 0, at: FEAST.wait, hp: m.hp }; mark(g, m, { x: q.x, y: q.y, r: .8, wait: FEAST.wait, dmg: 0, calm: 1, lies: 'platecover', name: 'The ninth course' }); return true; }
            if ((q.sought = (q.sought || 0) + 1) > 6 * TPS) q.eaten = 1; const v = m.spd * 1.1 / TPS; m.fx = (q.x - m.x) / l; m.fy = (q.y - m.y) / l; m.moving = 3; move(run, m, m.fx * v, m.fy * v, .28); return true; }
        }
        if ((m.throw = (m.throw ?? 2 * TPS) - 1) <= 0 && !m.act && !m.knives && d < 7 && sees(run, m, h)) {
          m.throw = FEAST.knives * TPS; const to = Math.atan2(h.y - m.y, h.x - m.x); m.act = { k: 'knives', t: 0, at: wound(m, 14), to }; m.fx = Math.cos(to); m.fy = Math.sin(to); return true;
        }
        if (m.act?.k === 'knives') { const a = m.act; if (++a.t < a.at) return true; m.act = null; m.cd = 14; m.knives = []; m.back2 = 1.6 * TPS;
          for (const q of [-.35, 0, .35]) { const x = Math.cos(a.to + q), y = Math.sin(a.to + q); shoot(g, m, x, y, 9, power(g, m) * .55, 'phys', 'malgrave-knives'); let p = { x: m.x, y: m.y }; for (let i = 0; i < 12 && open(run, p.x + x * .5, p.y + y * .5, .2); i++) p = { x: p.x + x * .5, y: p.y + y * .5 }; m.knives.push(p); mark(g, m, { ...p, r: .3, wait: m.back2, dmg: 0, calm: 1, lies: 'knife', name: 'Table knife' }); } return true; }
      }
      return false;
    },
  };
}
