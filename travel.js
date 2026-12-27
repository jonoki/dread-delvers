// The full-screen travel effect: ember light closes over the screen in the shape of the split bell, then opens on the new place.
// Call travel(ctx, width, height, p) after everything else is drawn, with p going from 0 to 1 over about 1.2 seconds.
// Width and height are in art pixels. The screen is fully covered from p = .42 to p = .58.
const COLS = ['#ffe9a8', '#ffbe54', '#d98a56', '#a5411f', '#562917', '#1a0f12'];
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
let buf = null, bits = null;
export function travel(c, w, h, p, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, soft = false) {
  if (p <= 0 || p >= 1) return;
  const cover = p < .42 ? p / .42 : p > .58 ? (1 - p) / .42 : 1, into = p < .5;
  if (calm) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = cover; c.fillStyle = '#1a0f12'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); return; }
  // Drawn two art pixels at a time, which keeps it chunky and quick.
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2); if (!buf || buf.width !== W || buf.height !== H) { buf = document.createElement('canvas'); buf.width = W; buf.height = H; bits = buf.getContext('2d').createImageData(W, H); }
  const d = new Uint32Array(bits.data.buffer), ink = COLS.map(s => 255 << 24 | parseInt(s.slice(5), 16) << 16 | parseInt(s.slice(3, 5), 16) << 8 | parseInt(s.slice(1, 3), 16)), ease = cover * cover * (3 - 2 * cover), t = p * 40;
  // Going in, light spreads from a jagged tear in the middle. Coming out, two dark halves swing apart like the bell.
  const reach = ease * (W / 2 + 26);
  for (let y = 0; y < H; y++) {
    const jag = Math.sin(y * .31 + 1.7) * 5 + Math.sin(y * .83) * 3 + Math.sin(y * .11 + t * .2) * 6, tall = into ? 1 - Math.max(0, Math.abs(y / H - .5) * 2 - ease * 2.2) * 3 : 1, half = Math.max(0, reach * Math.min(1, tall) + (reach > 1 ? jag * .6 : 0));
    for (let x = 0; x < W; x++) {
      const m = Math.abs(x - W / 2), in_ = into ? half - m : m - (W / 2 + 14 - reach + jag * .6), k = (y * W + x), dither = BAY[(y & 3) * 4 + (x & 3)] / 16;
      if ((into && half <= 0) || in_ + dither * 3 < 1) { d[k] = 0; continue; }
      const deep = in_ / 13 + dither * .9 - (into ? .2 : 0) + Math.max(0, cover - .8) * 30; d[k] = ink[Math.max(0, Math.min(5, Math.floor(deep)))];
    }
  }
  const q = buf.getContext('2d'); q.putImageData(bits, 0, 0);
  // Embers fly out from the tear on the way in and drift up on the way out.
  for (let i = 0; i < 90; i++) { const a = hash(i) * 6.283, v = .3 + hash(i + 200) * .9, u = into ? p / .5 : (p - .5) / .5, x = into ? W / 2 + Math.cos(a) * v * u * W * .7 : hash(i + 400) * W + Math.sin(t * .3 + i) * 3, y = into ? H / 2 + Math.sin(a) * v * u * H * .7 : H * (1.1 - u * v) - hash(i + 600) * H * .4, s = hash(i + 800) < .3 ? 2 : 1; q.fillStyle = COLS[i % 3]; q.fillRect(Math.round(x), Math.round(y), s, s); }
  c.save(); c.imageSmoothingEnabled = soft; c.globalAlpha = 1; c.drawImage(buf, 0, 0, W * 2, H * 2); c.restore();
}
