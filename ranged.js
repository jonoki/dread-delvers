// How bows, snares and crows work, for the next update. The numbers and the switch are in ranged-data.js.
// sim.js calls this only while the switch is on, and hands over the few functions of its own that are needed here.
import { TPS, SKILLS, HEROES, bossy } from './content.js'; import { shrugs } from './depths.js';

// What this class adds to the hero's numbers. It only reads, so the numbers can be worked out without the fight.
export function rangedNumbers({ stats }) {
  return {
    // What the class's always-on skills add to the hero's numbers.
    derive(s, on) { const eye = on('eye'), feast = on('feast'), barbs = on('barbs'); s.crit += eye.crit; s.move += eye.move; s.kill += feast.kill; s.spflat += feast.spirit; if (barbs.chance) s.wound = barbs; s.lime = on('lime'); s.scrit += eye.crit; },
    // The first bow attack after a hop is faster.
    quick: (g, id) => g.hero.nock > g.tick && stats(g).arm.shot && (id === 'basic' || SKILLS[id]?.arms?.includes('bow')) ? HEROES[g.hero.cls].dodge.quick || 1 : 1,
    guarded: g => g.run?.fields.find(f => f.k === 'wings')?.v?.dodge || 0,
  };
}
export function ranged(use) {
  const { rnd, dist, near, stats, strike, zap, afflict, put, solid, sees, clear, emit, face, spotFor, passed, move, flown, thrown, lasting } = use;
  const isBoss = bossy, of = (g, k) => g.run.fields.filter(f => f.k === k);
  // Holds an enemy in place. Bosses can’t be held. Whoever is caught, he as well, takes more damage from a hero with Birdlime.
  function hold(g, m, secs) { if (shrugs(m, () => rnd(g.rng.fight))) return; m.held = g.tick + Math.round(secs * TPS); if (isBoss(m)) return; m.stun = Math.max(m.stun || 0, Math.round(secs * TPS)); m.act = null; m.held = g.tick + m.stun; }
  // An arrow. `done` lists who it has met, shared by all arrows of a spread, so nobody is hit twice by one shot.
  function shoot(g, fx, fy, own, how, b, o = {}) {
    const h = g.hero, s = stats(g), v = b.speed / TPS;
    g.run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, x0: h.x, y0: h.y, vx: fx * v, vy: fy * v, own, how, el: 'phys', arrow: 1, life: Math.round((b.range + 1.5) / b.speed * TPS), done: [], ...(s.pierce && rnd(g.rng.fight) * 100 < s.pierce ? { through: 1 } : {}), ...o });
  }
  function hit(g, s, m) {
    s.done.push(m.id); if (s.many && (s.many[m.id] = (s.many[m.id] || 0) + 1) > 1) { use.hushed(() => strike(g, m, s.own * use.kit().again(g) * flown(g, Math.hypot(s.x - s.x0, s.y - s.y0)), s.how, 'phys')); if (!s.through) s.stop = 1; return; }
    strike(g, m, s.own * flown(g, Math.hypot(s.x - s.x0, s.y - s.y0)), s.how, 'phys');
    if (s.how === 'pin' && m.hp > 0 && !isBoss(m) && !shrugs(m, () => rnd(g.rng.fight))) { m.stun = Math.max(m.stun || 0, Math.round(s.sec * TPS)); m.act = null; }
    if (!s.through) s.stop = 1;
  }
  const lay = (g, o) => g.run.fields.push({ t: 0, ...o });
  const newest = (g, k, most) => { const old = of(g, k).filter(f => !f.loose); if (old.length > most) { const gone = new Set(old.slice(0, old.length - most)); g.run.fields = g.run.fields.filter(f => !gone.has(f)); } };
  const ACTS = {
    bead: (g, a, v, t, syn) => aim(g, a, t) && shoot(g, g.hero.fx, g.hero.fy, v.dmg * syn, 'bead', SKILLS.bead),
    pin: (g, a, v, t, syn) => aim(g, a, t) && shoot(g, g.hero.fx, g.hero.fy, v.dmg * syn, 'pin', SKILLS.pin, { sec: v.sec }),
    skewer: (g, a, v, t, syn) => aim(g, a, t) && shoot(g, g.hero.fx, g.hero.fy, v.dmg * syn, 'skewer', SKILLS.skewer, { through: 1 }),
    fan: (g, a, v, t, syn) => { aim(g, a, t); const at = Math.atan2(g.hero.fy, g.hero.fx), done = [], kit = use.kit(), one = kit && kit.again(g), many = {}; for (let i = 0; i < v.n; i++) { const q = at + (i - (v.n - 1) / 2) * .2 * (one ? kit.wide(g) : 1); shoot(g, Math.cos(q), Math.sin(q), v.dmg * syn, 'fan', SKILLS.fan, one ? { done: [], many } : { done }); } },
    rain: (g, a, v, t, syn) => { const p = spotFor(g, a, t, SKILLS.rain.range); lay(g, { k: 'arrows', ...p, r: SKILLS.rain.blast, life: v.sec * TPS + 1, v, own: v.dmg * syn, d: dist(g.hero, p) }); },
    wire: (g, a, v, t) => { lay(g, { k: 'wire', ...spotFor(g, a, t, SKILLS.wire.range), life: SKILLS.wire.life * TPS, v }); newest(g, 'wire', SKILLS.wire.most + (use.kit()?.snares(g) || 0)); },
    pitch: (g, a, v, t) => { const p = spotFor(g, a, t, SKILLS.pitch.range), r = SKILLS.pitch.blast; emit(g, { k: 'oil', ...p, r }); for (const m of near(g, r, p)) { zap(g, m, 'pitch', v); } },
    straw: (g, a, v, t) => { const h = g.hero, p = spotFor(g, a, t, SKILLS.straw.range); g.run.fields = g.run.fields.filter(f => f.k !== 'straw'); lay(g, { k: 'straw', x: (p.x + h.x) / 2, y: (p.y + h.y) / 2, r: .35, life: v.sec * TPS, hp: v.life, max: v.life, v }); },
    deadfall: (g, a, v, t) => lay(g, { k: 'deadfall', ...spotFor(g, a, t, SKILLS.deadfall.range), r: SKILLS.deadfall.blast, life: (SKILLS.deadfall.wait + .4) * TPS, v }),
    swarm: (g, a, v, t) => { const to = t || near(g, 3, a.spot || g.hero)[0]; if (!to) return; lay(g, { k: 'swarm', x: g.hero.x, y: g.hero.y, on: to.id, life: v.sec * TPS + 1, v }); newest(g, 'swarm', SKILLS.swarm.most); },
    wings: (g, a, v) => { g.run.fields = g.run.fields.filter(f => f.k !== 'wings'); lay(g, { k: 'wings', x: g.hero.x, y: g.hero.y, life: v.sec * TPS, v }); },
    murder: (g, a, v, t) => { aim(g, a, t); const h = g.hero, k = SKILLS.murder; lay(g, { k: 'flock', x: h.x + h.fx * .8, y: h.y + h.fy * .8, dx: h.fx, dy: h.fy, wide: k.wide, life: k.far / k.speed * TPS, v, hit: {} }); },
    // Four stabs: the first on the target, and all of them along the line of the blade.
    stitch: (g, a, v, t, syn) => { const s = stats(g), far = SKILLS.stitch.range + .2 + s.reach; if (t) face(g.hero, t); for (let i = 0; i < SKILLS.stitch.hits; i++) for (const m of new Set([...(t && dist(g.hero, t) < far + t.r ? [t] : []), ...passed(g, far, 0, s.arm.line || .35)])) strike(g, m, v.dmg * syn * (m === t || !t ? 1 : s.arm.rest / 100), 'stitch'); },
    topple: (g, a, v, t, syn) => { const h = g.hero; if (t) face(h, t); for (const m of passed(g, SKILLS.topple.range + stats(g).reach, -.1)) { if (!sees(g.run, h, m)) continue; strike(g, m, v.dmg * syn, 'topple'); if (m.hp > 0 && !isBoss(m)) { const d = dist(h, m) || 1; m.act = null; m.stun = Math.max(m.stun || 0, v.stun * TPS); m.push = { x: (m.x - h.x) / d * v.push / 6, y: (m.y - h.y) / d * v.push / 6, t: 6 }; } } emit(g, { k: 'thud', x: h.x + h.fx, y: h.y + h.fy }); },
  };
  function aim(g, a, t) { if (a.spot || t) face(g.hero, a.spot || t); return true; }

  return {
    newest,     acts: id => id in ACTS, act: (g, a, v, t, syn) => ACTS[a.id](g, a, v, t, syn), shoot, hit,
    more: (g, m) => m.held > g.tick ? 1 + (stats(g).lime?.dmg || 0) / 100 : 1,
    // Whether the automatic hero should spend a skill on this enemy now.
    worth(g, id, t) {
      if (id === 'wire') return !(t.stun > 5) && !of(g, 'wire').some(f => dist(f, t) < 1.4);
      if (id === 'swarm') return !of(g, 'swarm').some(f => f.on === t.id);
      if (id === 'straw') return !of(g, 'straw').length && !isBoss(t);
      if (id === 'rain') return !of(g, 'arrows').some(f => dist(f, t) < 1.5); return true;
    },
    // The straw man an enemy goes for, if one is close enough. In a room those of teammates count as well.
    lure(g, m) {
      if (isBoss(m) || m.taunt > 0) return null; let b = null, bd = SKILLS.straw.reach; const own = g.ghost ? g.host : g, all = [...(own.run?.fields || []), ...(own.with || []).flatMap(w => w.fields || [])];
      for (const f of all) if (f.k === 'straw' && f.t < f.life && (f.hp === undefined || f.hp > 0)) { const d = dist(f, m); if (d < bd && clear(g.run, m, f)) { b = f; bd = d; } } return b;
    },
    struck(g, m, n) { const f = m.lure; f.hp -= n; f.shake = g.tick; emit(g, { k: 'block', x: f.x, y: f.y }); if (f.hp <= 0) f.life = 0; },
    // One moment of something on the ground or in the air. sim.js has already counted the time.
    field(g, f, live, beat) {
      const h = g.hero, run = g.run;
      if (f.k === 'arrows' && f.t % 10 === 0) for (const m of near(g, f.r, f)) strike(g, m, f.own * flown(g, f.d), 'rain');
      else if (f.k === 'wire' && f.t > 6) { const m = live.find(m => m.hp > 0 && dist(m, f) < m.r + (f.free ? use.kit().catches : .45)); if (m) { f.life = 0; emit(g, { k: 'snap', x: f.x, y: f.y }); if (!f.free || use.kit().holds(g, f, m)) hold(g, m, f.v.sec + (stats(g).lime?.sec || 0)); zap(g, m, 'wire', use.snare ? use.snare(g, f.v) : f.v); } }
      else if (f.k === 'deadfall' && f.t === Math.round(SKILLS.deadfall.wait * TPS)) { emit(g, { k: 'land', x: f.x, y: f.y, r: f.r }); for (const m of near(g, f.r, f)) { hold(g, m, f.v.stun); zap(g, m, 'deadfall', f.v); } }
      else if (f.k === 'swarm') {
        let m = live.find(m => m.id === f.on && m.hp > 0); if (!m) { m = live.filter(m => m.hp > 0 && m.wake && dist(m, f) < 5).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (!m) { f.life = 0; return; } f.on = m.id; }
        f.x += (m.x - f.x) * .3; f.y += (m.y - f.y) * .3; if (f.t % 10 === 0 && dist(f, m) < 1.5) zap(g, m, 'swarm', f.v);
      } else if (f.k === 'wings') { f.x = h.x; f.y = h.y; if (f.t % 10 === 0) { const m = near(g, SKILLS.wings.range).filter(m => m.wake && sees(run, h, m)).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (m) zap(g, m, 'wings', f.v); } }
      else if (f.k === 'flock') {
        const v = SKILLS.murder.speed / TPS; f.x += f.dx * v; f.y += f.dy * v;
        for (const m of live) { if (m.hp <= 0 || f.hit[m.id] > g.tick) continue; const x = m.x - f.x, y = m.y - f.y; if (Math.abs(-x * f.dy + y * f.dx) > f.wide / 2 + m.r || Math.abs(x * f.dx + y * f.dy) > 1.5 + m.r) continue; f.hit[m.id] = g.tick + SKILLS.murder.pulse * TPS; m.weak = Math.max(m.weak || 0, f.v.sec * TPS); m.weakBy = Math.max(m.weak > 0 ? m.weakBy || 0 : 0, f.v.weak); zap(g, m, 'murder', f.v); }
      }
    },
  };
}
