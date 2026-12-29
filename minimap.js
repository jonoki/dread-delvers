// Draws the map of the current zone, as far as it has been explored. Lies the same way as the game's own picture.
import { FONT } from './sprites.js';
import { stoneOf } from './sockets.js';
import { SIZE, gateOpen } from './sim.js';
import { drawDrop } from './drops.js';
import { ZONES, PLACES } from './content.js';
const INK = '#150f18', MATES = ['#ffbe54', '#74d3b8', '#b79cff', '#7fd4ff'], TONE = { heath: ['#7a5a48', '#a5826a'], wood: ['#55644a', '#86906c'], crypt: ['#4a6470', '#7d99a0'], tower: ['#6a5a70', '#97849c'], town: ['#6b6472', '#a0906f'], harbour: ['#53685f', '#84998b'], bone: ['#7d7358', '#aca07c'], cloister: ['#7a463a', '#a8705a'], foundry: ['#6e4636', '#a56f4c'], stair: ['#6d8093', '#a8bccb'], tarn: ['#3f6478', '#7199ab'], court: ['#565f88', '#8c97c0'], throne: ['#3e4775', '#7480b0'] };
let floor = null, was = '';
// canvas: any size. o.big: the large map, with names and all of the zone. The small one follows the hero.
export function minimap(canvas, g, o = {}) {
  const place = g.town?.place, run = place || g.run, c = canvas.getContext('2d'), W = canvas.width, H = canvas.height; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); if (!run) return;
  const seen = place ? place.grid : run.seen, me = place ? g.town.me : g.hero, theme = place ? 'town' : ZONES[run.z].theme, dpr = o.scale || devicePixelRatio || 1;
  // Two pixels across and one down for each step, so tiles keep the game's slant. The floor is only drawn again when more has been seen.
  let n = 0; for (let i = 0; i < seen.length; i++) n += seen[i]; const mark = `${theme} ${run.seed} ${n}`;
  if (!floor || mark !== was) {
    was = mark; floor ||= Object.assign(document.createElement('canvas'), { width: SIZE * 4, height: SIZE * 2 + 2 }); const q = floor.getContext('2d'), [plain, road] = TONE[theme]; q.clearRect(0, 0, floor.width, floor.height);
    const tile = (x, y, col, d = 0) => { q.fillStyle = col; q.fillRect((x - y) * 2 + SIZE * 2 - 2, x + y + d, 4, 2); };
    for (let pass = 0; pass < 2; pass++) for (let y = 1; y < SIZE - 1; y++) for (let x = 1; x < SIZE - 1; x++) if (seen[y * SIZE + x]) { if (pass) tile(x, y, run.road?.[y * SIZE + x] ? road : plain); else for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!(run.ground || run.grid)[(y + j) * SIZE + x + i]) tile(x + i, y + j, '#e6d3ad'); }
  }
  const at = (x, y) => [(x - y) * 2 + SIZE * 2, x + y], [hx, hy] = at(me.x, me.y); let k, ox, oy;
  if (o.big) { let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < seen.length; i++) if (seen[i]) { const [x, y] = at(i % SIZE, i / SIZE | 0); a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); } k = Math.max(1, Math.min(Math.floor(Math.min(W / (b - a + 34), H / (e - d + 24))), 8 * dpr)); ox = W / 2 - (a + b) / 2 * k; oy = H / 2 - (d + e) / 2 * k; }
  else { k = Math.max(1, Math.round((o.zoom || 1.6) * dpr)); ox = Math.round(W / 2 - hx * k); oy = Math.round(H / 2 - hy * k); }
  c.imageSmoothingEnabled = false; c.globalAlpha = .92; c.drawImage(floor, ox, oy, floor.width * k, floor.height * k); c.globalAlpha = 1;
  const u = Math.max(1, Math.round(dpr * (o.big ? 1.6 : 1.1))), spot = p => { const [x, y] = at(p.x, p.y); return [Math.round(x * k + ox), Math.round(y * k + oy)]; }, known = p => place || run.seen[(p.y | 0) * SIZE + (p.x | 0)];
  const dot = (p, col, r = 2) => { const [x, y] = spot(p); c.fillStyle = INK; c.fillRect(x - (r + 1) * u, y - (r + 1) * u, (r * 2 + 2) * u, (r * 2 + 2) * u); c.fillStyle = col; c.fillRect(x - r * u, y - r * u, r * 2 * u, r * 2 * u); return [x, y]; };
  const word = (s, x, y, col) => { c.font = `${FONT[0]} ${Math.round(15 * dpr)}px ${FONT[1]}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 4 * dpr; c.strokeStyle = INK; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  for (const t of run.things || []) if (!t.used && known(t)) dot(t, t.k === 'chest' ? '#e8a13c' : '#c9a7ff', 1.5);
  // o.show: the loot filter. Drops it hides stay off the map.
  for (const t of run.items || []) if (t.t > 6 && (!t.it || !o.show || o.show(t.it))) { const [x, y] = spot(t); drawDrop(c, t.it || (t.stone ? stoneOf(t.stone).pic : t.chart ? 'map' : 'flask'), x, y, (t.stone || t.chart ? 14 : 12) * dpr, t.stone ? 2 : t.chart ? t.chart.rar : t.it?.rar || 0, performance.now() / 1000); }
  for (const m of run.mons || []) if (m.hp > 0 && m.wake && known(m)) dot(m, m.nem ? '#ff3a5c' : m.named ? '#ff7a5c' : m.aura ? '#ffd75e' : m.mod ? '#86c6ff' : '#dc4f48', m.nem ? 3 : m.named || m.aura || m.mod ? 2 : 1);
  if (run.odd?.seen != null && !run.odd.over) { const m = run.odd.id && run.mons.find(m => m.id === run.odd.id && m.hp > 0), [x, y] = spot(m || run.odd), r = 5 + Math.sin(performance.now() / 180) * 1.2; for (const [q, col] of [[r + 1.5, INK], [r, '#ff9be6'], [r - 2.5, INK]]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = (i % 2 ? .45 : 1) * q * u; c.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); } c.fill(); } }
  if (run.way && known(run.way)) { const [x, y] = spot(run.way); c.fillStyle = INK; for (const [w, h, col] of [[4, 6, INK], [3, 5, '#ffbe54'], [1.5, 2.5, INK]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h * u); c.lineTo(x + w * u, y); c.lineTo(x, y + h * u); c.lineTo(x - w * u, y); c.fill(); } if (o.big) word(PLACES.way, x, y - 9 * u, '#ffd98a'); }
  // Gates are arches: lit when they can be used, grey when shut.
  for (const t of run.gates || []) if (known({ x: t.side === 'n' ? t.x - .5 : t.x, y: t.side === 'n' ? t.y : t.y - .5 })) { const [x, y] = spot(t), on = place || gateOpen(g, t); c.fillStyle = INK; c.fillRect(x - 5 * u, y - 7 * u, 10 * u, 9 * u); c.fillStyle = on ? '#74d3b8' : '#8d8593'; c.fillRect(x - 4 * u, y - 6 * u, 8 * u, 7 * u); c.fillStyle = INK; c.fillRect(x - 2 * u, y - 4 * u, 4 * u, 5 * u); if (o.big) word(t.to < 0 ? PLACES.town : PLACES.gate(ZONES[t.to].name), x, y - 10 * u, on ? '#b5f0dc' : '#b9b1bf'); }
  if (place) for (const p of place.people) if (p.art || p.name) dot(p, p.who === 'altar' ? '#e0342f' : p.who === 'portal' ? '#ffbe54' : '#74d3b8');
  if (!place) { if (run.ally && !run.ally.dead) dot(run.ally, '#a9d6b8', 1.5); for (const w of g.with || []) if (w.hero && !w.town) { const [x, y] = dot(w.hero, MATES[(w.who || 0) % 4], 2); if (o.big && w.name) word(w.name, x, y - 6 * u, MATES[(w.who || 0) % 4]); } }
  // The hero: an arrow that points where they face.
  const [x, y] = spot(me), an = Math.atan2(me.fx + me.fy, (me.fx - me.fy) * 2); c.save(); c.translate(x, y); c.rotate(an); for (const [s, col] of [[1.45, INK], [1, '#fff6e2']]) { c.fillStyle = col; c.beginPath(); c.moveTo(5 * u * s, 0); c.lineTo(-3.5 * u * s, 3.5 * u * s); c.lineTo(-1.5 * u * s, 0); c.lineTo(-3.5 * u * s, -3.5 * u * s); c.fill(); } c.restore();
}
