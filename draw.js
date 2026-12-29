// Draws the fight. Reads the game, never changes it.
import { drawMarks } from './status.js';
import { STONES } from './sockets.js';
import { FOUNDER } from './act2-fight.js'; import { stagSheet, stagPose, hanging, lying, snowed, hornBar, lookUp } from './act3-stag-draw.js'; import { UNDER, HANGS, SOLID, inRow, stirred, wakes } from './act3-ways.js';
import { drawWater, drawCoffin, drawWheel } from './sluice.js';
import { SIZE, bagSize, joins, gateOpen, states, pitsOf } from './sim.js';
import { scenery } from './maps.js';
import { makeTerrain } from './terrain.js';
import { figure, FONT, ink, picture, prop, props, sheet, texture } from './sprites.js';
import { minimap } from './minimap.js';
import { motes } from './glint.js';
export { minimap };
import * as Next from './ranged-draw.js';
import * as Turns from './turns-draw.js';
import { travel } from './travel.js';
import { PORTALS, PORTAL, makeDoors } from './portals.js';
import * as Plates from './plates.js';
const { drawPlate, startPlates } = Plates;
import { drawDrop } from './drops.js';
import { threat } from './gear.js';
import { RIFT_TEXT } from './replay.js'; import { chartName } from './charts.js'; import { HOME_TEXT } from './home.js';
import { ZONES, HEROES, MONSTERS, AURAS, LIGHT_TEXT, TOWNSFOLK, PLACES, MODS, SHRINE_TEXT, BASES, WEAPONS, unnamed, TOWN, TPS, RANGED, SKILLS } from './content.js';
const TW = 32, TH = 16, SHRINE_ART = { bell: 'shrine-gold', ember: 'shrine-red', salt: 'shrine-blue', magpie: 'shrine-violet', post: 'shrine-green', candle: 'shrine-teal' };
export const iso = (x, y) => [(x - y) * TW, (x + y) * TH];
const DARK = '#120d12'; // beyond the walls
const EL = { phys: '#f3ead6', fire: '#ff9a4d', cold: '#9fdcf2', storm: '#cdb8ff', blight: '#a9d65c' };
const STONE = Object.fromEntries(STONES.map(s => [s.id, s]));
export const RAR = ['#d8d3c5', '#86b6ff', '#ffd75e', '#ff8f5a'];
const OUT = '#1a1418';
const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export function makeView(canvas) {
  const c = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let view = [0, 0], floorOf = null, W = 0, H = 0, Z = 1, K = 1, aw = 0, ah = 0, cam = [0, 0], fx = [], shake = 0, time = 0;

  let fine = 1, gaps = []; // the sharpness, and the time between the last pictures
  const over = document.getElementById('words'), o2 = over.getContext('2d');
  // With pixel art, one canvas pixel is one pixel of the art, shown at a whole number of screen pixels. Inked art uses every pixel of the screen,
  // so there one art unit is K canvas pixels. aw and ah are the size of the view in art units. Words stay at full sharpness.
  function size() {
    const r = canvas.parentElement.getBoundingClientRect(), dpr = devicePixelRatio || 1, k = Math.max(1, Math.round((r.width < 620 ? 1.1 : r.width < 1500 ? 1.6 : 2) * dpr)); W = r.width; H = r.height; Z = k / dpr;
    K = ink ? Math.max(1, (r.width < 620 ? Math.min(2, k) : k) * fine) : 1; aw = Math.ceil(W * dpr / k); ah = Math.ceil(H * dpr / k); canvas.width = Math.round(aw * K); canvas.height = Math.round(ah * K); canvas.d = dpr * K / k; canvas.style.width = aw * Z + 'px'; canvas.style.height = ah * Z + 'px'; if (ink) canvas.style.imageRendering = 'auto'; const q = Math.min(2, dpr); over.width = W * q; over.height = H * q;
  }
  // A device that can't keep up gets a coarser picture, in two steps, instead of a jerky one. Long gaps are a page that was hidden, so they don't count.
  function ease(dt) { if (!ink || fine <= .5 || dt > .24 || !dt) return; if (gaps.push(dt) < 60) return; const mid = gaps.sort((a, b) => a - b)[30]; gaps = []; if (mid > .04) { fine -= .25; size(); } }
  new ResizeObserver(size).observe(canvas.parentElement); size();

  // ---------- the zone and what stands in it ----------
  let show = null; // which drops the loot filter wants to see
  let land = null, dressing = [];
  function build(run) {
    floorOf = run; if (run.town) { land = makeTerrain({ grid: run.ground, road: run.road }, texture('town')); dressing = run.props.map(p => ({ ...p, solid: 1 })); lone = new Set(); return; }
    const name = ZONES[run.z].theme; land = makeTerrain(run, texture(name)); dressing = [];
    dressing = scenery(run, name, props(name), land.lone); lone = new Set(dressing.filter(d => d.solid).map(d => d.y * SIZE + d.x));
  }
  let lone = new Set();
  // Words go on their own canvas at full sharpness, over the coarse pixels of the fight.
  // Names of finds move up until they cover no other name drawn in this picture.
  let tags = [];
  function tag(s, x, y, size, col) {
    o2.font = `${FONT[0]} ${size}px ${FONT[1]}`; const w = o2.measureText(s).width / 2 + 4, high = size - 1;
    for (let hit; (hit = tags.find(t => Math.abs(t.x - x) < t.w + w && Math.abs(t.y - y) < high));) y = hit.y - high;
    tags.push({ x, y, w }); text(s, x, y, size, col);
  }
  function text(s, x, y, size, col, alpha = 1) { o2.globalAlpha = alpha; o2.font = `${FONT[0]} ${size}px ${FONT[1]}`; o2.textAlign = 'center'; o2.lineJoin = 'round'; o2.strokeStyle = '#150f18'; o2.lineWidth = 4; o2.strokeText(s, x, y); o2.fillStyle = col; o2.fillText(s, x, y); o2.globalAlpha = 1; }
  function level(m, x, y, g) { // the enemy's level, with one or two arrows up or down
    const t = threat(m.lvl, g.hero.lvl), n = Math.abs(t.up); text(m.lvl, x + (n ? 6 : 0), y, 17, t.col); if (!n) return;
    for (let i = 0; i < n; i++) for (const [grow, col] of [[1.5, '#150f18'], [0, t.col]]) { const ax = x - 7, ay = y - 5 - (n > 1 ? (i ? -3.5 : 3.5) : 0), k = t.up > 0 ? 1 : -1; o2.fillStyle = col; o2.beginPath(); o2.moveTo(ax - 5 - grow, ay + (2.5 + grow) * k); o2.lineTo(ax + 5 + grow, ay + (2.5 + grow) * k); o2.lineTo(ax, ay - (2.5 + grow * 1.6) * k); o2.fill(); }
  }
  // Loose bits of light, blood and dust: squares in pixel art, round drops in inked art.
  const bit = (x, y, w, h = w) => { if (!ink) return c.fillRect(x, y, w, h); c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * .5, h * .5, 0, 0, 7); c.fill(); };
  const near0 = v => ink ? v : Math.round(v); // whole pixels only for pixel art
  function shade(x, y, r) {
    if (ink) { c.save(); c.translate(x, y); c.scale(1, .45); const G = c.createRadialGradient(0, 0, r * .3, 0, 0, r * 1.15); G.addColorStop(0, 'rgba(14,9,14,.6)'); G.addColorStop(.7, 'rgba(14,9,14,.42)'); G.addColorStop(1, 'rgba(14,9,14,0)'); c.fillStyle = G; c.beginPath(); c.arc(0, 0, r * 1.15, 0, 7); c.fill(); c.restore(); return; }
    c.fillStyle = 'rgba(22,16,22,.45)'; x = Math.round(x); y = Math.round(y); for (let j = -Math.round(r * .45); j <= r * .45; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (j / (r * .45 + .5)) ** 2)) * r); c.fillRect(x - w, y + j, w * 2, 1); }
  }
  const MATES = ['#ffbe54', '#74d3b8', '#b79cff', '#7fd4ff'];
  const DYE = { silt: ['#6f8a4a', 'color'], bonehusk: ['#e8dfc4', 'color'], marrow: ['#d8cfb4', 'color'], emberwisp: ['#ff7a2a', 'color'], drowned: ['#3f8fb0', 'color'], ember: ['#ff6a2a', 'color'] }, seenAct = new Map(), flash = new Map();
  // Draws one figure from its sheet. The frame that lands the blow falls on the moment the rules count it.
  function posed(name, m, x, y, act, o = {}) {
    const up = m.fx + m.fy < -.05 && sheet(name + '-back'), n = up ? name + '-back' : name, s = sheet(n); if (!s) return 0;
    const left = m.fx - m.fy < 0, flip = (s.face === 'left') !== left, st = ((flip && s.turned && sheet(s.turned)) || s).states, id = m.key || (m.ally ? 'ally' : m.id || 'hero'); const beat = typeof m.id === 'number' ? m.id : 0; let state = st.walk ? 'walk' : Object.keys(st)[0], frame = 0, was = seenAct.get(id);
    // Whoever turns the body into a shot does so once: shots that follow at once start from the last one, and the turn back comes after them.
    const soon = was && time - was.at < .3, more = st.again && act?.state === 'attack' && soon && (was.state === 'again' || was.state === 'attack' && act.t < was.t), rest = was ? time - was.at - .1 : 0;
    if (act && st[act.state]) { state = more ? 'again' : act.state; const a = st[state], land = a.land ?? a.frames >> 1; frame = act.t < act.at ? Math.floor(act.t / act.at * land) : land + Math.floor((act.t - act.at) / Math.max(1, act.len - act.at) * (a.frames - land)); seenAct.set(id, { state, frame, at: time, t: act.t }); }
    else if (st.after && was && !m.moving && ['attack', 'again'].includes(was.state) && rest < st.after.frames / 12) { state = rest < 0 ? was.state : 'after'; frame = rest < 0 ? st[state].frames - 1 : Math.floor(rest * 12); }
    else if (was && time - was.at < .4 && !m.moving && st[was.state] && was.frame + (time - was.at) * 22 < st[was.state].frames) { state = was.state; frame = Math.floor(was.frame + (time - was.at) * 22); }
    else if ((m.moving || act?.state === 'charge') && st.walk) frame = Math.floor(time * (st.walk.fps || 10) * (act?.state === 'charge' ? 2 : o.pace || 1) + beat * 3);
    else if (st.idle) { state = 'idle'; frame = Math.floor(time * (st.idle.fps || 5) + beat); }
    else if (name === 'wisp') frame = Math.floor(time * 8 + beat * 3); else state = 'attack';
    figure(c, x, y, { name: n, state, frame, flip, ...o, flash: time < (flash.get(id) || 0) }); return s.height * (o.scale || 1);
  }

  // ---------- people and beasts ----------
  const line = (col, w, ...p) => { c.lineCap = 'round'; for (const [k, q] of [[OUT, w + 2.6], [col, w]]) { c.strokeStyle = k; c.lineWidth = q; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); } };
  const blob = (col, f) => { c.beginPath(); f(); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.5; c.stroke(); };
  function weapon(kind, col, edge) {
    line('#6b4a34', 2.6, 0, 6, 0, -24);
    if (kind === 'sword') { blob(col, () => { c.moveTo(-2.6, -4); c.lineTo(-3, -30); c.lineTo(0, -36); c.lineTo(3, -30); c.lineTo(2.6, -4); }); line('#c9a35b', 2.4, -6, -3, 6, -3); }
    else if (kind === 'axe') blob(col, () => { c.moveTo(-1, -25); c.quadraticCurveTo(12, -32, 15, -20); c.quadraticCurveTo(13, -10, -1, -14); });
    else if (kind === 'hook') blob(col, () => { c.moveTo(-1, -24); c.quadraticCurveTo(16, -34, 18, -14); c.quadraticCurveTo(12, -24, -1, -18); });
    else if (kind === 'pole') { line('#6b4a34', 2.6, 0, 14, 0, -34); blob(col, () => { c.moveTo(-3, -32); c.lineTo(0, -46); c.lineTo(3, -32); }); }
    else if (kind === 'maul') blob(col, () => { c.rect(-10, -31, 20, 12); });
    else if (kind === 'bow') { c.strokeStyle = '#a98254'; c.lineWidth = 2.6; c.beginPath(); c.arc(-4, -8, 15, -1.2, 1.2); c.stroke(); c.strokeStyle = '#ddd'; c.lineWidth = .7; c.beginPath(); c.moveTo(1.4, -22); c.lineTo(1.4, 6); c.stroke(); }
    else if (kind === 'rod') { line('#7d5a3c', 2.8, 0, 14, 0, -30); line('#d9b36a', 2.2, -5, -30, 0, -36, 5, -30); c.fillStyle = edge || '#a8e4ff'; c.beginPath(); c.arc(0, -31, 3.4, 0, 7); c.fill(); }
    else if (kind === 'wand') { line('#c08a4a', 2.4, 0, 4, 0, -16); c.fillStyle = edge || '#a8e4ff'; c.beginPath(); c.arc(0, -19, 3.2, 0, 7); c.fill(); }
    else if (kind === 'staff') { c.fillStyle = edge; c.beginPath(); c.arc(0, -27, 5, 0, 7); c.fill(); }
    if (edge && !['staff', 'rod', 'wand'].includes(kind)) { c.strokeStyle = edge; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-3, -34); c.lineTo(5, -30); c.stroke(); }
  }
  // o: size, walk 0..1 or null, hit 0..1 swing, colours, weapon.
  function person(o) {
    const w = o.walk == null ? 0 : Math.sin(o.walk * 6.283), bob = o.walk == null ? Math.sin(time * 2 + (o.seed || 0)) * .6 : Math.abs(w) * -2, hunch = o.hunch || 0;
    c.save(); c.scale(o.s, o.s);
    line(o.legs, 5, -4, -14, -4 + w * 6, -1); line(o.legs, 5, 4, -14, 4 - w * 6, -1);
    c.translate(0, bob);
    if (o.cape) blob(o.cape, () => { c.moveTo(-7, -36); c.quadraticCurveTo(-17 - w * 2, -20, -13 - w * 3, -7); c.lineTo(1, -9); c.lineTo(4, -34); });
    line(o.skin, 4, -7, -31, -11 + w * 3, -20);
    blob(o.coat, () => { c.moveTo(-9 + hunch, -35); c.lineTo(9 + hunch, -35); c.lineTo(o.robe ? 11 : 7, o.robe ? -3 : -12); c.lineTo(o.robe ? -11 : -7, o.robe ? -3 : -12); });
    if (o.trim) { c.fillStyle = o.trim; c.fillRect(-7, -18, 14, 3); c.fillRect(-2 + hunch, -34, 4, 17); }
    if (o.pads) for (const q of [-9, 9]) blob(o.pads, () => c.arc(q + hunch, -34, 5, 0, 7));
    c.save(); c.translate(hunch * 1.6, 0);
    blob(o.skin, () => c.arc(1, -42, 6.4, 0, 7));
    if (o.hood) blob(o.hood, () => { c.moveTo(-7, -36); c.quadraticCurveTo(-9, -52, 2, -51); c.quadraticCurveTo(10, -50, 8, -43); c.quadraticCurveTo(0, -46, -1, -36); });
    if (o.helm) { blob(o.helm, () => { c.arc(1, -43, 7.2, 3.1, 6.3); c.lineTo(8.4, -40); c.lineTo(-6.4, -40); }); c.fillStyle = o.trim || '#caa65c'; c.fillRect(0, -52, 2.4, 11); }
    if (o.hair) blob(o.hair, () => { c.arc(0, -44, 7, 2.6, 6); c.lineTo(-7, -34); });
    c.fillStyle = o.eye || OUT; c.fillRect(3, -43, 2, 2.4); c.fillRect(-.6, -43, 1.6, 2.4); c.restore();
    if (o.shield) { blob(o.shield, () => { c.moveTo(-17, -34); c.lineTo(-4, -34); c.quadraticCurveTo(-4, -18, -10.5, -12); c.quadraticCurveTo(-17, -18, -17, -34); }); }
    // The weapon arm winds up, then comes through.
    const a = o.hit == null ? .5 + w * .12 : o.hit < .5 ? .5 - o.hit * 3.4 : -1.2 + (o.hit - .5) * 6.6, ax = 8 + hunch + Math.cos(a - .5) * 8, ay = -31 + Math.sin(a - .2) * 7 + 5;
    line(o.skin, 4, 8 + hunch, -31, ax, ay);
    if (o.wpn) { c.save(); c.translate(ax, ay); c.rotate(a + .2); weapon(o.wpn, o.steel || '#c5ccd1', o.edge); c.restore(); }
    c.restore();
  }
  const TELL = { swift: '#7fd4ff', burning: '#ff8a3c', stone: '#c9c1ae', leech: '#ff5a72', bell: '#cdb8ff', frost: '#dff4f7', ward: '#a9d65c', grudge: '#ff6a4d' };
  // The class of the weapon a hero holds. A teammate only says which one it is.
  const armFor = m => m.arm || (m.gear?.weapon ? BASES.weapon[m.gear.weapon.b][5] : 'axe');
  // The path of a blade, timed by the blow. Swords and wide cuts run over the ground the rules count as hit, turning the way the drawn blade turns, which flips with the picture and between front and back.
  // A thrusting sword shoots straight out. An axe or maul comes down from over the shoulder, where its drawings jump from raised to landed.
  function slash(m, x, y, a) {
    const w = WEAPONS[armFor(m)], id = m.act?.id; if (id === 'spin' && m.cls === 'reaver' && !m.dead) return reap(x, y, m.act.t + a, w.spin || 1.8, m.act.len); if (m.cls !== 'reaver' || w.shot || !(w.wide || w.line ? ['basic', 'heavy', 'arc', 'rust', 'brand'] : ['basic', 'heavy', 'arc']).includes(id)) return;
    const q = (m.act.t + a - m.act.at + (w.line ? 2.5 : w.wide ? 1.5 : 1)) / (w.line ? 5 : 6), left = m.fx - m.fy < 0, up = m.fx + m.fy < -.05, side = left === up ? -1 : 1; if (q <= 0 || q >= 1) return;
    if (!w.line && !w.wide && id !== 'arc') return chop(x, y, q, left ? -1 : 1, up, id === 'heavy');
    const far = (id === 'arc' ? 2.2 : id === 'basic' ? 1.7 : 1.9) + (w.reach || 0), to = Math.atan2(m.fy, m.fx), half = id === 'arc' ? Math.acos(w.cone ?? .1) : w.line ? 0 : id === 'basic' ? Math.acos(w.wide) : .9, col = { rust: '169,214,92', brand: '255,154,61' }[id] || '255,243,224';
    const at = (g, r) => { const [i, j] = iso(Math.cos(g) * r, Math.sin(g) * r); return [x + i, y + j - (w.line ? 27 : 13)]; };
    c.save(); c.lineCap = 'round';
    if (w.line) for (const g of half ? [to, to - half * .8, to + half * .8] : [to]) { // the point goes out fast and the streak follows it
      const tip = Math.min(1, q * 2.2) * far, tail = Math.max(.7, (q * 1.9 - .7) * far); if (tip <= tail) continue; const p = at(g, tail), e = at(g, tip), n = [p[1] - e[1], e[0] - p[0]], l = Math.hypot(...n) || 1, b = [(p[0] + e[0] * 2) / 3, (p[1] + e[1] * 2) / 3];
      c.fillStyle = `rgba(${col},${.85 * (1 - q)})`; c.beginPath(); c.moveTo(...p); c.lineTo(b[0] + n[0] / l * 3.5, b[1] + n[1] / l * 3.5); c.lineTo(...e); c.lineTo(b[0] - n[0] / l * 3.5, b[1] - n[1] / l * 3.5); c.fill();
    } else {
      const run = Math.min(1, q * 1.5) * half * 2, lead = to + side * (run - half), from = to + side * (Math.max(0, run - half * 1.3 * (1 - q * .6)) - half), N = 14;
      for (let i = 0; i < N; i++) { const g0 = from + (lead - from) * i / N, g1 = from + (lead - from) * (i + 1) / N, t0 = i / N, t1 = (i + 1) / N; c.fillStyle = `rgba(${col},${.85 * t1 * (1 - q * .7)})`; c.beginPath(); c.moveTo(...at(g0, far)); c.lineTo(...at(g1, far)); c.lineTo(...at(g1, far * (1 - .28 * t1))); c.lineTo(...at(g0, far * (1 - .28 * t0))); c.fill(); }
    }
    c.restore();
  }
  // The ring of Reaping Spin: one turn for every hit, as far out as it reaches.
  function reap(x, y, t, far, len) {
    const lead = (t - .4) / 6 * Math.PI * 2 - .3, long = Math.min(4.4, t * 1.05), N = 26, fade = Math.min(1, (len - t) / 3), at = (g, r) => { const [i, j] = iso(Math.cos(g) * r, Math.sin(g) * r); return [x + i, y + j - 20]; }; if (long <= 0 || fade <= 0) return;
    c.save(); for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, g0 = lead - long * (1 - t0), g1 = lead - long * (1 - t1); c.fillStyle = `rgba(255,243,224,${.75 * t1 * t1 * fade})`; c.beginPath(); c.moveTo(...at(g0, far)); c.lineTo(...at(g1, far)); c.lineTo(...at(g1, far * (1 - .24 * t1))); c.lineTo(...at(g0, far * (1 - .24 * t0))); c.fill(); } c.restore();
  }
  // The crescent an axe leaves: `way` is 1 for a figure that looks right. Seen from behind the blade stops at the hip instead of the ground.
  function chop(x, y, q, way, behind, big) {
    const end = behind ? .35 : .95, all = end + 2, run = Math.min(1, q * 5.5) * all, from = Math.max(0, run - all * .8 * (1 - q * .7)), R = (big ? 56 : 50) - (behind ? 6 : 0), N = 14, at = (g, r) => [Math.cos(g - 2) * r, Math.sin(g - 2) * r];
    c.save(); c.translate(x + way * 4, y - 36); c.scale(way, 1);
    for (let i = 0; i < N; i++) { const g0 = from + (run - from) * i / N, g1 = from + (run - from) * (i + 1) / N, t0 = i / N, t1 = (i + 1) / N; c.fillStyle = `rgba(255,243,224,${.8 * t1 * (1 - q)})`; c.beginPath(); c.moveTo(...at(g0, R)); c.lineTo(...at(g1, R)); c.lineTo(...at(g1, R * (1 - .3 * t1))); c.lineTo(...at(g0, R * (1 - .3 * t0))); c.fill(); }
    c.restore();
  }
  // Wind and lightning that gather into a figure: q runs from 0, all wind, to 1, all there.
  function gust(x, y, q) {
    c.save(); c.globalAlpha *= 1 - q; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * .9 + time * 9, r = (1 - q) * (14 + i * 4), h = y - 8 - i * 9; c.strokeStyle = i % 3 ? '#cfe9f2' : '#b9a6ff'; c.lineWidth = i % 3 ? 2 : 3; c.beginPath(); c.ellipse(x, h, r + 4, (r + 4) * .35, 0, a, a + 2.1); c.stroke(); } c.restore();
  }
  const aim = (from, q) => from + (26 - from) * Math.min(1, q); // height of an arrow on its way
  // A hero's arrow shows from the bow hand on, points where it flies on screen, and sinks over four paces. A teammate's says nothing about where it began.
  function loosed(o, p, x, y, h) {
    if (o.x0 == null) return Next.arrow(c, o, x, y - 40);
    const far = Math.hypot(p[0] - o.x0, p[1] - o.y0), v = Math.hypot(o.vx, o.vy) || 1, down = (o.vx + o.vy) / v, from = h.cls === 'rook' ? 52 + 14 * Math.max(0, Math.min(1, down)) : 50 + 10 * Math.max(0, Math.min(1, down)); if (far < .6) return;
    const sx = (o.vx - o.vy) / v * TW, sy = down * TH; c.save(); c.translate(x, y - aim(from, far / 4)); c.rotate(far < 4 ? Math.atan2(sy + (from - 26) / 4, sx) - Math.atan2(sy, sx) : 0); Next.arrow(c, o, 0, 0); c.restore();
  }
  // The short tail of a staff's bolt, which tells it from the round shots of enemies.
  function bolt(o, x, y, col) { const an = Math.atan2((o.vx + o.vy) * TH, (o.vx - o.vy) * TW); c.save(); c.translate(x, y); c.rotate(an); const G = c.createLinearGradient(-34, 0, 4, 0); G.addColorStop(0, col + '00'); G.addColorStop(1, col); c.fillStyle = G; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-8, -7, 4, -5); c.lineTo(4, 5); c.quadraticCurveTo(-8, 7, -34, 0); c.fill(); c.restore(); }
  // The named ones without a drawing are larger, tinted versions of their kind.
  const NAMEDYE = { 'harbourmaster-coyle': ['#3f6f8a', 'color'], 'barnacle-bess': ['#7a9a9a', 'color'], 'abbot-sear': ['#e8a23c', 'color'], 'brother-tinder': ['#8a8f9a', 'color'], 'the-quiet-one': ['#dfe6ee', 'color'], 'varrick-the-drowned': ['#5f9a94', 'color'], whitemaw: ['#eef6ff', 'soft-light'] };
  const sheetOf = m => m.kind === 'stag' ? stagSheet(m, sheet) : m.kind === 'founder' && ['cast', 'spent'].includes(m.act?.k) && sheet('founder-cast') ? 'founder-cast' : [(m.lead || m.named || '').split('-')[0], m.kind].find(n => n && sheet(n));
  // Which of its pictures a hero's skill is played with. A sheet that lacks one falls back on the plain attack.
  const SHOUT = ['roar', 'dread', 'banner', 'sear', 'stomp'], ROUND = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // the four ways a spinning hero looks, one turn for every hit
  function stance(m, own) {
    const id = m.act.id, st = sheet(own)?.states || {}, want = id === 'spin' ? 'spin' : id === 'hurl' ? 'throw' : m.cls === 'reaver' ? SHOUT.includes(id) && 'cast' : id !== 'basic' && (m.cls === 'gale' || SKILLS[id]?.spell) && 'cast';
    return st[want] ? want : 'attack';
  }
  // A hound under the snow: a moving heap, and the furrow behind it.
  function snowTrail(m, x, y) { const [dx, dy] = iso(m.fx, m.fy), l = Math.hypot(dx, dy) || 1; for (let i = 5; i >= 0; i--) { const w = 15 - i * 1.7, bx = x - dx / l * i * 11 + Math.sin(i * 2.4 + (m.id || 0)) * 2, by = y - dy / l * i * 11; c.globalAlpha = 1 - i * .15; c.fillStyle = '#7f98ad'; c.beginPath(); c.ellipse(bx, by, w, w * .5, 0, 0, 7); c.fill(); c.fillStyle = '#e8f1f6'; c.beginPath(); c.ellipse(bx, by - (i ? 2 : 5 + Math.sin(time * 14) * 1.2), w * .86, w * (i ? .36 : .6), 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
  // Snow on a ledge that will come down, cracks in the ice, and guests who may only look frozen.
  function hushFloor(p, run) {
    const [x, y] = iso(p.x, p.y); if (p.theme === 'slide') { const hot = run.marks.some(m => m.name === 'Snow slide' && Math.hypot(m.x - p.x, m.y - p.y) < 1); for (const q of p.at) { const [a, b] = iso(q.x, q.y); if (hot) { c.fillStyle = 'rgba(20,32,60,.34)'; oval(a, b, p.r * 1.15); c.fill(); } else { c.fillStyle = 'rgba(232,241,246,.55)'; c.beginPath(); c.ellipse(a, b, 24, 11, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(110,140,165,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(a, b - 3, 18, .4, 2.6); c.stroke(); } } return; }
    if (p.theme !== 'crack') return; const q = stirred(p), n = 7; if (q >= 1) { if (!picture(c, 'icehole', x, y)) { c.fillStyle = '#0f2233'; oval(x, y, .8); c.fill(); } return; }
    c.strokeStyle = `rgba(222,242,250,${.35 + q * .6})`; c.lineWidth = 1.5 + q * 1.5; for (let i = 0; i < n; i++) { const a = i * 6.283 / n + p.x, r = (.5 + q * .9) * (1 + (i % 3) * .25), [mx, my] = iso(p.x + Math.cos(a + .25) * r * .5, p.y + Math.sin(a + .25) * r * .5), [ex, ey] = iso(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); c.beginPath(); c.moveTo(x, y); c.lineTo(mx, my); c.lineTo(ex, ey); c.stroke(); }
  }
  function actor(m, x, y, hero, g) {
    if (!hero && m.phase === 5 && m.act?.k === 'trail') { shade(x, y, 13); snowed(c, x, y, time); return; }
    if (!hero && MONSTERS[m.kind].hangs && (!m.wake || m.phase === HANGS)) { const q = m.wake ? .8 : .3 + Math.sin(time * 1.5 + (m.id || 0)) * .06; c.fillStyle = `rgba(14,20,40,${q})`; c.beginPath(); c.ellipse(x, y, m.wake ? 24 : 15, m.wake ? 12 : 7.5, 0, 0, 7); c.fill(); return; }
    if (!hero && MONSTERS[m.kind].dives && m.phase === UNDER) { snowTrail(m, x, y); return; }
    if (!hero && MONSTERS[m.kind].buried && !m.wake) { shade(x, y, 11); c.fillStyle = '#5b5446'; c.beginPath(); c.ellipse(x, y - 1, 11, 5 + Math.sin(time * 2 + (m.id || 0)) * .6, 0, 3.14, 6.283); c.fill(); return; }
    const way = hero && !m.dead ? poses.get(m) : null; if (way) { if (way.alpha <= 0) return; m = { ...m, key: m.key || 'hero', act: null, moving: way.walk ? 1 : 0, fx: way.dir, fy: -way.dir }; x += way.dx || 0; y += way.dy || 0; }
    const round = hero && m.act?.id === 'spin' && !(m.roll > 0); if (round) { const [fx, fy] = ROUND[Math.floor(m.act.t / 1.5) % 4]; m = { ...m, key: m.key || 'hero', fx, fy, moving: 0 }; }
    const kind = hero ? 'hero' : MONSTERS[m.kind].art, flip = (m.fx - m.fy) < 0 ? -1 : 1;
    const held = hero && m.cls === 'reaver' && 'reaver-' + armFor(m), own = hero ? held && sheet(held) && sheet(held + '-back') ? held : Next.body(m, armFor(m), sheet) : MONSTERS[m.kind].art === 'archer' ? 'thorn' : MONSTERS[m.kind].art, mine = !hero && sheetOf(m), art = !!sheet(mine || own), rank = !hero && (NAMEDYE[m.lead || m.named] || m.nem) ? 1.3 : !hero && (m.mod || m.aura || m.named) && !['toll', 'founder', 'stag'].includes(kind) ? 1.15 : 1;
    const big = kind === 'brute' ? 1.5 : ['toll', 'founder', 'stag'].includes(kind) ? 2.5 : 1, id = m.id || 0, tall = art ? sheet(mine || own).height * rank : (kind === 'gnaw' ? 30 : 56) * big;
    shade(x, y, (['toll', 'founder', 'stag'].includes(kind) ? 46 : 14 * big) * rank);
    if (m.mod) { c.strokeStyle = TELL[m.mod]; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 18 * big, 9 * big, 0, 0, 7); c.stroke(); }
    if (m.nem) { const beat = (time * .7) % 1; c.strokeStyle = '#ff3a5c'; c.lineWidth = 3; c.globalAlpha = (1 - beat) * .8; c.beginPath(); c.ellipse(x, y, (18 + beat * 26) * big, (9 + beat * 13) * big, 0, 0, 7); c.stroke(); c.globalAlpha = 1; }
    if (m.aura) { const [, , col] = AURAS[m.aura], beat = (time * .6) % 1; c.strokeStyle = col; c.lineWidth = 3; for (const q of [beat, (beat + .5) % 1]) { c.globalAlpha = (1 - q) * .7; c.beginPath(); c.ellipse(x, y, 20 + q * 70, 10 + q * 35, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; }
    const walk = m.moving ? (time * (hero ? 2.1 : 1.3 + (MONSTERS[m.kind]?.spd || 2) * .25) + id * .37) % 1 : null, hit = m.act ? Math.min(1, m.act.t / (hero ? m.act.len : m.act.at)) : null;
    const swing = !m.act ? null : hero ? { state: stance(m, own), t: round ? 9 : m.act.t, at: round ? 9 : m.act.at < 1e8 ? m.act.at : 1e9, len: round ? 99 : m.act.len } : { state: { slam: 'slam', ring: 'ring', wheel: sheet('toll')?.states.wheel ? 'wheel' : 'ring', coffin: 'call', burst: 'call', dazed: 'dazed', rush: 'charge', cast: 'cast', stuck: 'none', eat: 'none', rake: 'rake', hour: 'hour', call: 'hour', held: 'none', leap: 'leap', kick: 'kick', stamp: 'stamp' }[m.act.k] || 'attack', t: m.act.t, at: m.act.at, len: m.act.at + 8 };
    const pose = !hero && m.act?.k === 'spent' ? { state: 'spent', t: m.act.t, at: 0, len: 12 } : !hero && m.kind === 'mould' && m.hatch != null ? { state: 'hatch', t: FOUNDER.hatch * TPS - m.hatch, at: FOUNDER.hatch * TPS / 2, len: FOUNDER.hatch * TPS } : swing;
    if (art) {
      const o = { scale: rank === 1 ? 1 : rank, pace: hero ? 1.15 : m.slow > 0 ? .6 : m.wake === false ? .5 : 1 };
      if (!hero && m.phase === SOLID && MONSTERS[m.kind].sets) o.tint = ['#bfe9fb', 'hard-light'];
      if (!hero && MONSTERS[m.kind].row && m.wake && inRow(g, m)) { const f = Math.atan2(m.fy, m.fx); c.strokeStyle = 'rgba(190,230,248,.85)'; c.lineWidth = 3; c.beginPath(); for (let i = -4; i <= 4; i++) { const [a, b] = iso(Math.cos(f + i * .24) * .75, Math.sin(f + i * .24) * .75); i === -4 ? c.moveTo(x + a, y + b) : c.lineTo(x + a, y + b); } c.stroke(); } // the shields of a row
      const away = hero && m.roll > 0 && HEROES[m.cls]?.dodge, tumble = away && !away.blink && sheet(Next.rolls(m));
      if (away?.blink) { const q = 1 - m.roll / away.ticks; o.alpha = .15 + .85 * q * q; gust(x, y, q); } else if (away && !tumble) o.turn = (away.ticks - m.roll) * .9 * (flip < 0 ? -1 : 1); if (hero && m.dead) { o.turn = 1.45; o.alpha = .8; } if (DYE[m.kind] && !sheet(m.kind)) o.tint = DYE[m.kind]; if (kind === 'toll' && !sheet('toll')?.states.wheel) o.tint = ['#5a827c', 'color']; if (NAMEDYE[m.lead || m.named]) o.tint = NAMEDYE[m.lead || m.named]; if (m.odd === 'hoarder') { o.tint = ['#f0b428', 'color']; o.scale = 1.4; }
      if (way) { if (way.alpha != null) o.alpha = way.alpha; if (way.turn) o.turn = way.turn; if (way.frame != null && !way.sheet) { o.state = way.state; o.frame = way.frame; } if (way.sheet && sheet(way.sheet)) { figure(c, x, y, { name: way.sheet, state: way.state, frame: way.frame, flip: way.dir < 0, turn: o.turn, alpha: o.alpha }); return; } }
      if (hero && RANGED) { y = Next.dress(m, own, o, y, away, tumble); Next.hold(kit, m, own, armFor(m), x, y, true); }
      if (!hero && m.kind === 'stag') Object.assign(o, stagPose(m, time)); posed(mine ? mine : tumble ? Next.rolls(m) : own, m, x, y, tumble ? { state: 'roll', t: away.ticks - m.roll, at: away.ticks / 2, len: away.ticks + 1 } : way ? way.act : pose, o);
      if (hero && RANGED) Next.hold(kit, m, own, armFor(m), x, y, false);
    } else {
    c.save(); c.translate(x, y); c.scale(flip, 1);
    if (hero) {
      if (m.roll > 0) { c.translate(0, -16); c.rotate((7 - m.roll) * .9); c.translate(0, 16); }
      if (m.act?.id === 'spin') c.scale(Math.cos(time * 26), 1);
      if (m.dead) { c.rotate(1.45); c.globalAlpha *= .8; }
      const w = m.gear.weapon, b = m.gear.body, hl = m.gear.helm, wk = w ? { axe: 'axe', maul: 'maul', thrust: 'sword', great: 'sword', staff: 'rod', wand: 'wand', bow: 'bow' }[BASES.weapon[w.b][5]] : 'axe';
      if (m.cls === 'gale') person({ s: 1.04, walk, hit, robe: 1, coat: ['#2f6f86', '#3b7d92', '#5b86a8', '#4a5f9c'][b ? b.b : 0], legs: '#27343f', skin: '#d9a582', trim: '#d9f0f2', cape: '#22495e', hair: hl ? null : '#5b3524', hood: hl ? '#22495e' : null, shield: m.gear.offhand ? ['#8a6a48', '#7d8a90', '#a9b4ba', '#6d4a36'][m.gear.offhand.b] : null, wpn: w ? wk : null, edge: w && w.rar > 1 ? RAR[w.rar] : '#a8e4ff' });
      else if (m.cls === 'rook') person({ ...Next.FIGURE, walk, hit, wpn: wk === 'axe' && !w ? 'bow' : wk });
      else person({ s: 1.08, walk, hit, coat: ['#8c3b33', '#7d8a90', '#a9b4ba', '#b8955a'][b ? b.b : 0], legs: '#3b3440', skin: '#e2b08a', trim: '#e3b04b', cape: '#b5342f', pads: b && b.b ? '#bfc8cc' : '#6d4a36', hair: hl ? null : '#e6d3a0', helm: hl ? ['#a58a62', '#8f9aa0', '#c5ccd1', '#b8955a'][hl.b] : null, shield: m.gear.offhand ? ['#8a6a48', '#7d8a90', '#a9b4ba', '#6d4a36'][m.gear.offhand.b] : null, wpn: w ? wk : null, edge: w && w.rar > 1 ? RAR[w.rar] : null });
    } else if (kind === 'gnaw') {
      const l = walk == null ? 0 : Math.sin(walk * 6.283) * 4; for (const q of [-9, -4, 5, 9]) line('#6b5148', 2.4, q, -7, q + (q % 2 ? l : -l), 0);
      line('#a07d70', 2, -13, -9, -21, -14 + l); blob('#7a5c50', () => c.ellipse(0, -10, 14, 7.5, 0, 0, 7)); blob('#8a6a5c', () => { c.moveTo(8, -16); c.lineTo(21, -8 + (hit || 0) * 3); c.lineTo(9, -5); });
      c.fillStyle = '#ffce5a'; c.fillRect(12, -12, 2.6, 2.6);
    } else if (kind === 'wisp') {
      const q = Math.sin(time * 3 + id) * 4; c.globalCompositeOperation = 'lighter'; const r = c.createRadialGradient(0, -26 + q, 1, 0, -26 + q, 26); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#c9b2ffcc'); r.addColorStop(1, '#8f6bff00'); c.fillStyle = r; c.beginPath(); c.arc(0, -26 + q, 26, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over';
      blob('#efe6ff', () => { c.moveTo(-6, -32 + q); c.quadraticCurveTo(0, -42 + q, 6, -32 + q); c.lineTo(3, -16 + q); c.lineTo(0, -21 + q); c.lineTo(-4, -14 + q); }); c.fillStyle = OUT; c.fillRect(0, -31 + q, 2, 4); c.fillRect(-4, -31 + q, 2, 4);
    } else if (['toll', 'founder', 'stag'].includes(kind)) {
      const w = walk == null ? 0 : Math.sin(walk * 6.283), up = m.act ? (m.act.k === 'slam' ? (hit < .85 ? -1.9 * hit : 1) : m.act.k === 'ring' ? Math.sin(time * 40) * .1 : 0) : 0;
      line('#4d4a63', 12, -11, -26, -11 + w * 7, -3); line('#4d4a63', 12, 11, -26, 11 - w * 7, -3); c.translate(m.act?.k === 'ring' ? Math.sin(time * 50) * 2 : 0, -Math.abs(w) * 3);
      line('#5c5876', 10, -24, -70, -36, -44);
      blob('#8c6b3c', () => { c.moveTo(-32, -22); c.quadraticCurveTo(-24, -40, -22, -72); c.quadraticCurveTo(-20, -104, 0, -106); c.quadraticCurveTo(20, -104, 22, -72); c.quadraticCurveTo(24, -40, 32, -22); c.quadraticCurveTo(0, -12, -32, -22); });
      blob('#a88448', () => { c.moveTo(-29, -30); c.quadraticCurveTo(0, -20, 29, -30); c.lineTo(26, -39); c.quadraticCurveTo(0, -30, -26, -39); }); c.fillStyle = '#4f9a86aa'; c.fillRect(-16, -96, 5, 28); c.fillRect(9, -88, 6, 40); c.fillRect(-20, -60, 4, 18);
      blob('#241d25', () => c.ellipse(5, -74, 12, 15, 0, 0, 7)); c.fillStyle = m.phase > 1 ? '#ff6a4d' : '#8ff0d8'; c.fillRect(0, -80, 5, 6); c.fillRect(9, -80, 5, 6);
      c.save(); c.translate(26, -70); c.rotate(up + .3); line('#5c5876', 10, 0, 0, 16, 14); c.translate(16, 14); c.rotate(.5); line('#5a4030', 5, 0, 14, 0, -44); blob('#77809a', () => c.rect(-17, -62, 34, 20)); c.restore();
    } else {
      const P = {
        husk: { s: .95, coat: '#7a8a6a', legs: '#4c5145', skin: '#aebb93', hunch: 4, eye: '#ffdf6b', wpn: id % 3 ? null : 'axe', steel: '#8a8578' },
        zealot: { s: 1, coat: '#a33a2a', legs: '#4a2723', skin: '#d99c7a', robe: 1, hood: '#7c2820', trim: '#f0a24a', eye: '#ffd06b', wpn: 'staff', edge: '#ff9a3d' },
        archer: { s: 1, coat: '#5d6b3a', legs: '#3c3f2c', skin: '#c8b28d', hood: '#46552f', wpn: 'bow' },
        brute: { s: 1.55, coat: '#8b7f94', legs: '#5a5163', skin: '#b5a9bd', hunch: 6, pads: '#e0d7bd', eye: '#ff7b54', wpn: 'maul', steel: '#cfc6a8' },
        witch: { s: 1, coat: '#4f6f57', legs: '#33463a', skin: '#b7cf8f', robe: 1, hood: '#33503f', trim: '#a9d65c', eye: '#d8ff7a', wpn: 'staff', edge: '#a9d65c' },
      }[kind];
      person({ ...P, walk, hit, seed: id });
    }
    c.restore(); }
    if (m.tag > 0) { c.strokeStyle = '#ffd75e'; c.lineWidth = 2; const ty = y - tall - 14; c.beginPath(); c.moveTo(x - 6, ty - 7); c.lineTo(x, ty); c.lineTo(x + 6, ty - 7); c.stroke(); }
    ailed(m, x, y, big);
    if (m.wet > 0) { c.fillStyle = '#8fd8ff'; for (let i = 0; i < 4; i++) { const q = (time * 1.4 + i * .27) % 1; c.globalAlpha = 1 - q; bit(x - 11 + i * 7, y - 40 * big + q * 34 * big, 1.8, 6); } c.globalAlpha = 1; }
    if (m.bleedT > 0) { c.fillStyle = '#d8323a'; for (let i = 0; i < 5; i++) { const q = (time * 1.1 + i * .37) % 1; bit(near0(x - 10 * big + i * 5 * big), near0(y - 34 * big + q * 32 * big), 3, 6); } }
    if (m.stun > 0) { c.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; bit(x + Math.cos(a) * 11 - 1.5, y - 56 * big + Math.sin(a) * 4, ink ? 4 : 3); } }
    if (!hero && m.wake && m.hp < m.max && !['toll', 'founder', 'stag'].includes(kind)) { const w = Math.round(26 * big), bx = Math.round(x - w / 2), by = Math.round(y - tall - 6); c.fillStyle = '#161016'; c.fillRect(bx - 1, by - 1, w + 2, 5); c.fillStyle = m.mod || m.aura ? '#ffbe54' : '#dc4f48'; c.fillRect(bx, by, Math.round(w * Math.max(0, m.hp / m.max)), 3); }
    if (!hero && m.kind === 'stag') hornBar(c, m, x, y - tall - 6);
    if (!hero && m.wake) level(m, x, y - tall - 9, g); if (!hero) ails(m, x, y - tall - (m.mods?.length && m.wake ? 46 : 25)); if ((m.mods?.length || m.odd) && !['toll', 'founder', 'stag'].includes(m.kind) && (m.wake || Math.hypot(m.x - g.hero.x, m.y - g.hero.y) < 10)) drawPlate(o2, m, x, y - tall - (m.wake ? 26 : 10), W / Z);
  }

  // Small icons over somebody's head, and what the ailment looks like on the body: flames, rising bubbles, a rim of frost.
  const ails = (m, x, y, friend) => drawMarks(o2, m, x, y, friend); // status.js knows what the player wants to see
  function ailed(m, x, y, big = 1) {
    if (m.burn > 0) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const q = (time * 1.7 + i * .37) % 1, s = near0((1 - q) * 7) + 2; c.globalAlpha = 1 - q * .8; c.fillStyle = i % 2 ? '#ff8a3c' : '#ffd06b'; bit(near0(x + Math.sin(i * 2.4) * 11 * big + Math.sin(time * 6 + i) * 2), near0(y - 6 - q * 44 * big), s, ink ? s * 1.5 : s); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (m.venom > 0) { const n = 4 + (m.doses || 1) * 2; for (let i = 0; i < n; i++) { const q = (time * .8 + i * .41) % 1, s = 3 + i % 3; c.fillStyle = ['#a9c832', '#d8ee74', '#6f8f1e'][i % 3]; c.globalAlpha = 1 - q * .8; bit(near0(x + Math.sin(i * 3.1) * 12 * big), near0(y - 10 - q * 40 * big), s); } c.globalAlpha = 1; }
    if (m.chill > 0) { const solid = m.stun > 0; c.globalAlpha = solid ? .75 : .45; c.strokeStyle = '#bfeaff'; c.lineWidth = solid ? 3 : 2; oval(x, y, solid ? .55 : .42); c.stroke(); c.fillStyle = '#dff6ff'; for (let i = 0; i < (solid ? 9 : 5); i++) bit(near0(x + Math.sin(i * 1.9) * 13 * big), near0(y - 6 - (i * 13 % 42) * big), 2, solid ? 5 : 3); c.globalAlpha = 1; }
  }
  function hired(m, x, y, g) {
    const flip = (m.fx - m.fy) < 0 ? -1 : 1, walk = m.moving ? (time * 2) % 1 : null, hit = m.act ? m.act.t / m.act.len : null, col = (LIGHT_TEXT[m.light || g.mercs[m.id]?.aura] || LIGHT_TEXT.lamp)[2];
    c.strokeStyle = col; c.lineWidth = 2; c.globalAlpha = .5 + Math.sin(time * 2) * .15; c.beginPath(); c.ellipse(x, y, 21, 10, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    shade(x, y, 14); const tall = posed(m.id, m, x, y, m.act && { state: 'attack', t: m.act.t, at: m.act.at ?? m.act.len / 2, len: m.act.len }) || 57;
    if (sheet(m.id)) c.save(); else { c.save(); c.translate(x, y); c.scale(flip, 1); }
    if (sheet(m.id)) ; else if (m.id === 'hesper') { person({ s: 1.12, walk, hit, coat: '#6f7f58', legs: '#3c3a34', skin: '#b98260', pads: '#a9b4ba', helm: '#8f9aa0', trim: '#d9c9a0', wpn: 'maul', steel: '#8f9aa0' }); blob('#7a5636', () => c.rect(3, -40, 15, 33)); c.fillStyle = '#c9a35b'; c.fillRect(4, -33, 13, 3); c.fillRect(4, -16, 13, 3); }
    else if (m.id === 'ilse') person({ s: 1, walk, hit, coat: '#8a7a3c', legs: '#4a4430', skin: '#e0b48c', cape: '#5d6b3a', hair: '#a8542f', trim: '#d9d08a', wpn: 'bow' });
    else { person({ s: 1, walk, hit, robe: 1, coat: '#5a4a6b', legs: '#2f2838', skin: '#d8b598', cape: '#40344f', hair: '#d8d3c5', trim: '#ffb45a', wpn: 'staff', edge: '#ffc15a' }); c.globalCompositeOperation = 'lighter'; const r = c.createRadialGradient(16, -48, 0, 16, -48, 34); r.addColorStop(0, '#ffd27a88'); r.addColorStop(1, '#ffb45a00'); c.fillStyle = r; c.beginPath(); c.arc(16, -48, 34, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.restore(); const bx = Math.round(x) - 14, by = Math.round(y - tall - 6); c.fillStyle = '#161016'; c.fillRect(bx - 1, by - 1, 30, 5); c.fillStyle = '#74d3b8'; c.fillRect(bx, by, Math.round(28 * Math.max(0, m.hp / m.max)), 3); ailed(m, x, y); ails(m, x, y - tall - 12, true);
  }

  // ---------- one frame ----------
  const lerp = (e, a) => [e.px + (e.x - e.px) * a, e.py + (e.y - e.py) * a];
  function events(ev, g) {
    for (const e of ev) {
      if (fx.length > 160) fx.shift();
      const p = e.x != null ? { x: e.x, y: e.y } : { x: g.hero.x, y: g.hero.y };
      if (e.k === 'hit') { fx.push({ ...p, t: 0, d: .7, k: 'num', s: e.n, col: e.crit ? '#ffd75e' : e.el === 'bleed' ? '#ff5560' : e.el === 'storm' ? '#e2d3ff' : e.el === 'cold' ? '#bfeaff' : '#fff6e2', big: e.crit, j: e.el === 'bleed' ? 24 : (fx.length * 37 % 20) - 10 }); sparks(p, '#e8573f', e.crit ? 7 : 3); }
      if (e.k === 'hit' && e.id && !(time < (flash.get(e.id) || 0) + .3)) flash.set(e.id, time + .07);
      if (e.k === 'ouch') flash.set('hero', time + .07);
      if (e.k === 'shrine') { fx.push({ ...p, t: 0, d: .7, k: 'ring', r: 3, col: '#ffe0b0' }); sparks(p, '#ffe0b0', 14); }
      if (e.k === 'chest') sparks(p, '#ffbe54', 14);
      if (e.k === 'rise') sparks(p, '#e8dfc4', 14); if (e.k === 'slip') sparks(p, '#8f6bff', 16); if (e.k === 'dive' || e.k === 'crackle') sparks(p, '#eaf4f8', 10); if (e.k === 'tune') fx.push({ ...p, t: 0, d: .6, k: 'ring', r: e.r, col: '#9fdcf2' });
      if (e.k === 'wound') { fx.push({ ...p, t: 0, d: .9, k: 'num', s: 'bleeding', col: '#ff5560', j: 0 }); sparks(p, '#d8323a', 10); }
      if (e.k === 'miss') fx.push({ ...p, t: 0, d: .6, k: 'num', s: 'miss', col: '#c4bccb', j: 0 });
      if (e.k === 'block' && Next.onStraw(g, e)) sparks(p, '#d3a94f', 6); else if (e.k === 'block') fx.push({ ...p, t: 0, d: .6, k: 'num', s: 'dodged', col: '#a9e3d2', j: 0 });
      if (e.k === 'ouch' && e.n > 0) { fx.push({ ...p, t: 0, d: .8, k: 'num', s: '-' + e.n, col: EL[e.el] === EL.phys ? '#ff7a68' : EL[e.el], j: 14 }); if (!calm && e.n > 12) shake = Math.min(7, shake + e.n * .12); }
      if (e.k === 'die') { sparks(p, '#b9ad94', 12); fx.push({ ...p, t: 0, d: 5, k: 'stain' }, { ...p, t: 0, d: .5, k: 'fall', kind: e.kind }); flash.delete(e.id); seenAct.delete(e.id); }
      if (e.k === 'land') { fx.push({ ...p, t: 0, d: .35, k: 'ring', r: e.r, col: '#ffe0b0' }); if (!calm) shake = Math.min(7, shake + 3); }
      if (e.k === 'mend') fx.push({ ...p, t: 0, d: .8, k: 'num', s: '+' + e.n, col: '#8fe0a8', j: -18 });
      if (e.k === 'rinse') { fx.push({ ...p, t: 0, d: .7, k: 'ring', r: e.r, col: '#8fd8ff' }); sparks(p, '#dff6ff', 22); }
      if (e.k === 'pull') { fx.push({ ...p, t: 0, d: .45, k: 'ring', r: e.r, col: '#8fd8ff', in: 1 }, { ...p, t: 0, d: .3, k: 'ring', r: e.r * .6, col: '#dff6ff', in: 1 }); sparks(p, '#dff6ff', 16); }
      if (e.k === 'gust') { fx.push({ ...p, t: 0, d: .6, k: 'ring', r: e.r, col: '#a9d65c' }); sparks(p, '#d8ff7a', 16); }
      if (e.k === 'dodge' && e.how === 'blink') { fx.push({ x: e.fx, y: e.fy, to: { x: e.x, y: e.y }, t: 0, d: .35, k: 'gust' }); sparks({ x: e.fx, y: e.fy }, '#cfe9f2', 10); }
      if (e.k === 'dodge' && e.how === 'hop') fx.push(...Next.plumes(e));
      if (e.k === 'onehit') { fx.push({ ...p, t: 0, d: .7, k: 'ring', r: 2.4, col: '#ffd98a' }, { ...p, t: 0, d: 1, k: 'ring', r: 1.2, col: '#fff6e2' }); sparks(p, '#ffd98a', 22); }
      if (e.k === 'evade') fx.push({ ...p, t: 0, d: .7, k: 'num', s: 'dodged', col: '#9fe3d6', j: 0 });
      if (e.k === 'cripple') fx.push({ ...p, t: 0, d: .35, k: 'ring', r: .7, col: '#d9b36a' });
      if (e.k === 'broke') { fx.push({ ...p, t: 0, d: .35, k: 'ring', r: .8, col: '#f2d58a' }); sparks(p, '#f2d58a', 10); }
      if (e.k === 'freeze') { fx.push({ ...p, t: 0, d: .4, k: 'ring', r: .9, col: '#dff6ff' }); sparks(p, '#dff6ff', 8); }
      if (e.k === 'blast') { fx.push({ ...p, t: 0, d: .4, k: 'ring', r: e.r, col: '#cdb8ff' }); sparks(p, '#e9dcff', 10); }
      if (e.k === 'sky') { fx.push({ ...p, t: 0, d: .45, k: 'sky', seed: Math.random() * 99 }, { ...p, t: 0, d: .5, k: 'ring', r: 2, col: '#fff' }); if (!calm) shake = Math.min(9, shake + 6); }
      if (e.k === 'arc') fx.push({ ...p, t: 0, d: .22, k: 'zig', to: e.to, seed: Math.random() * 99 });
      if (e.k === 'allyhurt' && e.n > 0) fx.push({ ...p, t: 0, d: .6, k: 'num', s: '-' + e.n, col: '#a9d6b8', j: -14 });
      if (e.k === 'allyfall') { sparks(p, '#b9ad94', 14); fx.push({ ...p, t: 0, d: 5, k: 'stain' }); }
      if (e.k === 'taunt') fx.push({ ...p, t: 0, d: .6, k: 'ring', r: e.r, col: '#d9c9a0' });
      if (e.k === 'oil') { fx.push({ ...p, t: 0, d: .45, k: 'ring', r: e.r, col: '#ff9a3d' }); sparks(p, '#ffc15a', 9); }
      if (e.k === 'hailstone') fx.push({ ...p, t: 0, d: .16, k: 'fly', to: e.to, col: '#dff6ff' });
      if (e.k === 'arrow') fx.push({ ...p, t: 0, d: .14, k: 'fly', to: e.to });
      if (e.k === 'snap') { fx.push({ ...p, t: 0, d: .35, k: 'ring', r: .9, col: '#dfe6ec' }); sparks(p, '#dfe6ec', 12); }
      if (e.k === 'thud') sparks(p, '#fff0c4', 8);
      if (e.k === 'level') fx.push({ ...p, t: 0, d: 1.1, k: 'ring', r: 4, col: '#ffd75e' }, { ...p, t: 0, d: 1.6, k: 'num', s: 'Level ' + e.lvl, col: '#ffd75e', big: 1, j: 0 });
      if (e.k === 'cast') { const r = { roar: 4, dread: 4, stomp: 2.7, surge: 3.6, coat: 1.4, banner: 5 }[e.id]; if (r) fx.push({ ...p, t: -.2, d: .5, k: 'ring', r, col: { roar: '#ffb45a', dread: '#b592ff', stomp: '#fff0c4', surge: '#a8e4ff', coat: '#dff4f7', banner: '#ffb45a' }[e.id] }); }
      if (e.k === 'town' || e.k === 'back' || e.k === 'zone') depart();
      if (e.k === 'town' && g.town?.place) emerge('me', { ...g.town.me, cls: g.hero.cls }, g.town.place, armIn(g.hero), true); if (e.k === 'back' && g.run) emerge('me', g.hero, g.run, armIn(g.hero), true);
      if (e.k === 'zone') { fx = []; flash.clear(); seenAct.clear(); }
    }
  }
  function sparks(p, col, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; fx.push({ x: p.x, y: p.y, t: 0, d: .45, k: 'dot', col, vx: Math.cos(a) * 60, vy: Math.sin(a) * 30 - 50 }); } }
  const oval = (x, y, r) => { c.beginPath(); c.ellipse(x, y, r * TW * 1.414, r * TH * 1.414, 0, 0, 7); };

  const kit = { c, iso, oval, blob, line, shade, picture, prop }; // for ranged-draw.js
  // A crooked line of light.
  function jag(a, b, seed, w, wild) {
    const n = 8, pts = [a]; for (let i = 1; i < n; i++) { const q = i / n, r = (hash(seed * 31 + i | 0, i * 7) - .5) * 2 * wild; pts.push([a[0] + (b[0] - a[0]) * q + r, a[1] + (b[1] - a[1]) * q + r * .4]); } pts.push(b);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; for (const [col, k] of [['#8a63ff66', w * 2.6], ['#cdb8ff', w], ['#fff', w * .4]]) { c.strokeStyle = col; c.lineWidth = k; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); } c.restore();
  }
  // A tide pool is one picture, stretched to the size it has in the rules.
  function tidePool(p) { const [x, y] = iso(p.x, p.y), i = prop('tidepool'), k = p.r * 1.5; if (i) { c.save(); c.imageSmoothingEnabled = true; c.drawImage(i.img, x - i.width * k / 2, y - i.height * k / 2, i.width * k, i.height * k); c.restore(); } else { c.fillStyle = 'rgba(38,74,86,.62)'; oval(x, y, p.r); c.fill(); } }
  // A channel is five cells of floor seen from above, laid onto the slanted ground. It glows from the warning until the flare is over.
  function channel(p, run) {
    const hot = p.t > 8 * TPS || run.marks.some(m => m.name === 'Bronze channel' && Math.hypot(m.x - p.x, m.y - p.y) < 1), across = p.at[1].x !== p.at[0].x;
    for (let k = -2; k <= 2; k++) { const i = prop(`channel-${Math.abs(k) === 2 ? 'end' : 'straight'}-${hot ? 'glow' : 'dull'}`); if (!i) continue; const cx = p.x + (across ? k : 0), cy = p.y + (across ? 0 : k), [x, y] = iso(cx, cy), turn = across ? k < 0 ? 1 : 3 : k < 0 ? 2 : 0; c.save(); c.imageSmoothingEnabled = true; c.transform(.5, .25, -.5, .25, x, y); c.rotate(turn * Math.PI / 2); c.drawImage(i.img, -32, -32, 64.5, 64.5); c.restore(); }
  }
  // Spells that lie on the ground: sparks and their joins, hail, and the storm front.
  function ground(run, a) {
    const beat = calm ? 0 : time * 14 | 0;
    for (const [p, q] of joins(run)) { const A = iso(p.x, p.y), B = iso(q.x, q.y); jag([A[0], A[1] - 5], [B[0], B[1] - 5], p.t0 || 1 + beat + (p.x * 13 | 0), 1.6, 5); }
    for (const f of run.fields) {
      if (Turns.ground(kit, f, time)) continue; const [x, y] = iso(f.x, f.y);
      if (f.k === 'spark') {
        const q = Math.min(1, f.t / 6), [sx, sy] = iso(...f.from), px = sx + (x - sx) * q, py = sy + (y - sy) * q - Math.sin(q * 3.14) * 30 - 5, r = 11 + Math.sin(time * 18 + f.x * 9) * 2; c.save(); c.globalAlpha = Math.min(1, (f.life - f.t) / 12); c.globalCompositeOperation = 'lighter';
        const G = c.createRadialGradient(px, py, 0, px, py, r); G.addColorStop(0, '#fff'); G.addColorStop(.35, '#cdb8ff'); G.addColorStop(1, '#7a50ff00'); c.fillStyle = G; c.beginPath(); c.arc(px, py, r, 0, 7); c.fill(); c.restore();
      } else if (f.k === 'hail') {
        c.fillStyle = '#9fdcf226'; oval(x, y, f.r); c.fill(); c.strokeStyle = '#bfeaff66'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#eaf8ff';
        for (let i = 0; i < 16; i++) { const q = (time * 1.9 + i * .37) % 1, an = i * 2.4, r = Math.sqrt((i + .5) / 16) * f.r, [hx, hy] = iso(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r); bit(hx - 1.5 + (1 - q) * 12, hy - (1 - q) * 120, 3, 5); }
      } else if (f.k === 'front') {
        const fade = Math.min(1, f.t / 6, (f.life - f.t) / 10), nx = -f.dy, ny = f.dx, ends = [-1, 1].map(q => iso(f.x + nx * f.wide / 2 * q, f.y + ny * f.wide / 2 * q)); c.save(); c.globalAlpha = Math.max(0, fade);
        const [A, B] = ends, G = c.createLinearGradient(0, Math.min(A[1], B[1]) - 90, 0, Math.max(A[1], B[1])); G.addColorStop(0, '#1b2a4400'); G.addColorStop(.35, '#36507fcc'); G.addColorStop(1, '#7fb6e044'); c.fillStyle = G; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.lineTo(B[0], B[1] - 90); c.lineTo(A[0], A[1] - 90); c.fill();
        c.strokeStyle = '#cfeaffaa'; c.lineWidth = 1.4; for (let i = 0; i < 26; i++) { const q = i / 25, z = (time * 2.6 + i * .61) % 1, rx = A[0] + (B[0] - A[0]) * q, ry = A[1] + (B[1] - A[1]) * q - 90 * (1 - z); c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx - 3, ry + 13); c.stroke(); }
        for (let i = 0; i < 5; i++) { const q = (i + .5) / 5, px = A[0] + (B[0] - A[0]) * q, py = A[1] + (B[1] - A[1]) * q - 92; c.fillStyle = i % 2 ? '#2a3b5c' : '#344a73'; c.beginPath(); c.ellipse(px, py, Math.abs(B[0] - A[0]) / 7 + 16, 17, 0, 0, 7); c.fill(); }
        c.restore(); if (fade > .5) for (let i = 0; i < 2; i++) { const q = hash(beat + i * 9, i + 3), px = A[0] + (B[0] - A[0]) * q, py = A[1] + (B[1] - A[1]) * q; jag([px, py - 88], [px + 4, py], beat + i, 2.4, 9); }
      }
    }
  }
  // A leaning funnel of ash, narrow at the foot, with embers that climb round it. The near half of each turn has an inked edge. It stands among the bodies, so whoever is in front covers it.
  function whirl(f) {
    const [x, y] = iso(f.x, f.y);
    const big = f.r / 1.1, q = Math.min(1, f.t / 6, (f.life - f.t) / 10) * big, spin = calm ? 1 : time * 7, tall = 66 * q, lean = u => Math.sin(spin * .3 + u * 2.4) * 7 * u, wide = u => (5 + 19 * u * u + 5 * u) * q;
    c.save(); c.globalAlpha = Math.max(0, Math.min(1, q / big)); c.fillStyle = '#1a0f0c88'; oval(x, y, f.r * .8); c.fill(); c.strokeStyle = '#ff7a2a66'; c.lineWidth = 1.5; c.stroke();
    const V = c.createLinearGradient(0, y, 0, y - tall); V.addColorStop(0, '#d9541ecc'); V.addColorStop(.45, '#8a4a30bb'); V.addColorStop(1, '#6b5a5266'); c.fillStyle = V; c.beginPath(); for (let i = 0; i <= 16; i++) { const j = i < 9 ? i : 16 - i, u = Math.min(j, 8) / 8, e = i < 9 ? -1 : 1; c.lineTo(x + lean(u) + e * wide(u), y - 3 - tall * u); } c.fill();
    for (let i = 0; i < 9; i++) { const u = i / 8, w = wide(u), cx = x + lean(u), cy = y - 3 - tall * u, s = spin * (1.5 - u * .6) + i * 1.3; c.lineWidth = 2.6; c.strokeStyle = '#1a0f0ccc'; c.beginPath(); c.ellipse(cx, cy, w, w * .34, 0, .1, 3.04); c.stroke(); c.strokeStyle = i % 2 ? '#ff8a35' : '#ffd08a'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, w, w * .34, 0, s, s + 2.6); c.stroke(); }
    c.globalCompositeOperation = 'lighter'; const G = c.createRadialGradient(x, y - tall * .35, 0, x, y - tall * .35, 30); G.addColorStop(0, '#ff8a3566'); G.addColorStop(1, '#ff5a1000'); c.fillStyle = G; c.beginPath(); c.arc(x, y - tall * .35, 30, 0, 7); c.fill();
    for (let i = 0; i < 12; i++) { const u = ((calm ? 0 : time * .8) + i * .29) % 1, an = spin + i * 2.1; c.fillStyle = i % 3 ? '#ffa24a' : '#ffe3a0'; bit(x + lean(u) + Math.cos(an) * (wide(u) + 3), y - 3 - tall * u + Math.sin(an) * wide(u) * .34, 2.5, 2.5); }
    c.restore();
  }
  // The trip between places: the class's own wipe takes the last picture away and shows the new place under it.
  const old = document.createElement('canvas'), doors = makeDoors(calm), away = new Map(), poses = new WeakMap(); let trip = 0, there = false, gone = 0;
  function keep() { old.width = canvas.width; old.height = canvas.height; old.getContext('2d').drawImage(canvas, 0, 0); }
  function depart() { if (!floorOf || trip) return; if (there || gone > .5) keep(); trip = .001; }
  function frame(g, a, dt) { ease(dt); const cls = g.hero.cls;
    if (g.town?.place) g = { ...g, run: g.town.place, hero: Object.assign(g.town.me, { cls, gear: g.hero.gear, hp: 1e9, lvl: g.hero.lvl }), town: null, with: null, manual: true, inTown: true };
    // Between two zones there can be a moment without a map. The last picture stays until then.
    if (!g.run && floorOf) { if (there) keep(); gone = there ? 0 : gone + dt; there = false; } else there = !!g.run;
    scene(g, a, dt); if (!g.run && floorOf && gone < .5) { c.setTransform(K, 0, 0, K, 0, 0); c.drawImage(old, 0, 0, aw, ah); } if (!trip) return;
    const wipe = PORTALS[cls]?.wipe, own = wipe && !calm, p = Math.min(1, (trip += Math.min(dt, .05)) / (wipe ? PORTALS[cls].trip || PORTAL.trip : 1.2)); c.setTransform(K, 0, 0, K, 0, 0); if (p < .8) { o2.setTransform(1, 0, 0, 1, 0, 0); o2.clearRect(0, 0, over.width, over.height); }
    if (own) wipe(c, aw, ah, p, old); else { if (p < .5) c.drawImage(old, 0, 0, aw, ah); travel(c, aw, ah, p, calm, ink); } if (p >= 1) trip = 0;
  }
  // The portals of this hero and of teammates: they grow while cast, fall apart when the cast is broken off, and show again when someone comes out.
  const BELL = { beside: true, back(c, x, y, s) { const st = s.phase === 'cast' ? 'open' : 'close', n = sheet('portal')?.states[st].frames || 0, q = s.phase === 'cast' ? s.q : s.phase === 'broken' ? 1 - s.q * (1 - s.b) : s.b; if (!n) return; shade(x, y, 24); figure(c, x, y, { name: 'portal', state: st, frame: Math.min(n - 1, Math.floor(q * n)) }); } };
  const theme = cls => PORTALS[cls] || BELL, armIn = h => h.arm || (h.gear?.weapon ? armFor(h) : 'bare'), open = run => (x, y) => !!(run.grid || run.ground)[(y | 0) * SIZE + (x | 0)];
  function emerge(who, h, run, arm, mine) { doors.arrive(who, h, run, arm, open(run), theme(h.cls).beside, mine ? calm || !PORTALS[h.cls] ? .55 : h.cls === 'gale' || h.cls === 'rook' ? (PORTALS[h.cls].trip || PORTAL.trip) * .5 : PORTAL.trip * .3 : 0); }
  function portal(who, h, run, dt, a, list) {
    const set = theme(h.cls), d = doors.step(who, h, run, armIn(h), open(run), set.beside, dt, a); if (!d) return null;
    const at = d.x + d.y; if (!(d.wait > 0)) { list.push([at - .1, 10, d, set.back]); if (set.front) list.push([at + .1, 10, d, set.front]); } return d.wait > 0 ? { alpha: 0, dir: d.dir } : set.pose?.(d) || null;
  }
  function scene(g, a, dt) {
    time += dt; const run = g.run, h = g.hero;
    c.setTransform(canvas.d, 0, 0, canvas.d, 0, 0); c.fillStyle = DARK; c.fillRect(0, 0, W, H);
    o2.setTransform(1, 0, 0, 1, 0, 0); o2.clearRect(0, 0, over.width, over.height); c.imageSmoothingEnabled = false; if (!run) return;
    if (floorOf !== run) { build(run); cam = iso(h.x, h.y); }
    const [hx, hy] = lerp(h, a), [tx, ty] = lookUp(run, ...iso(hx, hy), iso), k = Math.min(1, dt * 7); cam[0] += (tx - cam[0]) * k; cam[1] += (ty - cam[1]) * k;
    shake *= .86; const ox = shake > .3 ? (Math.random() - .5) * shake : 0, oy = shake > .3 ? (Math.random() - .5) * shake : 0;
    const snap = v => Math.round(v * K) / K, mx = snap(aw / 2 - cam[0] + ox), my = snap(ah * .54 - cam[1] + oy), k2 = over.width / W * Z; c.setTransform(K, 0, 0, K, mx * K, my * K); o2.setTransform(k2, 0, 0, k2, mx * k2, my * k2); view = [mx, my];
    c.imageSmoothingEnabled = !!land.fine; land.ground(c, -mx, -my, aw - mx, ah - my);
    for (const e of fx) if (e.k === 'plume' && e.t < e.d) Next.plume(c, e, ...iso(e.x, e.y), e.t / e.d); // behind everybody
    for (const e of fx) if (e.k === 'stain') { const [x, y] = iso(e.x, e.y); c.fillStyle = `rgba(60,20,24,${.4 * (1 - e.t / e.d)})`; c.beginPath(); c.ellipse(x, y, 15, 7, 0, 0, 7); c.fill(); }
    for (const p of g.town ? [] : pitsOf(run)) p.theme === 'tide' ? tidePool(p) : p.theme === 'bronze' ? channel(p, run) : hushFloor(p, run);
    for (const m of run.mons) if (m.hp > 0 && m.phase >= 10 && (m.kind === 'founder' || MONSTERS[m.kind].skin)) { const [x, y] = iso(...lerp(m, a)); c.fillStyle = `rgba(255,170,70,${.28 + Math.sin(time * 6) * .08})`; oval(x, y, m.r * 2); c.fill(); c.strokeStyle = '#ffd27a'; c.lineWidth = 3; c.stroke(); }
    if (!g.town) { drawWater(c, run, iso, time, calm, SIZE); drawWheel(c, run, iso, time); }
    for (const m of run.marks) {
      if (m.lies) { lying(c, m, iso(m.x, m.y), picture); continue; }
      if (m.drift && m.t < m.wait - 9) continue; // the lane shows the coffin's way, its circles only just before it is there
      const [x, y] = iso(m.x, m.y), q = Math.min(1, (m.t + a) / m.wait);
      if (m.kind === 'ring') { if (m.t <= m.wait) { c.strokeStyle = `rgba(205,184,255,${.25 + q * .6})`; c.lineWidth = 3; oval(x, y, 1.6 - q * .9); c.stroke(); } else { const r = m.r + 7 / TPS * a; c.strokeStyle = '#cdb8ff'; c.lineWidth = 7; oval(x, y, r); c.stroke(); c.strokeStyle = '#ffffffcc'; c.lineWidth = 2; c.stroke(); } continue; }
      if (m.snow) { snowed(c, ...iso(m.x + m.dx * m.len * q, m.y + m.dy * m.len * q), time, m.snow === 1 && q > .8); }
      if (m.kind === 'line') { const n = [-m.dy * m.r, m.dx * m.r], pts = [[m.x + n[0], m.y + n[1]], [m.x + n[0] + m.dx * m.len, m.y + n[1] + m.dy * m.len], [m.x - n[0] + m.dx * m.len, m.y - n[1] + m.dy * m.len], [m.x - n[0], m.y - n[1]]].map(p => iso(...p)); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = `rgba(255,84,60,${.15 + q * .35})`; c.fill(); c.strokeStyle = '#ff8a68'; c.lineWidth = 2; c.stroke(); continue; }
      const col = m.el === 'blight' ? '169,214,92' : '255,84,60', on = m.stay && m.t > m.wait;
      c.fillStyle = `rgba(${col},${on ? .42 : .16})`; oval(x, y, m.r); c.fill(); c.strokeStyle = `rgba(${col},.95)`; c.lineWidth = 2; c.stroke(); if (!on) { c.fillStyle = `rgba(${col},.4)`; oval(x, y, m.r * q); c.fill(); }
    }
    for (const m of run.marks) if (m.coffin) drawCoffin(c, m, m.t + a, iso, time);
    if (g.manual) {
      const t = run.mons.find(m => m.id === g.input.target && m.hp > 0);
      if (t) { const [x, y] = iso(...lerp(t, a)); c.strokeStyle = '#ffd75e'; c.lineWidth = 2.5; c.setLineDash([7, 5]); c.lineDashOffset = -time * 20; oval(x, y, t.r + .25); c.stroke(); c.setLineDash([]); }
      if (g.input.go) { const [x, y] = iso(g.input.go.x, g.input.go.y); c.strokeStyle = '#a9e3d2'; c.lineWidth = 2; oval(x, y, .3 + Math.sin(time * 9) * .06); c.stroke(); }
    }
    ground(run, a); const laid = Next.fields(g, [hx, hy]); Next.ground(kit, laid, time);
    if (h.chill > 0 || h.burn > 0 || h.venom > 0) { const [x, y] = iso(hx, hy); ailed(h, x, y); }
    if (h.coat > 0) { const [x, y] = iso(hx, hy); c.globalAlpha = .5; c.fillStyle = '#dff4f7'; for (let i = 0; i < 6; i++) { const q = time * 1.6 + i * 1.05; c.beginPath(); c.ellipse(x + Math.cos(q) * 19, y - 8 + Math.sin(q) * 8, 8, 4, 0, 0, 7); c.fill(); } c.globalAlpha = 1; }
    for (let i = 0; i < (h.charges || 0); i++) { const [x, y] = iso(hx, hy), q = time * 2.4 + i * 6.283 / h.charges; c.fillStyle = '#e9dcff'; bit(x + Math.cos(q) * 24 - 1.5, y - 26 + Math.sin(q) * 11, ink ? 4 : 3); }
    if (h.buff > 0) { c.strokeStyle = '#ffb45a99'; c.lineWidth = 2; const [x, y] = iso(hx, hy); oval(x, y, .55 + Math.sin(time * 4) * .04); c.stroke(); }
    startPlates(); tags = [];
    // Everything standing up, from back to front.
    const list = [], R = Math.ceil(Math.max(aw / TW / 2, ah / TH / 2)) + 3, gx = hx | 0, gy = hy | 0, near = (x, y) => { const [sx, sy] = iso(x, y); return Math.abs(sx + view[0] - aw / 2) < aw / 2 + 70 && sy + view[1] > -50 && sy + view[1] < ah + 80; };
    for (let y = Math.max(0, gy - R); y < Math.min(SIZE, gy + R); y++) for (let x = Math.max(0, gx - R); x < Math.min(SIZE, gx + R); x++) if (!(run.ground || run.grid)[y * SIZE + x] && land.solid(x, y) && near(x, y) && !lone.has(y * SIZE + x)) list.push([x + y + 1, 0, x, y]);
    for (const d of dressing) if (near(d.x, d.y)) list.push([d.x + d.y + 1 - (d.solid ? 0 : .3), 7, d]);
    for (const t of run.things) if (near(t.x, t.y)) list.push([t.x + t.y, 8, t]);
    if (!g.town) for (const p of pitsOf(run)) if (p.theme === 'guest' && near(p.x, p.y) && stirred(p) < 1) list.push([p.x + p.y, 16, p]);
    const odd = run.odd?.k !== 'rival' && run.odd, hole = odd?.k === 'hoarder' ? odd.hole : odd; if (hole && near(hole.x, hole.y)) list.push([hole.x + hole.y - (odd.k === 'door' ? .5 : 0), 15, { ...odd, x: hole.x, y: hole.y }]);
    for (const m of run.mons) if (m.hp > 0) { const p = lerp(m, a); if (Math.abs(p[0] - hx) < R && Math.abs(p[1] - hy) < R) list.push([p[0] + p[1], 1, m, p]); }
    if (!g.town) list.push([hx + hy, 2, h, [hx, hy]]); if (!g.town && run.ally && !run.ally.dead) { const p = lerp(run.ally, a); list.push([p[0] + p[1], 6, run.ally, p]); } for (const s of run.shots) { const p = lerp(s, a); list.push([p[0] + p[1], 3, s, p]); } for (const f of run.fields) if (f.k === 'kite' || f.k === 'banner' || f.k === 'devil' || f.k === 'coat') list.push([f.x + f.y, 5, f]);
    // The other players of the room, with a ring in their own colour.
    for (const w of g.with || []) { const id = 'mate' + w.who; if (w.hero && !w.town && away.get(id)) emerge(id, w.hero, run, armIn(w.hero)); away.set(id, !!w.town); if (w.town || !w.hero) { doors.drop(id); continue; } poses.set(w.hero, portal(id, w.hero, run, dt, a, list)); const p = lerp(w.hero, a); w.hero.key = 'mate' + w.who; list.push([p[0] + p[1], 9, w, p]); if (w.ally && !w.ally.dead) { const q = lerp(w.ally, a); w.ally.key = 'ally' + w.who; w.ally.ally = 1; list.push([q[0] + q[1], 6, w.ally, q]); } for (const s of w.shots || []) { const q = lerp(s, a); list.push([q[0] + q[1], 3, s, q]); } for (const f of w.fields || []) if (f.k === 'kite' || f.k === 'banner' || f.k === 'devil' || f.k === 'coat') list.push([f.x + f.y, 5, f]); } for (const i of run.items) list.push([i.x + i.y, 4, i]);
    for (const o of run.gates || []) list.push([o.x + o.y + 1.6, 12, o]); if (run.way) list.push([run.way.x + run.way.y, 13, run.way]);
    for (const f of laid) if (Next.front(f[0]) != null) list.push([Next.front(f[0]), 14, f]);
    poses.set(h, portal('me', h, run, dt, a, list)); for (const o of run.people || []) if (o.art || o.site != null) list.push([o.x + o.y, 11, o]);
    for (const m of run.marks) if (m.hang || m.rises) list.push([m.x + m.y + .2, 16, m]);
    list.sort((p, q) => p[0] - q[0]);
    for (const [, k, o, p] of list) {
      if (k === 0) { const [x, y] = iso(o, p), dx = o - hx, dy = p - hy, hide = dx + dy > 0 && dx + dy < 7 && Math.abs(dx - dy) < 2.6; c.globalAlpha = hide ? .4 : 1; c.imageSmoothingEnabled = !!land.fine; land.wall(c, o, p, x, y); c.globalAlpha = 1; }
      else if (k === 7) { const [x, y] = iso(o.x + .5, o.y + .5), i = prop(o.k), dx = o.x + .5 - hx, dy = o.y + .5 - hy; if (o.solid && land.ground) shade(x, y - 1, Math.min(26, (i?.width || 40) * .34)); c.globalAlpha = i?.height > 70 && dx + dy > 0 && dx + dy < i.height / 16 && Math.abs(dx - dy) < 2 ? .4 : 1; picture(c, o.k, x, y); c.globalAlpha = 1; }
      else if (k === 8) { const [x, y] = iso(o.x, o.y); shade(x, y - 1, 13); if (o.k === 'chest') picture(c, o.used ? 'chestopen' : 'chest', x, y); else { picture(c, o.used ? 'shrine' : SHRINE_ART[o.kind], x, y); if (!o.used && time % .5 < .25) { c.fillStyle = '#efe6d6'; bit(near0(x + Math.sin(time * 9 + o.x) * 12), near0(y - 20 - (time * 30 + o.y * 7) % 34), ink ? 2 : 1, 2); } } if (!o.used && Math.hypot(o.x - hx, o.y - hy) < 6) text(o.k === 'chest' ? 'Chest' : SHRINE_TEXT[o.kind][0], x, y - (o.k === 'chest' ? 38 : 62), 16, '#ffbe54'); }
      else if (k === 1 && o.odd === 'rival' && o.cls) { const [x, y] = iso(...p), f = { ...o, gear: { weapon: { b: o.look || 0 } }, key: 'rival', odd: null, mods: null, roll: 0, dead: 0, act: o.act && { id: 'basic', t: o.act.t, at: o.act.at, len: o.act.at + 8 } }; c.strokeStyle = '#ff5a72'; c.lineWidth = 2; oval(x, y, .5); c.stroke(); actor(f, x, y, true, g); if (o.wake) { const w = 34, bx = Math.round(x - w / 2), by = Math.round(y - 70); c.fillStyle = '#161016'; c.fillRect(bx - 1, by - 1, w + 2, 6); c.fillStyle = '#ff5a72'; c.fillRect(bx, by, Math.round(w * Math.max(0, o.hp / o.max)), 4); level(o, x, y - 73, g); ails(o, x, y - 89); } drawPlate(o2, o, x, y - (o.wake ? 90 : 74), W / Z); }
      else if (k === 1 || k === 2) { const [x, y] = iso(...p), away = o.fx + o.fy < 0; if (k === 2 && away) slash(o, x, y, a); actor(o, x, y, k === 2, g); if (k === 2 && !away) slash(o, x, y, a); }
      else if (k === 3) { const [x, y0] = iso(...p), y = y0 - 22, col = EL[o.el]; if (o.arrow) loosed(o, p, x, y0, h); else if (o.own && o.how === 'needle') { const an = Math.atan2((o.vx + o.vy) * TH, (o.vx - o.vy) * TW); c.save(); c.translate(x, y); c.rotate(an); c.lineCap = 'round'; for (const [w, l, cc] of [[5, 15, '#4aa8d855'], [2.4, 12, '#d8f4ff']]) { c.strokeStyle = cc; c.lineWidth = w; c.beginPath(); c.moveTo(-l, 0); c.lineTo(6, 0); c.stroke(); } c.restore(); } else if (o.own && o.el === 'phys' && o.how !== 'basic') { c.save(); c.translate(x, y); c.rotate(time * 22); line('#6d4a36', 3, 0, 10, 0, -10); blob('#c5ccd1', () => { c.moveTo(0, -11); c.lineTo(9, -13); c.lineTo(9, -2); c.lineTo(0, -5); }); c.restore(); } else if (o.el === 'phys' && !o.own) { const an = Math.atan2((o.vx + o.vy) * TH, (o.vx - o.vy) * TW); c.save(); c.translate(x, y); c.rotate(an); line('#d9c9a0', 1.8, -11, 0, 8, 0); c.restore(); } else { c.globalCompositeOperation = 'lighter'; if (o.own && o.how === 'basic') bolt(o, x, y, col); const r = c.createRadialGradient(x, y, 0, x, y, 15); r.addColorStop(0, '#fff'); r.addColorStop(.35, col); r.addColorStop(1, col + '00'); c.fillStyle = r; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; } }
      else if (k === 9) { const [x, y] = iso(...p), col = MATES[o.who % MATES.length]; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 20, 10, 0, 0, 7); c.stroke(); const away = o.hero.fx + o.hero.fy < 0; if (away) slash(o.hero, x, y, a); actor(o.hero, x, y, true, g); if (!away) slash(o.hero, x, y, a); const top = Math.round(y - 84), n = Math.round(30 * Math.max(0, Math.min(1, o.hero.hp / o.hero.max))); if (!o.dead) { c.fillStyle = '#161016'; c.fillRect(Math.round(x) - 16, top, 32, 5); c.fillStyle = '#d6524a'; c.fillRect(Math.round(x) - 15, top + 1, n, 3); } text(o.dead ? `${o.name} has fallen` : o.name, x, top - 5, 16, col); }
      else if (k === 10) { const [x, y] = iso(o.x, o.y); c.save(); p(c, x, y, o); c.restore(); }
      else if (k === 12) { // a gateway to another zone, lit once it can be used
        const [x, y] = iso(o.x, o.y), open = run.town || gateOpen(g, o), name = o.deep && !o.chart ? RIFT_TEXT.gate : o.to < 0 ? PLACES.town : PLACES.gate(ZONES[o.to].name), art = 'exit-' + (run.town ? 'town' : ZONES[run.z].theme), far = Math.hypot(o.x - hx, o.y - hy);
        if (open) { c.save(); c.globalCompositeOperation = 'lighter'; const G = c.createRadialGradient(x, y, 0, x, y, 60); G.addColorStop(0, `rgba(255,190,84,${.3 + Math.sin(time * 2) * .08})`); G.addColorStop(1, 'rgba(255,190,84,0)'); c.fillStyle = G; c.scale(1, .5); c.beginPath(); c.arc(x, y * 2, 60, 0, 7); c.fill(); c.restore(); }
        picture(c, art, x, y, null, '', o.side === 'w'); if (far < 13) text(name, x, y - 108, 18, open ? '#ffd98a' : '#a79fae');
      }
      else if (k === 13) {
        const [x, y] = iso(o.x, o.y), s = sheet('waypoint'); shade(x, y, 14); if (run.fresh) { if (trip) run.woke = time; run.woke ??= time; } const q = run.fresh ? (time - run.woke) * 12 : 1e9, own = s?.states['idle-' + g.hero.cls] ? '-' + g.hero.cls : '', st = s && (q < s.states.wake.frames ? 'wake' : 'idle');
        if (s) figure(c, x, y, { name: 'waypoint', state: st + own, frame: st === 'wake' ? Math.floor(q) : Math.floor(time * (s.states.idle.fps || 8)) }); if (Math.hypot(o.x - hx, o.y - hy) < 3.5) text(PLACES.way, x, y - (s ? s.height + 8 : 96), 17, '#ffd98a');
      }
      else if (k === 11) {
        const [x, y] = iso(o.x, o.y), s = sheet(o.art); if (o.site != null) { if (g.input.target === o.id) { c.strokeStyle = '#ffd75e'; c.lineWidth = 2; oval(x, y, .5); c.stroke(); } if (Math.hypot(o.x - hx, o.y - hy) < 9) text(o.name || (o.site ? HOME_TEXT[o.id].name : `${HOME_TEXT[o.id].name}, in ruins`), x, y - (o.up || 96), 17, o.site ? '#f0dcae' : '#a79fae'); continue; } if (!s) continue; shade(x, y, o.who === 'portal' ? 24 : 13); if (g.input.target === o.id) { c.strokeStyle = '#ffd75e'; c.lineWidth = 2; oval(x, y, .5); c.stroke(); }
        const own = o.who === 'portal' && PORTALS[g.hero.cls]; if (own) { const q = { phase: 'cast', q: .89, b: 0, arm: 'axe', dir: 1, dx: 0, dy: 0, spin: calm ? 0 : time * 2.5, jolt: 0, time: calm ? 0 : time, seed: 7, calm }; own.back(c, x, y, q); own.front(c, x, y, q); }
        else figure(c, x, y, { name: o.art, state: 'idle', frame: Math.floor(time * s.states.idle.fps + o.x * 5), flip: o.flip }); text(TOWNSFOLK[o.who], x, y - (own ? Math.max(s.height, 128) : s.height) - 8, 17, '#f0dcae');
      }
      else if (k === 14) Next.stand(kit, o, time, a);
      else if (k === 16) hanging(c, o, iso(o.x, o.y), a, time, picture);
      else if (k === 16) { const [x, y] = iso(o.x, o.y), q = stirred(o); shade(x, y - 1, 13); picture(c, Math.floor(o.x) % 2 ? 'frozenlord' : 'frozenlady', x + (q ? Math.sin(time * 45) * 2.5 * q : 0), y); } // a guest who begins to shake is waking
      else if (k === 15) { // a rare surprise that stands in the zone
        const [x, y] = iso(o.x, o.y), s = o.k === 'merchant' && sheet('merchant'), far = Math.hypot(o.x - hx, o.y - hy), up = { door: 74, grave: 60, merchant: (s?.height || 60) + 8 }[o.k]; shade(x, y, o.k === 'merchant' ? 13 : 20); c.globalAlpha = o.k === 'door' && o.used ? .45 : 1;
        if (s) figure(c, x, y, { name: 'merchant', state: 'idle', frame: Math.floor(time * s.states.idle.fps), tint: ['#8fa6d8', 'multiply'] }); else picture(c, { door: 'sealed', grave: 'grave', hoarder: 'burrow' }[o.k], x, y); c.globalAlpha = 1;
        if (!o.used && time % .5 < .3) { c.fillStyle = '#ff9be6'; for (const q of [0, 2.1, 4.2]) bit(near0(x + Math.sin(time * 2 + q) * 24), near0(y - 14 - (time * 26 + q * 17) % 44), ink ? 3 : 1, 2); } if (up && far < 9 && !o.over) text({ door: 'Sealed door', grave: 'Old grave', merchant: 'Lost merchant' }[o.k], x, y - up, 17, '#ff9be6');
      }
      else if (k === 6) { const [x, y] = iso(...p); hired(o, x, y, g); }
      else if (k === 5) {
        const [x, y] = iso(o.x, o.y);
        if (o.k === 'devil') whirl(o); else if (o.k === 'coat') Turns.coat(kit, o, time); else if (o.k === 'banner') { line('#6b4a34', 3, x, y, x, y - 58); const w = Math.sin(time * 3) * 3; blob('#b5342f', () => { c.moveTo(x, y - 57); c.quadraticCurveTo(x + 14, y - 60 + w, x + 26, y - 54 + w); c.lineTo(x + 20, y - 44 + w); c.lineTo(x + 26, y - 34 + w); c.quadraticCurveTo(x + 12, y - 38 + w, x, y - 34); }); }
        else { const yy = y - 74 + Math.sin(time * 3 + o.i) * 5; c.strokeStyle = '#dfe9ee88'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x - 10, yy + 34, x - 4, y - 30); c.stroke(); blob('#6b7fd0', () => { c.moveTo(x, yy - 15); c.lineTo(x + 13, yy - 2); c.lineTo(x, yy + 15); c.lineTo(x - 13, yy - 2); }); c.strokeStyle = '#fff3b8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 2, yy - 8); c.lineTo(x - 3, yy); c.lineTo(x + 3, yy); c.lineTo(x - 2, yy + 8); c.stroke(); }
      }
      else { // something on the ground: its slot's icon, with the glow of its rarity
        const [x, y] = iso(o.x, o.y), f = Math.min(1, o.t / 6), yy = y - Math.sin(f * 3.14) * 22 - 8, it = o.it, col = it?.word ? '#ff45c0' : RAR[it?.rar || 0]; if (it && show && !show(it)) continue; shade(x, y, 8); if (o.stays && it?.rar && g.bag.length >= bagSize(g)) text('Bag full', x, y + 16, 15, '#ff9a7a');
        if (it?.rar > 1) { const r = c.createLinearGradient(0, y - 150, 0, y); r.addColorStop(0, col + '00'); r.addColorStop(1, col + 'bb'); c.fillStyle = r; c.fillRect(x - 5, y - 150, 10, 150); }
        const st = o.stone && STONE[o.stone]; drawDrop(c, it || st?.pic || (o.chart ? 'map' : 'flask'), x, yy, st || o.chart ? 22 : 20, st ? 2 : o.chart ? o.chart.rar : it?.rar || 0, time, K); if (it) motes(c, it, x, yy, time); if (o.chart) tag(chartName(o.chart), x, yy - 14, 16, RAR[o.chart.rar]); if (st) tag(st.name, x, yy - 14, 16, st.col); if (it && (it.rar || Math.hypot(o.x - hx, o.y - hy) < 3)) tag(it.hid ? unnamed(it) : it.name, x, yy - 14, 16, col);
      }
    }
    for (const e of fx) {
      e.t += dt; const q = e.t / e.d; if (q < 0 || q > 1) continue;
      const [x, y] = e.hero ? iso(hx, hy) : iso(e.x, e.y);
      if (e.k === 'num') text(e.s, x + e.j, y - 54 - q * 26, e.big ? 26 : 19, e.col, q < .6 ? 1 : (1 - q) / .4);
      else if (e.k === 'fall') { const n = sheet(e.kind) ? e.kind : MONSTERS[e.kind].art === 'archer' ? 'thorn' : MONSTERS[e.kind].art; if (sheet(n) && (e.t * 24 | 0) % 2 === 0) figure(c, x, y + q * 4, { name: n, state: 'walk', frame: 0, flip: 0, alpha: 1 - q, tint: ['#efe6d6', 'source-over'] }); }
      else if (e.k === 'dot') { c.globalAlpha = 1 - q; c.fillStyle = e.col; bit(x + e.vx * e.t, y - 22 + e.vy * e.t + 190 * e.t * e.t, 3); c.globalAlpha = 1; }
      else if (e.k === 'gust') { const [bx, by] = iso(e.to.x, e.to.y); c.save(); c.globalAlpha = 1 - q; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const w = Math.sin(q * 6 + i * 2) * 7, h = 12 + i * 11; c.strokeStyle = i === 1 ? '#b9a6ff' : '#cfe9f2'; c.lineWidth = (i === 1 ? 4 : 2.5) * (1 - q); c.beginPath(); c.moveTo(x + (bx - x) * q, y + (by - y) * q - h); c.quadraticCurveTo((x + bx) / 2, (y + by) / 2 - h + w - 8, bx, by - h); c.stroke(); } c.restore(); }
      else if (e.k === 'ring') { c.globalAlpha = 1 - q; c.strokeStyle = e.col; c.lineWidth = 6 * (1 - q) + 1; oval(x, y, e.r * (.25 + (e.in ? 1 - q : q) * .75)); c.stroke(); c.globalAlpha = 1; }
      else if (e.k === 'sky') { c.globalAlpha = 1 - q; jag([x + 24, y - 420], [x, y], e.seed, 7, 26); c.globalAlpha = 1; }
      else if (e.k === 'fly') { const [tx, ty] = iso(...e.to), an = Math.atan2(ty - y, tx - x); c.save(); c.translate(x + (tx - x) * q, y + (ty - y) * q - (e.col ? 24 : aim(52, q))); c.rotate(an); if (e.col) { c.fillStyle = e.col; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); } else line('#e6d9b0', 1.8, -10, 0, 8, 0); c.restore(); }
      else if (e.k === 'zig') { const [tx, ty] = iso(...e.to); c.globalAlpha = 1 - q; jag([x, y - 74], [tx, ty - 22], e.seed, 3, 9); c.globalAlpha = 1; }
    }
    fx = fx.filter(e => e.t < e.d);
    c.setTransform(canvas.d, 0, 0, canvas.d, 0, 0);
    // Light falls off towards the edges of what the hero can see.
    const sx = W / 2 + (tx - cam[0]) * Z, sy = H * .54 + (ty - cam[1]) * Z, l = c.createRadialGradient(sx, sy, 110 * Z, sx, sy, Math.max(W, H) * .78); l.addColorStop(0, DARK + '00'); l.addColorStop(.5, DARK + '55'); l.addColorStop(1, DARK + 'f2'); c.fillStyle = l; c.fillRect(0, 0, W, H);
    if (h.hp < s30(g)) { const v = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, Math.max(W, H) * .65); v.addColorStop(0, '#b0202000'); v.addColorStop(1, '#b0202077'); c.fillStyle = v; c.fillRect(0, 0, W, H); }
  }
  const s30 = g => (g.d ? g.d.maxHp : 0) * .3;
  // From a point on the canvas to a place in the zone.
  function world(px, py) { const x = (px - W / 2) / Z + cam[0], y = (py - H * .54) / Z + cam[1]; return { x: (x / TW + y / TH) / 2, y: (y / TH - x / TW) / 2 }; }
  function under(g, px, py) { // the enemy whose body is under the pointer
    if (g.town?.place) { let who = null, near = 1e9; for (const o of g.town.place.people) { const [x, y] = iso(o.x, o.y), sx = (x - cam[0]) * Z + W / 2, sy = (y - cam[1]) * Z + H * .54, dx = Math.abs(px - sx), up = sy - py, big = o.who === 'portal'; if (dx < (big ? 40 : 22) * Z + 6 && up > -14 && up < (big ? 105 : 84) * Z && dx < near) { near = dx; who = o; } } const q = world(px, py), road = g.town.place.people.find(o => o.who === 'road'); return who || (Math.hypot(road.x - q.x, road.y - q.y) < 2.2 ? road : null); }
    let b = null, bd = 1e9; for (const m of g.run?.mons || []) if (m.hp > 0) { const [x, y] = iso(m.x, m.y), sx = (x - cam[0]) * Z + W / 2, sy = (y - cam[1]) * Z + H * .54, tall = (m.kind === 'stag' ? 165 : ['toll', 'founder', 'stag'].includes(m.kind) ? 105 : m.kind === 'gnaw' ? 20 : 50) * Z, dx = Math.abs(px - sx), up = sy - py; if (dx < (m.kind === 'stag' && up > 62 * Z ? 70 : ['toll', 'founder', 'stag'].includes(m.kind) ? 40 : 20) * Z + 6 && up > -14 && up < tall + 8 && dx < bd) { bd = dx; b = m; } } if (b || !g.run) return b;
    const q = world(px, py), way = g.run.way, sees = (o, r, up) => { const [x, y] = at(o.x, o.y); return Math.abs(px - x) < r * Z && y - py > -16 * Z && y - py < up * Z; }; if (way && sees(way, 20, 104)) return { id: 'way', who: 'way', ...way };
    const o = (g.run.gates || []).find(o => sees(o, 48, 95) || Math.hypot(o.x - q.x, o.y - q.y) < 1.2); return o ? { id: 'gate' + o.to, who: 'gate', to: o.to, x: o.x, y: o.y } : null;
  }
  // Where a spot on the ground is on the page, for labels that follow someone.
  const at = (x, y) => { const [a, b] = iso(x, y); return [(a - cam[0]) * Z + W / 2, (b - cam[1]) * Z + H * .54]; };
  const high = (m, py) => at(m.x, m.y)[1] - py > 62 * Z;
  return { frame, events, world, under, high, at, minimap, filter: f => { show = f; } };
}
