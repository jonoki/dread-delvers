// Keeps two games in step over any link that can send text. The host runs the monsters, and each side runs its own hero.
import * as S from './sim.js';
import { COOP } from './content.js';
const EVERY = 2, SEEN = 19, r2 = v => Math.round(v * 100) / 100;
const FLAGS = ['slow', 'stun', 'weak', 'weakBy', 'wet', 'tag', 'taunt', 'chill', 'burn', 'burnN', 'venom', 'doses', 'dose', 'bleed', 'bleedT', 'cuts', 'lame'], AILS = FLAGS.slice(7), CALLS = ['tag', 'taunt'], KEEP = ['weakBy', 'wet', ...AILS], HORNS = ['horns', 'store', 'hornStore'];
const hero = g => { const h = g.hero; return { x: r2(h.x), y: r2(h.y), hp: Math.round(h.hp), max: Math.round(S.stats(g).maxHp), lvl: h.lvl, cls: h.cls, arm: S.armOf(h.gear.weapon), dead: h.dead ? 1 : 0, town: g.town ? 1 : 0, loot: S.collecting(g) ? 1 : 0, roll: h.roll, fx: r2(h.fx), fy: r2(h.fy), moving: h.moving ? 1 : 0, act: h.act ? { id: h.act.id, t: h.act.t, at: h.act.at, len: h.act.len } : null, on: S.effectRows(g, h) }; };
const ally = g => { const a = g.run?.ally; return a ? { id: a.id, x: r2(a.x), y: r2(a.y), hp: Math.round(a.hp), max: Math.round(a.max), dead: !!a.dead, fx: r2(a.fx), fy: r2(a.fy), moving: a.moving ? 1 : 0, act: a.act, light: g.mercs[a.id]?.aura, on: S.effectRows(g, a) } : null; };
const spells = g => (g.run?.fields || []).map(f => { const { v, hit, ...o } = f; return o; }), flying = g => (g.run?.shots || []).filter(s => s.own).map(s => ({ x: r2(s.x), y: r2(s.y), vx: r2(s.vx), vy: r2(s.vy), el: s.el, how: s.how, own: 1, life: s.life, ...(s.arrow ? { arrow: 1 } : {}), ...(s.small ? { small: 1 } : {}) }));
const me = g => ({ hero: hero(g), ally: ally(g), fields: spells(g), shots: flying(g) });
// The other player, as something the page can draw. Movement is smoothed between messages.
function follow(g, who, o) { let w = (g.with ||= []).find(w => w.who === who); if (!w) g.with.push(w = { who, hero: null, ally: null }); for (const k of ['hero', 'ally']) { const n = o[k], was = w[k]; if (n) { n.px = was && was.id === n.id ? was.x : n.x; n.py = was && was.id === n.id ? was.y : n.y; n.tx = n.x; n.ty = n.y; n.x = n.px; n.y = n.py; } w[k] = n; } w.fields = o.fields; w.shots = o.shots.map(s => ({ ...s, px: s.x, py: s.y })); w.dead = o.hero.dead; w.town = o.hero.town; w.name = o.name || w.name; }
function glide(g) { for (const w of g.with || []) { for (const k of ['hero', 'ally']) { const n = w[k]; if (!n) continue; n.px = n.x; n.py = n.y; const far = Math.abs(n.tx - n.x) + Math.abs(n.ty - n.y) > 5; n.x += (n.tx - n.x) * (far ? 1 : .5); n.y += (n.ty - n.y) * (far ? 1 : .5); if (n.act && n.act.t < n.act.len) n.act.t++; } for (const s of w.shots) { s.px = s.x; s.py = s.y; s.x += s.vx; s.y += s.vy; } } }

// What a guest says about itself, checked before the host and the others use it: places are numbers, and lists hold things.
const thing = v => !!v && typeof v === 'object', placed = v => thing(v) && Number.isFinite(v.x) && Number.isFinite(v.y), sensible = o => placed(o.hero) && (o.ally == null || placed(o.ally)) && [o.fields, o.shots].every(l => Array.isArray(l) && l.every(thing));

// ---------- the host ----------
export function hosting(g, name = 'Host') {
  S.openParty(g); g.with = []; const guests = new Map(); let n = 0, zone = 0, next = 1;
  return {
    get players() { return guests.size + 1; },
    // A new guest: send is how to reach it. Returns its number, or 0 when the party is full.
    rename(who, v) { if (!who) name = v; else if (guests.has(who)) guests.get(who).name = v; },
    join(send, name) { if (guests.size + 1 >= COOP.most) return 0; const who = next++; guests.set(who, { who, name, send, ghost: S.addGhost(g), known: new Set(), at: null }); return who; },
    leave(who) { const o = guests.get(who); if (!o || !g.with) return; guests.delete(who); S.dropGhost(g, o.ghost); g.with = g.with.filter(w => w.who !== who); for (const q of guests.values()) q.send({ k: 'left', who }); },
    step() {
      const had = g.run; S.step(g); glide(g); if (g.run && g.run !== had) zone++;
      const mons = g.run?.mons || [], flat = m => [m.id, r2(m.x), r2(m.y), Math.round(m.hp * 10) / 10, m.wake ? 1 : m.back ? 2 : 0, r2(m.fx), r2(m.fy), m.moving ? m.off > g.tick - 6 ? 2 : 1 : 0, m.act ? [m.act.k || 0, m.act.t, m.act.at] : 0, m.phase, ...FLAGS.slice(0, 5).map(k => Math.round(m[k] || 0)), m.max, m.chill > 0 || m.burn > 0 || m.venom > 0 || m.bleedT > 0 ? AILS.map(k => r2(m[k] || 0)) : 0, ...(m.tag > 0 || m.taunt > 0 || m.horns != null ? [CALLS.map(k => m[k] || 0)] : []), ...(m.horns != null ? [HORNS.map(k => r2(m[k] || 0))] : [])], beat = ++n % EVERY === 0, wide = n % 20 === 0, mine = beat && g.run && { who: 0, name, ...me(g) };
      for (const o of guests.values()) {
        const out = o.ghost.out.splice(0); for (const e of out) if (e.k === 'zone') { e.zone = zone; o.known = new Set(e.mons.map(m => m.id)); }
        if (g.run) for (const m of mons) if (!o.known.has(m.id)) { o.known.add(m.id); if (m.hp > 0) out.push({ k: 'spawn', m: S.newcomer(m) }); }
        if (out.length) o.send({ k: 'news', zone, e: out }); if (!mine) continue;
        const at = o.ghost.hero, near = mons.filter(m => m.hp > 0 && (wide || ((m.wake || m.back) && Math.abs(m.x - at.x) + Math.abs(m.y - at.y) < SEEN * 1.4)));
        o.send({ k: 'state', zone, all: [mine, ...[...guests.values()].filter(q => q !== o && q.at).map(q => ({ who: q.who, name: q.name, ...q.at }))], left: g.run.left, going: g.run.going, to: S.upNext(g), used: g.run.things.flatMap((t, i) => t.used ? [i] : []), mons: near.map(flat) });
      }
    },
    hear(who, o) {
      const q = guests.get(who); if (!q || !g.run) return;
      if (o.k === 'state' && sensible(o)) { const { k, zone: z, ...at } = o; q.at = at; follow(g, who, { ...at, hero: { ...at.hero }, ally: at.ally && { ...at.ally }, name: q.name }); if (z === zone) S.moveGhost(q.ghost, o); }
      if (o.k === 'hits' && o.zone === zone) { const had = new Set(); for (const h of Array.isArray(o.hits) ? o.hits : []) if (Array.isArray(h) && !had.has(h[0])) { had.add(h[0]); S.ghostHit(g, q.ghost, h[0], h[1]); } for (const i of Array.isArray(o.used) ? o.used : []) if (Number.isInteger(i) && g.run?.things[i]) g.run.things[i].used = true; }
    },
    stop() { S.closeParty(g); delete g.with; },
  };
}
// ---------- the guest ----------
export function visiting(g, send) {
  S.leaveRift(g); // a descent of one's own ends at somebody else's door
  S.leaveLoot(g); const own = g.own = { zone: g.zone, route: [...g.route], policy: g.policy, peril: g.peril }; g.guest = true; g.run = null; g.town = null; g.with = []; let zone = -1, n = 0, hits = new Map(), used = new Set();
  const flush = () => { if (hits.size || used.size) send({ k: 'hits', zone, hits: [...hits], used: [...used] }); hits = new Map(); used = new Set(); };
  // News waits for the next step, so what it does to a monster (thorns, a cold cloud) is noticed and passed on too.
  let over = false, inbox = []; const drain = () => { for (const e of inbox.splice(0)) S.hear(g, e); };
  return {
    step() {
      const run = g.run, was = run?.mons.map(m => [m, m.hp, FLAGS.map(k => m[k] || 0), m.push, HORNS.map(k => m[k] || 0)]), opened = run?.things.map(t => t.used);
      drain(); S.step(g); glide(g); if (!run) return;
      // Whatever this hero just did to a monster is told to the host.
      for (const [m, hp, f, push, horn] of was) { const d = {}; if (m.horns != null) HORNS.forEach((k, i) => { const n = (i ? 1 : -1) * ((m[k] || 0) - horn[i]); if (n > .001) d[k] = n; }); if (m.hp < hp) d.hp = Math.round((hp - Math.max(0, m.hp)) * 100) / 100; FLAGS.forEach((k, i) => { if ((m[k] || 0) > f[i]) d[k] = Math.round(m[k] * 100) / 100; else if (f[i] > 0 && !KEEP.includes(k)) m[k] = f[i] - 1; }); if (d.bleedT || d.cuts) Object.assign(d, { bleed: r2(m.bleed), bleedT: m.bleedT, cuts: m.cuts }); else delete d.bleed; if (m.push && m.push !== push) d.push = { ...m.push }; if (m.push) m.push = null;
        for (const k in d) { const h = hits.get(m.id) || {}; h[k] = k === 'hp' || HORNS.includes(k) ? r2((h[k] || 0) + d[k]) : d[k]; hits.set(m.id, h); }
        if (m.hp > 0) { m.px = m.x; m.py = m.y; if (m.tx !== undefined) { const far = Math.abs(m.tx - m.x) + Math.abs(m.ty - m.y) > 4; m.x += (m.tx - m.x) * (far ? 1 : .5); m.y += (m.ty - m.y) * (far ? 1 : .5); } if (m.act) m.act.t++; } }
      run.things.forEach((t, i) => { if (t.used && !opened[i]) used.add(i); });
      if (++n % EVERY === 0 && g.run === run) { flush(); send({ k: 'state', zone, ...me(g) }); }
    },
    hear(o) {
      if (over) return; // still on its way when this player left
      if (o.k === 'news') { for (const e of o.e) { if (e.k === 'zone') { zone = e.zone; hits.clear(); used.clear(); } else if (o.zone !== zone) continue; if (e.k === 'zone' || e.k === 'finish') { drain(); S.hear(g, e); } else inbox.push(e); } return; }
      if (o.k === 'left') { g.with = (g.with || []).filter(w => w.who !== o.who); return; }
      if (o.k !== 'state') return; for (const p of o.all) follow(g, p.who, p); if (o.zone !== zone || !g.run) return; const run = g.run; run.left = o.left; run.going = o.going; run.to = o.to; for (const i of o.used) if (run.things[i]) run.things[i].used = true;
      const by = new Map(run.mons.map(m => [m.id, m]));
      for (const a of o.mons) { const m = by.get(a[0]); if (!m || m.dead) continue; const [, x, y, hp, up, fx, fy, moving, act, phase, slow, stun, weak, weakBy, wet] = a, wake = up === 1, mine = hits.get(m.id)?.hp || 0; m.back = up === 2 ? [] : null; // on its way home
        if (wake && !m.wake && m.named && !m.met) { m.met = 1; (g.met[m.named] ||= [0, 0])[0]++; g.ev?.push({ k: 'named', name: m.name }); }
        m.tx = x; m.ty = y; m.hp = Math.max(.1, hp - mine); m.max = a[15]; AILS.forEach((k, i) => { m[k] = a[16] ? a[16][i] : 0; }); CALLS.forEach((k, i) => { if (a[17]?.[i] > (m[k] || 0)) m[k] = a[17][i]; }); if (a[18]) { const own = hits.get(m.id) || {}; HORNS.forEach((k, i) => { m[k] = i ? a[18][i] + (own[k] || 0) : a[18][i] - (own[k] || 0); }); } m.wake = !!wake; m.fx = fx; m.fy = fy; m.moving = moving ? 3 : 0; if (moving === 2) m.off = g.tick; /* backing off, which rules can ask about */ m.act = act ? { k: act[0], t: act[1], at: act[2], seen: m.act?.k === act[0] && m.act.t <= act[1] + 2 ? m.act.seen : undefined } : null; /* seen: whether this hero noticed the blow */ m.phase = phase; Object.assign(m, { slow, stun, weak, weakBy, wet }); }
    },
    // Back to this hero's own game, where it was before.
    stop() { over = true; S.leaveLoot(g); delete g.own; delete g.guest; delete g.with; delete g.alone; delete g.pick; g.run = null; g.town = null; g.zone = Math.min(own.zone, g.unlocked); g.route = own.route; g.policy = own.policy; g.peril = own.peril; },
  };
}
