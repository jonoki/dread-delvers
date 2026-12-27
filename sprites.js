// Loads the pixel art and draws one figure from it. art/sprites.json says what each sheet holds.
let list = null; const img = {}, tex = {}, tinted = new Map();
const load = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
const pixels = i => { const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const q = k.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0); return { data: q.getImageData(0, 0, i.width, i.height).data, size: i.width }; };
export async function loadArt(say = () => {}) {
  list = await fetch('art/sprites.json').then(r => r.json()); let n = 0; const names = [...new Set([...Object.values(list.sheets).map(s => s.file), ...Object.values(list.props).map(p => p.file)])], all = names.length + Object.values(list.zones).length * 4;
  await Promise.all([...names.map(async f => { img[f] = await load('art/' + f); say(++n / all); }), ...Object.entries(list.zones).map(async ([z, t]) => { const got = await Promise.all(['ground', 'road', 'wall', 'top'].map(k => load('art/' + t[k]))); say((n += 4) / all); if (got.every(Boolean)) tex[z] = Object.fromEntries(['ground', 'road', 'wall', 'top'].map((k, i) => [k, pixels(got[i])])); })]);
}
export const texture = z => tex[z] || Object.values(tex)[0];
export const props = z => list?.zones[z]?.props || {};
export const sheet = n => { const s = list?.sheets[n]; return s && img[s.file] ? s : null; };
export const prop = n => { const p = list?.props[n]; return p && img[p.file] ? { ...p, img: img[p.file] } : null; };
// A recoloured copy of a sheet, made once.
function dyed(file, col, how) {
  const id = file + col + how; if (tinted.has(id)) return tinted.get(id);
  const i = img[file], k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const q = k.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = how; q.fillStyle = col; q.fillRect(0, 0, k.width, k.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(i, 0, 0); tinted.set(id, k); return k;
}
// o: { name, state, frame, flip, tint: [colour, blend], flash, scale, alpha }
export function figure(c, x, y, o) {
  const s = sheet(o.name), st = s.states[o.state] || Object.values(s.states)[0], i = st.first + (st.loop ? o.frame % st.frames : Math.min(st.frames - 1, o.frame)), w = s.cell[0] ?? s.cell, h = s.cell[1] ?? s.cell, at = [i % s.cols * w, Math.floor(i / s.cols) * h, w, h, -s.anchor[0], -s.anchor[1], w, h];
  c.save(); c.translate(Math.round(x), Math.round(y)); if (o.turn) { c.translate(0, -24); c.rotate(o.turn); c.translate(0, 24); } const k = o.scale || 1; c.scale(o.flip ? -k : k, k); if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(o.tint ? dyed(s.file, ...o.tint) : img[s.file], ...at);
  if (o.flash) { c.globalAlpha *= .5; c.drawImage(dyed(s.file, '#fff3e0', 'source-over'), ...at); }
  c.restore();
}
export function picture(c, name, x, y, tint, how = 'overlay', flip = false) {
  const p = prop(name); if (!p) return false; const [ax, ay] = p.anchor || [p.img.width >> 1, p.img.height - 7], i = tint ? dyed(p.file, tint, how) : p.img;
  if (flip) { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(-1, 1); c.drawImage(i, -ax, -ay); c.restore(); } else c.drawImage(i, Math.round(x - ax), Math.round(y - ay)); return true;
}
