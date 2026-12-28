// The town portal of the bow class: his crows circle in until he bursts into them, and black wings wipe the screen. The parts and `s` are explained at the
// top of portals.js. Placeholder crows, drawn here in code until there is a picture of one.
const PI2 = Math.PI * 2, hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (v, a, b) => cut((v - a) / (b - a)), soft = v => v * v * (3 - 2 * v);
const MOST = 30, BURST = .9, INK = '#0b0a10', COATS = ['#1b1d2b', '#262a40', '#13141e'], SHEEN = '#465079';
const trace = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
// One crow from the side, flying to the right (dir 1) or left (-1). `beat` moves the wings, `size` 1 is about 28 units long.
function crow(c, x, y, size, dir, beat, coat = 0, tilt = 0) {
  const f = Math.sin(beat) * .8 + .3, wing = (sx, k) => [[sx + 4, -1], [sx - 1, -9 * f * k - 2], [sx - 8, -19 * f * k - 2], [sx - 9, -13 * f * k], [sx - 13, -13 * f * k], [sx - 12, -7 * f * k], [sx - 15, -5 * f * k], [sx - 8, 1]];
  c.save(); c.translate(x, y); c.scale(dir * size, size); c.rotate(tilt); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 2.2;
  const put = (pts, col) => { trace(c, pts); c.stroke(); c.fillStyle = col; c.fill(); };
  put(wing(5, .85), COATS[2]); put([[-19, -3], [-10, -1.5], [-1, -4], [5, -4.5], [8, -6], [11, -5], [17, -1.5], [11, -.8], [7, 1.6], [0, 3.2], [-8, 1.6], [-18, 3.5], [-15, 0]], COATS[coat]); put(wing(2, 1), COATS[coat]);
  c.strokeStyle = SHEEN; c.lineWidth = .9; c.beginPath(); c.moveTo(4, -2); c.lineTo(-5, -15 * f - 2); c.stroke(); c.fillStyle = '#e8c55a'; c.beginPath(); c.arc(9.3, -3.4, .7, 0, 7); c.fill(); c.restore();
}
function feather(c, x, y, an, size, col) { c.save(); c.translate(x, y); c.rotate(an); c.scale(size, size); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-3, -5, 9, -1); c.quadraticCurveTo(0, 4, -8, 0); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
// Feathers that burst out and rock on the way down, u from 0 to 1.
function feathers(c, x, y, s, n, u) { if (u <= 0 || u >= 1) return; const out = 1 - (1 - u) ** 3; c.save(); c.globalAlpha *= Math.min(1, (1 - u) * 2.5); for (let i = 0; i < n; i++) { const a = hash(i + s.seed) * PI2, r = 14 + hash(i + 9) * 40, sway = Math.sin(u * 8 + i); feather(c, x + Math.cos(a) * r * out + sway * 4, y - 58 * (1 - u * u) - hash(i + 4) * 26 * (1 - u) + Math.sin(a) * 12, i + sway * .7, .6 + hash(i + 2) * .4, i % 3 ? COATS[1] : '#4d5780'); } c.restore(); }
// The ring of crows, one half behind him and the other in front. `wide` spreads it, `lift` raises it, `alpha` fades it.
function ring(c, x, y, s, q, half, wide = 1, lift = 0, alpha = 1) {
  if (alpha <= 0) return; c.save(); c.globalAlpha *= alpha; const turn = s.spin * (s.calm ? .12 : .42);
  for (let i = 0; i < MOST; i++) {
    const born = i / MOST * .82, come = soft(part(q, born, born + .1)); if (q <= born) continue;
    const a = i * 2.4 + turn * (.85 + hash(i) * .4), r = (54 - 27 * part(q, .2, BURST)) * (.7 + hash(i + 20) * .55) * wide + (1 - come) * 170, up = 8 + hash(i + 40) * 88 + (1 - come) * 70 + lift * (.5 + hash(i + 60)) + (s.calm ? 0 : s.jolt * 14 * hash(i + 3)), v = Math.sin(a); if (v >= 0 !== half > 0) continue;
    c.save(); c.globalAlpha *= come; crow(c, x + Math.cos(a) * r, y - up + v * r * .36, .62 + hash(i + 80) * .3 + v * .08, v >= 0 ? -1 : 1, s.calm ? 1 : s.time * (15 + hash(i) * 6) + i, i % 3 === 0 ? 1 : 0, -lift * .004); c.restore();
  } c.restore();
}
const gloom = (c, x, y, r, a) => { if (a <= 0 || r <= 0) return; c.save(); c.globalAlpha *= a; c.translate(x, y - 40); c.scale(.62, 1); const G = c.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, '#0d0e19'); G.addColorStop(.55, '#0d0e19cc'); G.addColorStop(1, '#0d0e1900'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore(); };
function draw(c, x, y, s, half) {
  if (s.phase === 'broken') { const u = s.calm ? 0 : soft(s.b); ring(c, x, y, s, s.q, half, 1 + u * 3.2, u * 60, 1 - s.b); if (half > 0 && !s.calm) feathers(c, x, y, s, Math.round(4 + s.q * 12), s.b); return; }
  if (s.phase === 'arrive') { // they dive together, and he stands there as they part
    const come = soft(part(s.b, .05, .48)), go = soft(part(s.b, .48, 1)); if (half < 0) gloom(c, x, y, 62, come * (1 - go) * .85);
    ring(c, x, y, s, BURST, half, s.calm ? 1 : 1 + (1 - come) * 2.4 + go * 3.4, s.calm ? 0 : (1 - come) * 130 + go * 120, Math.min(part(s.b, .05, .2), 1 - part(s.b, .82, 1))); if (half > 0 && !s.calm) feathers(c, x, y, s, 12, part(s.b, .46, 1.05)); return;
  }
  const u = s.calm ? 0 : soft(part(s.q, BURST, 1)); if (half < 0) gloom(c, x, y, 64, part(s.q, .55, BURST) * .85 * (1 - u)); ring(c, x, y, s, s.q, half, 1 + u * 3, u * 120, 1 - part(s.q, .985, 1) * .6); if (half > 0 && !s.calm) feathers(c, x, y, s, 14, part(s.q, BURST, 1.12));
}
export const rook = {
  beside: false,
  back: (c, x, y, s) => draw(c, x, y, s, -1), front: (c, x, y, s) => draw(c, x, y, s, 1),
  // He waits with the bow lowered, crouches as they close in, and leaps into them.
  pose(s) {
    if (s.phase === 'broken') return null;
    if (s.phase === 'arrive') return s.b > .74 ? null : { dir: s.dir, alpha: part(s.b, .4, .5), sheet: 'rook-hop', state: 'roll', frame: s.b < .57 ? 5 : s.b < .65 ? 6 : 7 };
    const { q, dir } = s; if (q < .76) return { dir, state: 'attack', frame: 0 }; return { dir, sheet: 'rook-hop', state: 'roll', frame: q < .8 ? 0 : q < BURST ? 1 : q < .93 ? 2 : 3, dy: s.calm ? 0 : -26 * soft(part(q, BURST, .98)), alpha: 1 - part(q, .92, .97) };
  },
  // A flock sweeps over the last place from the left, closes, and flies off with the dark.
  wipe(c, w, h, p, old) {
    const size = Math.max(1.1, Math.min(w, h) / 330), pad = 60 * size, lean = h * .32, span = w + lean + pad * 2, front = -pad - lean + span * 1.02 * soft(part(p, 0, .47)) , tail = -pad - lean + span * 1.02 * soft(part(p, .52, .97));
    if (p < .5) c.drawImage(old, 0, 0, w, h); if (p >= .97) return;
    // The dark between the first and the last birds, with an edge of wing tips.
    const steps = Math.ceil(h / (17 * size)), rim = (x0, k) => Array.from({ length: steps * 2 + 1 }, (_, i) => { const y = i / (steps * 2) * h * 1.04 - h * .02; return [x0 + lean * (1 - y / h) + (i % 2 ? 26 : 0) * size * k * (.5 + hash(i + 7)) + Math.sin(p * 26 + i * .9) * 7 * size, y]; });
    c.save(); trace(c, [...rim(front, 1), ...rim(tail, -1).reverse()]); c.fillStyle = '#0d0e19'; c.fill(); c.restore();
    // Birds: thick along both edges, some ahead, and paler ones beating inside the dark.
    const n = Math.round(cut(w * h / 2600, 90, 240)); for (let i = 0; i < n; i++) {
      const inner = i % 2, y = hash(i + 100) * h * 1.1 - h * .05 + Math.sin(p * 9 + i) * 8 * size, kind = inner ? 4 : i % 4, at = lean * (1 - y / h), beat = p * 40 + i * 1.7, big = size * (1 + hash(i + 300) * 1.4);
      const x = kind < 2 ? front + at + (hash(i + 400) - .35) * 62 * size : kind < 4 ? tail + at - (hash(i + 500) - .35) * 62 * size : -pad + (hash(i + 600) + p * 1.1) % 1 * (w + pad * 2);
      if (x < -pad || x > w + pad || (kind === 4 && (x > front + at - 30 * size || x < tail + at + 30 * size)) || (kind < 2 && p > .52) || (kind > 1 && kind < 4 && p < .48)) continue; crow(c, x, y, big, 1, beat, kind === 4 ? 2 : i % 4 ? 1 : 0, -.12);
    }
  },
};
// Joins the portal system once the game has one. Without it he keeps the old portal.
import('./portals.js').then(m => { m.PORTALS.rook = rook; }, () => {});
