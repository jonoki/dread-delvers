// How the changed skills look: the empty coat, hail that circles its caster, aftershocks, and snares on legs. Rules in turns.js, numbers and texts in turns-data.js.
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
export const ground = (k, f, time) => f.k === 'hail' && f.orbit ? (orbit(k, f, time), true) : f.k === 'quake' ? (quake(k, f, time), true) : f.k === 'wire' && f.walks ? (legs(k, f, time), false) : false;
