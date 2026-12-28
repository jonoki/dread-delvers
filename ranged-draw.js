// Draws the next update into the fight: the archer, bows in other hands, arrows, snares, the straw man and the crows.
// Placeholders. Each looks for its painted sheet or prop first: the sheets rook, rook-back, rook-hop, gale-bow and reaver-bow (each with its -back),
// and the props straw, wire, deadfall and crow. draw.js hands over its own helpers as `k`: { c, iso, oval, blob, line, shade, picture, prop }.
import { RANGED, TPS, SKILLS, HEROES } from './content.js';
import { CROW } from './ranged-art.js';
import { shoots } from './ranged-ui.js';
export { shoots };
if (RANGED) import('./ranged-portal.js'); // his town portal and wipe
const TW = 32, TH = 16, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), some = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const turned = (dx, dy) => Math.atan2((dx + dy) * TH, (dx - dy) * TW);

// ---------- the hero ----------
// Colours of the simple shape, for the moment before the sheets have arrived.
export const FIGURE = { s: 1, coat: '#4b5273', legs: '#2b2c3a', skin: '#d9a582', cape: '#2c3148', hood: '#363c58', trim: '#7d3a34' };
// The sheet a hero is drawn from.
export function body(m, arm, sheet) {
  if (!RANGED) return m.cls; const own = m.cls + '-' + arm;
  return m.cls === 'rook' ? sheet('rook') ? 'rook' : 'ilse' : arm === 'bow' && sheet(own) && sheet(own + '-back') ? own : m.cls;
}
export const rolls = m => HEROES[m.cls]?.dodge.id === 'hop' ? m.cls + '-hop' : m.cls + '-roll';
// Colours the borrowed figure and lifts it off the ground in a hop. Gives the new height.
export function dress(m, own, o, y, away, tumble) {
  if (own === 'ilse') o.tint = ['#98a4e6', 'multiply'];
  if (away?.id === 'hop') { delete o.turn; if (!tumble) return y - Math.sin(PI * clamp(1 - m.roll / away.ticks)) * 17; } return y;
}
// The puff of feathers a hop leaves behind: they burst out, then rock from side to side on the way down.
export const plumes = e => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * 2 * PI + Math.random() * .6; return { x: e.fx, y: e.fy, t: 0, d: .8 + Math.random() * .5, k: 'plume', dx: Math.cos(a) * (22 + Math.random() * 30), dy: Math.sin(a) * 16, up: 24 + Math.random() * 18, an: Math.random() * 6, s: .6 + Math.random() * .4, col: i % 3 ? '#272c45' : '#4d5780' }; });
export function plume(c, e, x, y, q) {
  const out = 1 - (1 - q) ** 3, sway = Math.sin(q * 9 + e.an); c.save(); c.globalAlpha = Math.min(1, (1 - q) * 2.5); c.translate(x + e.dx * out + sway * 5 * q, y + e.dy * out - e.up * (1 - q * q)); c.rotate(e.an + sway * .7); c.scale(e.s, e.s);
  c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-3, -5, 9, -1); c.quadraticCurveTo(0, 4, -8, 0); c.lineJoin = 'round'; c.strokeStyle = '#0c0a10'; c.lineWidth = 2.4; c.stroke(); c.fillStyle = e.col; c.fill(); c.strokeStyle = '#7f8ab488'; c.lineWidth = .7; c.beginPath(); c.moveTo(-10, 0); c.lineTo(6, 0); c.stroke(); c.restore();
}
// A bow at the hand of a figure that was drawn without one.
export function hold(k, m, own, arm, x, y, before) {
  if (!RANGED || arm !== 'bow' || own === 'ilse' || own === 'rook' || own.endsWith('-bow') || m.dead || m.roll > 0 || (m.fx + m.fy < -.05) !== before) return;
  const { c } = k, an = turned(m.fx, m.fy), act = m.act, q = act && act.at < 1e8 ? act.t <= act.at ? act.t / act.at : 0 : 0, up = act ? 1 : .35;
  c.save(); c.translate(x + Math.cos(an) * 15, y - 30 + Math.sin(an) * 9); c.rotate(act ? an : an + (Math.cos(an) < 0 ? -.7 : .7)); c.lineCap = 'round'; c.lineJoin = 'round';
  const back = -4 - q * 12; for (const [col, w] of [['#120d12', 5.6], ['#8a5a34', 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(-5, -19); c.quadraticCurveTo(10, -12, 7, 0); c.quadraticCurveTo(10, 12, -5, 19); c.stroke(); }
  c.strokeStyle = '#e9dfc8'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -19); c.lineTo(up === 1 ? back : -4, 0); c.lineTo(-5, 19); c.stroke();
  if (act && act.t <= act.at) stick(c, back, 14, 1); c.restore();
}

// ---------- arrows ----------
const FLETCH = { pin: '#c9443a', skewer: '#8fa0c8', rain: '#2a2c3a' };
function stick(c, from, to, s, col = '#efe6d6') {
  c.lineCap = 'round'; for (const [q, w] of [['#120d12', 4.2 * s], ['#b98d58', 1.9 * s]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(from, 0); c.lineTo(to, 0); c.stroke(); }
  c.fillStyle = '#d7dfe6'; c.strokeStyle = '#120d12'; c.lineWidth = 1; c.beginPath(); c.moveTo(to + 5 * s, 0); c.lineTo(to - 2 * s, -3.4 * s); c.lineTo(to - 2 * s, 3.4 * s); c.closePath(); c.stroke(); c.fill();
  c.fillStyle = col; c.beginPath(); c.moveTo(from - 3 * s, -3.4 * s); c.lineTo(from + 4 * s, -3 * s); c.lineTo(from + 7 * s, 0); c.lineTo(from + 4 * s, 3 * s); c.lineTo(from - 3 * s, 3.4 * s); c.lineTo(from, 0); c.closePath(); c.stroke(); c.fill();
}
export function arrow(c, o, x, y) {
  const s = o.how === 'skewer' ? 1.45 : o.how === 'fan' ? .85 : 1; c.save(); c.translate(x, y); c.rotate(turned(o.vx, o.vy));
  const G = c.createLinearGradient(-44 * s, 0, 0, 0); G.addColorStop(0, '#fff6e200'); G.addColorStop(1, '#fff6e277'); c.fillStyle = G; c.beginPath(); c.moveTo(-44 * s, 0); c.lineTo(0, -2 * s); c.lineTo(0, 2 * s); c.fill();
  stick(c, -13 * s, 9 * s, s, FLETCH[o.how]); c.restore();
}

// ---------- crows ----------
let bird = null; const seen = new WeakMap();
function crow(k, x, y, s, an, beat) {
  const { c } = k; c.save(); c.translate(x, y);
  if (k.prop('crow')) { c.rotate(an + PI / 2); c.scale(s / 13, s / 13); k.picture(c, 'crow', 0, 0); c.restore(); return; }
  if (!bird) { bird = new Path2D(); CROW.forEach(([p, q], i) => i ? bird.lineTo(p, q) : bird.moveTo(p, q)); bird.closePath(); }
  c.rotate(an + PI / 2); c.scale(s * (.62 + .38 * Math.sin(beat)), s); c.lineJoin = 'round'; c.lineWidth = 3.4 / s; c.strokeStyle = '#0c0a10'; c.stroke(bird); c.fillStyle = '#343a56'; c.fill(bird); c.lineWidth = .8 / s; c.strokeStyle = '#8c98c288'; c.stroke(bird); c.restore();
}

// ---------- what lies on the ground ----------
const wait = () => Math.round(SKILLS.deadfall.wait * TPS);
// All fields in play with the place of whoever made them: this hero's, then those of teammates.
export function fields(g, at) { if (!RANGED) return []; const out = (g.run?.fields || []).map(f => [f, at]); for (const w of g.with || []) if (!w.town && w.hero) for (const f of w.fields || []) out.push([f, [w.hero.x, w.hero.y]]); return out; }
export function ground(k, list, time) {
  const { c, iso, oval } = k;
  for (const [f] of list) {
    const [x, y] = iso(f.x, f.y);
    if (f.k === 'arrows') {
      c.save(); c.globalAlpha = clamp((f.life - f.t) / 8); c.fillStyle = '#14101a77'; oval(x, y, f.r); c.fill(); c.strokeStyle = '#efe6d688'; c.lineWidth = 1.5; c.stroke();
      const n = Math.min(26, f.t / 2 | 0); for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 26) * f.r, [p, u] = iso(f.x + Math.cos(a) * q, f.y + Math.sin(a) * q); c.save(); c.translate(p, u - 6); c.rotate(PI / 2 + .25 * (some(i) - .5)); stick(c, -8, 5, .7, FLETCH.rain); c.restore(); } c.restore();
    } else if (f.k === 'wire') {
      c.save(); c.globalAlpha = clamp(f.t / 6) * clamp((f.life - f.t) / 12); if (!k.prop('wire') || !k.picture(c, 'wire', x, y)) {
        c.lineCap = 'round'; for (const [col, w] of [['#120d12', 4], ['#c3ccd4', 1.5]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, 17, 8, 0, 0, 7); c.moveTo(x - 17, y); c.lineTo(x - 25, y - 7); c.moveTo(x + 17, y); c.lineTo(x + 25, y - 7); c.stroke(); }
        for (const q of [-25, 25]) k.line('#8a5a34', 3, x + q, y + 1, x + q, y - 11); const a = time * 1.6 + f.x * 7; c.fillStyle = '#fff'; c.globalAlpha *= clamp(Math.sin(a)); c.beginPath(); c.arc(x + Math.cos(a) * 17, y + Math.sin(a) * 8, 1.8, 0, 7); c.fill();
      } c.restore();
    } else if (f.k === 'deadfall' && f.t <= wait()) { // amber, because red ground means danger to the hero
      const q = clamp(f.t / wait()); c.fillStyle = '#14101a66'; oval(x, y, f.r * (.35 + .65 * q)); c.fill(); c.strokeStyle = `rgba(233,190,110,${.45 + q * .5})`; c.lineWidth = 2.5; c.setLineDash([9, 6]); c.lineDashOffset = -time * 24; oval(x, y, f.r); c.stroke(); c.setLineDash([]);
    }
  }
}
// ---------- what stands up or flies ----------
const FRONT = { arrows: 1, straw: 0, deadfall: .3, swarm: .8, wings: .5, flock: 1.6 };
export const front = f => f.k in FRONT ? f.x + f.y + FRONT[f.k] : null; // the place in the order from back to front
export function stand(k, [f, at], time, a) {
  const { c, iso } = k, [x, y] = iso(f.x, f.y);
  if (f.k === 'arrows') { // the falling ones
    const on = clamp((f.life - f.t) / 10); for (let i = 0; i < 18 * on; i++) { const q = (time * 2.1 + some(i)) % 1, n = Math.floor(time * 2.1 + some(i)), an = some(i * 7 + n) * 6.283, d = Math.sqrt(some(i * 3 + n)) * f.r, [p, u] = iso(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d); c.save(); c.globalAlpha = clamp(q * 4); c.translate(p + (1 - q) * 22, u - (1 - q) * 170 - 6); c.rotate(PI / 2 + .13); stick(c, -12, 7, .85, FLETCH.rain); c.restore(); }
  } else if (f.k === 'straw') {
    const hit = f.shake != null && f.was !== f.shake ? (f.was = f.shake, f.at = time) : f.at, sway = Math.sin(time * 1.7) * .02 + (time - hit < .3 ? Math.sin((time - hit) * 50) * .12 : 0); k.shade(x, y, 14); c.save(); c.globalAlpha = clamp((f.life - f.t) / 10);
    c.translate(x, y); c.rotate(sway); if (!k.prop('straw') || !k.picture(c, 'straw', 0, 0)) {
      k.line('#6b4a34', 4, 0, 0, 0, -48); k.line('#6b4a34', 4, -21, -37, 21, -37); k.blob('#c79c45', () => { c.moveTo(-11, -42); c.lineTo(11, -42); c.lineTo(15, -14); c.lineTo(7, -18); c.lineTo(1, -11); c.lineTo(-6, -18); c.lineTo(-14, -14); });
      c.strokeStyle = '#7b5a22'; c.lineWidth = 1.2; c.beginPath(); for (const p of [-6, 0, 6]) { c.moveTo(p, -38); c.lineTo(p * 1.3, -20); } c.stroke(); k.line('#7d3a34', 2.4, -11, -28, 11, -28); for (const p of [-1, 1]) k.blob('#d9b45c', () => { c.moveTo(18 * p, -40); c.lineTo(28 * p, -44); c.lineTo(26 * p, -36); c.lineTo(29 * p, -31); c.lineTo(18 * p, -34); });
      k.blob('#d9b45c', () => c.arc(0, -50, 7.5, 0, 7)); k.blob('#4a3a30', () => { c.moveTo(-13, -54); c.lineTo(-6, -56); c.lineTo(-3, -67); c.lineTo(6, -66); c.lineTo(7, -56); c.lineTo(13, -54); }); c.fillStyle = '#1a1418'; c.fillRect(-4, -51, 2.6, 2.6); c.fillRect(2, -51, 2.6, 2.6);
    } c.restore(); if (f.hp !== undefined && f.max) { const w = 30, bx = Math.round(x - w / 2), by = Math.round(y - 78); c.fillStyle = '#161016'; c.fillRect(bx - 1, by - 1, w + 2, 5); c.fillStyle = '#d3a94f'; c.fillRect(bx, by, Math.round(w * clamp(f.hp / f.max)), 3); }
  } else if (f.k === 'deadfall') {
    const t = f.t + a - 1, w = wait(), high = t < w ? Math.pow(clamp((w - t) / 9), 1.6) * 230 : 0; if (t < w - 9) return; c.save(); c.globalAlpha = clamp((f.life - f.t) / 5); if (high) k.shade(x, y, 34 * (1 - high / 260)); c.translate(x, y - high); c.rotate(-.3 * clamp(high / 160));
    if (!k.prop('deadfall') || !k.picture(c, 'deadfall', 0, 0)) {
      const L = Math.max(34, f.r * 27); k.blob('#6d4830', () => { c.moveTo(-L, -20); c.lineTo(L, -26); c.lineTo(L, -2); c.lineTo(-L, 6); }); k.blob('#b98a55', () => c.ellipse(-L, -7, 7, 13, 0, 0, 7)); c.strokeStyle = '#4a2f1f'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-L, -7, 3, 6.5, 0, 0, 7); for (const [p, q, l] of [[-.7, -13, .6], [-.3, -6, .9], [-.6, 0, .8], [.2, -18, .6]]) { c.moveTo(L * p, q); c.lineTo(L * (p + l), q - 3 * l); } c.stroke();
      for (const p of [-.45, .1, .6]) k.blob('#d8cfb8', () => { c.moveTo(L * p - 6, -2 - p * 3); c.lineTo(L * p, 14 - p * 3); c.lineTo(L * p + 6, -2 - p * 3); }); for (const p of [-.5, .5]) k.line('#c9b48a', 3, L * p, -24 - p * 3, L * p + 2, 0 - p * 3);
    } c.restore();
  } else if (f.k === 'swarm') {
    const s = seen.get(f) || { x: f.x, y: f.y, at: time }, q = 1 - Math.exp(-(time - s.at) * 9); s.x += (f.x - s.x) * q; s.y += (f.y - s.y) * q; s.at = time; seen.set(f, s); const [p, u] = iso(s.x, s.y);
    c.save(); c.globalAlpha = clamp(Math.min(f.t / 5, (f.life - f.t) / 8)); for (let i = 0; i < 6; i++) { const w = time * (3.1 + some(i) * 1.4) + i * 1.05, rx = 17 + some(i + 9) * 11; crow(k, p + Math.cos(w) * rx, u - 30 + Math.sin(w) * rx * .5 - some(i + 4) * 16, 9.5, w + PI / 2, time * 17 + i * 2); } c.restore();
  } else if (f.k === 'wings') {
    const [p, u] = iso(...at); c.save(); c.globalAlpha = clamp(Math.min(f.t / 6, (f.life - f.t) / 12)); for (let i = 0; i < 7; i++) { const w = time * 2.3 + i * PI * 2 / 7; crow(k, p + Math.cos(w) * 42, u - 30 + Math.sin(w) * 19 - (i % 3) * 9, 9, w + PI / 2 + .2, time * 14 + i * 1.7); } c.restore();
  } else if (f.k === 'flock') {
    const v = SKILLS.murder.speed / TPS * (1 - a), an = turned(f.dx, f.dy), wide = f.wide || SKILLS.murder.wide; c.save(); c.globalAlpha = clamp(Math.min(f.t / 5, (f.life - f.t) / 7));
    const l = Array.from({ length: 24 }, (_, i) => { const across = (some(i) - .5) * wide, along = (some(i + 50) - .5) * 3.2 + Math.sin(time * 5 + i * 2) * .2; return [...iso(f.x - f.dx * v + f.dx * along - f.dy * across, f.y - f.dy * v + f.dy * along + f.dx * across), i]; }).sort((p, q) => p[1] - q[1]);
    c.fillStyle = '#0a070d66'; for (const [p, u] of l) { c.beginPath(); c.ellipse(p, u, 12, 5, 0, 0, 7); c.fill(); } for (const [p, u, i] of l) crow(k, p, u - 20 - some(i + 20) * 34, 12 + some(i + 7) * 4, an + Math.sin(time * 4 + i) * .15, time * 19 + i * 1.9); c.restore();
  }
}
// A blow on the straw man is not a dodge of the hero.
export const onStraw = (g, e) => RANGED && fields(g).some(([f]) => f.k === 'straw' && Math.abs(f.x - e.x) + Math.abs(f.y - e.y) < .1);
