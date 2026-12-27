// The ground and walls of a zone, painted from its cells. Textures are read by place in the world, so neighbours always join.
// The ground is painted in squares as the camera reaches them, so a new zone never makes the page wait.
import { SIZE } from './maps.js';
const TW = 32, TH = 16, INK = [22, 16, 22], SQ = 256, TALL = TH * 2;
export const WALL = 40;
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = hash(i, j), b = hash(i + 1, j), d = hash(i, j + 1), e = hash(i + 1, j + 1); return a + (b - a) * u + (d - a) * v + (a - b - d + e) * u * v; };
const blank = (w, h) => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; };

// tex: { ground, road, wall, top }, each { data, size } with a size that is a power of two. Inked textures also have s, their pixels per art unit,
// and get the smooth version: finer squares, soft shadows instead of a dither pattern, and blocks that overlap a little so no seam shows.
export const makeTerrain = (run, tex) => tex.ground.s ? smooth(run, tex) : pixel(run, tex);
const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function smooth(run, tex) {
  const D = tex.ground.s, SQ = 256 / D, U = TW * D, base = lay(run), { F, road, deep, mix } = base;
  const read = (T, x, y) => { const n = T.size; return ((Math.floor(y * U) & n - 1) * n + (Math.floor(x * U) & n - 1)) * 4; };
  function square(qx, qy) {
    const M = SQ * D, k = blank(M, M), gx = k.getContext('2d'), G = gx.createImageData(M, M), g = G.data, S = tex.ground, R = tex.road; let any = false;
    for (let j0 = 0; j0 < M; j0++) for (let i0 = 0; i0 < M; i0++) {
      const a = (qx * SQ + (i0 + .5) / D) / TW, b = (qy * SQ + (j0 + .5) / D) / TH, x = (a + b) / 2, y = (b - a) / 2, i = Math.floor(x), j = Math.floor(y); if (!F(i, j)) continue; any = true;
      const o = (j0 * M + i0) * 4, plain = mix(road, x, y, 0), r = plain < .06 ? 0 : plain > .95 ? 1 : ease(.42, .58, plain + (noise(x * 3.1, y * 3.1) - .5) * .62), s = r < 1 ? read(S, x, y) : 0, t = r > 0 ? read(R, x, y) : 0;
      const fx = x - i, fy = y - j, near = Math.min(F(i - 1, j) ? 9 : fx, F(i, j - 1) ? 9 : fy, F(i - 1, j - 1) ? 9 : Math.hypot(fx, fy)), foot = Math.min(F(i + 1, j) ? 9 : 1 - fx, F(i, j + 1) ? 9 : 1 - fy), m = Math.min(.6 + .4 * ease(.3, .72, near), .7 + .3 * ease(.04, .26, foot));
      for (let q = 0; q < 3; q++) g[o + q] = (S.data[s + q] * (1 - r) + R.data[t + q] * r) * m; g[o + 3] = 255;
    }
    if (!any) return null; gx.putImageData(G, 0, 0); return k;
  }
  // The same block as below at D times the size, one pixel wider all round.
  function block(x, y) {
    const w0 = 64 * D, H = (TALL + WALL) * D, P = 1, k = blank(w0 + 2 * P, H + 2 * P), wx = k.getContext('2d'), I = wx.createImageData(k.width, k.height), w = I.data, E = F(x + 1, y), So = F(x, y + 1), We = F(x - 1, y), No = F(x, y - 1), Tp = tex.top, Wl = tex.wall;
    const put = (i, j, r, g, b) => { if (i < 0 || j < 0 || i >= k.width || j >= k.height) return; const o = (j * k.width + i) * 4; w[o] = Math.min(255, r); w[o + 1] = Math.min(255, g); w[o + 2] = Math.min(255, b); w[o + 3] = 255; };
    for (let i = 0; i < k.width; i++) {
      const u = (i - P + .5) / D, left = u < 32, half = Math.max(0, left ? u / 2 : (64 - u) / 2), top = Math.floor((TH - half) * D) + P - 1, bot = Math.ceil((TH + half) * D) + P;
      for (let j = top; j < bot + 1; j++) {
        const a = (u - 32) / TW, b = ((j - P + .5) / D) / TH, gx = x + (a + b) / 2, gy = y + (b - a) / 2, t = read(Tp, gx, gy), m = 1 - ease(0, 6.4, mix(deep, gx, gy, 9) - .8);
        put(i, j, Tp.data[t] * m + INK[0] * (1 - m) * .8, Tp.data[t + 1] * m + INK[1] * (1 - m) * .8, Tp.data[t + 2] * m + INK[2] * (1 - m) * .8);
      }
      if (left ? We : No) { for (let q = 0; q < D + 1; q++) put(i, top + q, ...INK); for (let q = 0; q < D; q++) put(i, top + D + 1 + q, 122, 108, 104); }
      if (left ? So : E) {
        const n = Wl.size, at = Math.floor((left ? x * 32 + u : -y * 32 + u - 32) * D) & n - 1;
        for (let j = 0; j < WALL * D; j++) { const h = j / D, t = ((j + 6 * D & n - 1) * n + at) * 4, m = (left ? 1.08 : .68) * (1 - .4 * ease(WALL - 22, WALL - 4, h)); put(i, bot + j, Wl.data[t] * m, Wl.data[t + 1] * m, Wl.data[t + 2] * m); }
        for (let q = 1; q <= D; q++) put(i, bot - q, left ? 158 : 118, left ? 142 : 104, left ? 132 : 98); for (let q = 0; q < D; q++) { put(i, bot + q, ...INK); put(i, bot + WALL * D - 1 - q, ...INK); }
      }
    }
    const edge = i => { for (let q = 0; q < D; q++) for (let j = TH * D + P; j < (TH + WALL) * D + P; j++) put(i + q, j, ...INK); };
    if (So && We) edge(P); if (E && No) edge(w0 + P - D); if (So && E) for (let j = TALL * D + P + D; j < H + P - D; j++) put(32 * D + P - 1, j, 122, 106, 98);
    wx.putImageData(I, 0, 0); k.p = P / D; return k;
  }
  return { ...show(base, SQ, square, block, (c, k, x, y) => c.drawImage(k, x - 32 - k.p, y - WALL - k.p, k.width / D, k.height / D)), fine: true };
}
// Which cells are floor, road and darkness.
function lay(run) {
  // A wall cell with floor on all four sides is a place for a tree or a pillar, so the ground runs on beneath it.
  const inside = (x, y) => x > 0 && y > 0 && x < SIZE - 1 && y < SIZE - 1, grid = run.grid.map((v, c) => v || (inside(c % SIZE, c / SIZE | 0) && run.grid[c + 1] && run.grid[c - 1] && run.grid[c + SIZE] && run.grid[c - SIZE]) ? 1 : 0), F = (x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE ? grid[y * SIZE + x] : 0;
  // The road is one cell wide in the rules and drawn a little wider.
  const road = new Uint8Array(SIZE * SIZE); if (run.road) for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (run.road[y * SIZE + x]) for (const [i, j] of [[0, 0], [1, 0], [0, 1]]) if (F(x + i, y + j)) road[(y + j) * SIZE + x + i] = 1;
  // How far each solid cell is from open floor, for the fade into darkness.
  const deep = new Float32Array(SIZE * SIZE).fill(9);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const c = y * SIZE + x; if (grid[c]) { deep[c] = 0; continue; } for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (F(x + i, y + j)) deep[c] = Math.min(deep[c], Math.hypot(i, j)); }
  const mix = (g, x, y, out) => { const u = x - .5, v = y - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => m < 0 || n < 0 || m >= SIZE || n >= SIZE ? out : g[n * SIZE + m]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  return { run, F, road, deep, mix };
}
function pixel(run, tex) {
  const base = lay(run), { F, road, deep, mix } = base;
  function square(qx, qy) {
    const k = blank(SQ, SQ), gx = k.getContext('2d'), G = gx.createImageData(SQ, SQ), g = G.data, S = tex.ground, R = tex.road; let any = false;
    for (let j0 = 0; j0 < SQ; j0++) for (let i0 = 0; i0 < SQ; i0++) {
      const px = qx * SQ + i0, py = qy * SQ + j0, a = (px + .5) / TW, b = (py + .5) / TH, x = (a + b) / 2, y = (b - a) / 2, i = Math.floor(x), j = Math.floor(y); if (!F(i, j)) continue; any = true;
      const d = BAY[(py & 3) * 4 + (px & 3)], o = (j0 * SQ + i0) * 4, plain = mix(road, x, y, 0), r = plain < .06 || plain > .95 ? plain : plain + (noise(x * 3.1, y * 3.1) - .5) * .62 + (d - .5) * .16, T = r > .5 ? R : S, s = T.data, n = T.size, u = Math.floor(x * 32) & n - 1, v = Math.floor(y * 32) & n - 1, t = (v * n + u) * 4; let m = 1;
      // Walls to the north and west throw a short shadow. All walls darken the ground at their foot.
      const fx = x - i, fy = y - j, near = Math.min(F(i - 1, j) ? 9 : fx, F(i, j - 1) ? 9 : fy, F(i - 1, j - 1) ? 9 : Math.hypot(fx, fy)); if (near + d * .28 < .62) m = .62; const foot = Math.min(F(i + 1, j) ? 9 : 1 - fx, F(i, j + 1) ? 9 : 1 - fy); if (foot + d * .15 < .2) m = Math.min(m, .72);
      g[o] = s[t] * m; g[o + 1] = s[t + 1] * m; g[o + 2] = s[t + 2] * m; g[o + 3] = 255;
    }
    if (!any) return null; gx.putImageData(G, 0, 0); return k;
  }
  // One picture for a wall cell: its top, two faces, and outlines only where a neighbour is open.
  function block(x, y) {
    const H = TALL + WALL, k = blank(64, H), wx = k.getContext('2d'), D = wx.createImageData(64, H), w = D.data, E = F(x + 1, y), So = F(x, y + 1), We = F(x - 1, y), No = F(x, y - 1), Tp = tex.top, Wl = tex.wall;
    const put = (i, j, r, g, b) => { const o = (j * 64 + i) * 4; w[o] = Math.min(255, r); w[o + 1] = Math.min(255, g); w[o + 2] = Math.min(255, b); w[o + 3] = 255; };
    for (let i = 0; i < 64; i++) {
      const half = i < 32 ? Math.floor((i + 1) / 2) : Math.floor((64 - i) / 2), top = TH - half, bot = TH + half;
      for (let j = top; j < bot; j++) {
        const a = (i - 32 + .5) / TW, b = (j + .5) / TH, gx = x + (a + b) / 2, gy = y + (b - a) / 2, n = Tp.size, t = ((Math.floor(gy * 32) & n - 1) * n + (Math.floor(gx * 32) & n - 1)) * 4, q = BAY[((y + x) * TH + j & 3) * 4 + ((x - y) * TW + i & 3)], l = Math.max(0, Math.min(3, Math.floor((mix(deep, gx, gy, 9) - .8) / 2.1 * 3.2 + q))), m = [1, .66, .36, 0][l];
        put(i, j, Tp.data[t] * m + INK[0] * (1 - m) * .8, Tp.data[t + 1] * m + INK[1] * (1 - m) * .8, Tp.data[t + 2] * m + INK[2] * (1 - m) * .8);
      }
      const left = i < 32, open = left ? So : E, back = left ? We : No;
      if (half && back) { put(i, top, ...INK); put(i, Math.min(top + 1, bot - 1), 122, 108, 104); }
      if (open) {
        const n = Wl.size, u = (left ? x * 32 + i : -y * 32 + i - 32) & n - 1;
        for (let j = 0; j < WALL; j++) { const t = ((j + 6 & n - 1) * n + u) * 4, m = (left ? 1.08 : .68) * (j > WALL - 9 ? .62 : j > WALL - 18 ? .8 : 1); put(i, bot + j, Wl.data[t] * m, Wl.data[t + 1] * m, Wl.data[t + 2] * m); }
        put(i, bot - 1, left ? 158 : 118, left ? 142 : 104, left ? 132 : 98); put(i, bot, 60, 46, 44); put(i, bot + WALL - 1, ...INK);
      }
    }
    const edge = (i, a, b) => { for (let j = a; j < b; j++) put(i, j, ...INK); };
    if (So && We) edge(0, TH, TH + WALL); if (E && No) edge(63, TH, TH + WALL); if (So && E) for (let j = TALL; j < TALL + WALL - 1; j++) put(31, j, 122, 106, 98);
    wx.putImageData(D, 0, 0); return k;
  }
  return show(base, SQ, square, block, (c, k, x, y) => c.drawImage(k, x - 32, y - WALL));
}
// Paints each square of ground and each block once, when it is first needed.
function show({ run, F, deep }, SQ, square, block, stamp) {
  const squares = new Map(), blocks = new Map(), waiting = [];
  const paint = (qx, qy) => { const id = qx + ',' + qy; if (!squares.has(id)) squares.set(id, square(qx, qy)); return squares.get(id); };
  for (let qy = 0; qy * SQ < SIZE * TALL; qy++) for (let qx = -Math.ceil(SIZE * TW / SQ); qx * SQ < SIZE * TW; qx++) waiting.push([qx, qy]);
  return {
    // x0 to y1: the part of the zone on screen, in art pixels.
    ground(c, x0, y0, x1, y1) {
      for (let qy = Math.floor(y0 / SQ); qy <= Math.floor(y1 / SQ); qy++) for (let qx = Math.floor(x0 / SQ); qx <= Math.floor(x1 / SQ); qx++) { const k = paint(qx, qy); if (k) c.drawImage(k, qx * SQ, qy * SQ, SQ, SQ); }
      while (waiting.length) { const [a, b] = waiting.shift(); if (!squares.has(a + ',' + b)) { paint(a, b); break; } } // one more each frame, ahead of need
    },
    wall(c, x, y, sx, sy) { const id = y * SIZE + x; if (deep[id] >= 4) return; let k = blocks.get(id); if (!k) blocks.set(id, k = block(x, y)); stamp(c, k, sx, sy); },
    solid: (x, y) => deep[y * SIZE + x] < 4,
    lone: (x, y) => !run.grid[y * SIZE + x] && !!F(x, y),
  };
}
