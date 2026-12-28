// Plays the pieces of songs.js, one bar at a time, on the synths of sound.js.
const hz = n => 440 * 2 ** ((n - 69) / 12), near = (pc, from) => from + ((pc - from) % 12 + 12) % 12;
const BEATS = {
  four: { kick: 'x...x...x...x...', hat: '..o...o...o...o.' },
  rock: { kick: 'x.....x.x.x.....', hat: 'x.x.x.x.x.x.x.o.' },
  half: { kick: 'x......x..x.....', hat: 'x.x.x.x.x.x.x.x.', snare: 8 },
  soft: { kick: 'x.........x.....', hat: '....x.......x...' },
};
// Notes that hang in one bar, for the pads: every chord tone in the octave around `mid`, so chords slide into each other.
export const voicing = (chord, up, mid = 53) => chord.notes.map(n => near((n + up) % 12, mid)).sort((a, b) => a - b);
export const lowOf = (chord, up) => near((chord.root + up) % 12, 29);
// The second voice: the nearest chord tone at least a minor third below.
export const under = (note, chord, up) => { for (let n = note - 3; n > note - 11; n--) if (chord.notes.includes(((n - up) % 12 + 12) % 12)) return n; return note - 12; };
export function songBar(k, song, bar, at, heat) {
  const { synth, pad, kick, snare, hat, tom, noise, voice, bus } = k, p = song.plan[bar % song.bars], { part, who, up } = p, s = 15 / song.bpm, chord = part.chords[p.i], q = song.gain;
  const fight = song.calm ? 0 : heat, drums = Math.max(who.has('d') ? song.always || .3 : who.has('h') ? .28 : 0, fight), open = 1 + Math.max(fight, who.has('d') ? .35 : 0) * .8, soft = () => .9 + Math.random() * .2, first = p.i === 0, bare = who.has('b') ? 1 : 2.4; // pads and arpeggio carry more when they are alone
  const notes = voicing(chord, up), low = lowOf(chord, up);
  if (who.has('p')) pad(notes, at, 16 * s, .045 * q * bare, song.bright * open * .85);
  if (who.has('b')) for (let n = 0; n < 16; n++) { const c = part.bass[n]; if (c === '.' || !c) continue; let l = 1; while (l < 4 && part.bass[n + l] === '.') l++; synth(hz(low + (c === '2' ? 12 : c === '5' ? 7 : 0)), at + n * s, s * l * .92, .17 * q * (n % 4 ? .88 : 1), { from: 85, top: 480 * open, close: song.calm ? .5 : .14 + l * .02, q: 5, apart: song.bpm > 130 ? 0 : 7 }); }
  if (who.has('a')) for (let n = 0; n < 16; n++) {
    const c = part.arp[n]; if (c === '.' || !c) continue; const m = +c, note = notes[m % notes.length] + 12 + 12 * Math.floor(m / notes.length), sweep = 700 * Math.sin((bar + n / 16) * .39);
    synth(hz(note), at + n * s, s * 1.3, .046 * q * Math.min(bare, 2) * soft() * (n % 4 ? .8 : 1.05), { type: song.voice === 'chip' ? 'square' : 'sawtooth', apart: 0, from: 420, top: 1800 * open + sweep, close: .11, q: 3.5, echo: .35, room: .12, to: bus.sides[n >> 1 & 1] });
  }
  // Short brassy chords off the beat.
  if (who.has('s') && part.stab) for (let n = 0; n < 16; n++) if (part.stab[n] === 'x') for (const x of notes) synth(hz(x + 12), at + n * s, s * 1.6, .03 * q, { apart: 9, from: 500, top: 3400, close: .2, q: 1, echo: .2, room: .4 });
  if (who.has('l')) for (const [t, note, l] of part.lead) if (t >> 4 === p.i) {
    const when = at + (t % 16) * s, i = part.lead.findIndex(x => x[0] === t), was = part.lead[i - 1], slide = was && was[0] + was[2] === t && Math.abs(was[1] - note) < 6 ? was[1] + up : 0;
    lead(k, song.voice, note + up, slide, when, l * s * .97, (song.voice === 'glass' ? .125 : .17) * q);
    if (who.has('v')) synth(hz(under(note + up, chord, up)), when, l * s * .95, .035 * q, { type: 'sawtooth', apart: 8, from: 900, top: 2600, attack: .02, close: .5, q: 1, echo: .25, room: .35, wave: 8, to: bus.duck });
  }
  if (drums > .15) {
    const b = BEATS[song.beat], snares = b.snare ? [b.snare] : [4, 12], fill = p.last && drums > .4;
    for (let n = 0; n < 16; n++) {
      const t = at + n * s; if (b.kick[n] === 'x' && !(fill && n > 12)) kick(t, .5 * q * Math.min(1, .62 + drums * .4));
      if (drums > .3 && snares.includes(n) && !(fill && n === 12)) snare(t, .32 * q * (.55 + drums * .45));
      if (b.hat[n] !== '.') hat(t, .07 * q * (.5 + drums * .5), b.hat[n] === 'o'); else if (drums > .6) hat(t, .026 * q);
      if (fill && n >= 12) tom(t, [200, 160, 125, 92][n - 12], .32 * q * drums);
    }
    if (first && drums > .4 && bar) noise(at, 1.8, voice(at, 1.8, .07 * q, .002, bus.dry), 'highpass', 5200, .5);
  }
  // Wind that rises over the last two bars and breaks on the next part.
  if (who.has('r') && p.i === part.chords.length - 2) noise(at, 32 * s, voice(at, 32 * s, .06 * q, 31 * s, bus.dry), 'bandpass', 400, 1.4, 6000);
  return 16 * s;
}
// The lead slides into the next note when the two touch, and trembles only once a note is held.
function lead(k, kind, note, from, at, len, v) {
  const { synth, voice, osc, LEADS, bus } = k; if (kind !== 'solo' && kind !== 'chip') return LEADS[kind](note, at, len, v);
  const f = hz(note), slide = from ? hz(from) : 0;
  if (kind === 'chip') { synth(f, at, len, v * .3, { type: 'square', apart: 4, from: 1800, top: 5200, close: .18, q: .8, echo: .35, room: .2, wave: len > .4 ? 10 : 0, to: bus.dry }); return; }
  synth(f, at, len, v * .3, { apart: 10, from: 1300, top: 4600, attack: .01, close: .6, q: 1.6, echo: .4, room: .4, wave: len > .35 ? 13 : 0, to: bus.dry, slide }); osc('square', f / 2, at, len, k.low(voice(at, len, v * .13, .01, bus.dry), 1500));
}
