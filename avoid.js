// "Avoid hazards and area attacks": the rule action that walks the hero out of marked ground and keeps it from walking in.
// Every danger is an entry in run.marks, or a Hullback on the move. A new hazard needs one line in HAZARDS and nothing else.
//   group: where it stands in the list of the rule. from: the enemy that makes it, if it is one kind.
//   by: the names its marks carry (`tell`, `name` or `src`). Without it, the id itself.
// A mark that no line knows is avoided too, and can't be switched off.
import { AVOID, MONSTERS, MODS, TELLS, ZONES, TPS } from './content.js';
export const HAZARD_GROUPS = { ground: 'Ground that stays dangerous', strong: 'Strong attacks', burst: 'Bursts', boss: 'The Sluicekeeper', founder: 'The Bellfounder', stag: 'The Hollow Stag' };
export const HAZARDS = {
  pool: { group: 'ground', name: 'Blight pools', from: 'witch', by: ['witch-pool'] },
  'husk-smash': { group: 'strong', from: 'husk' }, 'gnaw-pounce': { group: 'strong', from: 'gnaw' }, 'ember-pounce': { group: 'strong', from: 'ember' }, 'thorn-rain': { group: 'strong', from: 'thorn' }, 'brute-slam': { group: 'strong', name: 'Ground slam', from: 'brute' },
  'drowned-grip': { group: 'strong', from: 'drowned' }, 'wisp-clap': { group: 'strong', from: 'wisp' }, 'cinder-fall': { group: 'strong', from: 'cinder' },
  'ember-burst': { group: 'burst', from: 'ember' }, grudge: { group: 'burst', name: `${MODS.grudge.name} enemies, when they die`, by: [MODS.grudge.name] }, bell: { group: 'burst', name: `Circles of ${MODS.bell.name} enemies`, by: [MODS.bell.name] },
  'toll-slam': { group: 'boss', from: 'toll' }, 'toll-coffin': { group: 'boss', from: 'toll' }, 'toll-burst': { group: 'boss', from: 'toll' },
  ...(MONSTERS.founder ? {
    'ladler-pour': { group: 'ground', from: 'ladler' }, channel: { group: 'ground', name: 'Flaring bronze channels', from: 'ladler', by: ['Bronze channel'] },
    'hull-rush': { group: 'strong', from: 'hullback' }, 'netter-net': { group: 'strong', from: 'netter' }, 'silt-pounce': { group: 'strong', from: 'silt' }, 'bonehusk-smash': { group: 'strong', from: 'bonehusk' }, 'emberwisp-fall': { group: 'strong', from: 'emberwisp' },
    'founder-sweep': { group: 'founder', from: 'founder' }, 'founder-pour': { group: 'founder', from: 'founder' }, 'founder-bronze': { group: 'founder', name: 'Poured bronze', from: 'founder', by: ['Poured bronze'] }, 'founder-cast': { group: 'founder', from: 'founder' },
  } : {}),
  ...(MONSTERS.pikeman ? {
    'frost-patch': { group: 'ground', name: 'Patches of frost', from: 'rimearcher', by: ['Frost patch'] }, 'snow-slide': { group: 'ground', name: 'Snow slides', from: 'pikeman', by: ['Snow slide'] },
    ...Object.fromEntries(['pikeman-row', 'drifthound-burst', 'hangfrost-drop', 'piper-tune', 'snowgnaw-pounce', 'palehusk-smash', 'rimearcher-burst', 'gravebound-spikes'].map(k => [k, { group: 'strong', from: k.split('-')[0] }])),
  } : {}),
  ...(MONSTERS.stag ? Object.fromEntries(['stag-rake', 'stag-icicle', 'stag-hour', 'stag-leap', 'stag-kick', 'stag-stamp'].map(id => [id, { group: 'stag', from: 'stag' }])) : {}),
};
export const hazardName = id => HAZARDS[id].name || TELLS[id]?.src || id;
export const hazardOf = k => Object.keys(HAZARDS).find(id => (HAZARDS[id].by || [id]).some(n => n === k.tell || n === k.name || n === k.src)) || null;
// Those the player can meet in the zones there are.
const met = kind => !!MONSTERS[kind] && ZONES.some(z => z.mons.includes(kind));
export const hazardList = () => Object.entries(HAZARDS).filter(([, o]) => !o.from || met(o.from)).map(([id, o]) => ({ id, group: o.group, name: hazardName(id), from: o.from ? MONSTERS[o.from].name : '' }));

export function avoiding({ dist, open, move, stats, pace, notice, seen, blow, wanted, near, waits = () => false }) {
  const inside = (p, o, more = 0) => o.line ? Math.abs((p.x - o.x) * o.dy - (p.y - o.y) * o.dx) < o.r + more && (p.x - o.x) * o.dx + (p.y - o.y) * o.dy > 0 : dist(p, o) < o.r + more;
  // What the hero has noticed around it. Whether it notices a blow in time is one throw, shared with the roll. Ground that stays is plain to see after a moment.
  function dangers(g, r) {
    const run = g.run, h = g.hero, out = [], skip = r.skip || [], off = k => { const id = hazardOf(k); return !!id && skip.includes(id); };
    const spot = (k, src) => { notice(g, src, k); if (!seen(g, src, k)) return false; k.late = Math.min(k.late, -4); return true; }; // noticed, so the roll is ready too if walking takes too long
    for (const k of run.marks) {
      if (k.kind === 'line' || k.gone || off(k)) continue; const src = k.name || k.src, lies = k.stay && k.t > k.wait;
      if (k.kind === 'ring') { spot(k, src); continue; } // a wave can't be outwalked
      if (lies ? k.t < k.wait + AVOID.blink && !spot(k, src) : k.t >= k.wait || k.t < AVOID.blink || !spot(k, src)) continue;
      if (blow(g, k) < AVOID.least * (k.stay ? .5 : 1)) continue;
      if (dist(k, h) < k.r + 6) out.push({ x: k.x, y: k.y, r: k.r + .25, left: lies ? 0 : k.wait - k.t, stay: !!k.stay, hit: blow(g, k), roll: !k.stay && waits(g, k) });
    }
    for (const m of run.mons) if (m.hp > 0 && !m.act?.hit && (m.act?.k === 'rush' || m.act?.how === 'rush') && !skip.includes('hull-rush') && spot(m.act, 'Hull rush')) { const along = (h.x - m.x) * m.act.x + (h.y - m.y) * m.act.y; if (along < 9) out.push({ line: 1, x: m.x, y: m.y, dx: m.act.x, dy: m.act.y, r: 1.25, left: (m.act.k === 'strong' ? m.act.at - m.act.t : 0) + Math.max(0, (along - 1) / (11 / TPS)), hit: 1 }); }
    return out;
  }
  // The closest way out on foot: a straight line over open floor, away from everybody and close to whoever the hero is fighting.
  function exit(g, all, v) {
    const h = g.hero, t = wanted(g); let best = null, least = 1e9;
    for (let i = 0; i < 20; i++) {
      const x = Math.cos(i * Math.PI / 10), y = Math.sin(i * Math.PI / 10), p = { x: h.x, y: h.y }; let n = 0, hurt = 0;
      for (; n < 16; n++) { p.x += x * .3; p.y += y * .3; if (!open(g.run, p.x, p.y, .3)) { n = 99; break; } const on = all.filter(o => inside(p, o)); if (!on.length) break; if (on.some(o => o.left < (n + 1) * .3 / v)) hurt++; }
      if (n >= 16) continue; const cost = n * .3 + hurt * .5 + near(g, p) * .35 + (t ? Math.max(0, dist(p, t) - t.reach) * .4 : 0); if (cost < least) { least = cost; best = { x, y, far: (n + 1) * .3, hurt }; }
    }
    return best;
  }
  // One moment of avoiding. True when it moved the hero, so nothing else happens now.
  function step(g, r) {
    const h = g.hero, run = g.run; run.shun = null; if (!r || h.roll > 0 || h.dead || h.act?.id === 'portal' || (!run.marks.length && !run.mons.some(m => m.act?.k === 'rush'))) return false;
    let all = dangers(g, r); if (run.brave > g.tick) all = all.filter(o => !o.stay); if (!all.length) return false;
    run.shun = all; const on = all.filter(o => inside(h, o) && !o.roll); if (!on.length) return false; // what the hero will roll out of doesn't make it walk
    const v = pace(g), way = exit(g, all, v); if (!way) return false; const need = Math.ceil(way.far / v) + 1, left = Math.min(...on.map(o => o.left)), a = h.act;
    if (left > 0 && need > left && !on.every(o => o.stay)) return false; // too late to walk: the roll takes it from here
    // A blow or spell under way is finished if there is time. One that has already landed can be cut short, one that hasn't only for something that hurts more.
    if (a) { const rest = a.t < a.at ? a.at - a.t + 1 : 0; if (rest && (left - need > rest || on.reduce((n, o) => n + o.hit, 0) < AVOID.breaks || on.every(o => o.stay))) return false; if (!rest && left - need > a.len - a.t) return false; h.act = null; }
    h.fx = way.x; h.fy = way.y; h.moving = 3; move(run, h, way.x * v, way.y * v, .3); return true;
  }
  // Keeps a walk out of what the hero has noticed: around it when that still leads closer, otherwise it waits at the edge. After a while it goes through ground that stays.
  // Returns the direction to walk, or null to stand still.
  function steer(g, p, v) {
    const h = g.hero, run = g.run, l = dist(h, p) || 1, x = (p.x - h.x) / l, y = (p.y - h.y) / l, at = turn => { const c = Math.cos(turn), s = Math.sin(turn); return { x: x * c - y * s, y: x * s + y * c }; };
    const ok = d => { const q = { x: h.x + d.x * v * 2, y: h.y + d.y * v * 2 }; return !run.shun.some(o => inside(q, o) && !inside(h, o)); };
    if (ok({ x, y })) return { x, y, straight: true };
    for (const turn of [.5, -.5, 1, -1, 1.35, -1.35]) { const d = at(turn * (run.side || 1)); if (ok(d) && open(run, h.x + d.x * v * 2, h.y + d.y * v * 2, .3)) { if (turn < 0) run.side = -(run.side || 1); return d; } }
    if (run.held?.at !== g.tick - 1) run.held = { n: 0 }; run.held.at = g.tick; if (++run.held.n > AVOID.patience * TPS) { run.brave = g.tick + AVOID.brave * TPS; run.held = null; } return null;
  }
  return { step, steer };
}
