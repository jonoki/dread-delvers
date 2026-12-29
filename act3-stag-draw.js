// How the Hollow Stag, the snow trails and what hangs or lies in his hall are drawn. Uses only what draw.js hands over.
const RAGE = { leap: 'stagrage-leap', stamp: 'stagrage-leap' };
export function stagSheet(m, sheet) {
  const k = m.act?.k, n = m.phase >= 10 ? RAGE[k] || 'stagrage' : k === 'hour' || k === 'call' ? 'stag-hour' : 'stag'; return sheet(n) ? n : null;
}
// Frames that the usual way of drawing doesn't know: running, standing still, and the king's raised hand while the hour lasts.
export function stagPose(m, time) {
  const k = m.act?.k; if (m.phase >= 10) return !k ? { state: 'run', frame: m.moving ? Math.floor(time * 15) : 0 } : k === 'held' ? { state: 'run', frame: 0 } : {};
  if (k === 'hour') return m.act.t < 16 ? { state: 'hour', frame: Math.floor(m.act.t / 16 * 9) } : { state: 'hold', frame: Math.floor(time * 5) }; return {};
}
const TALL = 74;
// Icicles hang over their circle and come down in its last moments. Shards of antler break out of the floor.
export function hanging(c, m, [x, y], a, time, picture) {
  const left = m.wait - m.t - a;
  if (m.rises) { if (left > 3) return; c.save(); c.globalAlpha = Math.min(1, (3 - left) / 2); picture(c, m.rises, x, y + 4); c.restore(); return; }
  const fall = left < 4 ? Math.max(0, left / 4) : 1, up = TALL * fall * fall, sway = m.hour ? 0 : Math.sin(time * 30 + m.x) * .8;
  c.save(); c.globalAlpha = Math.min(1, m.t / 6); picture(c, m.hang, x + sway, y - up); if (m.hour) { c.globalAlpha *= .35 + .2 * Math.sin(time * 3 + m.x); c.strokeStyle = '#dff4ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - up); c.lineTo(x, y); c.stroke(); } c.restore();
}
// Things on the floor: the lost saddle, a covered plate, table knives.
export function lying(c, m, [x, y], picture) {
  if (m.lies === 'lostsaddle') { picture(c, 'lostsaddle', x, y); return; }
  c.save(); c.translate(x, y);
  if (m.lies === 'knife') { c.rotate(.25); c.fillStyle = '#1b1720'; c.fillRect(-2.5, -19, 5, 20); c.fillStyle = '#cfdbe4'; c.fillRect(-1.5, -10, 3, 10); c.fillStyle = '#8b98a6'; c.fillRect(-1.5, -18, 3, 8); }
  else { const q = Math.min(1, m.t / m.wait); c.strokeStyle = '#d9e6ee'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, 20, 10, 0, 0, 7); c.stroke(); c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 20, 10, 0, -1.57, -1.57 + 6.283 * q); c.stroke(); }
  c.restore();
}
// Snow thrown up by something that runs under it. `bursts`: a false trail that ends in powder.
export function snowed(c, x, y, time, bursts = false) {
  c.save(); for (let i = 0; i < (bursts ? 16 : 9); i++) { const q = (time * (bursts ? 3 : 2) + i * .37) % 1, w = bursts ? 26 : 13; c.globalAlpha = (1 - q) * .9; c.fillStyle = i % 3 ? '#f4fbff' : '#b9d3e6'; c.beginPath(); c.arc(x + Math.sin(i * 2.4) * w * (.4 + q), y - 3 - q * (bursts ? 26 : 15) * (.5 + (i % 4) / 4), 4.5 * (1 - q * .6), 0, 7); c.fill(); }
  c.globalAlpha = 1; c.fillStyle = '#e4f1fa'; c.beginPath(); c.ellipse(x, y, bursts ? 5 : 13, bursts ? 3 : 6, 0, 3.14, 6.283); c.fill(); c.restore();
}
// The life of the antlers, over his head.
export function hornBar(c, m, x, y) {
  if (m.horns == null || m.phase >= 10) return; const w = 46, part = Math.max(0, Math.min(1, m.horns / (m.max * .1))); c.fillStyle = '#161016'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 6); c.fillStyle = '#bfe6ff'; c.fillRect(x - w / 2, y, w * part, 4);
}
// The view moves up while he is awake, so that his antlers stay clear of the bar at the top.
export function lookUp(run, tx, ty, iso) {
  const m = run.mons.find(m => m.kind === 'stag' && m.wake && m.hp > 0); if (!m) return [tx, ty]; const [x, y] = iso(m.x, m.y), hold = (v, a, b) => Math.max(a, Math.min(b, v));
  return [tx + hold((x - tx) * .3, -50, 50), ty + hold((y - ty) * .5 - 45, -95, 20)];
}
