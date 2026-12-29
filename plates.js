// Names over champions and unique monsters, with one small icon for each modifier. Their followers carry only small marks.
//   startPlates()                    once at the start of each frame
//   drawPlate(ctx, m, x, y, wide)    x, y is the spot just above the head, wide is the width of the view in the same units
//   rankOf(m)                        'boss', 'unique', 'leader', 'champion', 'minion' or null
// Kinds differ in frame and symbol, not only in color.
import { ICONS } from './icons.js';
import { INK } from './icons-ink.js';
import { FONT, ink } from './sprites.js';
export const RANKS = { boss: ['Boss', '#ff8f5a'], unique: ['Unique', '#f2c14e'], nemesis: ['Nemesis', '#ff5a72'], odd: ['Surprise', '#ff9be6'], leader: ['Pack leader', '#e08a4f'], champion: ['Champion', '#8fc1ff'], minion: ['Follower', '#cdbfae'] };
export const MOD_ICON = Object.fromEntries(['swift', 'burning', 'stone', 'leech', 'bell', 'frost', 'ward', 'grudge'].map(k => [k, 'mod-' + k])); // modifier id: name in icons.js. One without an entry shows its first letter
export const modsOf = m => m.mods || (m.mod ? [m.mod] : []);
export const rankOf = m => m.nem ? 'nemesis' : m.rank || (m.minion ? 'minion' : null);
export const STATE = { fire: ['mod-burning', '#ff9a4d'], blight: ['st-blight', '#a5dd5a'], cold: ['mod-frost', '#8fd6ff'], bleed: ['st-bleed', '#ff5560'], cripple: [ink ? 'cripple' : 'feet', '#d9b36a'] }; // icon and color
let taken = [];
export const startPlates = () => { taken = []; };
const DARK = '#150f18', paths = new Map(), path = k => { if (!paths.has(k)) paths.set(k, (ICONS[k] || ICONS.always).map(p => new Path2D(p))); return paths.get(k); };
function badge(c, id, x, y, s, col, k = MOD_ICON[id]) {
  c.fillStyle = DARK; c.fillRect(x - 1, y - 1, s + 2, s + 2);
  if (k && ink) { if (!paths.has(k)) paths.set(k, new Path2D(INK[k] || INK.always)); c.save(); c.translate(x, y); c.scale(s / 512, s / 512); c.fillStyle = col; c.fill(paths.get(k)); c.restore(); }
  else if (k) { const [m, d, l] = path(k); c.save(); c.translate(x, y); c.scale(s / 24, s / 24); c.fillStyle = col; c.fill(m); c.fill(l); c.fillStyle = '#0005'; c.fill(d); c.restore(); }
  else { c.font = `${FONT[0]} ${s}px ${FONT[1]}`; c.textAlign = 'center'; c.fillStyle = col; c.fillText(id[0].toUpperCase(), x + s / 2, y + s * .82); }
}
// Three bars for a champion, a banner for a pack leader, a star of four points for a unique, a crown for a boss.
function symbol(c, rank, x, y, col) {
  c.fillStyle = col; c.beginPath();
  if (rank === 'champion') { for (const d of [-4, 0, 4]) { c.moveTo(x - 5, y + d + 1); c.lineTo(x, y + d - 3); c.lineTo(x + 5, y + d + 1); c.lineTo(x + 5, y + d + 3); c.lineTo(x, y + d - 1); c.lineTo(x - 5, y + d + 3); } }
  else if (rank === 'leader') { c.rect(x - 5, y - 7, 2, 14); c.moveTo(x - 3, y - 6); c.lineTo(x + 7, y - 3); c.lineTo(x - 3, y + 1); }
  else if (rank === 'nemesis') { c.moveTo(x - 7, y - 7); c.lineTo(x, y - 2); c.lineTo(x + 7, y - 7); c.lineTo(x + 2, y); c.lineTo(x + 7, y + 7); c.lineTo(x, y + 2); c.lineTo(x - 7, y + 7); c.lineTo(x - 2, y); }
  else if (rank === 'unique') { c.moveTo(x, y - 7); c.lineTo(x + 2, y - 2); c.lineTo(x + 7, y); c.lineTo(x + 2, y + 2); c.lineTo(x, y + 7); c.lineTo(x - 2, y + 2); c.lineTo(x - 7, y); c.lineTo(x - 2, y - 2); }
  else { c.moveTo(x - 7, y + 5); c.lineTo(x - 7, y - 5); c.lineTo(x - 3, y); c.lineTo(x, y - 6); c.lineTo(x + 3, y); c.lineTo(x + 7, y - 5); c.lineTo(x + 7, y + 5); }
  c.fill();
}
export function drawPlate(c, m, x, y, wide = 900) {
  const rank = rankOf(m); if (!rank) return; const mods = modsOf(m), name = m.title || m.name || '', col = RANKS[rank][1]; c.save(); c.textBaseline = 'alphabetic'; x = Math.round(x); y = Math.round(y);
  if (rank === 'minion') { c.globalAlpha *= .8; const s = 8, w = mods.length * (s + 3) - 3; mods.forEach((id, i) => badge(c, id, x - w / 2 + i * (s + 3), y - s, s, col)); c.restore(); return; }
  if (!name) { c.restore(); return; } let size = wide < 420 ? 15 : 18; const most = wide * .56; c.font = `${FONT[0]} ${size}px ${FONT[1]}`;
  while (size > 12 && c.measureText(name).width > most) c.font = `${FONT[0]} ${--size}px ${FONT[1]}`;
  // Three modifiers or more, or a name too long even in small print: the plain name with the modifiers on a small line above it. A narrow view has only their icons, larger.
  let over = '', head = name; const tail = ' ' + m.name;
  if (mods.length && m.name && name.endsWith(tail) && (mods.length > 2 || c.measureText(name).width > most)) {
    head = m.name; over = name.slice(0, -tail.length); size = wide < 420 ? 14 : 17; c.font = `${FONT[0]} 12px ${FONT[1]}`; if (wide < 420 || c.measureText(over).width > most) over = '';
  }
  const small = 12, ow = over ? Math.ceil(c.measureText(over).width) + 14 : 0, up = over ? small + 3 : 0; c.font = `${FONT[0]} ${size}px ${FONT[1]}`;
  const s = (wide < 420 ? 10 : 12) + (head !== name && !over ? 3 : 0), tw = Math.ceil(c.measureText(head).width), w = Math.max(tw + 32, ow, mods.length * (s + 5) + 8), h = up + size + 6 + (mods.length ? s + 4 : 0), l = x - w / 2 | 0; let t = y - h;
  // Plates that would cover each other move up, the one placed first stays.
  for (let i = 0; i < 6; i++) { const hit = taken.find(b => l < b.r + 3 && l + w > b.l - 3 && t < b.b + 3 && t + h > b.t - 3); if (!hit) break; t = hit.t - h - 4; }
  taken.push({ l, r: l + w, t, b: t + h });
  c.fillStyle = DARK + 'd9'; c.fillRect(l, t, w, h); c.strokeStyle = col; c.lineWidth = 1; c.strokeRect(l + .5, t + .5, w - 1, h - 1);
  if (['unique', 'boss', 'nemesis'].includes(rank)) { c.strokeRect(l + 3.5, t + 3.5, w - 7, h - 7); c.fillStyle = col; for (const [a, b] of [[l - 2, t - 2], [l + w - 3, t - 2], [l - 2, t + h - 3], [l + w - 3, t + h - 3]]) c.fillRect(a, b, 5, 5); }
  if (over) { c.fillStyle = col; c.textAlign = 'center'; c.font = `${FONT[0]} ${small}px ${FONT[1]}`; c.fillText(over, l + w / 2, t + small + 1); t += up; }
  const nl = head === name ? l : l + Math.max(0, (w - tw - 32) / 2 | 0); symbol(c, rank, nl + 14, t + 4 + size / 2, col); c.fillStyle = '#f3ead6'; c.textAlign = 'left'; c.font = `${FONT[0]} ${size}px ${FONT[1]}`; c.fillText(head, nl + 24, t + size);
  const mw = mods.length * (s + 5) - 5; mods.forEach((id, i) => badge(c, id, x - mw / 2 + i * (s + 5), t + size + 4, s, col)); c.restore();
}
