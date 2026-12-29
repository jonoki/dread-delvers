// How the uniques that change a skill work. Numbers, texts and the switch are in turns-data.js.
// sim.js calls this only while the switch is on, and hands over the few functions of its own that are needed here.
import { TPS, SKILLS, EFFECTS, bossy } from './content.js'; import { shrugs } from './depths.js';
import { TURN, IDS, SHARE } from './turns-data.js';
import { TRIALS_ON, FORM, FORM_TEXT } from './trials-data.js';

// How often a unique is picked, for weighted().
export const oddsOf = u => IDS.has(u[6]) ? SHARE : 1;
// The skills a hero has changed: { skill: { id, v } }, or null. fx: the effects it wears.
// forms: the versions won in trials, { skill: 1 when switched on }. An item goes before them.
export function turnsOf(fx, forms) { let out = null; if (TRIALS_ON) for (const k in forms || {}) if (forms[k] && FORM[k]) (out ||= {})[k] = { form: 1, v: FORM[k].v }; for (const id in fx || {}) { const k = EFFECTS[id]?.turn; if (k) (out ||= {})[k] = { id, v: fx[id] }; } return out; }
// What a changed skill does more among several enemies, as `more` for derive(). The main skill counts in full, others by their share of its points.
export function worthOf(turn, skills) {
  let n = 0; const top = Math.max(1, ...Object.keys(skills).filter(k => !SKILLS[k]?.passive).map(k => skills[k]));
  for (const k in turn) n += (skills[k] || 0) / top * (turn[k].form ? FORM[k] : EFFECTS[turn[k].id]).crowd * 100; return n;
}

export const formSays = k => { const [name, says] = FORM_TEXT[k]; return { name, text: says(FORM[k]) }; };

// The rule a changed skill asks for, where the usual one would leave it unused.
export const RULES = { straw: { c: 'group', n: 2, a: 'straw', t: 'packed', more: [{ j: 'or', c: 'tough' }] }, surge: { c: 'group', n: 3, a: 'surge', t: 'packed' } };

const turnOf = stats => (g, id) => stats(g).turn?.[id];
// The numbers of changed skills. They only read, so they can be worked out without the fight.
export function turnNumbers({ stats, lasts }) {
  const of = turnOf(stats);
  return {
    // How much further away a changed skill is of use, in paces.
    reach: (g, id) => id === 'arc' && of(g, 'arc') ? FORM.arc.far - 1.5 : id === 'surge' && of(g, 'surge') ? FORM.surge.far - SKILLS.surge.range : 0,
    pace: (g, id) => id === 'spin' && of(g, 'spin') ? Math.round(TURN.spin.act * TPS) : null,
    // For skillDamage(): how much more one enemy takes over time than from the skill as it was, and how many hits an unusual one makes.
    factor(g, id, v) {
      const own = of(g, id); if (!own) return 1; const q = own.v / 100;
      if (own.form) return { burst: q, surge: 1 + q, skewer: 1 + q, swarm: 1 + q, deadfall: 1 + q, illwind: 1 + q * FORM.illwind.sec * 2 }[id] || 1;
      if (id === 'hurl') return 1 + q; if (id === 'stomp') return 1 + q * TURN.stomp.after.length; if (id === 'hail' || id === 'wire') return 1 + q; if (id === 'bolt') return g.hero.skills.seeds ? 1 + q : 1;
      if (id === 'devil') { const n = Math.floor(lasts(g, 'devil', v) / SKILLS.devil.pulse); let sum = 0; for (let i = 0; i < n; i++) sum += Math.min(i, TURN.devil.most); return 1 + q * sum / (n || 1); }
      if (id === 'spin') return q * Math.floor(TURN.spin.sec * (1 + stats(g).spinLong / 100) / TURN.spin.every) / Math.floor(Math.round(2 * TPS * (1 + stats(g).spinLong / 100)) / 6); return 1;
    },
  };
}
export function turns(use) {
  const { rnd, dist, near, stats, strike, zap, solid, sees, clear, emit, face, spotFor, move, skillLevel, values, lasts, immune } = use;
  const of = turnOf(stats), more = (v, q) => ({ ...v, hit: v.hit.map(n => n * q) }), lay = (g, o) => g.run.fields.push({ t: 0, ...o });
  const nearestOf = (list, p) => list.reduce((b, m) => !b || dist(m, p) < dist(b, p) ? m : b, null);
  const ACTS = {
    hurl(g, a, v, t, syn, own) { const h = g.hero, k = SKILLS.hurl, s = k.speed / TPS; g.run.shots.push({ x: h.x, y: h.y, px: h.x, py: h.y, vx: h.fx * s, vy: h.fy * s, own: v.dmg * syn, how: 'hurl', el: 'phys', life: 5 * TPS, out: Math.round(.8 * TPS), turn: 'hurl', q: own.v / 100, done: [] }); },
    spin(g, a, v, t, syn, own) { const h = g.hero; lay(g, { k: 'coat', x: h.x + h.fx * .4, y: h.y + h.fy * .4, r: stats(g).arm.spin || 1.8, life: Math.round(TURN.spin.sec * (1 + stats(g).spinLong / 100) * TPS), own: v.dmg * syn * own.v / 100 }); },
    hail(g, a, v, t, syn, own) { const h = g.hero; g.run.fields = g.run.fields.filter(f => !f.orbit); lay(g, { k: 'hail', orbit: 1, x: h.x, y: h.y, r: TURN.hail.r, life: lasts(g, 'hail', v) * TPS, v: more(v, 1 + own.v / 100) }); },
    straw(g, a, v, t) { const h = g.hero, p = spotFor(g, a, t, SKILLS.straw.range), q = t && bossy(t) ? .8 : .5; g.run.fields = g.run.fields.filter(f => f.k !== 'straw'); lay(g, { k: 'straw', x: h.x + (p.x - h.x) * q, y: h.y + (p.y - h.y) * q, r: .35, life: TURN.straw.stand * TPS, hp: v.life, max: v.life, v }); },
    devil(g, a, v, t, syn, own) { const h = g.hero; lay(g, { k: 'devil', x: h.x, y: h.y, r: SKILLS.devil.blast, to: spotFor(g, a, t, SKILLS.devil.range), life: lasts(g, 'devil', v) * TPS, v, feed: own.v / 100, fed: 0 }); },
  };
  // The same for the versions won in trials.
  Object.assign(ACTS, {
    burst(g, a, v, t, syn, own) { const k = SKILLS.burst, w = more(v, own.v / 100), n = {}; for (const f of g.run.fields.filter(f => f.k === 'spark' && f.t > 5)) { emit(g, { k: 'blast', x: f.x, y: f.y, r: k.blast }); for (const m of near(g, k.blast, f)) if ((n[m.id] = (n[m.id] || 0) + 1) <= k.hits) zap(g, m, 'burst', w); } },
    surge(g, a, v, t, syn, own) {
      const h = g.hero, k = FORM.surge, all = near(g, k.far).filter(m => sees(g.run, h, m)), to = nearestOf(all.filter(m => dist(m, h) > 2), h), at = to ? { x: to.x, y: to.y } : { x: h.x + h.fx * 2.2, y: h.y + h.fy * 2.2 }; // the heap is never on the caster's own feet
      for (const m of all) { zap(g, m, 'surge', more(v, 1 + own.v / 100)); if (m.hp > 0) heap(g, m, at, k.stun); } emit(g, { k: 'pull', ...at, r: k.far });
    },
  });
  // Throws an enemy to a spot in half a second and leaves it stunned there. Bosses stay where they are.
  const heap = (g, m, at, secs) => { if (bossy(m)) return; if (!shrugs(m, () => rnd(g.rng.fight))) { m.act = null; m.stun = Math.max(m.stun || 0, Math.round(secs * TPS)); } if (dist(m, at) > .3) m.push = { x: (at.x - m.x) / 8, y: (at.y - m.y) / 8, t: 8 }; };
  // What comes on top of the skill as it always was.
  const AFTER = {
    arc(g, a, v, t, syn, own) { const h = g.hero, k = FORM.arc, r = 2.2 + stats(g).reach, had = {}; for (const m of near(g, r)) if (((m.x - h.x) * h.fx + (m.y - h.y) * h.fy) > 0) had[m.id] = 1; lay(g, { k: 'wave', x: h.x + h.fx, y: h.y + h.fy, dx: h.fx, dy: h.fy, wide: k.wide, speed: k.speed, life: Math.round((r - 1 + k.far) / k.speed * TPS), own: v.dmg * syn * own.v / 100, had }); }, // whoever the blade itself reaches is not cut twice
    skewer(g, a, v, t, syn, own) { const s = g.run.shots.at(-1); if (s?.how === 'skewer') s.own *= 1 + own.v / 100; },
    illwind(g, a, v, t, syn, own) { const to = a.spot || t, k = FORM.illwind; if (!to) return; const old = g.run.fields.filter(f => f.k === 'air'); if (old.length >= k.most) g.run.fields = g.run.fields.filter(f => f !== old[0]); lay(g, { k: 'air', x: to.x, y: to.y, r: k.r, life: k.sec * TPS + 1, v: more(v, own.v / 100) }); },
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
    // After a leap has landed: on to the next enemy, if there is one it hasn't had. True when the hero is in the air again.
    leap(g, a, t) {
      const k = FORM.lunge; if (!of(g, 'lunge') || (a.leaps || 0) >= k.most) return false; const done = [...(a.done || []), t.id], h = g.hero;
      const to = nearestOf(near(g, k.far).filter(m => m.wake && !done.includes(m.id) && clear(g.run, h, m)), h); if (!to) return false; face(h, to); h.act = { ...a, t: 0, tgt: to.id, spot: null, leaps: (a.leaps || 0) + 1, done, q: (a.q || 1) * k.v / 100 }; return true;
    },
    // A skewered enemy goes along to the end of the way.
    skewer(g, s, m) { const own = s.how === 'skewer' && of(g, 'skewer'); if (!own || m.hp <= 0) return; const l = Math.hypot(s.vx, s.vy) || 1; s.end ||= { x: m.x + s.vx / l * FORM.skewer.far, y: m.y + s.vy / l * FORM.skewer.far }; heap(g, m, s.end, FORM.skewer.stun); },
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
      this.skewer(g, s, m);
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
      else if (f.k === 'wave' || f.k === 'log') {
        const v = f.speed / TPS; f.x += f.dx * v; f.y += f.dy * v; if (solid(run, f.x, f.y)) { f.life = f.t; return; }
        for (const m of live) { if (m.hp <= 0 || f.had[m.id]) continue; const x = m.x - f.x, y = m.y - f.y; if (Math.abs(-x * f.dy + y * f.dx) > f.wide / 2 + m.r || Math.abs(x * f.dx + y * f.dy) > .5 + m.r) continue; f.had[m.id] = 1; if (f.k === 'wave') strike(g, m, f.own, 'arc'); else { zap(g, m, 'deadfall', f.v); if (m.hp > 0 && !bossy(m)) { m.act = null; m.push = { x: f.dx * .22, y: f.dy * .22, t: 6 }; } } }
      } else if (f.k === 'deadfall' && f.t === Math.round(SKILLS.deadfall.wait * TPS) && of(g, 'deadfall')) {
        const k = FORM.deadfall, dx = f.x - h.x, dy = f.y - h.y, l = Math.hypot(dx, dy) || 1; lay(g, { k: 'log', x: f.x, y: f.y, dx: l > .2 ? dx / l : h.fx, dy: l > .2 ? dy / l : h.fy, wide: k.wide, speed: k.speed, life: Math.round(k.far / k.speed * TPS), v: more(f.v, k.v / 100), had: {} });
      } else if (f.k === 'air') {
        const k = FORM.illwind, to = nearestOf(live.filter(m => m.hp > 0 && m.wake && dist(m, f) < 6), f); if (to && dist(to, f) > .3) { const d = dist(to, f); move(run, f, (to.x - f.x) / d * k.drift / TPS, (to.y - f.y) / d * k.drift / TPS, .2); }
        if (f.t % 10 === 0) for (const m of near(g, f.r, f)) zap(g, m, 'illwind', f.v);
      } else if (f.k === 'banner' && of(g, 'banner')) {
        const k = FORM.banner, d = dist(f, h); if (d > 1.1) { f.x += (h.x - f.x) * .12; f.y += (h.y - f.y) * .12; } f.walks = 1; if (f.t % Math.round(k.every * TPS) === 0) for (const m of near(g, k.r, f)) if (m.wake) strike(g, m, k.v, 'banner', 'fire');
      } else if (f.k === 'swarm' && of(g, 'swarm')) {
        const k = FORM.swarm; if (!f.bred) { f.bred = 1; f.v = more(f.v, 1 + k.v / 100); } if (live.some(m => m.id === f.on && m.hp > 0)) return;
        const next = live.filter(m => m.hp > 0 && m.wake && dist(m, f) < k.sight).sort((a, b) => dist(a, f) - dist(b, f)); if (!next.length) return; const taken = run.fields.filter(o => o.k === 'swarm' && o !== f && o.t < o.life), free = next.filter(m => !taken.some(o => o.on === m.id)), [one, two] = [...free, ...next.filter(m => !free.includes(m))];
        f.on = one.id; f.life = f.t + k.sec * TPS + 1; if (two && taken.length < k.most - 1) lay(g, { k: 'swarm', x: f.x, y: f.y, on: two.id, life: k.sec * TPS + 1, v: f.v, bred: 1, loose: 1 });
      } else if (f.k === 'coat') {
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
      if (id === 'straw') return !out('straw') && t.wake && dist(t, g.hero) < SKILLS.straw.range; // crows don't care that a boss isn't fooled
      if (id === 'wire') return !(t.stun > 5); if (id === 'illwind') return !g.run.fields.some(f => f.k === 'air' && dist(f, t) < 1.2 && f.life - f.t > TPS); return null;
    },
  };
}
