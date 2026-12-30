// One icon for each place an item can be worn, used on the gear screen, on the ground and on the mini map.
//   SLOT_ICON[slot]                          the icon's name in icons.js
//   SMALL[slot or weapon kind]               the painted 16 by 16 picture, art/small-<name>.png
//   drawDrop(ctx, what, x, y, size, rar, t)  the icon centred at x, y with the glow of its rarity. t is in seconds, for the pulse.
//                                            what is the item itself, so a weapon shows its kind, or a slot, 'flask', 'spirit' or 'gold'
// Rarity never depends on color alone: common has no mark, magic one dot, rare two, unique a frame with four corners, a rune word the frame and three dots.
import { ICONS } from './icons.js';
import { BASES, offhandKind } from './content.js';
import { picUrl } from './sprites.js';
export const SLOT_ICON = { weapon: 'at-weapon', offhand: 'at-offhand', helm: 'at-helm', body: 'at-body', hands: 'at-hands', belt: 'at-belt', feet: 'at-feet', amulet: 'at-amulet', ring: 'at-ring', ring2: 'at-ring', charm: 'at-charm', charm2: 'at-charm', charm3: 'at-charm', flask: 'at-flask', spirit: 'at-vial', map: 'world' };
export const GLOW = [['#d8d3c5', 0], ['#86b6ff', .45], ['#ffd75e', .75], ['#ff8f5a', 1], ['#ff45c0', 1]]; // the last is a finished rune word
export const SMALL = { weapon: 'sword', offhand: 'shield', lamp: 'lamp', relic: 'relic', helm: 'helm', body: 'coat', hands: 'gloves', belt: 'belt', feet: 'boots', amulet: 'amulet', ring: 'ring', ring2: 'ring', charm: 'charm', charm2: 'charm', charm3: 'charm', axe: 'axe', thrust: 'thrust', great: 'great', staff: 'staff', wand: 'wand', bow: 'bow', flask: 'flask', spirit: 'spiritflask', gold: 'gold' };
const kept = new Map(), pics = {};
const kindOf = w => typeof w === 'string' ? /^(gem|rune)-/.test(w) ? w : w.replace(/\d/, '') : w.slot === 'weapon' ? BASES.weapon[w.b][5] : offhandKind(w);
function pic(k) { const n = SMALL[k] || (/^(gem|rune)-/.test(k) ? k : null); if (!n) return null; if (!pics[n]) { pics[n] = new Image(); pics[n].src = picUrl('small-' + n); } return pics[n].complete && pics[n].naturalWidth ? pics[n] : null; }
// Drawn once for each picture, size and rarity, then copied, so a floor full of loot costs little.
function stamp(kind, size, rar) {
  const p = pic(kind), key = kind + size + rar + !!p; if (kept.has(key)) return kept.get(key);
  const pad = Math.ceil(size * .7), n = document.createElement('canvas'), c = n.getContext('2d'), [col, glow] = GLOW[rar], k = size / 24; n.width = n.height = size + pad * 2;
  if (glow) { const r = n.width / 2, f = c.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, col + 'ee'); f.addColorStop(.45, col + '80'); f.addColorStop(1, col + '00'); c.globalAlpha = glow; c.fillStyle = f; c.fillRect(0, 0, n.width, n.width); c.globalAlpha = 1; }
  c.translate(pad, pad);
  if (p) { c.imageSmoothingEnabled = size < 16 || p.naturalWidth > 32; c.drawImage(p, 0, 0, size, size); c.scale(k, k); }
  else { c.scale(k, k); const [m, d, l] = (ICONS[SLOT_ICON[kind]] || ICONS[SLOT_ICON.weapon]).map(p => new Path2D(p)); c.lineJoin = 'round'; c.strokeStyle = '#150f18'; c.lineWidth = Math.max(4, 2.4 / k); c.stroke(m); c.fillStyle = col; c.fill(m); c.fillStyle = '#0006'; c.fill(d); c.fillStyle = '#fff8'; c.fill(l); }
  const dot = (x, y) => { c.fillStyle = '#150f18'; c.fillRect(x - 1, y - 1, 6, 6); c.fillStyle = col; c.fillRect(x, y, 4, 4); };
  if (rar === 1) dot(10, 25); if (rar === 2) { dot(6, 25); dot(14, 25); }
  if (rar === 4) { dot(3, 25); dot(10, 25); dot(17, 25); }
  if (rar >= 3) { c.fillStyle = col; for (const [x, y, a, b] of [[-5, -5, 1, 1], [29, -5, -1, 1], [-5, 29, 1, -1], [29, 29, -1, -1]]) { c.fillRect(Math.min(x, x + a * 8), Math.min(y, y + b * 3), 8, 3); c.fillRect(Math.min(x, x + a * 3), Math.min(y, y + b * 8), 3, 8); } }
  kept.set(key, n); return n;
}
// d: canvas pixels per unit, for a sharp picture on a finer canvas.
export function drawDrop(ctx, what, x, y, size = 20, rar = 0, t = 0, d = 1) {
  if (what?.word) rar = 4;
  const n = stamp(kindOf(what), Math.round(size * d), rar), w = n.width / d, h = n.height / d, a = ctx.globalAlpha; if (rar > 1) ctx.globalAlpha = a * (rar >= 3 ? .82 + .18 * Math.sin(t * 5) : .9 + .1 * Math.sin(t * 3));
  if (d > 1) ctx.drawImage(n, x - w / 2, y - h / 2, w, h); else ctx.drawImage(n, Math.round(x - w / 2), Math.round(y - h / 2)); ctx.globalAlpha = a;
}
