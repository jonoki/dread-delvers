// The third act's music: one short loop for each place in the format of PLACES in sound.js, and four pieces written out in full in the format of songs.js.
// Original synthwave in minor keys. No bells anywhere in this act (Oki).
export const HUSH_MUSIC = {
  // C sharp minor, thin air. The arpeggio climbs like steps and never gets to the top.
  stair: { bpm: 96, root: 49, bright: 1250, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [3, 7, 10, 14], [-2, 2, 5, 10]], bass: '1..1..1.1..1..1.', arp: '0.1.2.3.1.2.3.4.', lead: 'glass',
    tune: [[[7, 6], [10, 2], [12, 8], [null, 16]], [[7, 6], [3, 2], [0, 8], [null, 16]], [[10, 4], [7, 4], [14, 8], [null, 16]], [[10, 6], [5, 2], [2, 8], [null, 16]]] },
  // G sharp minor, slow and wide, for black ice with something under it.
  tarn: { bpm: 78, root: 56, bright: 800, chords: [[0, 3, 7, 14], [-4, 0, 3, 8], [-7, -4, 0, 5], [-1, 2, 5, 8]], bass: '1.......1.....1.', arp: '0...1...2...3.2.', lead: 'glass', deep: true,
    tune: [[[7, 4], [2, 12], [null, 16]], [[3, 4], [0, 12], [null, 16]], [[5, 4], [0, 8], [-4, 4], [null, 16]], [[2, 8], [5, 8], [null, 16]]] },
  // B flat minor, a stately dance in the wrong key. The last chord is a half step off.
  court: { bpm: 108, root: 46, bright: 1400, chords: [[0, 3, 7, 12], [5, 8, 12, 15], [2, 5, 8, 12], [-1, 2, 5, 11]], bass: '1...2.1.1...2.12', arp: '0.2.1.3.0.2.1.3.', lead: 'reed',
    tune: [[[12, 4], [10, 2], [7, 2], [3, 8], [null, 16]], [[8, 4], [12, 4], [15, 8], [null, 16]], [[14, 4], [12, 2], [8, 2], [5, 8], [null, 16]], [[11, 6], [5, 2], [2, 8], [null, 16]]] },
  // E flat minor for the Hollow Stag: hooves in the bass, and chords that stop short.
  throne: { bpm: 142, root: 51, bright: 1950, chords: [[0, 3, 7, 12], [-4, 0, 3, 7], [1, 5, 8, 13], [-1, 2, 5, 8]], bass: '1.111.111.111.12', arp: '0123021302130432', lead: 'saw', always: .75,
    tune: [[[12, 3], [15, 3], [19, 2], [15, 8], [null, 16]], [[12, 3], [15, 3], [12, 2], [8, 8], [null, 16]], [[13, 3], [17, 3], [20, 2], [17, 8], [null, 16]], [[14, 4], [11, 4], [8, 4], [5, 4], [2, 8], [null, 8]]] },
};
export const HUSH_FIRST = { stair: ['Thin Air', 'Climbing, step by step', 'stair'], tarn: ['Black Ice', 'Slow and wide, with something under it', 'tarn'], court: ['The Ninth Dance', 'Stately, and slightly wrong', 'court'], throne: ['Hoofbeat', 'Boss music at a gallop', 'throne'] };
export const HUSH_SONGS = {
  whiteout: { name: 'Whiteout', mood: 'Wind at your back and no path in front', at: ['stair'], bpm: 118, bright: 1600, always: .45, voice: 'glass', beat: 'four', gain: 1,
    parts: {
      a: { chords: 'C#m C#m A A E E B B', bass: '1..1..1.1..1..12', arp: '0.1.2.3.1.2.3.4.', stab: 'x.....x.........',
        lead: 'G#5/6 E5/2 C#5/8 | -/4 E5/4 G#5/8 | A5/6 G#5/2 E5/8 | C#5/12 E5/4 | G#5/6 B5/2 E5/8 | -/4 G#5/4 B5/8 | D#6/6 B5/2 F#5/8 | B5/8 D#5/8' },
      b: { chords: 'F#m G# C#m A F#m B G# G#', bass: '1.1.1.121.1.1.12', arp: '0123432101234321', stab: 'x..x..x.........',
        lead: 'C#6/6 A5/2 F#5/8 | C6/6 G#5/2 D#5/8 | E5/4 G#5/4 C#6/8 | E6/6 C#6/2 A5/8 | A5/3 C#6/3 F#5/2 C#6/8 | D#6/6 B5/2 F#5/8 | G#5/4 C6/4 D#6/8 | C6/8 G#5/8' },
      c: { chords: 'A A E E F#m F#m G# G#', bass: '1.......1.......', arp: '0...1...2...3...',
        lead: 'C#6/16 | A5/8 E5/8 | B5/16 | G#5/16 | A5/12 C#6/4 | F#5/16 | G#5/8 C6/8 | D#6/16' },
    }, form: 'c:pa a:pabh a:pabdl b:pabdls a:pabdlv c:palr b:pabdlv a:pabdlvs b:pabdlvs' },
  undertow: { name: 'Glass Undertow', mood: 'Half speed over deep water, and the ice hums', at: ['tarn'], bpm: 92, bright: 1000, always: .4, voice: 'solo', beat: 'half', gain: 1,
    parts: {
      a: { chords: 'Fm Fm Db Db Bbm Bbm C C', bass: '1.....1...1.1...', arp: '0.1.2.4.3.2.1.2.',
        lead: 'C6/12 Ab5/4 | F5/16 | Ab5/8 F5/8 | Db5/16 | F5/6 Bb5/2 Db6/8 | -/8 Bb5/4 F5/4 | G5/12 E5/4 | C5/8 E5/8' },
      b: { chords: 'Db Eb Fm Fm Db Eb C C', bass: '1.1..1.1..1.1.12', arp: '0123432112343212', stab: 'x.......x.......',
        lead: 'F5/6 Ab5/2 Db6/8 | Eb6/6 Bb5/2 G5/8 | C6/12 Ab5/4 | F5/16 | Ab5/6 Db6/2 F6/8 | Eb6/6 Bb5/2 G5/8 | C6/4 G5/4 E5/8 | G5/8 C6/8' },
      c: { chords: 'Fm Fm Gdim7 Gdim7 Db Db C C', bass: '1...............', arp: '0...1...2...3...',
        lead: '-/16 | C6/8 Ab5/8 | Bb5/16 | G5/8 E5/8 | -/16 | Ab5/8 F5/8 | G5/16 | E5/8 C5/8' },
    }, form: 'c:pa a:pab a:pabdl b:pabdlv a:pabdlv c:pbal b:pabdlsr a:pabdlvs' },
  courtly: { name: 'Eighth Course', mood: 'A dance for guests who stopped moving long ago', at: ['court'], bpm: 112, bright: 1450, always: .5, voice: 'reed', beat: 'rock', gain: 1,
    parts: {
      a: { chords: 'Dm Gm Dm A Dm Gm A A', bass: '1...1.2.1...1.12', arp: '0.2.1.3.2.4.3.1.', stab: 'x...x...........',
        lead: 'A5/4 F5/2 E5/2 D5/8 | Bb5/4 G5/2 F5/2 D5/8 | F5/3 E5/3 D5/2 A5/8 | C#5/4 E5/4 A5/8 | A5/4 D6/2 C6/2 A5/8 | Bb5/4 D6/4 G5/8 | A5/3 G5/3 E5/2 C#5/8 | E5/8 A5/8' },
      b: { chords: 'Bb F Gm A Bb C Dm Dm', bass: '1.1.2.1.1.1.2.12', arp: '0213243102132431', stab: 'x..x..x.........',
        lead: 'D6/6 Bb5/2 F5/8 | C6/6 A5/2 F5/8 | Bb5/4 G5/4 D5/8 | C#6/6 A5/2 E5/8 | D6/3 F6/3 D6/2 Bb5/8 | E6/6 C6/2 G5/8 | F6/4 D6/4 A5/8 | D5/8 A5/8' },
      c: { chords: 'Dm C#dim7 Dm C#dim7 Bb Bb A A', bass: '1.....1.........', arp: '0.1.2.3.4.3.2.1.',
        lead: 'A5/16 | Bb5/8 G5/8 | A5/16 | E5/8 G5/8 | D6/12 Bb5/4 | F5/16 | E5/8 A5/8 | C#6/16' },
    }, form: 'c:pa a:pab a:pabdl b:pabdl a:pabdlvs c:palr b:pabdlv a:pabdlvs b:pabdlvs' },
  hollow: { name: 'Empty Saddle', mood: 'For a boss: a gallop that never tires', at: ['throne'], bpm: 144, bright: 2000, always: .8, voice: 'saw', beat: 'four', gain: 1.2,
    parts: {
      a: { chords: 'Ebm Ebm Cb Cb Abm Abm Bb7 Bb7', bass: '1.111.111.111.12', arp: '0213021302130432', stab: 'x..x....x.......',
        lead: 'Bb5/3 Eb6/3 Gb6/2 Eb6/8 | -/8 Bb5/4 Gb5/4 | B5/3 Eb6/3 Gb6/2 Eb6/8 | B5/6 Gb5/2 Eb5/8 | Ab5/3 B5/3 Eb6/2 B5/8 | -/8 Ab5/4 Eb5/4 | D6/4 Bb5/4 F5/8 | Ab5/4 D5/4 F5/8' },
      b: { chords: 'Abm Bb Ebm Cb Abm Bb Ebm Ebm', bass: '1112111211121122', arp: '0123432101234567', stab: 'x..x..x.........',
        lead: 'Eb6/6 B5/2 Ab5/8 | F6/6 D6/2 Bb5/8 | Gb6/4 Eb6/4 Bb5/8 | Eb6/6 B5/2 Gb5/8 | Ab5/3 B5/3 Eb6/2 Ab6/8 | F6/6 D6/2 Bb5/8 | Eb6/12 Gb6/4 | Eb6/16' },
      c: { chords: 'Ebm Ebm Ddim7 Ddim7 Cb Cb Bb Bb', bass: '1.1.1.1.1.1.1.1.', arp: '0...2...3...5...',
        lead: 'Bb5/16 | Gb5/8 Eb5/8 | Ab5/16 | F5/8 D5/8 | Gb5/16 | B5/8 Eb6/8 | D6/16 | Bb5/8 F5/8' },
    }, form: 'a:bah a:pabdl a:pabdlvs b:pabdl a:pabdlv c:pbhlr b:pabdlvs a:pabdlvs b:pabdlvs' },
};
