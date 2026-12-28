// The second act's own music, in the format of PLACES in sound.js: original synthwave in minor keys.
export const LOW_MUSIC = {
  // B minor, a slow swell with a buoy bell. The bass rocks like a moored ship.
  harbour: { bpm: 86, root: 47, bright: 1050, chords: [[0, 3, 7, 14], [-2, 2, 5, 10], [-4, 0, 3, 10], [-5, -1, 2, 5]], bass: '1..1..1...1.1...', arp: '0.1.2.4.3.2.1.2.', lead: 'glass', toll: true,
    tune: [[[7, 6], [10, 2], [7, 8], [null, 16]], [[5, 6], [2, 2], [5, 8], [null, 16]], [[3, 6], [7, 2], [10, 12], [null, 12]], [[11, 6], [7, 2], [2, 8], [null, 16]]] },
  // F minor, dry and ticking. A half diminished chord and a diminished one keep it from coming to rest.
  bone: { bpm: 98, root: 53, bright: 850, chords: [[0, 3, 7, 12], [2, 5, 8, 12], [-4, 0, 3, 7], [-1, 2, 5, 8]], bass: '1.....1.1.....2.', arp: '0..2..3..5..3.2.', lead: 'reed',
    tune: [[[12, 3], [7, 3], [3, 2], [0, 8], [null, 16]], [[8, 3], [5, 3], [2, 10], [null, 16]], [[7, 3], [3, 3], [0, 2], [3, 8], [null, 16]], [[5, 3], [8, 3], [11, 10], [null, 16]]] },
  // A Phrygian, a hot march. The flat second chord never lets go.
  cloister: { bpm: 112, root: 45, bright: 1700, chords: [[0, 3, 7, 12], [1, 5, 8, 12], [-2, 1, 5, 10], [0, 3, 7, 10]], bass: '1.1.2.1.1.1.2.12', arp: '0320132003201321', lead: 'saw',
    tune: [[[12, 6], [13, 2], [12, 4], [10, 4], [null, 16]], [[8, 6], [5, 2], [8, 8], [null, 16]], [[10, 4], [8, 4], [5, 4], [1, 4], [null, 16]], [[3, 4], [1, 4], [0, 12], [null, 12]]] },
  // D minor for the Bellfounder: hammer strokes under diminished chords, with her bell in every round.
  foundry: { bpm: 140, root: 50, bright: 2000, chords: [[0, 3, 7, 12], [-1, 2, 5, 8], [-4, 0, 3, 7], [1, 4, 7, 10]], bass: '1121112111211212', arp: '0213243502132435', lead: 'saw', always: .75, toll: true,
    tune: [[[12, 6], [15, 2], [14, 4], [12, 4], [null, 16]], [[11, 4], [8, 4], [5, 4], [2, 4], [null, 16]], [[12, 4], [8, 4], [7, 4], [3, 4], [0, 8], [null, 8]], [[13, 4], [10, 4], [7, 4], [4, 4], [1, 8], [null, 8]]] },
};
