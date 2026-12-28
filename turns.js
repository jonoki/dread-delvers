// How the uniques that change a skill work. Numbers, texts and the switch are in turns-data.js.
// sim.js calls this only while the switch is on, and hands over the few functions of its own that are needed here.
import { TPS, SKILLS, EFFECTS, bossy } from './content.js';
import { TURN, IDS, SHARE } from './turns-data.js';

// How often a unique is picked, for weighted().
export const oddsOf = u => IDS.has(u[6]) ? SHARE : 1;
// The skills a hero with these effects has changed: { skill: { id, v } }, or null.
export function turnsOf(fx) { let out = null; for (const id in fx || {}) { const k = EFFECTS[id]?.turn; if (k) (out ||= {})[k] = { id, v: fx[id] }; } return out; }
// What a changed skill does more among several enemies, as `more` for derive(). The main skill counts in full, others by their share of its points.
export function worthOf(turn, skills) {
  let n = 0; const top = Math.max(1, ...Object.keys(skills).filter(k => !SKILLS[k]?.passive).map(k => skills[k]));
  for (const k in turn) n += (skills[k] || 0) / top * EFFECTS[turn[k].id].crowd * 100; return n;
}

// The rule a changed skill asks for, where the usual one would leave it unused.
export const RULES = { straw: { c: 'group', n: 2, a: 'straw', t: 'packed', more: [{ j: 'or', c: 'tough' }] } };

export function turns(use) {
  const { rnd, dist, near, stats, strike, zap, solid, sees, clear, emit, face, spotFor, move, skillLevel, values, lasts, immune } = use;
  const of = (g, id) => stats(g).turn?.[id], more = (v, q) => ({ ...v, hit: v.hit.map(n => n * q) }), lay = (g, o) => g.run.fields.push({ t: 0, ...o });
  const nearestOf = (list, p) => list.reduce((b, m) => !b || dist(m, p) < dist(b, p) ? m : b, null);
  const ACTS = {
    hurl(g, a, v, t, syn, own) { const h = g.hero, k = SKILLS.hurl, s = k.speed / TPS; g.run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, vx: h.fx * s, vy: h.fy * s, own: v.dmg * syn, how: 'hurl', el: 'phys', life: 5 * TPS, out: Math.round(.8 * TPS), turn: 'hurl', q: own.v / 100, done: [] }); },
    spin(g, a, v, t, syn, own) { const h = g.hero; lay(g, { k: 'coat', x: h.x + h.fx * .4, y: h.y + h.fy * .4, r: stats(g).arm.spin || 1.8, life: Math.round(TURN.spin.sec * (1 + stats(g).spinLong / 100) * TPS), own: v.dmg * syn * own.v / 100 }); },
    hail(g, a, v, t, syn, own) { const h = g.hero; g.run.fields = g.run.fields.filter(f => !f.orbit); lay(g, { k: 'hail', orbit: 1, x: h.x, y: h.y, r: TURN.hail.r, life: lasts(g, 'hail', v) * TPS, v: more(v, 1 + own.v / 100) }); },
    straw(g, a, v, t) { const h = g.hero, p = spotFor(g, a, t, SKILLS.straw.range), q = t && bossy(t) ? .8 : .5; g.run.fields = g.run.fields.filter(f => f.k !== 'straw'); lay(g, { k: 'straw', x: h.x + (p.x - h.x) * q, y: h.y + (p.y - h.y) * q, r: .35, life: TURN.straw.stand * TPS, hp: v.life, max: v.life, v }); },
    devil(g, a, v, t, syn, own) { const h = g.hero; lay(g, { k: 'devil', x: h.x, y: h.y, r: SKILLS.devil.blast, to: spotFor(g, a, t, SKILLS.devil.range), life: lasts(g, 'devil', v) * TPS, v, feed: own.v / 100, fed: 0 }); },
  };
  // What comes on top of the skill as it always was.
  const AFTER = {
    stomp(g, a, v, t, syn, own) { const h = g.hero; TURN.stomp.after.forEach((sec, i) => lay(g, { k: 'quake', x: h.x, y: h.y, r: use.reach(g, 'stomp') + TURN.stomp.wider * (i + 1), life: Math.round(sec * TPS), own: v.dmg * syn * own.v / 100 })); },
    bolt(g, a, v, t, syn, own) {
      const sparks = g.run.fields.filter(f => f.k === 'spark').slice(-TURN.bolt.most), hit = new Set();
      for (const f of sparks) { emit(g, { k: 'sky', x: f.x, y: f.y }); for (const m of near(g, SKILLS.bolt.blast, f)) if (!hit.has(m.id)) { hit.add(m.id); zap(g, m, 'bolt', more(v, own.v / 100)); } }
    },
  };
  return {
    of,
    // Whether the skill was dealt with here. Otherwise it goes on as usual.
    act(g, a, v, t, syn) { const own = of(g, a.id), f = own && ACTS[a.id]; if (!f) return false; if (a.spot || t) face(g.hero, a.spot || t); f(g, a, v, t, syn, own); return true; },
    after(g, a, v, t, syn) { const own = of(g, a.id); if (own) AFTER[a.id]?.(g, a, v, t, syn, own); },
    // An axe on its way back flies to the hero, over walls and whatever else is in between.
    fly(g, s) {
      if (s.turn !== 'hurl') return; const h = g.hero; if (!s.back && --s.out <= 0) this.wall(s);
      if (s.back) { const d = dist(s, h), v = SKILLS.hurl.speed / TPS; if (d < TURN.hurl.hand || h.dead) { s.life = 0; return; } s.vx = (h.x - s.x) / d * v; s.vy = (h.y - s.y) / d * v; }
    },
    // Whether a shot that meets a wall goes on all the same.
    wall(s) { if (s.turn !== 'hurl') return false; if (!s.back) { s.back = 1; s.done = []; s.own *= s.q; } return true; },
    hit(g, s, m) { s.done.push(m.id); strike(g, m, s.own, s.how, s.el); },
    // An arrow of the hero has hit: it glances off to whoever is close and has not had it yet.
    glance(g, s, m) {
      const own = s.how === 'bead' && of(g, 'bead'); if (!own || (s.turns || 0) >= TURN.bead.most) return;
      const to = nearestOf(near(g, TURN.bead.sight, s).filter(o => !s.done.includes(o.id) && o.wake && clear(g.run, s, o)), s); if (!to) return;
      const v = SKILLS.bead.speed / TPS, d = dist(s, to) || 1; s.turns = (s.turns || 0) + 1; s.own *= own.v / 100; s.vx = (to.x - s.x) / d * v; s.vy = (to.y - s.y) / d * v; s.stop = 0; s.life = Math.ceil((d + 1.5) / v);
    },
    // One moment of something that lies or walks about. sim.js has already counted the time.
    field(g, f, live) {
      const h = g.hero, run = g.run;
      if (f.k === 'hail' && f.orbit) {
        f.x = h.x; f.y = h.y; if (g.tick % 10 || near(g, f.r, h).length) return; // sim.js hits whoever is inside
        const m = nearestOf(live.filter(m => m.hp > 0 && m.wake && dist(m, h) < TURN.hail.throws && sees(run, h, m)), h); if (m) { emit(g, { k: 'hailstone', x: h.x, y: h.y, to: [m.x, m.y] }); for (const o of near(g, TURN.hail.blast, m)) zap(g, o, 'hail', f.v); }
      }
      else if (f.k === 'coat') {
        const k = TURN.spin, to = nearestOf(live.filter(m => m.hp > 0 && m.wake && dist(m, f) < k.sight && sees(run, f, m)), f), goal = to || h, d = dist(goal, f), v = k.speed / TPS;
        if (d > (to ? to.r + .4 : 1.6)) move(run, f, (goal.x - f.x) / d * v, (goal.y - f.y) / d * v, .25);
        if (f.t % Math.round(k.every * TPS) === 0) for (const m of near(g, f.r, f)) if (sees(run, f, m)) strike(g, m, f.own, 'spin');
      } else if (f.k === 'quake' && f.t >= f.life) { emit(g, { k: 'blast', x: f.x, y: f.y, r: f.r }); emit(g, { k: 'thud', x: f.x, y: f.y }); for (const m of near(g, f.r, f)) strike(g, m, f.own, 'stomp', 'storm'); }
      else if (f.k === 'wire' && f.t > 6 && of(g, 'wire')) {
        const k = TURN.wire, all = live.filter(m => m.hp > 0 && m.wake && dist(m, f) < k.sight && sees(run, f, m) && !run.fields.some(o => o !== f && o.k === 'wire' && o.after === m.id && o.t < o.life)), to = nearestOf(all.filter(m => !(m.held > g.tick)), f) || nearestOf(all, f); f.after = to?.id; // whoever is held already comes last
        if (to) { const d = dist(to, f) || 1, v = Math.min(d, k.speed / TPS); move(run, f, (to.x - f.x) / d * v, (to.y - f.y) / d * v, .15); f.walks = 1; } else f.walks = 0;
      } else if (f.k === 'straw' && f.t >= f.life && of(g, 'straw')) {
        const k = TURN.straw, l = Math.max(skillLevel(g, 'swarm'), skillLevel(g, 'straw')), v = more(values(g.hero, 'swarm', l), of(g, 'straw').v / 100);
        const all = live.filter(m => m.hp > 0 && dist(m, f) < k.sight && clear(run, f, m)).sort((a, b) => dist(a, f) - dist(b, f)).slice(0, k.most);
        for (const m of all) lay(g, { k: 'swarm', x: f.x, y: f.y, on: m.id, life: k.sec * TPS + 1, v, loose: 1 }); emit(g, { k: 'snap', x: f.x, y: f.y });
      }
    },
    // A devil that has burned somebody. fed: the numbers it burns with now.
    ate(f) { if (f.feed && f.fed < TURN.devil.most) { f.fed++; f.r = SKILLS.devil.blast * (1 + TURN.devil.size * f.fed); } },
    fed: f => f.feed ? more(f.v, 1 + f.feed * f.fed) : f.v,
    snare: (g, v) => { const own = of(g, 'wire'); return own ? more(v, 1 + own.v / 100) : v; },
    // Whether the automatic hero should use a changed skill now: true or false, or null where the usual reasons hold.
    worth(g, id, t) {
      if (!of(g, id)) return null; const out = k => g.run.fields.some(f => f.k === k);
      if (id === 'hail') return !g.run.fields.some(f => f.orbit && f.life - f.t > .5 * TPS) && near(g, TURN.hail.throws - .5).some(m => m.wake && sees(g.run, g.hero, m));
      if (id === 'straw') return !out('straw') && t.wake && dist(t, g.hero) < SKILLS.straw.range; // crows don't care that Old Toll isn't fooled
      if (id === 'wire') return !(t.stun > 5); return null;
    },
    pace: (g, id) => id === 'spin' && of(g, 'spin') ? Math.round(TURN.spin.act * TPS) : null,
    // For skillDamage(): how much more one enemy takes over time than from the skill as it was, and how many hits an unusual one makes.
    factor(g, id, v) {
      const own = of(g, id); if (!own) return 1; const q = own.v / 100;
      if (id === 'hurl') return 1 + q; if (id === 'stomp') return 1 + q * TURN.stomp.after.length; if (id === 'hail' || id === 'wire') return 1 + q; if (id === 'bolt') return g.hero.skills.seeds ? 1 + q : 1;
      if (id === 'devil') { const n = Math.floor(lasts(g, 'devil', v) / SKILLS.devil.pulse); let sum = 0; for (let i = 0; i < n; i++) sum += Math.min(i, TURN.devil.most); return 1 + q * sum / (n || 1); }
      if (id === 'spin') return q * Math.floor(TURN.spin.sec * (1 + stats(g).spinLong / 100) / TURN.spin.every) / Math.floor(Math.round(2 * TPS * (1 + stats(g).spinLong / 100)) / 6); return 1;
    },
  };
}
