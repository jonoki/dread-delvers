// The town portal of the bow class: his crows circle in until he bursts into them, and the whole flock flies across the screen. The parts and `s` are explained at the
// top of portals.js. The birds themselves are in crow.js.
import { crow } from './crow.js';
const PI2 = Math.PI * 2, hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const cut = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (v, a, b) => cut((v - a) / (b - a)), soft = v => v * v * (3 - 2 * v);
const MOST = 30, BURST = .9, INK = '#0b0a10', FEATHER = '#262a40';
function feather(c, x, y, an, size, col) { c.save(); c.translate(x, y); c.rotate(an); c.scale(size, size); c.lineJoin = 'round'; c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-3, -5, 9, -1); c.quadraticCurveTo(0, 4, -8, 0); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); c.fillStyle = col; c.fill(); c.restore(); }
// Feathers that burst out and rock on the way down, u from 0 to 1.
function feathers(c, x, y, s, n, u) { if (u <= 0 || u >= 1) return; const out = 1 - (1 - u) ** 3; c.save(); c.globalAlpha *= Math.min(1, (1 - u) * 2.5); for (let i = 0; i < n; i++) { const a = hash(i + s.seed) * PI2, r = 14 + hash(i + 9) * 40, sway = Math.sin(u * 8 + i); feather(c, x + Math.cos(a) * r * out + sway * 4, y - 58 * (1 - u * u) - hash(i + 4) * 26 * (1 - u) + Math.sin(a) * 12, i + sway * .7, .6 + hash(i + 2) * .4, i % 3 ? FEATHER : '#4d5780'); } c.restore(); }
// The ring of crows, one half behind him and the other in front. `wide` spreads it, `lift` raises it, `alpha` fades it.
function ring(c, x, y, s, q, half, wide = 1, lift = 0, alpha = 1) {
  if (alpha <= 0) return; c.save(); c.globalAlpha *= alpha; const turn = s.spin * (s.calm ? .12 : .42);
  for (let i = 0; i < MOST; i++) {
    const born = i / MOST * .82, come = soft(part(q, born, born + .1)); if (q <= born) continue;
    const a = i * 2.4 + turn * (.85 + hash(i) * .4), r = (54 - 27 * part(q, .2, BURST)) * (.7 + hash(i + 20) * .55) * wide + (1 - come) * 170, up = 8 + hash(i + 40) * 88 + (1 - come) * 70 + lift * (.5 + hash(i + 60)) + (s.calm ? 0 : s.jolt * 14 * hash(i + 3)), v = Math.sin(a); if (v >= 0 !== half > 0) continue;
    c.save(); c.globalAlpha *= come; crow(c, x + Math.cos(a) * r, y - up + v * r * .36, 24 + hash(i + 80) * 11 + v * 3, v >= 0 ? -1 : 1, s.calm ? 1 : s.time * (15 + hash(i) * 6) + i, i % 3 === 0 ? 1 : 0, -lift * .004); c.restore();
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
// The last place, gone left of `seam` and still there right of it, with a soft edge `edge` wide.
function veil(c, w, h, old, seam, edge) {
  const from = Math.max(0, seam - edge / 2), to = Math.min(w, Math.max(0, seam + edge / 2)), k = old.width / w, slice = (a, b, alpha) => { if (b - a < .01) return; c.globalAlpha = alpha; c.drawImage(old, a * k, 0, (b - a) * k, old.height, a, 0, b - a, h); };
  c.save(); slice(to, w, 1); const n = 24, x = i => Math.round((seam - edge / 2 + edge * i / n) * k) / k; for (let i = 0; i < n; i++) slice(Math.max(from, x(i)), Math.min(to, x(i + 1)), (i + .5) / n); c.restore();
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
  trip: 1.5, // seconds: a little longer than the others, so the birds can be seen
  // A flock flies over from left to right. The last place fades out under its thickest part, and the next one is there behind it.
  wipe(c, w, h, p, old) {
    const size = Math.max(30, Math.min(w, h) * .13), pad = size * 1.8, far = w + pad * 2;
    veil(c, w, h, old, -pad + far * part(p, .2, .8), Math.max(w * .2, size * 2.2));
    const n = Math.round(cut(h * w / (size * size) * 1.5, 70, 150));
    for (let i = 0; i < n; i++) { // the first ones are far away and small, the last ones close by, large and faster. Most fly in the middle of the flock, and all of them are gone by the end
      const near = i / n, order = (hash(i + 100) + hash(i + 200) + hash(i + 300)) / 3, takes = .64 - near * .1 - hash(i + 400) * .04, u = (p - order * (1 - takes)) / takes; if (u <= 0 || u >= 1) continue;
      const long = size * (.55 + near * near * 1.5) * (.85 + hash(i + 900) * .3), lane = (i * .618034 + hash(i + 500) * .12) % 1, sway = p * (3 + hash(i + 600) * 3) + i;
      const x = -pad + far * u, y = lane * (h + size) - size / 2 + Math.sin(sway) * size * .35 - (p - .5) * h * .1 * (hash(i + 700) - .2);
      const beat = p * rook.trip * (24 + hash(i + 800) * 9 - near * 7) + i * 1.9; crow(c, x, y, long, 1, beat, near < .35 ? 1 : i % 5 === 0 ? 1 : i % 3 ? 0 : 2, Math.cos(sway) * .16 - .1);
    }
  },
};
// Joins the portal system once the game has one. Without it he keeps the old portal.
import('./portals.js').then(m => { m.PORTALS.rook = rook; }, () => {});
