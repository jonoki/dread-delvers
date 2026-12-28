// A crow in flight, drawn feather by feather, facing right. One full wing beat is painted once into small pictures, so a whole flock costs no more than stamping them.
const BEATS = 12, BOX = 220, MID = [104, 112], INK = '#07070c'; // the frames of a beat, the size of a picture in bird units (a bird is about 105 long), and where its shoulders are in it
// body, wing feathers, the shorter feathers over the arm, and the light along the edges
const COATS = [['#171926', '#1f2233', '#2a2e45', '#6d7ba8'], ['#20243a', '#2a3049', '#384062', '#8796c4'], ['#101119', '#161824', '#1f2233', '#4d587e']];
const turn = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];
function shape(c, fill, wide, path) { c.beginPath(); path(); c.closePath(); c.strokeStyle = INK; c.lineWidth = wide; c.stroke(); c.fillStyle = fill; c.fill(); }
// One feather from its root to its tip, with a rounded end and a line of light down the quill.
function quill(c, x, y, tx, ty, wide, fill, light) {
  const l = Math.hypot(tx - x, ty - y) || 1; c.save(); c.translate(x, y); c.rotate(Math.atan2(ty - y, tx - x));
  shape(c, fill, 1.6, () => { c.moveTo(0, -wide * .35); c.bezierCurveTo(l * .4, -wide * .75, l * .85, -wide * .7, l, 0); c.bezierCurveTo(l * .9, wide * .6, l * .4, wide * .75, 0, wide * .35); });
  c.strokeStyle = light; c.globalAlpha *= .55; c.lineWidth = .8; c.beginPath(); c.moveTo(l * .25, -wide * .1); c.lineTo(l * .9, 0); c.stroke(); c.restore();
}
// `far` is the wing on the other side of the body. The hand follows the arm a little later, and folds in while the wing comes up.
function wing(c, beat, far, [, vane, cover, light]) {
  const up = Math.sin(beat), late = Math.sin(beat - .8), fold = Math.max(0, Math.cos(beat)) * .3, side = far ? -.42 : .5, arm = .25 + up * .8, hand = .12 + late * 1.0, s = [13, far ? -7 : -4];
  const out = (a, l) => -Math.sin(a) * l + Math.cos(a) * l * side, w = [s[0] + 9, s[1] + out(arm, 36)], t = [w[0] - 20 - fold * 34, w[1] + out(hand, 58 * (1 - fold * .55))];
  const lead = Math.atan2(t[1] - w[1], t[0] - w[0]), reach = Math.hypot(t[0] - w[0], t[1] - w[1]), round = lead < 0 ? -Math.PI : Math.PI; // from the tip back toward the tail
  for (let i = 0; i < 8; i++) { const k = i / 7, at = [s[0] - 12 + (w[0] - s[0] + 8) * k, s[1] + (w[1] - s[1]) * k * .96], l = 32 + 8 * k; quill(c, ...at, at[0] - l, at[1] + 3 + (t[1] - w[1]) * .13 * k, 9.5, vane, light); }
  for (let i = 6; i >= 0; i--) { const k = i / 6, a = lead + (round * .97 - lead) * k ** 1.15 * .86, l = Math.max(36, reach) * (1 - .1 * k) * (i ? 1 : .94), [dx, dy] = turn(a, l); quill(c, w[0] - k * 5, w[1] - (w[1] - s[1]) * k * .1, w[0] + dx, w[1] + dy, 8, vane, light); }
  // the arm with its short feathers, light along the front edge
  const m = [w[0] + (t[0] - w[0]) * .42, w[1] + (t[1] - w[1]) * .42]; shape(c, cover, 1.6, () => { c.moveTo(s[0] + 5, s[1]); c.quadraticCurveTo((s[0] + w[0]) / 2 + 9, (s[1] + w[1]) / 2, w[0] + 2, w[1]); c.quadraticCurveTo(w[0] + 1, (w[1] + m[1]) / 2, ...m); c.quadraticCurveTo(w[0] - 13, w[1] + (m[1] - w[1]) * .2, w[0] - 16, w[1] - (w[1] - s[1]) * .12); c.quadraticCurveTo(s[0] - 14, (s[1] + w[1]) / 2, s[0] - 19, s[1] + 2); });
  c.strokeStyle = light; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s[0] + 5, s[1]); c.quadraticCurveTo((s[0] + w[0]) / 2 + 8, (s[1] + w[1]) / 2, w[0] + 1, w[1]); c.quadraticCurveTo(w[0], (w[1] + m[1]) / 2, ...m); c.stroke();
}
function body(c, [coat, vane, , light]) {
  for (const [y, l] of [[-7, 29], [9, 29], [-3, 33], [5, 33], [1, 35]]) quill(c, -27, 0, -28 - l, y * 1.25 + 2, 9, vane, light);
  shape(c, coat, 1.8, () => { c.moveTo(58, -1); c.quadraticCurveTo(50, -8, 43, -8.5); c.bezierCurveTo(37, -14, 27, -13, 22, -9); c.bezierCurveTo(8, -11, -14, -9, -34, -2); c.lineTo(-34, 4); c.bezierCurveTo(-16, 10, 6, 13, 21, 8); c.bezierCurveTo(30, 6, 37, 3, 42, 1); c.quadraticCurveTo(50, 1.5, 58, -1); });
  c.fillStyle = '#3b3f52'; c.beginPath(); c.moveTo(58, -1); c.quadraticCurveTo(50, -8, 43, -7.5); c.lineTo(42, 0); c.quadraticCurveTo(50, 1, 58, -1); c.fill(); c.strokeStyle = INK; c.lineWidth = .9; c.beginPath(); c.moveTo(57, -1); c.lineTo(41, -2.6); c.stroke();
  c.strokeStyle = light; c.lineWidth = 1.3; c.beginPath(); c.moveTo(41, -9.5); c.bezierCurveTo(36, -12.6, 28, -11.8, 22, -8); c.bezierCurveTo(10, -9.8, -8, -8, -26, -3); c.stroke();
  c.fillStyle = '#d9dff2'; c.beginPath(); c.arc(36.5, -6.2, 1.3, 0, 7); c.fill();
}
const made = new Map();
function picture(coat, frame, big) {
  const id = coat * 100 + frame + big * 1000, have = made.get(id); if (have) return have; const p = document.createElement('canvas'), k = [.3, .7, 1.5][big]; p.width = p.height = BOX * k; const c = p.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.scale(k, k); c.translate(...MID);
  const beat = frame / BEATS * Math.PI * 2, cols = COATS[coat]; c.translate(0, Math.sin(beat - .4) * 3); wing(c, beat, true, [cols[0], cols[0], cols[1], cols[3]]); body(c, cols); wing(c, beat, false, cols); made.set(id, p); return p;
}
// x, y: the shoulders. long: beak to tail, in the units of `c`. dir: 1 flies right, -1 left. beat: where its wings are, a full turn is one beat. tilt: nose up below zero.
export function crow(c, x, y, long, dir, beat, coat = 0, tilt = 0) {
  const f = ((Math.round(beat / (Math.PI * 2) * BEATS) % BEATS) + BEATS) % BEATS, k = long / 115, m = c.getTransform(), z = Math.hypot(m.a, m.b) * k, p = picture(coat, f, z > .75 ? 2 : z > .33 ? 1 : 0);
  c.save(); c.translate(x, y); c.scale(dir * k, k); c.rotate(tilt); c.imageSmoothingEnabled = true; c.drawImage(p, -MID[0], -MID[1], BOX, BOX); c.restore();
}
