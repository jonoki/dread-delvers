// The bolts of staffs and wands, one look for each kind of damage: a fireball, a lightning bolt, a splinter of ice and a clot of blight. A wand's are smaller.
// Drawn in code. x, y is the head of the bolt, `an` the way it flies on screen, `seed` keeps two bolts from looking the same.
const flick = (n, seed) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
const glow = (c, r, col, mid = '#fff') => { const G = c.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, mid); G.addColorStop(.35, col); G.addColorStop(1, col + '00'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); };
const path = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); };
const LOOK = {
  fire(c, time, seed) { // a round, burning head and tongues of flame that lick behind it
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const w = Math.sin(time * 26 + i * 1.9 + seed) * 4, l = 26 + flick(Math.floor(time * 18) + i, seed) * 16, y = (i - 2) * 2.2; const G = c.createLinearGradient(-l, 0, 4, 0); G.addColorStop(0, '#c2321200'); G.addColorStop(.55, '#e8541cbb'); G.addColorStop(1, '#ffb347'); c.fillStyle = G; c.beginPath(); c.moveTo(4, y - 3.6); c.quadraticCurveTo(-l * .5, y - 3 + w, -l, y * .4 + w); c.quadraticCurveTo(-l * .4, y + 4 + w * .5, 4, y + 3.6); c.fill(); }
    glow(c, 19, '#ff7a2a'); c.globalCompositeOperation = 'source-over';
    const G = c.createRadialGradient(2, -1, 0, 0, 0, 9); G.addColorStop(0, '#fffbe0'); G.addColorStop(.45, '#ffd257'); G.addColorStop(1, '#f0641e'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill();
    c.fillStyle = '#ffd27a'; for (let i = 0; i < 4; i++) { const q = (time * 2.6 + i * .27 + seed) % 1; c.globalAlpha = 1 - q; c.fillRect(-10 - q * 34, (flick(i, seed) - .5) * 20, 2.4, 2.4); } c.globalAlpha = 1;
  },
  storm(c, time, seed) { // a jagged line that jumps about twenty times a second, with forks
    const n = Math.floor(time * 20), pts = []; for (let i = 0; i <= 7; i++) pts.push([10 - i * 8, i === 0 ? 0 : (flick(n + i * 3, seed) - .5) * 17 * (i === 7 ? .4 : 1)]);
    c.globalCompositeOperation = 'lighter'; c.lineJoin = 'miter'; c.lineCap = 'round';
    for (const [w, col] of [[11, '#7d63ff44'], [5, '#b9a2ffcc'], [2, '#ffffff']]) { path(c, pts); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
    for (const k of [2, 4]) { const [a, b] = pts[k], s = flick(n + k, seed) > .5 ? 1 : -1; path(c, [[a, b], [a - 7, b + s * 7], [a - 11, b + s * 6], [a - 17, b + s * 13]]); c.lineWidth = 1.6; c.strokeStyle = '#d9ccff'; c.stroke(); }
    c.translate(9, 0); glow(c, 11, '#a68bff'); c.translate(-9, 0); c.globalCompositeOperation = 'source-over';
  },
  cold(c, time, seed) { // a long splinter with facets, and frost that falls off it
    c.globalCompositeOperation = 'lighter'; const T = c.createLinearGradient(-42, 0, 0, 0); T.addColorStop(0, '#7fd0f200'); T.addColorStop(1, '#7fd0f2aa'); c.fillStyle = T; path(c, [[-42, 0], [-6, -6], [-6, 6]]); c.fill(); glow(c, 15, '#5cb8e6', '#9fdcf2'); c.globalCompositeOperation = 'source-over';
    c.lineJoin = 'round'; c.strokeStyle = '#17425e'; c.lineWidth = 1.6; path(c, [[19, 0], [3, -6], [-14, -2.5], [-10, 0], [-15, 3], [3, 6]]); c.closePath(); c.fillStyle = '#a5e2f7'; c.fill(); c.stroke();
    path(c, [[19, 0], [3, -6], [-14, -2.5], [-10, 0]]); c.closePath(); c.fillStyle = '#eefbff'; c.fill(); path(c, [[3, 0], [3, 6], [-15, 3], [-10, 0]]); c.closePath(); c.fillStyle = '#63b7de'; c.fill();
    c.fillStyle = '#e8f8ff'; for (let i = 0; i < 4; i++) { const q = (time * 1.9 + i * .25 + seed) % 1; c.globalAlpha = 1 - q; c.fillRect(-12 - q * 30, (flick(i + 5, seed) - .5) * 16, 2.2, 2.2); } c.globalAlpha = 1;
  },
  blight(c, time, seed) { // a thick clot that wobbles and drips
    for (let i = 4; i > 0; i--) { const q = (time * 1.7 + i * .25 + seed) % 1; c.globalAlpha = (1 - q) * .75; c.fillStyle = i % 2 ? '#7fae35' : '#56752a'; c.beginPath(); c.arc(-8 - q * 34, (flick(i, seed) - .5) * 10 * (1 + q), 5.5 * (1 - q * .7), 0, 7); c.fill(); } c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; glow(c, 18, '#6f9a2c', '#a9d65c'); c.globalCompositeOperation = 'source-over';
    const w = Math.sin(time * 19 + seed) * 1.3; c.fillStyle = '#8fc23c'; c.strokeStyle = '#26360f'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-1, 0, 10 + w, 7.6 - w, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#d6f28a'; c.beginPath(); c.ellipse(3, -2.6, 3.4, 1.9, -.4, 0, 7); c.fill(); c.fillStyle = '#4d6b1f'; for (const [x, y, r] of [[-4, 2, 2], [1.5, 3.2, 1.3], [-5, -2.5, 1.2]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  },
};
export const boltLook = el => !!LOOK[el];
export function drawBolt(c, el, x, y, an, time, small, seed = 0) { c.save(); c.translate(x, y); c.rotate(an); if (small) c.scale(.68, .68); LOOK[el](c, time, seed); c.restore(); }
