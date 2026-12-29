// THE TUNE (AIR): two small figures and nothing else. The gallop, DUM da dum DUM dum, up and down a chord; and the slither, F E Eb D, four steps down like slime off a table.
// Gallop, slither, gallop, answer; the same once more, higher; then the gallop climbs through four chords and the slither brings it home. In D major after the drain it slithers F# F E D.
// Form: A A B A of 16 16 8 16 bars. Each part sings it with a voice of its own (LEAD) and beats time in its own way (KIT); who enters a part for the first time hears it from its first bar.
// All tunes are our own: D minor with an Eb that has no business there; after the drain the same people in D major.
const { floor } = Math;

// 16 bars of 4/4 in sixteenths, a little swung. [bass, chord...]
const BPM = 106;
export const S16 = 60 / BPM / 4; // seconds of a sixteenth
const MINOR = [
  [38, 62, 65, 69],
  [38, 62, 65, 72],
  [34, 62, 65, 69],
  [33, 61, 64, 67],
  [38, 62, 65, 69],
  [41, 60, 65, 69],
  [39, 58, 63, 67],
  [33, 61, 64, 70],
  [43, 58, 62, 65],
  [36, 58, 64, 67],
  [41, 57, 60, 64],
  [34, 58, 62, 65],
  [40, 58, 62, 67],
  [33, 57, 61, 67],
  [38, 57, 62, 65],
  [33, 61, 64, 67],
];
const MAJOR = [
  [38, 62, 66, 69],
  [35, 62, 66, 71],
  [43, 62, 67, 71],
  [45, 61, 64, 69],
  [38, 62, 66, 69],
  [42, 61, 66, 69],
  [43, 59, 62, 67],
  [45, 61, 67, 69],
  [43, 59, 62, 67],
  [45, 61, 64, 69],
  [42, 57, 61, 66],
  [35, 59, 62, 66],
  [40, 59, 64, 67],
  [45, 57, 61, 67],
  [38, 57, 62, 66],
  [45, 61, 64, 67],
];
// The tune itself: [sixteenth, length, note] by bar. go = the gallop on three notes (low, home, high), sl = the slither from a note.
const go = (home, low, high, end = home) => [
    [0, 3, home],
    [4, 1, low],
    [6, 2, home],
    [8, 3, high],
    [12, 2, end],
  ],
  sl = (a, b, c, d, long = 5) => [
    [0, 2, a],
    [2, 2, b],
    [4, 2, c],
    [6, long, d],
  ];
const AIR = [
  go(74, 69, 77),
  sl(77, 76, 75, 74),
  go(74, 70, 77),
  sl(76, 74, 73, 69),
  go(74, 69, 77),
  [...sl(81, 79, 78, 77), [14, 1, 74]],
  go(75, 70, 79),
  [
    [0, 2, 76],
    [4, 2, 73],
    [8, 5, 69],
  ],
  go(74, 70, 79),
  sl(79, 77, 76, 72),
  go(72, 69, 77),
  sl(77, 76, 75, 74),
  go(70, 67, 76, 74),
  [
    [0, 2, 73],
    [2, 2, 74],
    [4, 2, 76],
    [6, 2, 79],
    [8, 5, 76],
  ],
  sl(77, 76, 75, 74, 8),
  [
    [10, 1, 69],
    [12, 1, 71],
    [14, 1, 73],
  ],
];
const AIR_DAY = [
  go(74, 69, 78),
  sl(78, 77, 76, 74),
  go(74, 71, 79),
  sl(76, 74, 73, 69),
  go(74, 69, 78),
  [...sl(81, 80, 79, 78), [14, 1, 74]],
  go(74, 71, 79, 76),
  [
    [0, 2, 76],
    [4, 2, 73],
    [8, 5, 69],
  ],
  go(74, 71, 79),
  sl(79, 78, 76, 73),
  go(73, 69, 78),
  sl(78, 77, 76, 74),
  go(71, 67, 76, 74),
  [
    [0, 2, 73],
    [2, 2, 74],
    [4, 2, 76],
    [6, 2, 79],
    [8, 5, 76],
  ],
  sl(78, 77, 76, 74, 8),
  [
    [10, 1, 69],
    [12, 1, 71],
    [14, 1, 73],
  ],
];
const DAY = (n) => ({ 77: 78, 70: 71, 82: 83 })[n] ?? n; // the middle part by day
// The middle part: eight bars with long breath, sung by a toy trumpet.
const MINOR_B = [
    [34, 58, 62, 65],
    [36, 60, 64, 67],
    [41, 57, 60, 65],
    [38, 57, 62, 65],
    [43, 58, 62, 67],
    [39, 58, 63, 67],
    [33, 57, 61, 64],
    [33, 61, 64, 67],
  ],
  MAJOR_B = [
    [43, 59, 62, 66],
    [45, 61, 64, 69],
    [42, 57, 61, 66],
    [35, 59, 62, 66],
    [40, 59, 64, 67],
    [43, 59, 62, 67],
    [45, 57, 61, 64],
    [45, 61, 64, 67],
  ];
const AIR_B = [
  [
    [0, 3, 74],
    [4, 3, 77],
    [8, 6, 82],
  ],
  [
    [0, 3, 81],
    [4, 3, 79],
    [8, 6, 76],
  ],
  [
    [0, 3, 77],
    [4, 1, 76],
    [6, 1, 77],
    [8, 6, 81],
  ],
  [
    [2, 1, 81],
    [4, 1, 79],
    [6, 1, 77],
    [8, 6, 74],
  ],
  [
    [0, 3, 79],
    [4, 3, 82],
    [8, 4, 86],
    [13, 1, 82],
  ],
  [
    [0, 3, 79],
    [4, 3, 74],
    [8, 6, 70],
  ],
  [
    [0, 2, 69],
    [3, 1, 73],
    [6, 2, 76],
    [10, 1, 79],
    [12, 3, 81],
  ],
  [
    [0, 2, 73],
    [8, 1, 69],
    [10, 1, 73],
    [12, 1, 76],
    [14, 1, 79],
  ],
];
const AIR_B_DAY = AIR_B.map((l) => l.map(([s, d, n]) => [s, d, DAY(n)]));
export const FORM = 56 * 16; // sixteenths of A A B A
export const S16_BOSS = 15 / 118; // with a boss it goes faster

// What is played at this sixteenth: the bar, how often the verse has come round, its chord and its piece of the tune.
export const plan = (step, day) => {
  const bar = floor(step / 16) % 56,
    middle = bar >= 32 && bar < 40,
    k = middle ? bar - 32 : bar % 16;
  return {
    bar: k,
    middle,
    round: bar < 16 ? 0 : bar < 32 ? 1 : middle ? 2 : 3,
    chord: middle ? (day ? MAJOR_B : MINOR_B)[k] : (day ? MAJOR : MINOR)[k],
    air: middle ? (day ? AIR_B_DAY : AIR_B)[k] : (day ? AIR_DAY : AIR)[(bar >= 40 ? bar - 40 : bar) % 16],
  };
};
