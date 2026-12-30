// Loads the art and draws one figure from it. art/sprites.json says what each pixel sheet holds. The inked set in ink/ lies on top,
// piece by piece: whatever it lacks still comes from the pixel set. Sizes and anchors are in art units; `s` is how many picture pixels one unit has.
import { HELD_PICS } from './held-art.js';
import { LOOK } from './numbers.js';
import { SHEETS, LITE } from './ranged-sheets.js'; import { made } from './ranged-art.js'; // pictures for the next update, none while it is off
const asked = new URLSearchParams(location.search).get('art'), kept = () => { try { return localStorage.getItem('dread.art'); } catch { return null; } };
if (asked) try { localStorage.setItem('dread.art', asked); } catch { /* fine without */ }
export const ink = (asked || kept() || LOOK) === 'ink';
// The lettering of names and numbers in the fight: weight and family.
export const FONT = ink ? ['600', 'Grenze, sans-serif'] : ['400', '"Jersey 15", sans-serif'];
// Another look starts with the next loading of the page.
export const setLook = v => { try { localStorage.setItem('dread.art', v); } catch { /* fine without */ } };
const SIDES = ['ground', 'road', 'wall', 'top'];
import { ACT2 } from './act2.js'; import { ACT3 } from './act3.js';
let list = null; const img = {}, tex = {}, tinted = new Map();
const load = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
// A picture that shares its file with others: cut says where it lies, [file, x, y, w, h].
const cut = {}, whole = new Map(), grab = async f => { const q = cut[f]; if (!q) return load(f); if (!whole.has(q[0])) whole.set(q[0], load(q[0])); const i = await whole.get(q[0]); if (!i) return null; const k = document.createElement('canvas'); k.width = q[3]; k.height = q[4]; k.getContext('2d').drawImage(i, q[1], q[2], q[3], q[4], 0, 0, q[3], q[4]); return k; };
const pixels = (i, s = 1) => { const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const q = k.getContext('2d', { willReadFrequently: true }); q.drawImage(i, 0, 0); return { data: q.getImageData(0, 0, i.width, i.height).data, size: i.width, s }; };
// The private page keeps some pictures inside the list itself, as data: addresses.
const index = (dir, o) => { for (const l of [o.sheets, o.props]) for (const e of Object.values(l)) if (!e.file.startsWith('data:')) e.file = dir + e.file; for (const z of Object.values(o.zones)) for (const k of SIDES) z[k] = dir + z[k]; return o; };
// A small screen gets the lighter figures: it can't show more detail, and they need less than half the memory.
const small = () => Math.min(innerWidth, innerHeight) < 620 || navigator.deviceMemory <= 4;
// `soon` names the sheets the first picture needs. The page starts once they, the props and the ground are there. The other figures follow quietly,
// and until one of them has arrived the game draws its simple shape.
export async function loadArt(say = () => {}, soon = null) {
  const [base, all0] = await Promise.all([fetch('art/sprites.json').then(r => r.json()), fetch('ink/sprites.json').then(r => r.ok ? r.json() : null).catch(() => null)]), top = ink ? all0 : null; list = index('art/', base);
  list.pics = ink ? top?.pics || {} : Object.fromEntries(Object.entries(all0?.pics || {}).filter(([k]) => /-(gem|rune|socket|thrust|great)/.test(k))); // these exist only inked
  if (top) { Object.assign(top.sheets, SHEETS); top.lite = { ...top.lite, ...LITE }; if (small()) for (const n in top.lite) Object.assign(top.sheets[n], top.lite[n]); index('ink/', top); Object.assign(list.sheets, top.sheets); for (const n in top.props) list.props[n] = { ...list.props[n], ...top.props[n] }; for (const n in top.zones) Object.assign(list.zones[n], top.zones[n]); }
  if (ACT2.on) { const [more, places] = await Promise.all(['low/sprites.json', 'low/zones.json'].map(f => fetch(f).then(r => r.json()))); if (small()) for (const n in more.lite) Object.assign(more.sheets[n], more.lite[n]); index('low/', more); Object.assign(list.sheets, more.sheets); Object.assign(list.props, more.props); for (const n in more.zones) list.zones[n] = { ...list.zones[n], ...more.zones[n], props: { ...places.zones[n], base: places.base } }; for (const p of ['straight', 'end']) for (const how of ['dull', 'glow']) list.props[`channel-${p}-${how}`] = { w: 64, h: 64, file: `low/floor/channel-${p}-${how}.webp` }; }
  if (ACT3.on) { const [more, places] = await Promise.all(['hush/sprites.json', 'hush/zones.json'].map(f => fetch(f).then(r => r.json()))); if (small()) for (const n in more.lite) Object.assign(more.sheets[n], more.lite[n]); index('hush/', more); for (const f in more.cut) cut['hush/' + f] = ['hush/' + more.cut[f][0], ...more.cut[f].slice(1)]; for (const s of Object.values(more.sheets)) s.src = 'hush/' + s.src; Object.assign(list.sheets, more.sheets); Object.assign(list.props, more.props); for (const n in more.zones) list.zones[n] = { ...more.zones[n], props: { ...places.zones[n], base: places.base } }; }
  const now = n => !top || !soon || soon.some(s => [s, s + '-back'].includes(n.replace(/-turned$/, ''))), later = Object.keys(list.sheets).filter(n => !now(n)).map(n => list.sheets[n].file);
  let n = 0; const names = [...new Set([...Object.keys(list.sheets).filter(now).map(n => list.sheets[n].file), ...Object.values(list.props).map(e => e.file)])], all = names.length + Object.values(list.zones).length * 4;
  await Promise.all([...names.map(async f => { img[f] = await grab(f); say(++n / all); }), ...Object.entries(list.zones).map(async ([z, t]) => { const got = await Promise.all(SIDES.map(k => grab(t[k]))); say((n += 4) / all); if (got.every(Boolean)) tex[z] = Object.fromEntries(SIDES.map((k, i) => [k, pixels(got[i], t.s)])); })]);
  (async () => { for (const f of later) img[f] ||= await grab(f); whole.clear(); })();
}
// Where the picture of an icon is, such as 'icon-axe', 'skill-arc' or 'small-ring'.
// The new swords have no pixel art of their own, so there they borrow the old one.
export const picUrl = n => HELD_PICS[n] || (list?.pics?.[n] ? (list.pics[n].startsWith('data:') ? '' : 'ink/') + list.pics[n] : made(n) || (/-bow-\d$/.test(n) ? picUrl(n.slice(0, -2)) : `art/${n.replace(/(thrust|great)(-\d)?$/, 'sword')}.png`));
export const texture = z => tex[z] || Object.values(tex)[0];
export const props = z => list?.zones[z]?.props || {};
export const sheet = n => { const s = list?.sheets[n]; return s && img[s.file] ? s : null; };
export const prop = n => { const p = list?.props[n], i = p && img[p.file], s = p?.s || 1; return i ? { ...p, img: i, width: i.width / s, height: i.height / s } : null; };
// A recoloured copy of a sheet, made once.
function dyed(file, col, how) {
  const id = file + col + how; if (tinted.has(id)) return tinted.get(id);
  const i = img[file], k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const q = k.getContext('2d'); q.drawImage(i, 0, 0); q.globalCompositeOperation = how; q.fillStyle = col; q.fillRect(0, 0, k.width, k.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(i, 0, 0); tinted.set(id, k); return k;
}
// Pixel art keeps its hard squares and whole positions, also next to inked pieces.
const place = (c, x, y, s) => { c.imageSmoothingEnabled = !!s; if (s) c.imageSmoothingQuality = 'medium'; if (s) c.translate(x, y); else c.translate(Math.round(x), Math.round(y)); };
// A figure that turns left is its own mirror image. One that must keep something in the same hand names a second sheet, `turned`, to mirror instead.
// o: { name, state, frame, flip, tint: [colour, blend], flash, scale, alpha }
export function figure(c, x, y, o) {
  const plain = sheet(o.name), s = (o.flip && plain.turned && sheet(plain.turned)) || plain, st = s.states[o.state] || Object.values(s.states)[0], n = st.loop ? o.frame % st.frames : Math.min(st.frames - 1, o.frame), i = st.seq ? st.seq[n] : st.first + n, w = s.cell[0] ?? s.cell, h = s.cell[1] ?? s.cell, d = s.s || 1, at = [i % s.cols * w * d, Math.floor(i / s.cols) * h * d, w * d, h * d, -s.anchor[0], -s.anchor[1], w, h];
  c.save(); place(c, x, y, s.s); if (o.turn) { c.translate(0, -24); c.rotate(o.turn); c.translate(0, 24); } const k = o.scale || 1; c.scale(o.flip ? -k : k, k); if (o.alpha != null) c.globalAlpha *= o.alpha;
  c.drawImage(o.tint ? dyed(s.file, ...o.tint) : img[s.file], ...at);
  if (o.flash) { c.globalAlpha *= .5; c.drawImage(dyed(s.file, '#fff3e0', 'source-over'), ...at); }
  c.restore();
}
export function picture(c, name, x, y, tint, how = 'overlay', flip = false) {
  const p = prop(name); if (!p) return false; const [ax, ay] = p.anchor || [p.s ? p.width / 2 : p.width >> 1, p.height - 7], i = tint ? dyed(p.file, tint, how) : p.img;
  c.save(); place(c, x, y, p.s); if (flip) c.scale(-1, 1); c.drawImage(i, -ax, -ay, p.width, p.height); c.restore(); return true;
}
