// The second set of music: ten original synthwave pieces, written out in full. band.js plays them.
// A part is a few bars. chords: one name for each bar. lead: note/length in sixteenths, a bar between bar lines, - rests, ~ holds the last note on.
// bass and arp are sixteen steps of a bar. bass: 1 root, 2 an octave up, 5 the fifth. arp: which note of the chord, counting on into the next octave.
// form: the order of the parts and who plays. p pads, b bass, a arpeggio, h hats and kick, d all drums, l lead, v second voice, s chord stabs, r a riser into the next part. +2 moves it up two semitones.
// always: how strong the drums are when nobody fights. at: the places it belongs to.
const RAW = {
  lantern: { name: 'Lantern Road', mood: 'A fast road at night, with a bright, open tune', at: ['heath'], bpm: 116, bright: 1700, always: .5, voice: 'solo', beat: 'four', gain: 1,
    parts: {
      a: { chords: 'Am F C G Am F Dm E', bass: '1.121.121.121.12', arp: '0213021302130213', stab: 'x.....x.........',
        lead: 'E5/3 D5/3 C5/2 D5/4 E5/4 | C5/6 A4/2 C5/8 | G5/3 E5/3 D5/2 E5/8 | D5/6 B4/2 D5/8 | E5/3 D5/3 C5/2 D5/4 E5/4 | A5/6 G5/2 F5/4 C5/4 | F5/3 E5/3 D5/2 F5/8 | E5/4 G#4/4 B4/8' },
      b: { chords: 'F G Am Am F G C E', bass: '1.1.2.1.1.1.2.12', arp: '0123432101234321', stab: 'x..x..x.........',
        lead: 'A5/6 C6/2 A5/4 F5/4 | B5/6 G5/2 D5/8 | C6/3 B5/3 A5/2 E5/8 | ~/4 A5/4 G5/4 E5/4 | F5/6 A5/2 C6/8 | B5/6 D6/2 B5/8 | C6/3 B5/3 G5/2 E5/8 | E5/4 G#5/4 B5/8' },
      c: { chords: 'Am Em F C Dm Am E E', bass: '1.......1.......', arp: '0.2.1.3.2.4.3.1.',
        lead: 'C6/12 B5/4 | G5/16 | A5/12 G5/4 | E5/16 | F5/8 A5/8 | E5/16 | G#5/8 B5/8 | E5/16' },
    }, form: 'a:pa a:pabh a:pabdl b:pabdls a:pabdlv c:palr b:pabdlv a:pabdlvs+2 b:pabdlvs+2' },
  thornwire: { name: 'Thornwire', mood: 'Quick and stalking, somebody is close behind', at: ['wood'], bpm: 126, bright: 1350, always: .45, voice: 'reed', beat: 'four', gain: 1,
    parts: {
      a: { chords: 'Em Em C C Am Am B7 B7', bass: '1.11..1.1.11..12', arp: '0.2.4.2.0.3.5.3.', stab: '......x.........',
        lead: 'E5/2 -/1 E5/1 G5/2 F#5/2 E5/2 D5/2 B4/4 | -/8 B4/2 D5/2 E5/4 | E5/2 -/1 E5/1 G5/2 B5/2 A5/2 G5/2 E5/4 | -/16 | A5/2 -/1 A5/1 C6/2 B5/2 A5/2 G5/2 E5/4 | -/8 E5/2 G5/2 A5/4 | F#5/4 D#5/4 B4/8 | B4/4 D#5/4 F#5/4 A5/4' },
      b: { chords: 'G D Em C G D B7 B7', bass: '1.1.1.121.1.1.12', arp: '0213243102132431', stab: 'x.....x.........',
        lead: 'B5/6 A5/2 G5/8 | A5/6 F#5/2 D5/8 | G5/6 F#5/2 E5/4 B4/4 | C5/4 E5/4 G5/8 | B5/6 D6/2 B5/8 | A5/6 G5/2 F#5/4 D5/4 | D#5/6 F#5/2 B5/8 | A5/4 F#5/4 D#5/8' },
      c: { chords: 'Em7 Em7 Cmaj7 Cmaj7 F#m7b5 F#m7b5 B7 B7', bass: '1.....1.........', arp: '0.1.2.3.4.3.2.1.',
        lead: 'B5/16 | G5/8 E5/8 | B5/16 | G5/16 | C6/12 A5/4 | E5/16 | D#5/8 F#5/8 | A5/8 B5/8' },
    }, form: 'a:ba a:pbah a:pabdl a:pabdlv b:pabdls c:par a:pabdl b:pabdlvs b:pabdlvs' },
  catacomb: { name: 'Neon Catacomb', mood: 'Half speed, heavy and cold, with a wide slow lead', at: ['crypt'], bpm: 100, bright: 1050, always: .4, voice: 'solo', beat: 'half', gain: 1,
    parts: {
      a: { chords: 'C#m A F#m G# C#m A D#dim G#', bass: '1..1..1...1.1.2.', arp: '0.1.2.4.3.2.1.2.',
        lead: 'G#5/12 E5/4 | C#5/8 E5/8 | A5/8 G#5/4 F#5/4 | G#5/8 D#5/8 | E5/12 D#5/4 | C#5/8 A4/8 | F#5/8 D#5/4 A5/4 | G#5/8 C5/8' },
      b: { chords: 'A B C#m C#m A B E G#', bass: '1.1..1.1..1.1.12', arp: '0123432112343212', stab: 'x.......x.......',
        lead: 'C#5/6 E5/2 A5/8 | B5/6 A5/2 F#5/8 | G#5/12 E5/4 | C#5/16 | C#6/6 B5/2 A5/8 | B5/6 F#5/2 D#5/8 | E5/4 G#5/4 B5/8 | G#5/8 C6/8' },
      c: { chords: 'C#m C#m D#dim D#dim A A G# G#', bass: '1...............', arp: '0...1...2...3...',
        lead: '-/16 | G#5/8 C#6/8 | A5/16 | F#5/8 D#5/8 | -/16 | E5/8 A5/8 | G#5/16 | D#5/8 C5/8' },
    }, form: 'c:pa a:pab a:pabdl b:pabdlv a:pabdlv c:pbal b:pabdlsr a:pabdlvs b:pabdlvs' },
  rusttide: { name: 'Rust Tide', mood: 'A long swell that keeps lifting', at: ['harbour'], bpm: 106, bright: 1400, always: .45, voice: 'glass', beat: 'rock', gain: 1,
    parts: {
      a: { chords: 'Bm Bm G G D D A A', bass: '1..1..1.1..1..12', arp: '0.2.1.3.2.4.3.1.', stab: 'x..x............',
        lead: 'F#5/6 E5/2 D5/4 B4/4 | D5/4 F#5/4 B5/8 | B5/6 A5/2 G5/8 | -/4 G5/4 B5/4 D6/4 | A5/6 F#5/2 D5/8 | -/4 D5/4 F#5/4 A5/4 | C#6/6 B5/2 A5/8 | E5/8 C#5/8' },
      b: { chords: 'Em F# Bm G Em F# Bm Bm', bass: '1.1.1.121.1.1.12', arp: '0123432101234321', stab: 'x..x..x.........',
        lead: 'G5/6 F#5/2 E5/4 B4/4 | A#4/4 C#5/4 F#5/8 | D5/6 F#5/2 B5/8 | B5/4 A5/4 G5/8 | G5/3 A5/3 B5/2 E5/8 | F#5/4 A#5/4 C#6/8 | D6/6 C#6/2 B5/8 | ~/8 F#5/8' },
      c: { chords: 'Gmaj7 Gmaj7 F#m F#m Em Em F# F#', bass: '1.........1.....', arp: '0...2...1...3...',
        lead: 'D6/12 B5/4 | F#5/16 | C#6/12 A5/4 | F#5/16 | B5/12 G5/4 | E5/16 | A#5/8 C#6/8 | F#5/16' },
    }, form: 'c:pa a:pab a:pabhl b:pabdl a:pabdlvs c:palr b:pabdlvs a:pabdlvs b:pabdlvs' },
  bonearcade: { name: 'Bone Arcade', mood: 'A rattling machine tune with a grin', at: ['bone'], bpm: 128, bright: 1250, always: .5, voice: 'chip', beat: 'four', gain: 1,
    parts: {
      a: { chords: 'Fm Fm Db Db Bbm Bbm C7 C7', bass: '1.2.1.2.1.2.1.22', arp: '0.2..3..5..3.2..', stab: '........x.....x.',
        lead: 'F5/2 C5/1 F5/1 Ab5/2 F5/2 C6/2 Ab5/2 F5/4 | -/4 F5/2 G5/2 Ab5/2 G5/2 F5/4 | F5/2 Db5/1 F5/1 Ab5/2 F5/2 Db6/2 Ab5/2 F5/4 | -/16 | Bb5/2 F5/1 Bb5/1 Db6/2 Bb5/2 F5/2 Db5/2 Bb4/4 | -/4 Bb4/2 C5/2 Db5/2 Eb5/2 F5/4 | E5/3 G5/3 C6/2 Bb5/4 G5/4 | E5/4 C5/4 G4/8' },
      b: { chords: 'Db Eb Fm Fm Db Eb C C', bass: '1.1.2.1.1.1.2.12', arp: '0213243502132435', stab: 'x..x..x.........',
        lead: 'F5/6 Ab5/2 F5/8 | G5/6 Bb5/2 G5/8 | Ab5/3 G5/3 F5/2 C5/8 | F5/4 G5/4 Ab5/8 | F5/3 Ab5/3 Db6/2 Ab5/8 | G5/3 Bb5/3 Eb6/2 Bb5/8 | C6/6 Bb5/2 G5/8 | E5/4 G5/4 C6/8' },
      c: { chords: 'Fm Edim Fm Edim Bbm Fm C7 C7', bass: '1.....1.1.......', arp: '0.1.2.3.2.1.0.1.',
        lead: '-/16 | E5/2 G5/2 Bb5/4 -/8 | -/16 | E5/2 Bb5/2 Db6/4 -/8 | Db6/4 Bb5/4 F5/8 | C6/4 Ab5/4 F5/8 | E5/8 G5/8 | Bb5/8 C6/8' },
    }, form: 'a:ba a:bahl a:pabdl b:pabdls a:pabdlv c:pbhlr b:pabdlvs a:pabdlvs b:pabdlvs+2' },
  cinder: { name: 'Cinder Drive', mood: 'A hot march in a harsh old scale', at: ['cloister'], bpm: 122, bright: 1750, always: .5, voice: 'solo', beat: 'four', gain: 1,
    parts: {
      a: { chords: 'Dm Dm Eb Eb Dm Dm7 A7 A7', bass: '1.1.2.1.1.1.2.12', arp: '0320132003201321', stab: 'x..x..x.........',
        lead: 'D5/3 Eb5/3 D5/2 A5/8 | F5/3 E5/3 D5/2 A4/8 | G5/3 F5/3 Eb5/2 Bb5/8 | G5/4 Eb5/4 Bb4/8 | D5/3 F5/3 A5/2 D6/8 | C6/3 Bb5/3 A5/2 F5/8 | E5/6 C#5/2 A4/8 | C#5/4 E5/4 G5/4 A5/4' },
      b: { chords: 'Gm A Dm Bb Gm A Bb A', bass: '1.121.121.121.12', arp: '0123432101234321', stab: 'x.......x.......',
        lead: 'Bb5/6 A5/2 G5/8 | A5/6 G5/2 E5/8 | F5/6 E5/2 D5/8 | D5/4 F5/4 Bb5/8 | D6/6 C6/2 Bb5/8 | C#6/6 A5/2 E5/8 | F5/3 Bb5/3 D6/2 F6/8 | E6/6 C#6/2 A5/8' },
      c: { chords: 'Dm Eb Dm Eb Gm Gm A A', bass: '1...........1...', arp: '0.1.2.1.3.2.1.2.',
        lead: 'A5/16 | Bb5/16 | F5/16 | G5/16 | D6/12 Bb5/4 | G5/16 | C#6/8 E6/8 | A5/16' },
    }, form: 'c:pa a:pabh a:pabdl a:pabdlvs b:pabdl c:pblr a:pabdlvs b:pabdlvs b:pabdlvs' },
  verdict: { name: 'Iron Verdict', mood: 'For a boss: racing, with diminished chords that never settle', at: ['tower'], bpm: 138, bright: 2000, always: .8, voice: 'saw', beat: 'four', gain: 1.25,
    parts: {
      a: { chords: 'Gm Gm Ab Ab Gm Gm F#dim7 F#dim7', bass: '1112111211121122', arp: '0123432101234567', stab: 'x..x..x...x.....',
        lead: 'G5/3 Bb5/3 D6/2 C6/2 Bb5/2 G5/4 | -/8 D5/4 G5/4 | Ab5/3 C6/3 Eb6/2 C6/2 Bb5/2 Ab5/4 | -/8 Eb5/4 Ab5/4 | G5/3 Bb5/3 D6/2 C6/2 Bb5/2 G5/4 | D5/4 G5/4 Bb5/8 | A5/4 F#5/4 Eb5/4 C5/4 | F#5/4 A5/4 C6/4 Eb6/4' },
      b: { chords: 'Cm D Gm Eb Cm D F#dim7 D7', bass: '1121112111211121', arp: '0213243502132435', stab: 'x.......x..x....',
        lead: 'Eb6/6 D6/2 C6/8 | D6/6 A5/2 F#5/8 | G5/4 Bb5/4 D6/8 | Eb6/6 Bb5/2 G5/8 | C6/3 D6/3 Eb6/2 G6/8 | F#6/6 D6/2 A5/8 | C6/4 A5/4 F#5/4 Eb5/4 | D5/4 F#5/4 A5/4 C6/4' },
      c: { chords: 'Gm F#dim7 Gm F#dim7 Ab Ab D7 D7', bass: '1.1.1.1.1.1.1.1.', arp: '0.2.4.2.1.3.5.3.',
        lead: 'G5/16 | A5/8 Eb5/8 | Bb5/16 | C6/8 A5/8 | Ab5/12 C6/4 | Eb6/16 | D6/8 C6/8 | A5/8 F#5/8' },
    }, form: 'a:bah a:pabds a:pabdl b:pabdlv a:pabdlvs c:pbahlr b:pabdlvs a:pabdlvs+1 b:pabdlvs+1' },
  whiteheat: { name: 'White Heat', mood: 'For a boss: the fastest one, hammer on metal', at: ['foundry'], bpm: 146, bright: 2100, always: .85, voice: 'saw', beat: 'four', gain: 1.25,
    parts: {
      a: { chords: 'Cm Bdim7 Cm Db Cm Bdim7 Ab G7', bass: '1121112111211212', arp: '0213243502132435', stab: 'x...x..x..x.....',
        lead: 'C6/6 Eb6/2 D6/4 C6/4 | B5/4 Ab5/4 F5/4 D5/4 | Eb5/3 G5/3 C6/2 G5/8 | F5/3 Ab5/3 Db6/2 Ab5/8 | C6/6 Eb6/2 D6/4 C6/4 | B5/4 D6/4 F6/8 | Eb6/6 C6/2 Ab5/8 | G5/4 B5/4 D6/8' },
      b: { chords: 'Fm G Cm Ab Fm G Ab G', bass: '1112111211121122', arp: '0123432101234567', stab: 'x..x..x.........',
        lead: 'Ab5/6 G5/2 F5/4 C5/4 | D5/4 G5/4 B5/8 | C6/6 B5/2 G5/8 | Eb5/4 Ab5/4 C6/8 | C6/3 Ab5/3 F5/2 F6/8 | D6/6 B5/2 G5/8 | Eb6/3 D6/3 C6/2 Ab5/8 | B5/4 D6/4 G6/8' },
      c: { chords: 'Cm Cm Bdim7 Bdim7 Db Db G G', bass: '1.1.1.1.1.1.1.1.', arp: '0...2...3...5...',
        lead: 'G5/16 | Eb5/16 | Ab5/16 | F5/8 D5/8 | F5/16 | Ab5/8 Db6/8 | D6/16 | B5/8 G5/8' },
    }, form: 'a:bah a:pabdl a:pabdlvs b:pabdl a:pabdlv c:pbhlr b:pabdlvs a:pabdlvs b:pabdlvs' },
  lastlight: { name: 'Last Light', mood: 'Warm and unhurried, for the evening in town', at: ['town'], bpm: 84, bright: 1350, always: 0, calm: true, voice: 'glass', beat: 'soft', gain: 1.15,
    parts: {
      a: { chords: 'Bbmaj7 C Am7 Dm Bbmaj7 C F A', bass: '1.....1.2.......', arp: '0.2.1.3.2.4.3.1.',
        lead: 'D5/6 F5/2 A5/8 | G5/6 E5/2 C5/8 | E5/6 G5/2 C6/8 | A5/12 F5/4 | D5/6 F5/2 A5/4 F5/4 | G5/4 C6/4 E5/8 | A5/6 G5/2 F5/8 | E5/8 C#5/8' },
      b: { chords: 'Gm7 C F Dm Gm7 C Dm Dm', bass: '1.....1...5.2...', arp: '0.1.2.3.4.3.2.1.',
        lead: 'Bb5/8 G5/4 D5/4 | E5/6 G5/2 C6/8 | A5/12 C6/4 | F5/8 D5/8 | Bb5/6 A5/2 G5/8 | E5/4 G5/4 C5/8 | D5/16 | -/8 F5/4 A5/4' },
    }, form: 'a:pa a:pabl b:pabl a:pabhl b:pabhlv a:palv' },
  delvers: { name: 'Dread Delvers', mood: 'The main theme: big drums and a tune to come home with', at: ['rift'], bpm: 120, bright: 1800, always: .6, voice: 'solo', beat: 'rock', gain: 1,
    parts: {
      a: { chords: 'Em C G D Em C Am B', bass: '1.1.1.121.1.1.12', arp: '0213021302130213', stab: 'x..x..x.........',
        lead: 'B4/4 E5/4 F#5/2 G5/6 | G5/3 F#5/3 E5/2 C5/8 | B4/4 D5/4 G5/2 B5/6 | A5/3 G5/3 F#5/2 D5/8 | B5/4 G5/4 E5/2 G5/6 | C6/3 B5/3 G5/2 E5/8 | A5/4 E5/4 C5/2 E5/6 | F#5/4 D#5/4 B4/8' },
      b: { chords: 'C D Em G C D B B7', bass: '1.121.121.121.12', arp: '0123432101234321', stab: 'x.....x...x.....',
        lead: 'E5/3 G5/3 C6/2 B5/4 G5/4 | F#5/3 A5/3 D6/2 A5/8 | B5/6 G5/2 E5/8 | D5/4 G5/4 B5/8 | C6/3 B5/3 G5/2 E5/8 | D6/3 C#6/3 A5/2 F#5/8 | F#5/4 B5/4 D#6/8 | A5/4 F#5/4 B5/8' },
      c: { chords: 'Em Em C C Am Am B B', bass: '1.......1.......', arp: '0.2.1.3.2.4.3.1.',
        lead: 'G5/12 F#5/4 | E5/8 B4/8 | G5/16 | C5/8 E5/8 | A5/12 G5/4 | E5/8 C5/8 | F#5/16 | D#5/8 F#5/8' },
    }, form: 'c:pa a:pabhl a:pabdlv b:pabdls c:pablr a:pabdlvs b:pabdlvs a:pabdlvs+2 b:pabdlvs+2' },
};
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10] };
const pitch = (l, s) => STEP[l] + (s === '#' ? 1 : s === 'b' ? -1 : 0);
const chordOf = t => { const m = /^([A-G])([#b]?)(.*)$/.exec(t), k = KIND[m?.[3]]; if (!k) throw new Error(`chord ${t}`); const root = (pitch(m[1], m[2]) + 12) % 12; return { root, notes: k.map(n => (root + n) % 12) }; };
// The tune of a part as [step in sixteenths, note, length], notes as MIDI numbers.
function tuneOf(text, name) {
  const out = [], bars = text.split('|'); bars.forEach((b, i) => { let t = i * 16; for (const w of b.trim().split(/\s+/)) { const m = /^(?:([A-G])([#b]?)(\d)|([-~]))\/(\d+)$/.exec(w); if (!m) throw new Error(`${name}: ${w}`); const l = +m[5]; if (m[1]) out.push([t, pitch(m[1], m[2]) + 12 * (+m[3] + 1), l]); else if (m[4] === '~') out.at(-1)[2] += l; t += l; } if (t !== i * 16 + 16) throw new Error(`${name}: bar ${i + 1} has ${t - i * 16} sixteenths`); });
  return { notes: out, bars: bars.length };
}
export function read(id, r) {
  const parts = Object.fromEntries(Object.entries(r.parts).map(([k, p]) => { const chords = p.chords.split(' ').map(chordOf), t = tuneOf(p.lead, `${id} ${k}`); if (t.bars !== chords.length) throw new Error(`${id} ${k}: ${chords.length} chords, ${t.bars} bars of tune`); return [k, { ...p, chords, lead: t.notes }]; }));
  const form = r.form.split(' ').map(x => { const [, k, who, up] = /^(\w):([a-z]+)(?:\+(\d))?$/.exec(x); return { part: parts[k], who: new Set(who), up: +up || 0 }; }), plan = form.flatMap(f => f.part.chords.map((_, i) => ({ ...f, i, last: i === f.part.chords.length - 1 })));
  return { ...r, id, parts, form, plan, bars: plan.length };
}
import { HUSH_SONGS } from './act3-music.js';
export const SONGS = Object.fromEntries(Object.entries({ ...RAW, ...HUSH_SONGS }).map(([id, r]) => [id, read(id, r)]));
