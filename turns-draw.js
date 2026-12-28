// How the changed skills look: the empty coat, hail that circles its caster, aftershocks, and snares on legs. Rules in turns.js, numbers and texts in turns-data.js.
import { FORM } from './trials-data.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, PI = Math.PI;

// A coat with nobody in it, turning so fast that the sleeves stand out. It stands among the bodies, so whoever is in front covers it.
export function coat(k, f, time) {
  const { c, iso, oval } = k, [x, y] = iso(f.x, f.y), on = clamp(Math.min(f.t / 5, (f.life - f.t) / 8)), spin = time * 13, w = Math.cos(spin), hop = Math.abs(Math.sin(time * 9)) * 4;
  c.save(); c.globalAlpha = on; k.shade(x, y, 20); c.strokeStyle = '#efe6d655'; c.lineWidth = 2; oval(x, y, f.r * .9); c.stroke();
  // The path of the blades, open towards where they have been.
  c.lineCap = 'round'; for (const p of [0, PI]) for (const [col, wide] of [['#120d12', 7], ['#e8eef2', 3]]) { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); c.ellipse(x, y - 26, f.r * 27, f.r * 13, 0, spin + p, spin + p + 1.1); c.stroke(); }
  c.translate(x, y - hop); const flare = 17 + Math.sin(time * 9) * 2;
  k.blob('#5d2f33', () => { c.moveTo(-7, -56); c.lineTo(7, -56); c.lineTo(9, -34); c.quadraticCurveTo(flare, -18, flare + 3, -6); c.quadraticCurveTo(6, -11, 0, -5); c.quadraticCurveTo(-6, -11, -flare - 3, -6); c.quadraticCurveTo(-flare, -18, -9, -34); });
  for (const p of [-1, 1]) k.blob(p * w > 0 ? '#74393d' : '#472328', () => { const e = 12 + 15 * Math.abs(w); c.moveTo(6 * p, -55); c.lineTo(e * p, -48); c.lineTo((e + 1) * p, -40); c.lineTo(8 * p, -43); });
  k.blob('#1a1116', () => c.ellipse(0, -56, 7, 3, 0, 0, 7)); // nobody looks out of the collar
  c.strokeStyle = '#d8b25c'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(w * 5, -52); c.lineTo(w * 6, -16); c.stroke(); c.restore();
}
// Hail around its caster: a ring of stones that turns, and a few that fall inside it.
export function orbit(k, f, time) {
  const { c, iso, oval } = k, [x, y] = iso(f.x, f.y), on = clamp(Math.min(f.t / 6, (f.life - f.t) / 10));
  c.save(); c.globalAlpha = on; c.fillStyle = '#9fdcf21c'; oval(x, y, f.r); c.fill(); c.strokeStyle = '#bfeaff55'; c.lineWidth = 1.5; c.stroke();
  for (let i = 0; i < 26; i++) {
    const a = time * (1.7 + i % 3 * .25) + i * PI * 2 / 26, d = f.r * (.74 + .24 * Math.sin(i * 5.1)), [p, u] = iso(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d), z = 10 + Math.sin(time * 3 + i * 1.9) * 7 + i % 4 * 4, s = 2.6 + i % 3;
    c.fillStyle = '#0d182455'; c.beginPath(); c.ellipse(p, u, s, s * .5, 0, 0, 7); c.fill(); c.fillStyle = i % 2 ? '#eaf8ff' : '#b7e2f5'; c.strokeStyle = '#1b2d3c'; c.lineWidth = 1.2; c.beginPath(); c.arc(p, u - z, s, 0, 7); c.fill(); c.stroke();
  } c.restore();
}
// The ground swells just before it answers.
export function quake(k, f, time) {
  const { c, iso, oval } = k, [x, y] = iso(f.x, f.y), q = clamp(1 - (f.life - f.t) / 8); if (!q) return; c.save(); c.globalAlpha = q * .8; c.strokeStyle = '#cdb8ff'; c.lineWidth = 2.5; c.setLineDash([10, 7]); c.lineDashOffset = -time * 40; oval(x, y, f.r * (.4 + .6 * q)); c.stroke(); c.restore();
}
// Under a snare that is out walking. The snare itself is drawn as ever.
export function legs(k, f, time) {
  const { c, iso } = k, [x, y] = iso(f.x, f.y), step = time * 16; c.save(); c.lineCap = 'round';
  for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, X = x + Math.cos(a) * 17, Y = y + Math.sin(a) * 8, up = Math.max(0, Math.sin(step + i * PI / 2 * 3)) * 5, out = Math.cos(a) * 9; for (const [col, w] of [['#120d12', 4.4], ['#c3ccd4', 2]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + out, Y - 9 - up * .5); c.lineTo(X + out * 1.5, Y + 3 - up); c.stroke(); } } c.restore();
}
// The wave of a cleaving cut: a bright crescent that opens forwards, with an inked edge.
export function wave(k, f) {
  const { c, iso } = k, on = clamp((f.life - f.t) / 4), arc = r => { c.beginPath(); for (let i = -8; i <= 8; i++) { const s = i / 8, side = s * f.wide / 2, b = r - s * s * .9, [x, y] = iso(f.x + f.dx * b - f.dy * side, f.y + f.dy * b + f.dx * side); i === -8 ? c.moveTo(x, y - 20) : c.lineTo(x, y - 20); } };
  c.save(); c.globalAlpha = on; c.lineCap = 'round'; for (const [r, w, col] of [[0, 11, '#120d12'], [0, 6.5, '#e8eef2'], [-.35, 3, '#c9d6de99'], [-.7, 2, '#c9d6de55']]) { arc(r); c.lineWidth = w; c.strokeStyle = col; c.stroke(); } c.restore();
}
// The log of a deadfall, lying across its way and turning as it rolls.
export function log(k, f) {
  const { c, iso } = k, half = f.wide / 2, [ax, ay] = iso(f.x - f.dy * half, f.y + f.dx * half), [bx, by] = iso(f.x + f.dy * half, f.y - f.dx * half), r = 11, hop = Math.abs(Math.sin(f.t * .9)) * 3, l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l;
  c.save(); c.lineCap = 'round'; c.fillStyle = '#0d0a0c66'; c.beginPath(); c.ellipse((ax + bx) / 2, (ay + by) / 2 + 4, l / 2 + 8, 9, Math.atan2(by - ay, bx - ax), 0, 7); c.fill(); c.translate(0, -r - hop);
  for (const [w, col] of [[r * 2 + 5, '#120d12'], [r * 2, '#6b4a34']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); }
  c.lineWidth = 2; c.strokeStyle = '#3a271c'; for (let i = 0; i < 3; i++) { const a = f.t * .6 + i * 2.1, q = Math.cos(a) * r * .8; if (Math.sin(a) < 0) continue; c.beginPath(); c.moveTo(ax + nx * q, ay + ny * q); c.lineTo(bx + nx * q, by + ny * q); c.stroke(); }
  c.fillStyle = '#c39a68'; c.strokeStyle = '#120d12'; c.beginPath(); c.arc(bx, by, r * .75, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(bx, by, r * .35, 0, 7); c.lineWidth = 1.3; c.stroke(); c.restore();
}
// A bank of foul air that rolls slowly in itself.
export function air(k, f, time) {
  const { c, iso } = k, on = clamp(Math.min(f.t / 8, (f.life - f.t) / 12)); c.save();
  for (let i = 0; i < 11; i++) { const a = i * 2.4 + time * (.35 + i % 3 * .12), d = f.r * (.2 + .72 * ((i * .37) % 1)), [x, y] = iso(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d), s = 20 + i % 4 * 6 + Math.sin(time * 2 + i) * 3; c.globalAlpha = on * .34; c.fillStyle = i % 2 ? '#7f9a3c' : '#a9c25a'; c.beginPath(); c.ellipse(x, y - 9 - i % 3 * 5, s, s * .55, 0, 0, 7); c.fill(); }
  c.globalAlpha = on * .5; c.strokeStyle = '#d8f08a'; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const a = time * .8 + i * 2.1, [x, y] = iso(f.x + Math.cos(a) * f.r * .5, f.y + Math.sin(a) * f.r * .5); c.beginPath(); c.arc(x, y - 14, 9, time + i, time + i + 3.6); c.stroke(); } c.restore();
}
// The burning ground around a banner that walks along.
export function march(k, f, time) {
  const { c, iso, oval } = k, r = FORM.banner.r, [x, y] = iso(f.x, f.y), q = f.t % 10 / 10; c.save(); c.strokeStyle = '#ff9a3d'; c.globalAlpha = .55 * (1 - q); c.lineWidth = 3; oval(x, y, r * (.35 + .65 * q)); c.stroke(); c.globalAlpha = .3; c.lineWidth = 1.5; oval(x, y, r); c.stroke();
  for (let i = 0; i < 9; i++) { const a = i * .7 + time * .5, h = 6 + Math.abs(Math.sin(time * 6 + i * 1.7)) * 9, [p, u] = iso(f.x + Math.cos(a) * r * .95, f.y + Math.sin(a) * r * .95); c.globalAlpha = .75; c.fillStyle = i % 2 ? '#ff8a35' : '#ffc15a'; c.beginPath(); c.moveTo(p - 4, u); c.quadraticCurveTo(p - 3, u - h * .5, p, u - h); c.quadraticCurveTo(p + 4, u - h * .4, p + 4, u); c.fill(); } c.restore();
}
const LIE = { wave, log, air };
export const ground = (k, f, time) => LIE[f.k] ? (LIE[f.k](k, f, time), true) : f.k === 'banner' && f.walks ? (march(k, f, time), false) : f.k === 'hail' && f.orbit ? (orbit(k, f, time), true) : f.k === 'quake' ? (quake(k, f, time), true) : f.k === 'wire' && f.walks ? (legs(k, f, time), false) : false;
