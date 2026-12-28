// Town portals and screen wipes, one set for each class. How to add a class:
//   PORTALS.name = { beside, back, front, pose, wipe }
// beside  true when the portal opens next to the hero, false when it opens around them.
// back(c, x, y, s) and front(c, x, y, s) draw it behind and in front of the hero, with x and y at its foot, in art units.
// pose(s) says how the hero stands: { dir (1 looks right, -1 left), dx, dy, turn, alpha } plus `act` as the figures use it, or `state` and `frame`, or a `sheet`.
// wipe(c, w, h, p, old) draws the full-screen change over the new place, p going from 0 to 1. `old` is a picture of the last place. `trip`: how many seconds it takes, if not PORTAL.trip.
// What `s` holds: phase ('cast', 'broken' or 'arrive'), q (0 to 1, how far the cast is), b (0 to 1, how far the breaking or arriving is),
// dir (the side the portal is on), dx and dy (from the hero to the portal), arm (the weapon class, or 'bare'), spin (turns faster as the cast goes on),
// jolt (1 right after a blow, then falling to 0), time, seed and calm (the player asked for less motion).
// A class without a set gets the bell portal and its wipe.
export const PORTAL = { trip: .95, broken: .6, arrive: .75, side: 58 }; // seconds, and art units between the hero and a portal beside them
const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (v, a, b) => cut((v - a) / (b - a)), soft = v => v * v * (3 - 2 * v);
const glow = (c, x, y, r, col, a, flat = 1) => { if (a <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= cut(a); c.translate(x, y); c.scale(1, flat); const G = c.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, col); G.addColorStop(1, col + '00'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); };
const zig = (c, pts, layers) => { c.lineCap = c.lineJoin = 'round'; for (const [col, w] of layers) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); } };

// ---------- which portals are open ----------
// Follows the cast of every hero. `who` is a key for the hero, `place` the map they are on: a portal never shows on another map.
export function makeDoors(calm = false) {
  const all = new Map();
  const spot = (h, free) => [[.9, -.9], [-.9, .9], [-1.1, -.2], [-.2, -1.1]].find(([i, j]) => free(h.x + i, h.y + j)) || [0, 0];
  const make = (h, place, arm, free, beside) => { const [i, j] = beside ? spot(h, free) : [0, 0]; return { place, cls: h.cls, arm, x: h.x + i, y: h.y + j, dx: (i - j) * 32, dy: (i + j) * 16, dir: i === j ? h.fx - h.fy < 0 ? -1 : 1 : i - j < 0 ? -1 : 1, q: 0, b: 0, spin: 0, jolt: 0, time: 0, seed: Math.floor(Math.random() * 999), calm, phase: 'cast' }; };
  return {
    all,
    // `a` is how far the picture is between two steps of the rules.
    step(who, h, place, arm, free, beside, dt, a = 0) {
      const act = h.act?.id === 'portal' ? h.act : null; let d = all.get(who); if (d && d.place !== place) { all.delete(who); d = null; }
      if (act && d?.phase !== 'cast') all.set(who, d = { ...make(h, place, arm, free, beside), live: true });
      if (!d) return null; d.time += dt; d.jolt = Math.max(0, d.jolt - dt * 3);
      if (d.phase === 'cast') {
        if (act) { const q = cut((act.t + a) / act.len); if (act.t < d.last) d.jolt = 1; d.last = act.t; d.q = q < d.q ? Math.max(q, d.q - dt * 1.5) : q; d.spin += dt * (3 + d.q * 9); }
        else if (d.q > .94) { all.delete(who); return null; } // through, on another screen
        else { d.phase = 'broken'; d.b = 0; d.full = PORTAL.broken; }
      } else if (d.wait > 0) d.wait -= dt;
      else { d.b += dt / d.full; d.spin += dt * 6; if (d.b >= 1) { all.delete(who); return null; } }
      return d;
    },
    // Someone comes out of a portal. `wait` is how long the wipe still covers the place.
    arrive(who, h, place, arm, free, beside, wait = 0) { all.set(who, { ...make(h, place, arm, free, beside), phase: 'arrive', q: 1, full: PORTAL.arrive, wait }); },
    drop: who => all.delete(who),
  };
}

// ---------- the Reaver tears the air open ----------
// Three blows with whatever he holds, each one tearing it wider, and then his shoulder. ang: how the tear lies, long and wide: its size.
const TEARS = { axe: { ang: 1.32, long: 58, wide: 25 }, great: { ang: .5, long: 66, wide: 30 }, thrust: { ang: .1, long: 56, wide: 33 }, bare: { ang: 1.5, long: 42, wide: 31, star: 1 } }, BLOWS = [.17, .41, .65], EMBER = ['#ffe9a8', '#ffbe54', '#ff8a3a', '#d9531f'];
export const tearOf = arm => TEARS[arm] || TEARS.axe;
// How far the tear is open, [length, width], each 0 to 1. The thrusting sword goes in as a point and is ripped sideways between its stabs.
export function torn(q, arm) {
  const n = BLOWS.map(b => soft(part(q, b - .01, b + (arm === 'thrust' ? .16 : .05)))), last = soft(part(q, .8, .92));
  return [n[0] * .46 + n[1] * .3 + n[2] * .24, n[0] * .14 + n[1] * .24 + n[2] * .3 + last * .32];
}
function edge(s, long, wide, k = 1) { // the ragged outline of the tear, as points around its middle
  const t = tearOf(s.arm), out = [], n = t.star ? 9 : 11, cos = Math.cos(t.ang), sin = Math.sin(t.ang) * -s.dir;
  for (const side of [1, -1]) for (let i = 0; i <= n; i++) {
    if (side < 0 && (i === 0 || i === n)) continue; const u = cut((i / n * 2 - 1) + (i && i < n ? (hash(s.seed + i * 11 + side * 7) - .5) * .13 : 0), -1, 1) * side, r = hash(s.seed + i * 3 + (side > 0 ? 0 : 50)), tooth = .72 + hash(s.seed + i * 5 + side * 31) * .5, live = s.calm ? 0 : Math.sin(s.time * 5 + i * 2.1) * .05;
    const a = u * long * k, b = side * wide * k * Math.pow(Math.max(0, 1 - u * u), t.star ? .45 : .7) * (tooth + r * .3 + live); out.push([a * cos + b * sin * -1, a * -sin * -1 + b * cos]);
  }
  return out;
}
const shape = (c, pts, col) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = col; c.fill(); };
function wound(c, x, y, s, l, w, light = 1) {
  if (l <= .01) return; const t = tearOf(s.arm), long = t.long * l, wide = Math.max(1.6, t.wide * w), my = y - 44;
  glow(c, x, y, 34 * w + 12, '#ff7a2a', .5 * light, .4); glow(c, x, my, long * 1.15 + wide, '#ff6a1e', .5 * light);
  c.save(); c.translate(x + (s.calm ? 0 : Math.sin(s.time * 60) * 3 * s.jolt), my);
  // Cracks run out from it, more after every blow.
  c.lineCap = 'round'; const cracks = Math.round((t.star ? 11 : 7) * l); for (let i = 0; i < cracks; i++) { const an = hash(s.seed + i * 7) * 6.28, r0 = wide * .8, r1 = r0 + 8 + hash(s.seed + i) * (t.star ? 26 : 16) * l, m = an + (hash(i + 5) - .5) * .7, p = [[Math.cos(an) * r0, Math.sin(an) * r0], [Math.cos(m) * (r0 + r1) / 2, Math.sin(m) * (r0 + r1) / 2], [Math.cos(an) * r1, Math.sin(an) * r1]]; zig(c, p, [['#1a0f12', 3.4], ['#ff9a4a', 1.3]]); }
  // Outline, hot rim, and darker and darker the deeper it goes, with the lamps of the town far inside.
  const at = (k, m = k) => edge(s, long * k, wide * m); c.lineJoin = 'round'; shape(c, at(1), '#1a0f12'); c.strokeStyle = '#1a0f12'; c.lineWidth = 5; c.stroke();
  for (const [k, m, col] of [[1, 1, '#ffe2a0'], [.97, .9, '#ff9a3c'], [.93, .77, '#c9461a'], [.87, .62, '#6d2413'], [.79, .47, '#2b1014']]) shape(c, at(k, m), col);
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const u = hash(s.seed + i * 13) - .5, v = hash(s.seed + i * 17) - .5; c.globalAlpha = .75 * part(w, .4, .9) * light; c.fillStyle = '#ffcf7a'; c.beginPath(); c.arc(u * wide * .7, 4 + v * wide * .5, 1.3, 0, 7); c.fill(); }
  c.restore();
}
function embers(c, x, y, s, n, reach) { c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const u = (s.time * (.5 + hash(i) * .5) + hash(i + 40)) % 1, px = x + (hash(i + 80) - .5) * reach * 1.5 + Math.sin(s.time * 3 + i) * 4, py = y - 14 - hash(i + 120) * 55 - u * 46; c.globalAlpha = (1 - u) * .9; c.fillStyle = EMBER[i % 3 + 1]; c.beginPath(); c.ellipse(px, py, 1.1 + (1 - u), 1.6 + (1 - u), 0, 0, 7); c.fill(); } c.restore(); }
const reaver = {
  beside: true,
  back(c, x, y, s) {
    if (s.phase === 'broken') { // it bursts into pieces that fall and go out
      const [l, w] = torn(s.q, s.arm); if (l < .02) return; const t = tearOf(s.arm), pts = edge(s, t.long * l, Math.max(4, t.wide * w)), out = soft(s.b); glow(c, x, y - 44, 50 * l, '#ff6a1e', .5 * (1 - s.b));
      c.save(); c.translate(x, y - 44); c.globalAlpha *= 1 - s.b * s.b; pts.forEach((p, i) => { const o = pts[(i + 1) % pts.length], mx = (p[0] + o[0]) / 3, my = (p[1] + o[1]) / 3, r = Math.hypot(mx, my) || 1, go = s.calm ? 0 : out * (14 + hash(i + s.seed) * 26); c.save(); c.translate(mx + mx / r * go, my + my / r * go + (s.calm ? 0 : 60 * s.b * s.b * (.5 + hash(i)))); c.rotate(s.calm ? 0 : (hash(i + 9) - .5) * 5 * out); const k = 1 - s.b * .5; c.scale(k, k); c.lineJoin = 'round'; shape(c, [[-mx, -my], [p[0] - mx, p[1] - my], [o[0] - mx, o[1] - my]], s.b < .3 ? '#ffb258' : s.b < .6 ? '#d9531f' : '#6d2413'); c.strokeStyle = '#1a0f12'; c.lineWidth = 1.6; c.stroke(); c.restore(); }); c.restore(); return;
    }
    if (s.phase === 'arrive') { const u = 1 - soft(part(s.b, .35, 1)); wound(c, x, y, s, .4 + .6 * u, u, u); if (!s.calm) embers(c, x, y, s, Math.round(14 * u), 40); return; }
    const [l, w] = torn(s.q, s.arm); wound(c, x, y, s, l, w, 1 - s.jolt * .6); if (!s.calm) embers(c, x, y, s, Math.round(18 * w), 44 * l);
  },
  front(c, x, y, s) { // the sparks of each blow, and the glare as he goes through
    if (s.phase !== 'cast') return; for (const [n, b] of BLOWS.entries()) { const u = part(s.q, b, b + .07); if (u <= 0 || u >= 1) continue; glow(c, x, y - 44, 40, '#ffd08a', (1 - u) * .8); if (s.calm) continue; c.save(); c.lineCap = 'round'; for (let i = 0; i < 13; i++) { const an = hash(i + n * 20) * 6.28, r = 10 + soft(u) * (22 + hash(i) * 34), len = 9 * (1 - u); c.globalAlpha = 1 - u; c.strokeStyle = EMBER[i % 3]; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(an) * r, y - 44 + Math.sin(an) * r); c.lineTo(x + Math.cos(an) * (r + len), y - 44 + Math.sin(an) * (r + len)); c.stroke(); } c.restore(); }
    glow(c, x, y - 40, 62, '#ffb45a', part(s.q, .9, 1) * .8);
  },
  pose(s) {
    const { dir } = s; if (s.phase === 'broken') return null;
    if (s.phase === 'arrive') { const u = soft(part(s.b, .08, .5)); return u >= 1 ? null : { dir: -dir, dx: s.dx * (1 - u), dy: s.dy * (1 - u), turn: -dir * .22 * (1 - u), alpha: part(s.b, .08, .3), ...(s.arm === 'bare' ? { sheet: 'reaver-roll', state: 'roll', frame: 7 } : { walk: true }) }; }
    const go = soft(part(s.q, .84, .97)); if (go > 0) return { dir, dx: s.dx * go, dy: s.dy * go, turn: dir * .3 * Math.sin(Math.min(1, go * 1.6) * 1.57), alpha: 1 - part(s.q, .93, 1), ...(s.arm === 'bare' ? { sheet: 'reaver-roll', state: 'roll', frame: 0 } : { walk: true }) };
    const n = BLOWS.findIndex(b => s.q < b + .1), b = BLOWS[n]; if (n < 0) return s.arm === 'bare' ? { dir, sheet: 'reaver-roll', state: 'roll', frame: 7 } : { dir, act: { state: 'attack', t: 19, at: 10, len: 20 } };
    const u = s.q < b ? part(s.q, b - .13, b) : 1 + part(s.q, b, b + .1), near = Math.sin(cut(u / 2) * 3.14) * 12;
    if (s.arm === 'bare') return { dir, dx: Math.sign(s.dx) * near * 2, dy: 0, sheet: 'reaver-roll', state: 'roll', frame: u < .5 ? 7 : u < .85 ? 6 : u < 1.4 ? 0 : 7 };
    return { dir, dx: Math.sign(s.dx) * near, dy: 0, act: { state: 'attack', t: u * 10, at: 10, len: 20.01 } };
  },
  // One slash across the screen. The halves of the last place slide apart.
  wipe(c, w, h, p, old) {
    const tilt = Math.atan2(h * 1.25, w * .62), dx = -Math.cos(tilt), dy = Math.sin(tilt), nx = -dy, ny = dx, far = Math.hypot(w, h), cx = w / 2, cy = h / 2, e = part(p, .2, .86), go = e * e * (1.6 - .6 * e) * (Math.abs(nx) * w + Math.abs(ny) * h) * .54 + (e > 0 ? 2 : 0);
    if (e < 1) for (const k of [1, -1]) { c.save(); c.translate(nx * go * k + dx * go * .12 * k, ny * go * k + dy * go * .12 * k); c.beginPath(); for (const [a, b] of [[-far, 0], [far, 0], [far, far * k], [-far, far * k]]) c.lineTo(cx + dx * a + nx * b, cy + dy * a + ny * b); c.closePath(); c.clip(); c.drawImage(old, 0, 0, w, h);
      if (e > 0) { c.lineCap = 'butt'; for (const [col, wd] of [['#ff6a1e55', 34], ['#ff8a3a88', 18], ['#ffbe54', 7], ['#fff0c4', 2.5]]) { c.strokeStyle = col; c.lineWidth = wd * (1 - e * .6); c.beginPath(); c.moveTo(cx - dx * far, cy - dy * far); c.lineTo(cx + dx * far, cy + dy * far); c.stroke(); } } c.restore(); }
    // The blade's path: thin at both ends, quick, and gone as the halves part.
    const a = -far * .62 + far * 1.24 * soft(part(p, .05, .24)), z = -far * .62 + far * 1.24 * soft(part(p, 0, .15)), fade = 1 - part(p, .22, .36);
    if (z > a && fade > 0) { c.save(); c.globalAlpha = fade; for (const [col, wd] of [['#1a0f12', 15], ['#ff8a3a', 10], ['#fff0c4', 5]]) { const m = (a + z) / 2; c.fillStyle = col; c.beginPath(); c.moveTo(cx + dx * a, cy + dy * a); c.quadraticCurveTo(cx + dx * m + nx * wd, cy + dy * m + ny * wd, cx + dx * z, cy + dy * z); c.quadraticCurveTo(cx + dx * m - nx * wd, cy + dy * m - ny * wd, cx + dx * a, cy + dy * a); c.fill(); } c.restore(); }
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 60; i++) { const u = part(p, .14 + hash(i) * .16, .7 + hash(i + 7) * .3); if (u <= 0 || u >= 1) continue; const at = (hash(i + 30) - .5) * far, o = (hash(i + 60) - .5) * 2 * soft(u) * w * .35; c.globalAlpha = 1 - u; c.fillStyle = EMBER[i % 4]; c.beginPath(); c.arc(cx + dx * at + nx * o, cy + dy * at + ny * o + u * u * 30, 1 + hash(i + 90) * 1.8, 0, 7); c.fill(); } c.restore();
  },
};

// ---------- the Galewright calls the eye of the storm ----------
const WIND = ['#e3f4f8', '#9fcbdc', '#6fa3bd', '#b9a6ff'];
// Bands of wind around her. One half of every band runs behind her and the other in front.
function winds(c, x, y, s, q, half, wider = 0, alpha = 1) {
  const n = Math.round(2 + q * 8); c.save(); c.lineCap = 'round'; for (let i = 0; i < n; i++) {
    const born = part(q * 8 + 2 - i, 0, 1), hgt = i * 10.5 + 4, r = (20 + i * 1.8 + hash(i + s.seed) * 7 + (s.calm ? 0 : s.jolt * 14 * hash(i + 3))) * (1 + wider), from = s.spin * (1 + hash(i) * .35) * (s.calm ? .3 : 1) + i * 2.4, long = 2.1 + hash(i + 9) * 1.3, wd = i % 3 ? 2.1 : 3.4;
    // Each stretch on this side of her is one shape, thick in the middle and thin at the ends of the band.
    let run = []; const at = k => { const a = from + long * k / 24, f = Math.sin(k / 24 * 3.14) * wd / 2; return [Math.cos(a), Math.sin(a), f]; }, ink = () => { if (run.length > 1) for (const [col, more, al] of [['#16222c', .9, .55], [WIND[i % 4], 0, .95]]) { c.globalAlpha = alpha * born * al; c.fillStyle = col; c.beginPath(); for (const [u, v, f] of run) c.lineTo(x + u * (r + f), y - hgt + v * r * .36 + f + more); for (const [u, v, f] of [...run].reverse()) c.lineTo(x + u * (r - f), y - hgt + v * r * .36 - f - more); c.fill(); } run = []; };
    for (let k = 0; k <= 24; k++) { const o = at(k); if ((o[1] >= 0) === (half > 0)) run.push(o); else { if (run.length) run.push(o); ink(); } } ink();
  } c.restore();
}
function cloud(c, x, y, s, q, half, apart = 0, alpha = 1) {
  const n = 9, grow = soft(part(q, .08, .7)); if (grow <= 0) return; c.save(); c.globalAlpha = alpha * Math.min(1, grow * 1.6); const puffs = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + s.spin * .22, r = (12 + 24 * grow) * (1 + apart); if ((Math.sin(a) >= 0) === (half > 0)) puffs.push([x + Math.cos(a) * r, y - 122 + Math.sin(a) * r * .36, (8 + hash(i + s.seed) * 6) * grow * (1 - apart * .4)]); }
  for (const [col, k, up] of [['#141a24', 1.17, 0], [half > 0 ? '#3c4f63' : '#2b3949', 1, 0], [half > 0 ? '#6d8799' : '#43586a', .62, -.3]]) { c.fillStyle = col; for (const [a, b, r] of puffs) { c.beginPath(); c.ellipse(a, b + r * up, r * k * 1.25, r * k * .85, 0, 0, 7); c.fill(); } } c.restore();
}
function rain(c, x, y, s, n, half, alpha = 1, wide = 1) { c.save(); c.lineCap = 'round'; for (let i = half > 0 ? 0 : 1; i < n; i += 2) { const a = hash(i) * 6.28 + s.spin * .5, u = (s.time * (s.calm ? .6 : 1.7) + hash(i + 30)) % 1, r = (12 + hash(i + 60) * 22) * wide, px = x + Math.cos(a) * r, py = y + Math.abs(Math.sin(a)) * r * .36 * half - 112 * (1 - u); c.globalAlpha = alpha * .75 * Math.min(1, u * 5); c.strokeStyle = i % 3 ? '#a9d8ea' : '#e3f4f8'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px + 3, py - 9); c.lineTo(px, py); c.stroke(); } c.restore(); }
function bolt(c, x, y, s, a) { if (a <= 0) return; const pts = []; for (let i = 0; i <= 22; i++) { const u = i / 22; pts.push([x + (hash(i + s.seed) - .5) * 46 * Math.min(1, (1 - u) * 2), y - 660 * (1 - u)]); } c.save(); c.globalAlpha *= a; zig(c, pts, [['#8f7bff66', 17], ['#c9bcff', 8], ['#ffffff', 3.6]]); const k = 14, side = [pts[k], [pts[k][0] + 20, pts[k][1] + 18], [pts[k][0] + 17, pts[k][1] + 40], [pts[k][0] + 34, pts[k][1] + 62]]; zig(c, side, [['#c9bcff', 3.4], ['#fff', 1.5]]); c.restore(); glow(c, x, y - 20, 80, '#cdbcff', a * .5); glow(c, x, y, 66, '#e9e2ff', a * .6, .4); }
const pool = (c, x, y, q, a = 1) => { c.save(); c.globalAlpha *= a * Math.min(1, q * 3); c.translate(x, y); c.scale(1, .42); c.fillStyle = 'rgba(24,44,60,.5)'; c.beginPath(); c.arc(0, 0, 16 + 26 * soft(q), 0, 7); c.fill(); c.strokeStyle = '#9fcbdc88'; c.lineWidth = 1.6; c.stroke(); c.restore(); };
const gale = {
  beside: false,
  back(c, x, y, s) {
    if (s.phase === 'broken') { const a = 1 - s.b, u = s.calm ? 0 : soft(s.b); pool(c, x, y, s.q, a); winds(c, x, y, s, s.q, -1, u * 1.8, a); cloud(c, x, y, s, s.q, -1, u * 1.2, a); return; }
    if (s.phase === 'arrive') { const u = 1 - s.b; pool(c, x, y, u, 1); winds(c, x, y, s, u, -1, s.calm ? 0 : s.b * 1.2, u); return; }
    pool(c, x, y, s.q); cloud(c, x, y, s, s.q, -1); winds(c, x, y, s, s.q, -1); rain(c, x, y, s, Math.round(46 * part(s.q, .15, .8)), -1);
  },
  front(c, x, y, s) {
    if (s.phase === 'broken') { // the bands fly apart and all the rain comes down at once
      const a = 1 - s.b, u = s.calm ? 0 : soft(s.b); winds(c, x, y, s, s.q, 1, u * 1.8, a); cloud(c, x, y, s, s.q, 1, u * 1.2, a); if (s.calm) return; c.save(); c.lineCap = 'round'; c.strokeStyle = '#a9d8ea'; c.lineWidth = 1.5; for (let i = 0; i < 34 * s.q; i++) { const r = 8 + hash(i) * 34, an = hash(i + 20) * 6.28, px = x + Math.cos(an) * r * (1 + u * .5), py = y + Math.sin(an) * r * .36, h = 116 * (1 - part(s.b, 0, .35 + hash(i + 40) * .4)); c.globalAlpha = a; c.beginPath(); if (h > 0) { c.moveTo(px + 2, py - h - 10); c.lineTo(px, py - h); } else c.ellipse(px, py, 5 * s.b + 1, 2.2 * s.b + .5, 0, 0, 7); c.stroke(); } c.restore(); return;
    }
    if (s.phase === 'arrive') { const u = 1 - s.b; winds(c, x, y, s, u, 1, s.calm ? 0 : s.b * 1.2, u); if (!s.calm) bolt(c, x, y, s, 1 - part(s.b, .08, .42)); return; }
    rain(c, x, y, s, Math.round(46 * part(s.q, .15, .8)), 1); winds(c, x, y, s, s.q, 1); cloud(c, x, y, s, s.q, 1);
    // The cloud lights up from inside twice, softly, and then it strikes once.
    for (const b of [.55, .76]) glow(c, x, y - 120, 46, '#b9a6ff', Math.sin(part(s.q, b, b + .1) * 3.14) * .7, .6); if (s.calm) glow(c, x, y - 40, 70, '#cdbcff', part(s.q, .85, 1) * .8); else if (s.q > .93) bolt(c, x, y, s, 1 - part(s.q, .985, 1) * .3);
  },
  pose(s) {
    if (s.phase === 'broken') return null; if (s.phase === 'arrive') return s.b > .5 ? null : { dir: s.dir, alpha: part(s.b, .05, .2), dy: -5 * (1 - part(s.b, .1, .45)), state: 'attack', frame: 3 };
    const up = soft(part(s.q, .1, .8)), way = s.calm ? 0 : Math.sin(s.time * 3) * 1.5 * up; return { dir: s.dir, dy: -7 * up + way, alpha: 1 - part(s.q, .945, .985), state: 'attack', frame: s.q < .05 ? 0 : s.q < .1 ? 1 : s.q > .92 ? 4 : 2 + Math.floor(s.time * 2.5) % 2 };
  },
  // A sheet of rain sweeps over the last place. One flash, and the next place is there.
  wipe(c, w, h, p, old) {
    const lean = h * .28, front = -lean - w * .25 + (w * 1.5 + lean * 2) * soft(part(p, 0, .47)), over = 1 - soft(part(p, .5, .66)), thin = 1 - part(p, .55, 1);
    if (p < .5) c.drawImage(old, 0, 0, w, h);
    c.save(); if (p < .5) { const G = c.createLinearGradient(front - w * .3, 0, front, w * .3 * lean / h * .4); G.addColorStop(0, '#17232f'); G.addColorStop(.55, '#22394aee'); G.addColorStop(.85, '#3a5c7088'); G.addColorStop(1, '#5d8aa000'); c.fillStyle = G; } else { c.globalAlpha = over; c.fillStyle = '#17232f'; } c.fillRect(0, 0, w, h); c.restore();
    c.save(); c.lineCap = 'round'; const n = Math.round(Math.min(260, 90 + w * h / 2600)); for (let i = 0; i < n; i++) { const deep = hash(i + 500), u = (p * (2.6 + deep * 1.8) + hash(i)) % 1, y = u * h * 1.3 - h * .15, x = hash(i + 200) * (w + lean) - y * .28 + lean * .3; if (p < .5 && x > front - hash(i + 700) * w * .12) continue; const len = 16 + deep * 34; c.globalAlpha = (.25 + deep * .5) * thin; c.strokeStyle = WIND[i % 3]; c.lineWidth = .8 + deep * 1.5; c.beginPath(); c.moveTo(x + len * .28, y - len); c.lineTo(x, y); c.stroke(); } c.restore();
    const f = p < .5 ? soft(part(p, .45, .5)) : 1 - soft(part(p, .5, .74)); if (f > 0) { c.save(); c.globalAlpha = f * .55; c.fillStyle = '#e6ecff'; c.fillRect(0, 0, w, h); c.restore(); }
  },
};
export const PORTALS = { reaver, gale };
