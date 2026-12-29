// Walls, sight and ways across a floor. `run` holds the floor: its grid, and the steps from the hero to every tile.
import { TPS } from './content.js'; import { SIZE } from './maps.js'; import { dist, clamp } from './dice.js';
const N = SIZE * SIZE;

export const solid = (run, x, y) => !run.grid[(y | 0) * SIZE + (x | 0)];
export function open(run, x, y, r) { return !solid(run, x - r, y - r) && !solid(run, x + r, y - r) && !solid(run, x - r, y + r) && !solid(run, x + r, y + r); }
// Walks one step. Something blocked by a corner slides towards the middle of its tile until it fits past.
export function move(run, e, dx, dy, r) {
  const v = Math.abs(dx) + Math.abs(dy), x = open(run, e.x + dx, e.y, r), wide = Math.abs(dx) > Math.abs(dy);
  if (x) e.x += dx;
  const y = open(run, e.x, e.y + dy, r);
  if (wide && !x) { const c = clamp((e.y | 0) + .5 - e.y, -v, v); if (Math.abs(c) < .01) return false; e.y += c; return true; }
  if (!wide && !y) { const c = clamp((e.x | 0) + .5 - e.x, -v, v); if (Math.abs(c) < .01) return false; e.x += c; return true; }
  if (y) e.y += dy;
  return true;
}
export function sees(run, a, b) {
  const d = dist(a, b), n = Math.ceil(d / .4), dx = (b.x - a.x) / n, dy = (b.y - a.y) / n;
  for (let i = 1; i < n; i++) if (solid(run, a.x + dx * i, a.y + dy * i)) return false;
  return true;
}
// Whether a shot would arrive. It moves in larger steps than a glance, so a wall's corner can stop it.
export function flies(run, a, b, speed) {
  const d = dist(a, b), v = speed / TPS, dx = (b.x - a.x) / d * v, dy = (b.y - a.y) / d * v;
  for (let i = 1; i * v < d - b.r; i++) if (solid(run, a.x + dx * i, a.y + dy * i)) return false;
  return true;
}
// Whether a body, not only a glance, fits along the straight line.
export function clear(run, a, b) {
  const d = dist(a, b), n = Math.ceil(d / .35), dx = (b.x - a.x) / n, dy = (b.y - a.y) / n;
  for (let i = 1; i <= n; i++) if (!open(run, a.x + dx * i, a.y + dy * i, i === n ? .05 : .27)) return false;
  return true;
}
// Steps from the hero to every floor tile. Monsters walk down it, the hero's paths are read back up it.
export function reflow(g) {
  const { run, hero: h } = g, at = (h.y | 0) * SIZE + (h.x | 0);
  if (at === run.at) return;
  run.at = at; const f = run.flow, q = run.queue, grid = run.grid; f.fill(9999); f[at] = 0; q[0] = at;
  for (let i = 0, n = 1; i < n; i++) {
    const c = q[i], d = f[c] + 1;
    if (grid[c + 1] && f[c + 1] > d) { f[c + 1] = d; q[n++] = c + 1; }
    if (grid[c - 1] && f[c - 1] > d) { f[c - 1] = d; q[n++] = c - 1; }
    if (grid[c + SIZE] && f[c + SIZE] > d) { f[c + SIZE] = d; q[n++] = c + SIZE; }
    if (grid[c - SIZE] && f[c - SIZE] > d) { f[c - SIZE] = d; q[n++] = c - SIZE; }
  }
}
export const steps = (run, e) => run.flow[(e.y | 0) * SIZE + (e.x | 0)];
export function stepDown(run, c) {
  const f = run.flow; let b = c;
  for (const n of [c + 1, c - 1, c + SIZE, c - SIZE]) if (f[n] < f[b]) b = n;
  return b;
}
export function onFloor(run, p) {
  if (p.x > 0 && p.y > 0 && p.x < SIZE && p.y < SIZE && steps(run, p) < 9999 && open(run, p.x, p.y, .05)) return p;
  let best = null, least = 1e9; for (let c = 0; c < N; c++) if (run.flow[c] < 9999) { const x = c % SIZE + .5, y = (c / SIZE | 0) + .5, d = (x - p.x) ** 2 + (y - p.y) ** 2; if (d < least) { least = d; best = { x, y }; } } return best;
}
