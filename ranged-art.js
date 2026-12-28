// Placeholder pictures for the next update, drawn from simple shapes: one plain icon and one coloured picture for each new skill,
// and the portrait of the class. A painted picture of the same name in ink/ takes over by itself (see picUrl in sprites.js).
import { INK } from './icons-ink.js';
import { ICONS } from './icons.js';
import { RANGED } from './ranged-data.js';

// ---------- shapes in a 512 box ----------
const r = Math.round, poly = l => 'M' + l.map(p => p.map(r).join(' ')).join('L') + 'z';
// A shape given around 0,0 is turned by `a`, made `s` times larger and put at x, y.
const put = (l, x, y, s = 1, a = 0) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; return poly(l.map(([p, q]) => [x + p * c - q * n, y + p * n + q * c])); };
const seg = (x1, y1, x2, y2, w) => { const d = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1); return put([[0, -w / 2], [d, -w / 2], [d, w / 2], [0, w / 2]], x1, y1, 1, a); };
const round = (n, a0, a1, rx, ry = rx) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * rx, Math.sin(a) * ry]; });
const disc = (x, y, rx, ry = rx, a = 0) => put(round(24, 0, 6.283, rx, ry), x, y, 1, a);
const band = (x, y, rx, w, a0 = 0, a1 = 6.283, ry = rx) => put([...round(26, a0, a1, rx, ry), ...round(26, a1, a0, rx - w, ry - w)], x, y);
const HEAD = [[0, 0], [-62, -34], [-44, 0], [-62, 34]], FEATHER = [[0, 0], [-26, -26], [-72, -26], [-46, 0], [-72, 26], [-26, 26]];
const shaft = (x1, y1, x2, y2, w = 16) => { const a = Math.atan2(y2 - y1, x2 - x1); return [seg(x1, y1, x2 - Math.cos(a) * 40, y2 - Math.sin(a) * 40, w), put(HEAD, x2, y2, 1, a), put(FEATHER, x1 + Math.cos(a) * 34, y1 + Math.sin(a) * 34, 1, a)]; };
const arrow = (...p) => { const [s, h, f] = shaft(...p); return [[s, WOOD], [f, BONE], [h, STEEL]]; };
export const CROW = [[-1, -.34], [-.6, -.44], [-.22, -.2], [-.1, -.3], [0, -.6], [.1, -.3], [.22, -.2], [.6, -.44], [1, -.34], [.92, -.16], [.8, -.18], [.74, 0], [.62, -.04], [.52, .1], [.2, .08], [.12, .3], [.22, .62], [0, .54], [-.22, .62], [-.12, .3], [-.2, .08], [-.52, .1], [-.62, -.04], [-.74, 0], [-.8, -.18], [-.92, -.16]];
const PERCH = [[-150, -78], [-196, -52], [-146, -48], [-130, 0], [-78, 62], [-10, 92], [-26, 150], [6, 150], [22, 96], [60, 92], [150, 150], [176, 118], [112, 36], [40, -52], [-34, -96], [-70, -132], [-116, -128]];
const crow = (x, y, s, a = 0) => put(CROW, x, y, s, a), SHADE = '#3a3f58', WOOD = '#8a5a34', BONE = '#e6dcc3', STEEL = '#c3ccd4', RED = '#b8362f', PITCH = '#ff9a3d', STRAW = '#d3a94f', LEAF = '#7d9a4c';
const flame = (x, y, s) => put([[0, -100], [34, -44], [58, -62], [66, 10], [34, 62], [-34, 62], [-66, 10], [-50, -34], [-24, -22]], x, y, s);

// ---------- what each picture is made of: [shape, colour], from back to front ----------
const PICTURES = {
  bead: () => [[band(256, 256, 176, 26), RED], [band(256, 256, 92, 22), RED], ...arrow(60, 452, 330, 182, 22)],
  fan: () => [-.62, -.31, 0, .31, .62].flatMap(a => arrow(150 + a * 40, 440, 256 + Math.sin(a) * 390, 440 - Math.cos(a) * 390, 14)),
  pin: () => [[put([[-120, -70], [-20, -90], [30, -10], [150, 34], [160, 84], [-120, 84]], 250, 356), '#7a4f35'], [seg(110, 452, 440, 452, 22), BONE], ...arrow(390, 40, 242, 420, 22)],
  barbs: () => [[seg(80, 432, 330, 182, 26), WOOD], [put([[0, 0], [-150, -92], [-96, -28], [-160, -10], [-108, 0], [-160, 10], [-96, 28], [-150, 92]], 440, 72, 1.1, -.785), STEEL], [disc(150, 170, 26, 40, .5), RED], [disc(222, 110, 18, 28, .5), RED]],
  skewer: () => [[disc(150, 300, 62, 88, .3), '#8f6d60'], [disc(270, 250, 62, 88, .3), '#a07d6b'], [disc(384, 200, 56, 80, .3), '#8f6d60'], ...arrow(24, 386, 492, 128, 24)],
  rain: () => [[disc(256, 440, 200, 40), '#4a4560'], ...[[110, 40, 330], [200, 10, 400], [290, 60, 430], [380, 20, 350], [450, 90, 400]].flatMap(([x, y, to]) => arrow(x + 40, y, x - 20, to, 16))],
  wire: () => [[seg(90, 180, 90, 440, 30), WOOD], [seg(422, 180, 422, 440, 30), WOOD], [band(256, 290, 120, 14, 0, 6.283, 92), STEEL], [seg(90, 236, 146, 270, 12), STEEL], [seg(422, 236, 366, 270, 12), STEEL], [put([[-30, 0], [0, -30], [30, 0], [0, 30]], 256, 386), PITCH]],
  pitch: () => [[flame(256, 140, 1.5), PITCH], [flame(256, 170, .8), '#ffe08a'], [put([[-120, -60], [120, -60], [150, 40], [100, 150], [-100, 150], [-150, 40]], 256, 300), '#4b3d42'], [seg(120, 240, 392, 240, 34), '#73606a']],
  lime: () => [[seg(60, 210, 460, 130, 34), WOOD], [seg(300, 160, 400, 60, 22), WOOD], [put([[-30, -110], [30, -110], [46, 30], [0, 84], [-46, 30]], 170, 300), '#cfdc8f'], [put([[-22, -90], [22, -90], [32, 20], [0, 62], [-32, 20]], 280, 272), '#cfdc8f'], [put([[-18, -70], [18, -70], [26, 16], [0, 50], [-26, 16]], 374, 232), '#cfdc8f']],
  straw: () => [[seg(256, 180, 256, 490, 26), WOOD], [seg(70, 230, 442, 230, 24), WOOD], [put([[-80, -60], [80, -60], [110, 120], [40, 100], [0, 130], [-40, 100], [-110, 120]], 256, 270), STRAW], [disc(256, 140, 62, 68), STRAW], [put([[-110, 0], [-58, -12], [-40, -86], [44, -86], [58, -12], [110, 0]], 256, 104), '#5d4a3b'], [seg(216, 300, 296, 300, 16), RED], [seg(60, 200, 60, 260, 40), STRAW], [seg(452, 200, 452, 260, 40), STRAW]],
  deadfall: () => [[seg(300, 20, 300, 150, 12), BONE], [seg(70, 250, 450, 150, 118), WOOD], [disc(452, 150, 30, 60, -.26), '#c99b62'], [disc(452, 150, 14, 30, -.26), WOOD], [put([[-70, 0], [-30, -60], [-14, -10], [10, -80], [26, -10], [64, -50], [70, 0]], 256, 450, 1.7), BONE]],
  eye: () => [[put([[-210, 0], [-110, -96], [0, -124], [110, -96], [210, 0], [110, 90], [0, 116], [-110, 90]], 256, 262), '#d9b03c'], [disc(256, 256, 84), '#201a26'], [disc(228, 226, 22), BONE], [put([[-230, -10], [-110, -150], [40, -180], [230, -70], [90, -110], [-60, -96]], 256, 256), SHADE]],
  swarm: () => [[crow(170, 170, 150, -.3), SHADE], [crow(356, 226, 132, .3), '#4b5273'], [crow(210, 366, 140, -.1), SHADE], [disc(380, 400, 30, 42, .4), LEAF]],
  feast: () => [[put([[-190, 20], [-150, -34], [-60, -26], [60, -26], [150, -34], [190, 20], [150, 64], [60, 34], [-60, 34], [-150, 64]], 256, 420), BONE], [put(PERCH, 262, 236, 1.25), SHADE], [disc(136, 128, 12), RED]],
  wings: () => [[put([[0, -40], [-60, -150], [-190, -210], [-236, -90], [-190, -100], [-206, 0], [-150, -20], [-150, 80], [-100, 50], [-80, 140], [-20, 80]], 246, 270), SHADE], [put([[0, -40], [60, -150], [190, -210], [236, -90], [190, -100], [206, 0], [150, -20], [150, 80], [100, 50], [80, 140], [20, 80]], 266, 270), SHADE], [disc(256, 170, 40, 46), '#d9a582'], [put([[-54, 150], [-44, -40], [0, -66], [44, -40], [54, 150]], 256, 280), LEAF]],
  murder: () => [[100, 100, .1, 92], [256, 70, 0, 104], [410, 104, -.1, 92], [170, 210, .2, 112], [342, 210, -.2, 112], [256, 336, 0, 150]].map(([x, y, a, s], i) => [crow(x, y, s, a), i % 2 ? SHADE : '#4b5273']),
  stitch: () => [120, 212, 304, 396].flatMap((y, i) => [[put([[0, -9], [300, -13], [390, 0], [300, 13], [0, 9]], 100 - i * 14, y), STEEL], [seg(88 - i * 14, y - 32, 88 - i * 14, y + 32, 18), '#c9a35b'], [seg(26, y, 86 - i * 14, y, 18), WOOD]]),
  topple: () => [[band(236, 330, 220, 70, 3.5, 5.9, 190), RED], [put([[0, -26], [270, -34], [350, 0], [270, 34], [0, 26]], 150, 390, 1, -.75), STEEL], [seg(112, 344, 196, 432, 26), '#c9a35b'], [seg(74, 470, 146, 396, 26), WOOD]],
  // The plain attack with a bow, and the class itself.
  shoot: () => [[band(110, 256, 230, 34, -1.15, 1.15), WOOD], [seg(202, 48, 120, 256, 8), BONE], [seg(120, 256, 202, 464, 8), BONE], ...arrow(120, 256, 478, 256, 18)],
  rook: () => [[put([[-190, 230], [-150, 60], [-70, 0], [70, 0], [150, 60], [190, 230]], 256, 270), '#39445e'], [disc(256, 200, 84, 100), '#d9a582'], [put([[0, -200], [84, -160], [130, -60], [124, 70], [86, 100], [92, 0], [0, -64], [-92, 0], [-86, 100], [-124, 70], [-130, -60], [-84, -160]], 256, 230), SHADE], [seg(190, 232, 322, 232, 22), '#241c26'], [put([[-40, 0], [0, 30], [40, 0], [16, 84], [-16, 84]], 256, 330), RED]],
};
// In one colour these would be a blot, so their plain icon is another drawing: a hole runs the other way round.
const hole = (x, y, rx, ry) => put(round(24, 6.283, 0, rx, ry), x, y);
const PLAIN = {
  eye: () => put([[-220, 0], [-120, -96], [0, -130], [120, -96], [220, 0], [120, 96], [0, 126], [-120, 96]], 256, 262) + hole(256, 262, 104, 92) + disc(256, 262, 58) + put([[-230, -60], [-80, -190], [230, -130], [60, -140]], 256, 240),
  rook: () => put(CROW, 256, 272, 236),
};
const kept = {};
// The address of a drawn picture, or null when there is none of that name.
export function made(name) {
  const k = RANGED && name.startsWith('skill-') && name.slice(6); if (!k || !Object.hasOwn(PICTURES, k)) return null; if (kept[k]) return kept[k];
  const l = PICTURES[k](), all = l.map(([d]) => d).join('');
  return kept[k] = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="-24 -24 560 560"><defs><filter id="r" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="13"/></filter><linearGradient id="s" gradientUnits="userSpaceOnUse" x1="120" y1="0" x2="330" y2="512"><stop stop-color="#fff" stop-opacity=".4"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0a0510" stop-opacity=".55"/></linearGradient></defs><g filter="url(#r)" stroke-linejoin="round"><path d="${all}" fill="#0d090d" stroke="#0d090d" stroke-width="40"/>${l.map(([d, c]) => `<path d="${d}" fill="${c}" stroke="#0d090d" stroke-width="9"/><path d="${d}" fill="url(#s)"/>`).join('')}</g></svg>`);
}
// The plain icons, for both art styles.
if (RANGED) for (const k in PICTURES) if (!ICONS[k]) INK[k] ||= PLAIN[k]?.() || PICTURES[k]().map(([d]) => d).join('');
