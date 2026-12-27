// Music and sound effects, all made in code as they play. There are no sound files.
//   play(event)              an event from the game, such as { k: 'hit', crit: true }, or { k: 'tap' } from the page
//   music(place, heat)       'heath', 'wood', 'crypt', 'tower', 'town' or null. heat from 0 to 1 brings in the drums
//   volume({ music, effects })  each from 0 to 1. 0 turns it off
let ac = null, out = null, tune = null, fx = null, hall = null, hiss = null, timer = 0; const level = { music: .5, effects: .6 }, last = {};
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Builds everything on a context, so a test can render it without speakers.
export function build(c) {
  ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(c.destination); tune = c.createGain(); fx = c.createGain(); tune.connect(out); fx.connect(out);
  // A stone room: noise that dies away.
  const n = c.sampleRate * 2.6 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .35; d[i] = low * (1 - i / n) ** 3.2; } }
  hall = c.createConvolver(); hall.buffer = b; const wet = c.createGain(); wet.gain.value = .55; hall.connect(wet); wet.connect(out);
  hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; volume({});
}
export function volume(v) { for (const k of ['music', 'effects']) if (v[k] != null) level[k] = clamp(+v[k] || 0, 0, 1); if (!ac) return; tune.gain.setTargetAtTime(level.music ** 1.6 * 1.5, ac.currentTime, .05); fx.gain.setTargetAtTime(level.effects ** 1.6 * 2.6, ac.currentTime, .02); }

// ---------- instruments ----------
function voice(at, len, peak, attack, to, echo = 0) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(to); if (echo) { const s = ac.createGain(); s.gain.value = echo; g.connect(s); if (to === tune) { const m = ac.createGain(); m.gain.value = level.music; s.connect(m); m.connect(hall); } else { const m = ac.createGain(); m.gain.value = level.effects; s.connect(m); m.connect(hall); } } return g; }
function osc(type, f, at, len, to, glide) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), at + len); o.connect(to); o.start(at); o.stop(at + len + .05); return o; }
function noise(at, len, to, type, f, q = 1, glide) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(); s.buffer = hiss; s.loop = true; l.type = type; l.frequency.setValueAtTime(f, at); l.Q.value = q; if (glide) l.frequency.exponentialRampToValueAtTime(glide, at + len); s.connect(l); l.connect(to); s.start(at, Math.random() * 1.5); s.stop(at + len + .05); }
// A bronze bell: the overtones of a real one don't line up, which gives it its sour shimmer.
function bell(f, at, len, v, to = tune) { for (const [m, a, l] of [[.5, .5, 1], [1, 1, .8], [1.19, .55, .6], [1.5, .3, .5], [2, .45, .45], [2.74, .22, .28], [4.1, .1, .15]]) osc('sine', f * m, at, len * l, voice(at, len * l, v * a, .004, to, .5)); }
function pluck(f, at, v, wood) { const len = wood ? .5 : 1.1; osc('triangle', f, at, len, voice(at, len, v, .003, tune, .45)); osc('sine', f * (wood ? 3.9 : 2), at, len * .25, voice(at, len * .25, v * .4, .002, tune)); }
function pad(f, at, len, v, dark) { const g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = dark; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + len * .4); g.gain.linearRampToValueAtTime(.0001, at + len * 1.15); l.connect(g); g.connect(tune); const s = ac.createGain(); s.gain.value = .4 * level.music; g.connect(s); s.connect(hall); for (const d of [-5, 4]) { const o = osc('sawtooth', f, at, len * 1.15, l); o.detune.value = d; } }
function reed(f, at, len, v) { const g = voice(at, len, v, .05, tune, .3), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1500; l.connect(g); osc('square', f, at, len, l).detune.value = 6; osc('triangle', f, at, len, l); }
function drum(at, v, f = 70) { osc('sine', f * 1.7, at, .35, voice(at, .35, v, .003, tune, .25), f * .6); noise(at, .06, voice(at, .06, v * .25, .002, tune), 'lowpass', 900); }
function tick(at, v) { noise(at, .05, voice(at, .05, v, .001, tune), 'bandpass', 2600, 3); }

// ---------- music ----------
// Each place has its own scale, chords (as steps of the scale), and a tune of four phrases, written as [step, beats]. null rests.
const PLACES = {
  heath: { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], beat: 1.02, chords: [0, 5, 3, 4], tune: [[[4, 2], [2, 1], [0, 3], [null, 2]], [[4, 2], [5, 1], [2, 3], [null, 2]], [[7, 1.5], [5, 1.5], [4, 2], [2, 3]], [[1, 2], [0, 4], [null, 2]]], lead: 'bell', dark: 420, wind: .02 },
  wood: { root: 45, scale: [0, 1, 3, 5, 7, 8, 10], beat: .56, chords: [0, 1, 0, 6], tune: [[[7, 1], [8, 1], [7, 1], [4, 2], [null, 3]], [[7, 1], [5, 1], [4, 1], [1, 2], [null, 3]], [[4, 1], [5, 1], [8, 2], [7, 1], [null, 3]], [[3, 1], [1, 1], [0, 3], [null, 3]]], lead: 'wood', dark: 360, wind: .012, pulse: true },
  crypt: { root: 48, scale: [0, 2, 3, 5, 7, 8, 11], beat: .92, chords: [0, 3, 5, 4], tune: [[[9, 1], [7, 3], [null, 4]], [[8, 1], [6, 3], [null, 4]], [[4, 1], [6, 1], [7, 2], [null, 4]], [[2, 2], [0, 2], [null, 4]]], lead: 'drip', dark: 300, wind: .008 },
  tower: { root: 41, scale: [0, 1, 3, 5, 6, 8, 10], beat: .4, chords: [0, 0, 1, 4], tune: [[[7, 2], [8, 1], [7, 1], [4, 4]], [[7, 2], [9, 1], [8, 1], [5, 4]], [[4, 1], [5, 1], [7, 1], [8, 1], [9, 4]], [[8, 2], [5, 2], [7, 4]]], lead: 'horn', dark: 520, wind: .014, drums: true, toll: true },
  town: { root: 55, scale: [0, 2, 4, 5, 7, 9, 10], beat: .5, chords: [0, 3, 6, 0], tune: [[[4, 1], [5, .5], [4, .5], [2, 2], [0, 1], [2, 1], [4, 2]], [[5, 1], [4, .5], [2, .5], [3, 2], [1, 1], [3, 1], [null, 2]], [[6, 1], [5, 1], [4, 1], [6, 1], [8, 2], [7, 2]], [[4, 1], [2, 1], [1, 1], [2, 1], [0, 3], [null, 1]]], lead: 'reed', dark: 700, wind: 0, sway: true },
};
let place = null, heat = 0, next = 0, bar = 0;
const note = (p, step, up = 0) => hz(p.root + 12 * (Math.floor(step / 7) + up) + p.scale[((step % 7) + 7) % 7]);
// One phrase of eight beats: chord, bass, tune, and drums when there is fighting.
function phrase(p, at) {
  const b = p.beat, len = 8 * b, root = p.chords[(bar >> 1) % 4], rest = bar % 16 >= 12, q = bar % 4;
  if (bar % 2 === 0) for (const s of [0, 2, 4]) pad(note(p, root + s), at, len * 2, .03, p.dark * 1.7 * (1 + heat * .5)); osc('sine', note(p, root, -1), at, len, voice(at, len * 1.05, .055, .2, tune));
  if (p.wind) noise(at, len, voice(at, len * 1.1, p.wind, len * .5, tune), 'bandpass', 380 + 200 * Math.random(), .8, 300 + 500 * Math.random());
  if (!rest) { let t = at; const lift = bar % 8 >= 4 && q === 2 ? 1 : 0; for (const [s, n] of p.tune[q]) { if (s !== null) { const f = note(p, s, p.lead === 'horn' ? 0 : 1), soft = .85 + Math.random() * .3; if (p.lead === 'bell') bell(f, t, 3.6, .09 * soft); else if (p.lead === 'wood') pluck(f, t, .22 * soft, true); else if (p.lead === 'drip') { pluck(note(p, s, 2), t, .15 * soft); pluck(note(p, s, 2), t + b * .75, .05); } else if (p.lead === 'reed') { reed(f, t, n * b * .95, .06 * soft); if (lift) pluck(f * 2, t, .03); } else pad(f, t, n * b * 1.1, .11, 1500); } t += n * b; } }
  if (p.pulse) for (let i = 0; i < 8; i++) pluck(note(p, root + [0, 4, 2, 4][i % 4]), at + i * b, i % 4 ? .05 : .08, true);
  if (p.sway) for (let i = 0; i < 8; i += 2) { pluck(note(p, root, 0), at + i * b, .06); pluck(note(p, root + 2, 0), at + (i + 1) * b, .035); pluck(note(p, root + 4, 0), at + (i + 1.5) * b, .025); }
  if (p.toll && bar % 4 === 0) bell(hz(p.root + 12), at, 6, .09);
  const k = p.drums ? Math.max(.6, heat) : heat; if (k > .15) { const step = b > .7 ? b / 2 : b, n = Math.round(len / step); for (let i = 0; i < n; i++) { const t = at + i * step; if ([0, 3, 6].includes(i % 8)) drum(t, .3 * k, i % 8 ? 78 : 62); else if (k > .5 && i % 2) tick(t, .05 * k); } }
  bar++; return len;
}
function run() { if (!ac || !place || ac.state !== 'running') return; if (next < ac.currentTime - .2) next = ac.currentTime + .1; while (next < ac.currentTime + 1.2) next += phrase(PLACES[place], next); }
export function music(where, h = 0) { heat += (clamp(h, 0, 1) - heat) * .5; const to = PLACES[where] ? where : null; if (to === place) return; place = to; bar = 0; if (ac) { const t = ac.currentTime, old = tune; old.gain.setTargetAtTime(.0001, t, .5); setTimeout(() => old.disconnect(), 4000); tune = ac.createGain(); tune.gain.setValueAtTime(level.music ** 1.6 * 1.5, t); tune.connect(out); next = t + .6; } }

// ---------- effects ----------
const HITS = { phys: 'low', fire: 'fire', cold: 'ice', storm: 'zap' };
const SPELLS = { needle: 'ice', hail: 'ice', drench: 'ice', surge: 'zap', seeds: 'zap', burst: 'zap', bolt: 'zap', front: 'zap', kite: 'zap', tail: 'wind', clear: 'wind', coat: 'wind', step: 'wind', roar: 'shout', dread: 'shout', banner: 'shout', brand: 'fire', stomp: 'quake', charge: 'zap' };
const e = (len, v, a = .003, echo = 0, d = 0) => [ac.currentTime + d, len, voice(ac.currentTime + d, len, v, a, fx, echo)];
const S = {
  low(v = 1) { let [t, l, g] = e(.13, .32 * v); osc('sine', 150, t, l, g, 55); [t, l, g] = e(.05, .16 * v, .001); noise(t, l, g, 'bandpass', 1500 + Math.random() * 700, 1); },
  fire(v = 1) { const [t, l, g] = e(.32, .16 * v, .01); noise(t, l, g, 'lowpass', 1900, .7, 260); },
  ice(v = 1) { for (let i = 0; i < 3; i++) { const [t, l, g] = e(.22, .05 * v, .002, .3, i * .025); osc('sine', 1700 + Math.random() * 1500, t, l, g); } },
  zap(v = 1) { const [t, l, g] = e(.16, .11 * v, .002, .15); noise(t, l, g, 'highpass', 2600, .8, 900); osc('sawtooth', 700 + Math.random() * 500, t, .07, voice(t, .07, .03 * v, .002, fx), 160); },
  wind(v = 1) { const [t, l, g] = e(.4, .16 * v, .12); noise(t, l, g, 'bandpass', 500, 1.2, 1500); },
  shout() { const [t, l, g] = e(.55, .13, .05, .4); osc('sawtooth', 135, t, l, g, 90); osc('sawtooth', 202, t, l, g, 128); },
  quake() { let [t, l, g] = e(.6, .5, .004, .2); osc('sine', 95, t, l, g, 28); [t, l, g] = e(.4, .2, .004); noise(t, l, g, 'lowpass', 600, .7, 90); },
};
const chime = (list, gap, v, len = .8) => list.forEach((n, i) => { const [t, l, g] = e(len, v, .004, .5, i * gap); osc('sine', hz(n), t, l, g); osc('triangle', hz(n) * 2, t, l * .4, voice(t, l * .4, v * .25, .003, fx)); });
const PLAY = {
  hit: v => { S[HITS[v.el] || 'low'](v.crit ? 1.5 : .8); if (v.crit) chime([88], 0, .03, .2); }, cast: v => v.id === 'portal' ? portal() : v.id === 'basic' ? swing(.05) : S[SPELLS[v.id]]?.(1) ?? swing(.1),
  miss: () => swing(.05), block: () => clang(.07), ouch: () => { const [t, l, g] = e(.2, .22, .004); osc('triangle', 170, t, l, g, 70); noise(t, .08, voice(t, .08, .1, .002, fx), 'lowpass', 700); },
  die: () => { const [t, l, g] = e(.3, .34, .01); noise(t, l, g, 'lowpass', 900, 1, 140); }, dodge: () => S.wind(.9), step: () => S.wind(.5), slip: () => S.wind(.4), perfect: () => { S.wind(.6); chime([81, 88, 93], .05, .06, .6); },
  drop: v => [null, () => chime([79], .05, .06, .3), () => chime([74, 81, 86], .08, .06), () => { chime([67, 74, 79, 83, 91], .09, .09, 1.6); bell(hz(55), ac.currentTime, 2.4, .08, fx); }][v.rar]?.(), loot: () => { const [t, l, g] = e(.06, .05, .002); osc('triangle', 900, t, l, g, 1300); },
  gold: () => chime([96, 100], .04, .025, .15), flask: () => { for (let i = 0; i < 4; i++) { const [t, l, g] = e(.09, .1, .01, 0, i * .09); osc('sine', 300 + i * 45, t, l, g, 480 + i * 60); } }, flaskgain: () => chime([84, 91], .07, .035, .3), ring1: () => bell(hz(65), ac.currentTime, 1.4, .06, fx), waypoint: () => { bell(hz(62), ac.currentTime, 3, .12, fx); chime([74, 81], .2, .05, 1.2); }, shut: () => S.low(.6), flaskdrop: () => chime([84], 0, .03, .2),
  level: () => chime([62, 69, 74, 78, 86], .1, .09, 1.4), quest: () => chime([62, 66, 69, 74], .12, .08, 1.4), shrine: () => chime([74, 81, 88], .14, .06, 1.8), chest: () => { S.low(.7); clang(.05); chime([72, 79], .1, .04); },
  bell: () => { bell(hz(41), ac.currentTime, 4, .28, fx); bell(hz(53), ac.currentTime, 2.4, .08, fx); }, ring: () => bell(hz(41), ac.currentTime, 4, .25, fx), land: () => S.quake(), thud: () => S.low(1.2), blast: () => { S.quake(); S.fire(1.2); }, oil: () => S.fire(1), sky: () => { S.zap(1.6); S.quake(); }, arc: () => S.zap(.6), arrow: () => swing(.06), taunt: () => { clang(.08); S.shout(); },
  fall: () => { chime([57, 53, 50, 45], .22, .1, 1.6); }, allyfall: () => chime([60, 56, 53], .16, .06), cleared: () => chime([62, 65, 69, 74], .13, .07, 1.3), victory: () => { chime([50, 57, 62, 66, 69, 74, 81], .16, .1, 2.6); bell(hz(50), ac.currentTime + 1.1, 5, .16, fx); }, named: () => { bell(hz(48), ac.currentTime, 3, .13, fx); bell(hz(49), ac.currentTime + .25, 3, .08, fx); }, open: () => chime([69, 74], .12, .06),
  mend: () => chime([79, 86], .06, .04, .5), rinse: () => { S.wind(.6); chime([86, 91, 98], .07, .025, .7); }, gust: () => S.wind(1), freeze: () => chime([98, 103, 110], .03, .03, .4),
  no: () => { const [t, l, g] = e(.1, .06, .003); osc('square', 150, t, l, g, 110); }, worn: () => clang(.05), pushed: () => S.wind(.3), tap: () => { const [t, l, g] = e(.035, .05, .001); osc('triangle', 620, t, l, g, 480); }, buy: () => chime([96, 100, 103], .05, .03, .2), equip: () => clang(.12), talk: () => { const [t, l, g] = e(.12, .05, .01); osc('triangle', 260, t, l, g, 330); }, travel: () => travel(), town: () => travel(), back: () => travel(),
};
function swing(v) { const [t, l, g] = e(.15, v * 1.6, .03); noise(t, l, g, 'bandpass', 1800, 1.4, 600); }
function clang(v) { for (const f of [1210, 1730, 2590]) { const [t, l, g] = e(.22, v * .5, .001, .2); osc('triangle', f * (.97 + Math.random() * .06), t, l, g); } }
// The portal wakes over four seconds: a rising hum with small bells. The trip itself is one deep rush.
function portal() { const [t, l, g] = e(4, .12, 3.2, .4); osc('sawtooth', 55, t, l, g, 110); noise(t, 4, voice(t, 4, .05, 3.4, fx), 'bandpass', 300, 2, 1600); [62, 69, 74, 77].forEach((n, i) => bell(hz(n), t + .5 + i * .85, 2, .03, fx)); }
function travel() { const [t, l, g] = e(1.3, .3, .5, .6); noise(t, l, g, 'lowpass', 200, 1, 2600); osc('sine', 60, t, l, voice(t, l, .25, .55, fx), 180); bell(hz(57), t + .6, 2.6, .1, fx); }
// Sounds that come thick and fast are thinned out, so a crowd doesn't turn into noise.
const GAP = { mend: 400, freeze: 150, hit: 55, miss: 110, die: 70, drop: 60, loot: 90, block: 120, ouch: 130, cast: 60, arc: 90, thud: 120, land: 200, bell: 700, no: 150, blast: 120, arrow: 80, gold: 80, town: 1500, back: 1500, travel: 1500 };
export function play(v) { if (!ac || ac.state === 'suspended' || !level.effects || !own(v.k)) return; const now = ac.currentTime * 1000, id = v.k; if (now - (last[id] ?? -1e9) < (GAP[id] || 40)) return; last[id] = now; PLAY[id](v); }
const own = k => Object.prototype.hasOwnProperty.call(PLAY, k);

// Browsers allow sound only after the first touch or key.
export function wake() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; build(new C()); next = ac.currentTime + .3; timer ||= setInterval(run, 250); } if (ac.state !== 'running') ac.resume(); }
if (typeof document !== 'undefined') { for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, wake, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); }); }
// For tests: writes a stretch of music straight into the given context.
export function compose(where, from, len, h = 0) { place = where; heat = h; bar = 0; for (let t = from; t < from + len;) t += phrase(PLACES[where], t); }
