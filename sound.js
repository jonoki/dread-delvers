// Music and sound effects, all made in code as they play. There are no sound files.
//   play(event)              an event from the game, such as { k: 'hit', crit: true }, or { k: 'tap' } from the page
//   music(place, heat)       'heath', 'wood', 'crypt', 'tower', 'town' or null. heat from 0 to 1 brings in drums and opens the sound
//   volume({ music, effects })  each from 0 to 1. 0 turns it off
import { LOW_MUSIC } from './act2-music.js'; import { HUSH_MUSIC } from './act3-music.js';
import { SONGS } from './songs.js';
import { songBar } from './band.js';
let ac = null, out = null, tune = null, fx = null, hall = null, hiss = null, timer = 0; const level = { music: .5, effects: .6 }, last = {};
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Builds everything on a context, so a test can render it without speakers.
export function build(c) {
  ac = c; out = c.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(c.destination); fx = c.createGain(); fx.connect(out);
  // A stone room: noise that dies away.
  const n = c.sampleRate * 1.8 | 0, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * .35; d[i] = low * (1 - i / n) ** 3.2; } }
  hall = c.createConvolver(); hall.buffer = b; const wet = c.createGain(); wet.gain.value = .55; hall.connect(wet); wet.connect(out);
  patch(place ? step(PIECES[place]) * 3 : .4, !!SONGS[place]); hiss = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; volume({});
}
export function volume(v) { for (const k of ['music', 'effects']) if (v[k] != null) level[k] = clamp(+v[k] || 0, 0, 1); if (!ac) return; tune.gain.setTargetAtTime(level.music ** 1.6 * .75, ac.currentTime, .05); tune.room.gain.setTargetAtTime(level.music * .5, ac.currentTime, .05); fx.gain.setTargetAtTime(level.effects ** 1.6 * 2.6, ac.currentTime, .02); }

// ---------- instruments ----------
function voice(at, len, peak, attack, to, echo = 0) { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + len); g.connect(to); if (echo) { const s = ac.createGain(); s.gain.value = echo; g.connect(s); if (to === tune) { const m = ac.createGain(); m.gain.value = level.music; s.connect(m); m.connect(hall); } else { const m = ac.createGain(); m.gain.value = level.effects; s.connect(m); m.connect(hall); } } return g; }
function osc(type, f, at, len, to, glide) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, at); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), at + len); o.connect(to); o.start(at); o.stop(at + len + .05); return o; }
function noise(at, len, to, type, f, q = 1, glide) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(); s.buffer = hiss; s.loop = true; l.type = type; l.frequency.setValueAtTime(f, at); l.Q.value = q; if (glide) l.frequency.exponentialRampToValueAtTime(glide, at + len); s.connect(l); l.connect(to); s.start(at, Math.random() * 1.5); s.stop(at + len + .05); }
// A bronze bell: the overtones of a real one don't line up, which gives it its sour shimmer.
function bell(f, at, len, v, to = tune) { for (const [m, a, l] of [[.5, .5, 1], [1, 1, .8], [1.19, .55, .6], [1.5, .3, .5], [2, .45, .45], [2.74, .22, .28], [4.1, .1, .15]]) osc('sine', f * m, at, len * l, voice(at, len * l, v * a, .004, to, .5)); }
// A soft horn with plain overtones. Everything outside the two bell bosses uses it where a bell used to ring.
function horn(f, at, len, v, to = fx) { for (const [m, a, l] of [[.5, .5, 1], [1, 1, .85], [2, .3, .6], [3, .1, .4]]) osc('sine', f * m, at, len * l, voice(at, len * l, v * a, Math.min(.12, len * .1), to, .5)); }
// ---------- synths ----------
// All music instruments play into one bus: `dry` straight, `duck` dips with every kick, `echo` repeats in time with the beat, `room` goes to the hall.
let bus = null;
function patch(sec, warm) {
  const g = v => { const n = ac.createGain(); n.gain.value = v; return n; }; tune = g(level.music ** 1.6 * .75); tune.connect(out); const dry = g(1), duck = g(1), echo = g(1), room = g(.5), back = g(.38), d = ac.createDelay(2), l = ac.createBiquadFilter();
  let into = tune; if (warm) { const w = ac.createWaveShaper(); w.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) / 1.35); w.oversample = '2x'; w.connect(tune); into = w; } dry.connect(into); duck.connect(into); d.delayTime.value = sec; l.type = 'lowpass'; l.frequency.value = 2400; echo.connect(d); d.connect(l); l.connect(back); back.connect(d); l.connect(duck); room.connect(tune.room = g(level.music * .5)); tune.room.connect(hall); bus = { dry, duck, echo, room }; if (warm) bus.sides = [-.35, .35].map(x => { const s = ac.createStereoPanner(); s.pan.value = x; s.connect(duck); return s; });
}
const send = (n, to, v) => { const g = ac.createGain(); g.gain.value = v; n.connect(g); g.connect(to); };
// Two saws a little apart through a filter that opens and closes, the heart of the sound.
function synth(f, at, len, v, { type = 'sawtooth', apart = 7, from = 300, top = 2000, attack = .004, close = .25, q = 2, to = bus.duck, echo = 0, room = 0, wave = 0, slide = 0 } = {}) {
  const g = ac.createGain(), l = ac.createBiquadFilter(), end = at + len; l.type = 'lowpass'; l.Q.value = q; l.frequency.setValueAtTime(from, at); l.frequency.exponentialRampToValueAtTime(top, at + attack + .005); l.frequency.exponentialRampToValueAtTime(from, at + attack + .005 + close);
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + attack); g.gain.setValueAtTime(v, Math.max(at + attack, end - .06)); g.gain.linearRampToValueAtTime(.0001, end); l.connect(g); g.connect(to); if (echo) send(g, bus.echo, echo); if (room) send(g, bus.room, room);
  for (const d of apart ? [-apart, apart] : [0]) { const o = osc(type, slide || f, at, len, l); if (slide) o.frequency.exponentialRampToValueAtTime(f, at + Math.min(.06, len / 3)); o.detune.value = d; if (wave) { const lfo = ac.createOscillator(), a = ac.createGain(); lfo.frequency.value = 5.2; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(wave, at + Math.min(len, .5)); lfo.connect(a); a.connect(o.detune); lfo.start(at); lfo.stop(end + .05); } }
}
// A wide chord that breathes: each note once to the left and once to the right.
function pad(notes, at, len, v, bright) {
  const l = ac.createBiquadFilter(), g = ac.createGain(); l.type = 'lowpass'; l.Q.value = .6; l.frequency.setValueAtTime(bright * .55, at); l.frequency.linearRampToValueAtTime(bright, at + len * .6); l.frequency.linearRampToValueAtTime(bright * .5, at + len * 1.1);
  g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + len * .18); g.gain.setValueAtTime(v, at + len * .85); g.gain.linearRampToValueAtTime(.0001, at + len * 1.08); l.connect(g); g.connect(bus.duck); send(g, bus.room, .7);
  for (const side of [-1, 1]) { const p = ac.createStereoPanner(); p.pan.value = side * .7; p.connect(l); for (const n of notes) osc('sawtooth', hz(n), at, len * 1.1, p).detune.value = side * 9; }
}
function kick(at, v) { osc('sine', 165, at, .11, voice(at, .34, v, .002, bus.dry), 48); osc('sine', 50, at + .06, .25, voice(at + .05, .28, v * .8, .01, bus.dry), 42); bus.duck.gain.setTargetAtTime(.42, at, .006); bus.duck.gain.setTargetAtTime(1, at + .07, .09); }
// The big snare of the eighties: a crack, then a burst of hall that is cut short.
function snare(at, v) { osc('triangle', 210, at, .12, voice(at, .14, v * .7, .001, bus.dry), 150); noise(at, .2, voice(at, .2, v * .6, .001, bus.dry), 'bandpass', 1900, .6); const g = ac.createGain(); g.gain.setValueAtTime(v * .3, at); g.gain.setValueAtTime(v * .22, at + .17); g.gain.linearRampToValueAtTime(.0001, at + .22); g.connect(bus.dry); noise(at, .22, g, 'bandpass', 1100, .5); }
function hat(at, v, open) { const len = open ? .18 : .045; noise(at, len, voice(at, len, v, .001, bus.dry), 'highpass', 7500, .8); }
function tom(at, f, v) { osc('sine', f * 1.6, at, .3, voice(at, .32, v, .002, bus.dry), f); }

// ---------- music ----------
// Original synthwave, one piece for each place, in minor keys. A chord lasts two bars, four chords make a round and four rounds a piece.
// chords and tune are semitones above `root`. tune: [semitone, sixteenths] over the two bars of its chord, null rests.
// bass and arp: sixteen steps of a bar. bass: 1 low, 2 an octave up. arp: which note of the chord, counting on into the next octave.
const PLACES = {
  ...LOW_MUSIC, ...HUSH_MUSIC,
  // D minor, a night drive over burnt fields.
  heath: { bpm: 92, root: 50, bright: 1500, chords: [[0, 3, 7, 14], [-4, 0, 3, 7], [5, 8, 12, 15], [-5, -2, 2, 5]], bass: '1.1.1.121.1.1.12', arp: '0213021302130213', lead: 'glass',
    tune: [[[7, 6], [5, 2], [3, 4], [2, 4], [0, 8], [null, 8]], [[7, 6], [3, 6], [0, 12], [null, 8]], [[5, 6], [8, 6], [10, 4], [12, 8], [null, 8]], [[10, 6], [7, 6], [2, 12], [null, 8]]] },
  // E minor, quicker and stalking. The third chord is half diminished.
  wood: { bpm: 104, root: 52, bright: 1150, chords: [[0, 3, 7, 14], [-4, 0, 3, 7], [2, 5, 8, 12], [-5, -2, 2, 5]], bass: '1..1..1.1..1..12', arp: '0.2.4.2.0.3.5.3.', lead: 'reed',
    tune: [[[0, 3], [3, 3], [7, 2], [5, 8], [null, 16]], [[7, 3], [3, 3], [2, 2], [0, 8], [null, 16]], [[8, 3], [5, 3], [2, 2], [5, 8], [null, 16]], [[5, 3], [2, 3], [-2, 2], [-5, 8], [null, 16]]] },
  // C minor, slow and under water. It ends each round on a diminished chord.
  crypt: { bpm: 80, root: 48, bright: 900, chords: [[0, 3, 7, 11], [-4, 0, 3, 7], [5, 8, 12, 19], [-1, 2, 5, 8]], bass: '1.......1..1....', arp: '0.1.2.3.4.3.2.1.', lead: 'glass', deep: true,
    tune: [[[7, 4], [3, 12], [null, 16]], [[7, 4], [0, 12], [null, 16]], [[5, 4], [8, 8], [7, 4], [null, 16]], [[8, 4], [5, 4], [2, 8], [null, 16]]] },
  // F sharp minor for the boss, with diminished sevenths in every round.
  tower: { bpm: 132, root: 54, bright: 1900, chords: [[0, 3, 7, 12], [0, 3, 6, 9], [1, 5, 8, 13], [-1, 2, 5, 8]], bass: '1112111211121122', arp: '0123432101234567', lead: 'saw', always: .7,
    tune: [[[12, 4], [11, 4], [12, 8], [null, 16]], [[9, 4], [6, 4], [3, 4], [0, 4], [null, 16]], [[13, 8], [8, 8], [null, 16]], [[11, 4], [8, 4], [5, 4], [2, 4], [11, 8], [null, 8]]] },
  // G minor with warm sevenths, for rest.
  town: { bpm: 76, root: 55, bright: 1300, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 10]], bass: '1.....1.2.......', arp: '0.2.1.3.2.4.3.1.', lead: 'glass', calm: true,
    tune: [[[10, 4], [7, 4], [3, 8], [null, 16]], [[7, 8], [3, 8], [null, 16]], [[10, 4], [14, 8], [10, 4], [null, 16]], [[5, 4], [10, 4], [9, 8], [null, 16]]] },
};
const PIECES = { ...PLACES, ...SONGS };
// What there is to choose from: each piece with its length in bars and how long a bar lasts.
export const TRACKS = Object.fromEntries(Object.entries(PIECES).map(([id, p]) => [id, { bars: p.bars || 32, bar: 16 * 15 / p.bpm }]));
const LEADS = {
  glass: (n, at, len, v) => { synth(hz(n), at, len, v * .5, { type: 'triangle', apart: 5, from: 1500, top: 5000, close: .6, q: .7, echo: .5, room: .5, wave: 7, to: bus.dry }); osc('sine', hz(n + 12), at, len * .6, voice(at, len * .6, v * .14, .003, bus.dry)); },
  reed: (n, at, len, v) => synth(hz(n), at, len, v * .3, { type: 'square', apart: 6, from: 700, top: 2200, attack: .02, close: .5, q: 1.5, echo: .45, room: .4, wave: 9, to: bus.dry }),
  saw: (n, at, len, v) => synth(hz(n), at, len, v * .3, { apart: 11, from: 1100, top: 4200, attack: .012, close: .5, q: 1.5, echo: .35, room: .4, wave: 12, to: bus.dry }),
};
let place = null, heat = 0, next = 0, bar = 0;
const step = p => 15 / p.bpm;
// One bar. Pads, bass and arpeggio always play. A fight brings in the kick, then snare and hats, and opens the filters.
function phrase(p, at) {
  if (p.plan) return songBar({ ac, bus, synth, pad, kick, snare, hat, tom, noise, voice, osc, LEADS, low: (to, f) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(to); return l; } }, p, bar++, at, heat);
  const s = step(p), len = 16 * s, i = (bar >> 1) % 4, half = bar % 2, round = (bar >> 3) % 4, chord = p.chords[i], k = Math.max(p.always || 0, p.calm ? 0 : heat), open = 1 + k * .8, soft = () => .88 + Math.random() * .24;
  if (!half) pad(chord.map(n => p.root + n), at, len * 2, .034, p.bright * (1 + k * .35));
  let low = p.root + chord[0]; while (low > 42) low -= 12; while (low < 31) low += 12;
  for (let n = 0; n < 16; n++) {
    const t = at + n * s, b = p.bass[n], a = p.arp[n];
    if (b !== '.') synth(hz(low + (b === '2' ? 12 : 0)), t, s * (p.deep || p.calm ? 5 : 1.05), (p.calm ? .13 : .17) * (1 + k * .15), { from: 90, top: 420 * open, close: p.deep || p.calm ? .5 : .13, q: 4, apart: p.bpm > 120 && b === '1' && n % 4 ? 0 : 6 });
    // The arpeggio thins out in the first round, so the piece can grow.
    if (a !== '.' && (round || n % 2 === 0)) { const m = +a, up = Math.floor(m / 4); synth(hz(p.root + 12 + chord[m % 4] + 12 * up), t, s * 1.4, .05 * soft() * (n % 4 ? .8 : 1), { type: p.deep ? 'triangle' : 'sawtooth', apart: 0, from: 380, top: 1500 * open + 500 * Math.sin((bar + n / 16) * .4), close: .12, q: 3, echo: .4, room: p.deep ? .7 : .15 }); }
  }
  // The tune rests in the first round and goes up an octave in the last one.
  if (round && !half) { let t = at; for (const [n, l] of p.tune[i]) { if (n !== null) LEADS[p.lead](p.root + 12 + n + (round === 3 && p.lead === 'saw' ? 12 : 0), t, l * s * .96, .17 * soft()); t += l * s; } }
  if (p.toll && !half && i % 2 === 0) bell(hz(p.root - 12), at, 5, .1);
  if (k > .15) for (let n = 0; n < 16; n++) {
    const t = at + n * s, fill = bar % 8 === 7 && n >= 12;
    if (p.bpm > 120 ? n % 4 === 0 : [0, 8, 10].includes(n)) kick(t, .5 * Math.min(1, .6 + k * .4)); if (k > .4 && n % 8 === 4) snare(t, .34 * k); if (k > .3 && n % 2 === 0) hat(t, (n % 4 ? .07 : .035) * k, n === 14); else if (k > .8) hat(t, .022);
    if (fill && k > .4) tom(t, [190, 150, 120, 90][n - 12], .3 * k);
  }
  bar++; return len;
}
let after = null, began = 0; const fade = (old, t, slow) => { for (const n of [old, old.room]) n?.gain.setTargetAtTime(.0001, t, slow); setTimeout(() => { old.disconnect(); old.room?.disconnect(); }, (t - ac.currentTime) * 1000 + slow * 8000); };
// fn(id) hears that a piece has been played to its end and may name the next one, which then starts on the beat.
export const onEnd = fn => { after = fn; };
// The piece that plays now and how many seconds of it have passed.
export const playing = () => place && ac ? { id: place, at: clamp(ac.currentTime - began, 0, TRACKS[place].bars * TRACKS[place].bar), of: TRACKS[place].bars * TRACKS[place].bar, on: ac.state === 'running' } : null;
function run() {
  if (!ac || !place || ac.state !== 'running') return; if (next < ac.currentTime - .2) { began += ac.currentTime + .1 - next; next = ac.currentTime + .1; }
  while (next < ac.currentTime + 1.2) {
    if (bar && bar % TRACKS[place].bars === 0) { const to = after?.(place); bar = 0; began = next; if (PIECES[to] && to !== place) { fade(tune, next, .6); place = to; patch(step(PIECES[to]) * 3, !!SONGS[to]); } }
    next += phrase(PIECES[place], next);
  }
}
// where: a piece, by its name in TRACKS. again starts it from the top even if it is the one that plays.
export function music(where, h = 0, again = false) {
  heat += (clamp(h, 0, 1) - heat) * .5; const to = own2(PIECES, where) ? where : null; if (to === place && !again) return; place = to; bar = 0; if (!ac) return;
  const t = ac.currentTime; fade(tune, t, again ? .12 : .5); patch(to ? step(PIECES[to]) * 3 : .4, !!SONGS[to]); next = began = t + (again ? .15 : .6); run();
}

// ---------- effects ----------
const HITS = { phys: 'low', fire: 'fire', cold: 'ice', storm: 'zap' };
const SPELLS = { needle: 'ice', hail: 'ice', drench: 'ice', surge: 'zap', seeds: 'zap', burst: 'zap', bolt: 'zap', front: 'zap', kite: 'zap', tail: 'wind', clear: 'wind', coat: 'wind', step: 'wind', roar: 'shout', dread: 'shout', banner: 'shout', brand: 'fire', devil: 'fire', stomp: 'quake', charge: 'zap', bead: 'bow', fan: 'bow', pin: 'bow', skewer: 'bow', rain: 'bow', wire: 'low', pitch: 'wind', straw: 'wind', deadfall: 'low', swarm: 'caw', wings: 'caw', murder: 'caw' };
const e = (len, v, a = .003, echo = 0, d = 0) => [ac.currentTime + d, len, voice(ac.currentTime + d, len, v, a, fx, echo)];
const S = {
  low(v = 1) { let [t, l, g] = e(.13, .32 * v); osc('sine', 150, t, l, g, 55); [t, l, g] = e(.05, .16 * v, .001); noise(t, l, g, 'bandpass', 1500 + Math.random() * 700, 1); },
  fire(v = 1) { const [t, l, g] = e(.32, .16 * v, .01); noise(t, l, g, 'lowpass', 1900, .7, 260); },
  ice(v = 1) { for (let i = 0; i < 3; i++) { const [t, l, g] = e(.22, .05 * v, .002, .3, i * .025); osc('sine', 1700 + Math.random() * 1500, t, l, g); } },
  zap(v = 1) { const [t, l, g] = e(.16, .11 * v, .002, .15); noise(t, l, g, 'highpass', 2600, .8, 900); osc('sawtooth', 700 + Math.random() * 500, t, .07, voice(t, .07, .03 * v, .002, fx), 160); },
  wind(v = 1) { const [t, l, g] = e(.4, .16 * v, .12); noise(t, l, g, 'bandpass', 500, 1.2, 1500); },
  bow(v = 1) { let [t, l, g] = e(.16, .2 * v, .001); osc('triangle', 260, t, l, g, 90); [t, l, g] = e(.05, .1 * v, .001); noise(t, l, g, 'highpass', 2200, .8); },
  caw(v = 1) { for (const d of [0, .17]) { const [t, l, g] = e(.13, .07 * v, .012, .3, d); osc('sawtooth', 620 - d * 500, t, l, g, 430); noise(t, l, voice(t, l, .05 * v, .01, fx), 'bandpass', 1500, 3, 900); } },
  shout() { const [t, l, g] = e(.55, .13, .05, .4); osc('sawtooth', 135, t, l, g, 90); osc('sawtooth', 202, t, l, g, 128); },
  quake() { let [t, l, g] = e(.6, .5, .004, .2); osc('sine', 95, t, l, g, 28); [t, l, g] = e(.4, .2, .004); noise(t, l, g, 'lowpass', 600, .7, 90); },
};
const chime = (list, gap, v, len = .8) => list.forEach((n, i) => { const [t, l, g] = e(len, v, .004, .5, i * gap); osc('sine', hz(n), t, l, g); osc('triangle', hz(n) * 2, t, l * .4, voice(t, l * .4, v * .25, .003, fx)); });
const PLAY = {
  hit: v => { S[HITS[v.el] || 'low'](v.crit ? 1.5 : .8); if (v.crit) chime([88], 0, .03, .2); }, cast: v => v.id === 'portal' ? portal() : v.id === 'basic' ? swing(.05) : S[SPELLS[v.id]]?.(1) ?? swing(.1),
  miss: () => swing(.05), block: () => clang(.07), ouch: () => { const [t, l, g] = e(.2, .22, .004); osc('triangle', 170, t, l, g, 70); noise(t, .08, voice(t, .08, .1, .002, fx), 'lowpass', 700); },
  die: () => { const [t, l, g] = e(.3, .34, .01); noise(t, l, g, 'lowpass', 900, 1, 140); }, dodge: () => S.wind(.9), step: () => S.wind(.5), slip: () => S.wind(.4), onehit: () => { S.quake(); chime([62, 74, 81], .07, .07, 1.1); }, perfect: () => { S.wind(.6); chime([81, 88, 93], .05, .06, .6); },
  godly: () => { chime([62, 69, 74, 81, 86, 93], .13, .1, 2.4); bell(hz(50), ac.currentTime, 4, .16, fx); bell(hz(62), ac.currentTime + .4, 3, .1, fx); }, ascend: () => { clang(.12); chime([69, 74, 81], .12, .08, 1.2); bell(hz(57), ac.currentTime + .2, 2.4, .08, fx); }, fragment: () => chime([81, 88, 93], .12, .07, 1.6),
  drop: v => v.god ? PLAY.godly() : v.tier ? (chime([74, 81, 88], .1, .08, 1.4), bell(hz(62), ac.currentTime, 2, .07, fx)) : [null, () => chime([79], .05, .06, .3), () => chime([74, 81, 86], .08, .06), () => { chime([67, 74, 79, 83, 91], .09, .09, 1.6); horn(hz(55), ac.currentTime, 2.4, .08); }][v.rar]?.(), loot: () => { const [t, l, g] = e(.06, .05, .002); osc('triangle', 900, t, l, g, 1300); },
  glory: v => chime(v.t > 2 ? [86, 93, 98, 105, 110] : [93, 98, 105], .1, .05, 1.8), gold: () => chime([96, 100], .04, .025, .15), flask: () => { for (let i = 0; i < 4; i++) { const [t, l, g] = e(.09, .1, .01, 0, i * .09); osc('sine', 300 + i * 45, t, l, g, 480 + i * 60); } }, flaskgain: () => chime([84, 91], .07, .035, .3), ring1: () => horn(hz(65), ac.currentTime, 1.4, .06), waypoint: () => { horn(hz(62), ac.currentTime, 3, .12); chime([74, 81], .2, .05, 1.2); }, shut: () => S.low(.6), flaskdrop: () => chime([84], 0, .03, .2),
  level: () => chime([62, 69, 74, 78, 86], .1, .09, 1.4), quest: () => chime([62, 66, 69, 74], .12, .08, 1.4), shrine: () => chime([74, 81, 88], .14, .06, 1.8), chest: () => { S.low(.7); clang(.05); chime([72, 79], .1, .04); },
  sluice: () => { clang(.06); const [t, l, g] = e(2.2, .3, .7, .3); noise(t, l, g, 'lowpass', 240, 1, 1500); }, coffins: () => { S.low(1.3); S.wind(.8); },
  gravecall: () => horn(hz(41), ac.currentTime, 2.6, .22), bell: () => { bell(hz(41), ac.currentTime, 4, .28, fx); bell(hz(53), ac.currentTime, 2.4, .08, fx); }, ring: () => bell(hz(41), ac.currentTime, 4, .25, fx), land: () => S.quake(), thud: () => S.low(1.2), blast: () => { S.quake(); S.fire(1.2); }, oil: () => S.fire(1), sky: () => { S.zap(1.6); S.quake(); }, arc: () => S.zap(.6), arrow: () => swing(.06), snap: () => clang(.1), taunt: () => { clang(.08); S.shout(); },
  fall: () => { chime([57, 53, 50, 45], .22, .1, 1.6); }, allyfall: () => chime([60, 56, 53], .16, .06), cleared: () => chime([62, 65, 69, 74], .13, .07, 1.3), victory: () => { chime([50, 57, 62, 66, 69, 74, 81], .16, .1, 2.6); horn(hz(50), ac.currentTime + 1.1, 5, .16); }, named: () => { horn(hz(48), ac.currentTime, 3, .13); horn(hz(49), ac.currentTime + .25, 3, .08); }, nemesis: o => { if (o.how === 'here') { horn(hz(36), ac.currentTime, 4, .2); horn(hz(42), ac.currentTime + .3, 3, .12); } else if (o.how === 'slain') chime([57, 62, 66, 69, 74], .13, .08, 1.6); else chime([53, 52, 48], .18, .06, 1.2); }, open: () => chime([69, 74], .12, .06),
  odd: o => { if (o.how === 'seen') { chime([74, 80, 86, 92], .11, .09, 1.5); horn(hz(62), ac.currentTime + .4, 2.4, .07); } else if (o.how === 'won' || o.how === 'bless') chime([74, 78, 81, 86], .11, .07, 1.2); else if (o.how === 'gone') chime([80, 74, 68], .08, .07, .8); else if (o.how === 'opened' || o.how === 'woken') horn(hz(40), ac.currentTime, 3, .16); },
  mend: () => chime([79, 86], .06, .04, .5), rinse: () => { S.wind(.6); chime([86, 91, 98], .07, .025, .7); }, gust: () => S.wind(1), freeze: () => chime([98, 103, 110], .03, .03, .4),
  no: () => { const [t, l, g] = e(.1, .06, .003); osc('square', 150, t, l, g, 110); }, worn: () => clang(.05), pushed: () => S.wind(.3), tap: () => { const [t, l, g] = e(.035, .05, .001); osc('triangle', 620, t, l, g, 480); }, buy: () => chime([96, 100, 103], .05, .03, .2), equip: () => clang(.12), talk: () => { const [t, l, g] = e(.12, .05, .01); osc('triangle', 260, t, l, g, 330); }, travel: () => travel(), town: () => travel(), back: () => travel(),
};
function swing(v) { const [t, l, g] = e(.15, v * 1.6, .03); noise(t, l, g, 'bandpass', 1800, 1.4, 600); }
function clang(v) { for (const f of [1210, 1730, 2590]) { const [t, l, g] = e(.22, v * .5, .001, .2); osc('triangle', f * (.97 + Math.random() * .06), t, l, g); } }
// The portal wakes over four seconds: a rising hum with soft notes. The trip itself is one deep rush.
function portal() { const [t, l, g] = e(4, .12, 3.2, .4); osc('sawtooth', 55, t, l, g, 110); noise(t, 4, voice(t, 4, .05, 3.4, fx), 'bandpass', 300, 2, 1600); [62, 69, 74, 77].forEach((n, i) => horn(hz(n), t + .5 + i * .85, 2, .03)); }
function travel() { const [t, l, g] = e(1.3, .3, .5, .6); noise(t, l, g, 'lowpass', 200, 1, 2600); osc('sine', 60, t, l, voice(t, l, .25, .55, fx), 180); horn(hz(57), t + .6, 2.6, .1); }
// Sounds that come thick and fast are thinned out, so a crowd doesn't turn into noise.
const GAP = { ascend: 1500, mend: 400, freeze: 150, hit: 55, miss: 110, die: 70, drop: 60, loot: 90, block: 120, ouch: 130, cast: 60, arc: 90, thud: 120, land: 200, bell: 700, gravecall: 700, no: 150, blast: 120, arrow: 80, gold: 80, town: 1500, back: 1500, travel: 1500 };
export function play(v) { if (!ac || ac.state === 'suspended' || !level.effects || !own(v.k)) return; const now = ac.currentTime * 1000, id = v.k; if (now - (last[id] ?? -1e9) < (GAP[id] || 40)) return; last[id] = now; PLAY[id](v); }
const own2 = (o, k) => Object.prototype.hasOwnProperty.call(o, k), own = k => own2(PLAY, k);

// Browsers allow sound only after the first touch or key.
export function wake() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; build(new C()); next = began = ac.currentTime + .3; timer ||= setInterval(run, 250); } if (ac.state !== 'running') ac.resume(); }
if (typeof document !== 'undefined') { for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, wake, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else ac.resume(); }); }
// For tests: one more bar of what compose() began, and a stretch of music written straight into the given context.
export function compose(where, from, len, h = 0, start = 0) { place = where; heat = h; bar = start; patch(step(PIECES[where]) * 3, !!SONGS[where]); for (let t = from; t < from + len;) t += phrase(PIECES[where], t); }
