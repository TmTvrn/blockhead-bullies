// Act 1, Torn Meadow. E dorian: the raised sixth is Pip's edge, and his four notes
// (B E F# C#) hang on it. The middle slides to A flat lydian for the Hums' song, and
// the bullies' work song barges in underneath before he answers it.
const PIP = `
  e5:3 f#5:3 c#5:6 -:2 b4:2 | d5:3 e5:3 b4:8 -:2 | -:2 a4:2 b4:2 d5:2 f#5:5 e5:1 d5:2 | e5:3 c#5:3 f#4:6 -:2 b4:2 |
  e5:3 f#5:3 b5:6 -:2 a5:2 | f#5:3 d5:3 a5:4 -:2 e5:2 f#5:2 | g5:3 f#5:9 e5:2 d5:2 | e5:3 a4:3 b4:6 -:2 b4:2`;
const PIP_UP = `
  e5:3 f#5:3 c#5:6 -:2 b4:2 | d5:3 e5:3 b4:5 -:1 a4:1, b4:1, e5:2 | f#5:3 a5:3 f#5:4 e5:1 d5:1 b4:2 a4:2 | b4:3 c#5:3 f#5:6^ -:2 b4:2 |
  e5:3 f#5:3 b5:6 -:2 b5:2 | a5:3 g5:3 e5:4 d5:2 c#5:2 e5:2 | b5:3> f#5:9 -:4 | a5:3> e5:9 -:4`;
const CHORDS_A = 'Em69 | A9sus/E | Gmaj9 | A69 | Em9 | Bm11 | Cmaj7#11 | D69/F#';

const BASS_A = `
  e2:3> -:1 e2:1 -:1 b1:2 d2:1 e2:2 -:1 g2:2 e2:2 | e2:3> -:1 e2:1 -:1 e3:2' c#3:1 b2:2 -:1 a2:2 f#2:2 |
  g2:3> -:1 g2:1 -:1 d2:2 f#2:1 g2:2 -:1 b2:2 g2:2 | a2:3> -:1 a2:1 -:1 e2:2 g2:1 a2:2 -:1 f#2:1 g2:1 f#2:2 |
  e2:3> -:1 e2:1 -:1 b1:2 d2:1 e2:2 -:1 g2:2 a2:2 | b2:3> -:1 b2:1 -:1 f#2:2 a2:1 b2:2 -:1 b1:2 b1:2 |
  c2:3> -:1 c3:1' -:1 g2:2 b2:1 c3:2 -:1 g2:2 c2:2 | f#2:3> -:1 d2:1 -:1 a2:2 b2:1 a2:2 -:1 f#2:1 e2:1 d2:2`;

const DRUMS = [
  { inst: 'kick', hits: 'X.....x...x..... | X..x......x..x..', not: [7] },
  { inst: 'kick', hits: 'X.....x...X.X...', bars: [7] },
  { inst: 'snare', hits: '....X..o.o..X... | ....X..o.o..X..o', not: [7] },
  { inst: 'snare', hits: '....X..o.oX.XxXX', bars: [7] },
];
const HATS = [
  { inst: 'hat', hits: 'x.oxx.oxx.oxx.o. | x.oxx.oxx.oxx...', pan: 0.25 },
  { inst: 'open', hits: '................ | ..............x.', pan: 0.25 },
];
const HANDS = [
  { inst: 'quinto', hits: '...x..x....x..x. | ...x..x....x.xx.', pan: -0.4 },
  { inst: 'conga', hits: 'x.......x.x..... | x.......x.......', pan: -0.25 },
  { inst: 'slap', hits: '......o......... | ..o.......o.....', pan: -0.4 },
];
const SHAKE = { inst: 'shaker', hits: 'xoXoxoXoxoXoxoXo', pan: 0.45 };
const FIGURE = '0241.324130241.3 | 0241.32413.24130';
const PUSH = '...x-----.x---.. | ......x---..x--.';

export const meadow = {
  name: 'meadow', bpm: 122, key: [4, 'dorian'], swing: 0.12, gain: 0.78, oom: true,
  echo: { steps: 3, again: 0.5, wet: 0.55, top: 3400 },
  levels: { open: 0.95, B: 0.86, C: 0.95, A3: 1.06 },
  channels: {
    lead: { inst: 'mute', gain: 0.77, pan: 0.05, echo: 0.36 },
    edge: { inst: 'kalimba', gain: 0.38, pan: 0.1, echo: 0.2 },
    double: { inst: 'sax', gain: 0.33, pan: -0.2, echo: 0.2, flow: [0.55, 0.8] },
    answer: { inst: 'flute', gain: 0.16, pan: -0.55, echo: 0.6 },
    song: { inst: 'ocarina', gain: 0.48, pan: -0.1, echo: 0.55 },
    songLow: { inst: 'strings', gain: 0.39, pan: 0.45, echo: 0.3 },
    figure: { inst: 'kalimba', gain: 0.3, pan: 0.6, echo: 0.35, lo: 59, hi: 78, voices: 4 },
    keys: { inst: 'fmkey', gain: 0.17, pan: -0.55, echo: 0.3, lo: 54, hi: 71, voices: 4, flow: [0.1, 0.3], cut: 180 },
    pad: { inst: 'pad', gain: 0.12, pan: 0.2, echo: 0.3, lo: 50, hi: 68, voices: 4, cut: 200 },
    strings: { inst: 'strings', gain: 0.36, pan: 0.5, echo: 0.3, flow: [0.45, 0.7], cut: 200 },
    hum: { inst: 'ooh', gain: 0.073, pan: -0.25, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    crew: { inst: 'bone', gain: 0.6, pan: -0.3, echo: 0.2 },
    crewLow: { inst: 'tuba', gain: 0.45, pan: 0.2 },
    bass: { inst: 'ebass', gain: 0.26, pan: 0, top: 4200 },
    drums: { gain: 0.31, flow: [-0.5, 0.35], pan: 0, echo: 0.05 },
    hats: { gain: 0.57, pan: 0.1, flow: [0.2, 0.45] },
    hands: { gain: 0.66, pan: 0, echo: 0.18 },
    shake: { gain: 1.4, pan: 0, flow: [0.35, 0.65] },
  },
  form: ['open', 'A', 'A2', 'B', 'C', 'B2', 'A3', 'turn'],
  loop: 1,
  sections: {
    open: {
      bars: 4, chords: 'Em9 | A13/E | Em9 | A13/E',
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true },
      hands: HANDS, bass: '-:16 | -:16 | e2:3> -:9 e2:2 g2:2 | e2:3> -:5 b1:2 d2:2 e2:2 f#2:2',
      lead: '-:16 | -:16 | -:16 | -:14 b4:2',
      drums: { inst: 'snare', hits: '..............xx', bars: [3] },
    },
    A: {
      bars: 8, chords: CHORDS_A, lead: PIP, edge: PIP, bass: BASS_A, drums: DRUMS, hats: HATS, hands: HANDS, shake: SHAKE,
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true }, keys: { play: PUSH },
      hum: { play: 'x---------------' },
    },
    A2: {
      bars: 8, chords: 'Em69 | A9sus/E | Gmaj9 | A69 | Em9 | C#m7b5 | Cmaj7#11 | Bbmaj7#11', lead: PIP_UP, edge: PIP_UP, double: PIP_UP,
      bass: `
        e2:3> -:1 e2:1 -:1 b1:2 d2:1 e2:2 -:1 g2:2 e2:2 | e2:3> -:1 e2:1 -:1 e3:2' c#3:1 b2:2 -:1 a2:2 f#2:2 |
        g2:3> -:1 g2:1 -:1 d2:2 f#2:1 g2:2 -:1 b2:2 g2:2 | a2:3> -:1 a2:1 -:1 e2:2 g2:1 a2:2 -:1 f#2:1 g2:1 f#2:2 |
        e2:3> -:1 e2:1 -:1 b1:2 d2:1 e2:2 -:1 b2:2 d3:2 | c#3:3> -:1 c#3:1 -:1 g2:2 b2:1 c#3:2 -:1 g2:2 e2:2 |
        c2:3> -:1 c3:1' -:1 g2:2 b2:1 c3:2 -:1 g2:2 c2:2 | bb1:3> -:1 bb2:1' -:1 f2:2 a2:1 bb2:2 -:1 f2:2 a1:2`,
      drums: DRUMS, hats: HATS, hands: HANDS, shake: SHAKE,
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true }, keys: { play: PUSH },
      hum: { play: 'x---------------' },
      answer: `-:10 b5:1 c#6:1 d6:4~ | -:16 | -:16 | -:12 e6:1 d6:1 b5:2 | -:12 f#5:1 g5:1 b5:2 | -:16 | -:4 e5:1 f#5:1 b5:2 g5:2 f#5:6 | -:4 d5:1 e5:1 a5:2 f5:2 e5:6`,
      strings: `b4:8 a4:8 | g4:8 f#4:8 | b4:8 a4:8 | a4:4 f#4:4 e4:8 | g4:8 b4:8 | b4:8 g4:8 | e4:12 d4:4 | d4:12 e4:4`,
    },
    // The Hums' song: a hair down, back, then the fifth they reach for.
    // It never touches its home note; that is kept for the day Oom wakes up.
    B: {
      bars: 8, key: [8, 'lydian'], chords: 'Abmaj9 | Abmaj7#11 | Gm7 | Cm9 | Fm9 | Bb/Ab | Gm7 | F#m7b5 B7#5',
      song: `eb5:3 d5:1 eb5:4 bb5:8 | -:4 c6:2 g5:2 f5:2 d5:6 | f5:3 eb5:1 f5:4 c6:8 | -:4 bb5:2 c6:2 g5:2 d5:6 |
        eb5:3 d5:1 eb5:4 c6:4 g5:4 | f5:6 d5:2 bb4:8 | d5:3 c5:1 d5:4 f5:8 | e5:4 c5:4 d#5:8`,
      songLow: `c5:8 eb5:8 | d5:16 | bb4:8 d5:8 | eb5:12 d5:4 | c5:8 eb5:8 | d5:8 f4:8 | bb4:8 d5:8 | c5:8 b4:8`,
      bass: `ab1:6> ab2:2 eb2:6 ab1:2 | ab1:6> ab2:2 g2:2 eb2:4 ab1:2 | g1:6> g2:2 d2:6 g1:2 | c2:6> c3:2 g2:2 eb2:4 c2:2 |
        f2:6> f1:2 c2:6 f1:2 | ab1:6> f2:2 d2:4 bb1:4 | g1:6> d2:2 g2:4 f2:4 | f#2:6> c2:2 b1:3> d#2:3 f#2:2`,
      lead: `-:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:14 b4:2`,
      figure: { play: '0..2..4...3..2.. | 0..2..4...5..4..' }, pad: { play: 'x---------------', still: true },
      hum: { play: 'x---------------' }, keys: { play: '........x-------' },
      drums: [{ inst: 'kick', hits: 'X.........x.....' }, { inst: 'cajon', hits: '........X......o' }], hands: HANDS, shake: SHAKE,
    },
    // Heave, ho. He lets them finish their line and then makes fun of it.
    C: {
      bars: 8, chords: 'Em7 | Em7 | Em7 | A9 | Em7 | Em7 | Cmaj7#11 | B7#9',
      crew: `e3:3> -:1 e3:3> -:1 g3:3 bb3:5>v | -:16 | e3:3> -:1 e3:3> -:1 g3:2 bb3:2 a3:4>v | -:16 | e3:3> -:1 e3:3> -:1 g3:3 bb3:5>v | -:16 | b3:4 g3:4 f#3:4 e3:4 | d#3:3> -:1 d#3:3> -:9`,
      crewLow: `e2:3> -:1 e2:3> -:1 g2:3 bb2:5> | b1:2' -:14 | e2:3> -:1 e2:3> -:1 g2:2 bb2:2 a2:4> | e2:2' -:14 | e2:3> -:1 e2:3> -:1 g2:3 bb2:5> | b1:2' -:14 | c2:8 g1:8 | b1:3> -:1 b1:3> -:9`,
      lead: `-:16 | -:4 e5:1' e5:1' -:2 g5:1 bb5:1~ b5:4 -:2 | -:16 | -:4 b5:2 a5:1 g5:1 f#5:3 e5:1 c#5:4 | -:16 | -:4 e5:1' e5:1' -:2 g5:1 bb5:1~ b5:4 d6:2 | -:16 | -:8 b4:1 d5:1 e5:1 f#5:1 a5:2 b4:2`,
      edge: `-:16 | -:4 e5:1' e5:1' -:2 g5:1 bb5:1~ b5:4 -:2 | -:16 | -:4 b5:2 a5:1 g5:1 f#5:3 e5:1 c#5:4 | -:16 | -:4 e5:1' e5:1' -:2 g5:1 bb5:1~ b5:4 d6:2 | -:16 | -:16`,
      bass: `-:16 | e2:2> -:2 d2:1 e2:1 -:2 g2:2 e2:2 b1:2 d2:2 | -:16 | a2:2> -:2 g2:1 a2:1 -:2 c#3:2 a2:2 e2:2 d2:2 | -:16 | e2:2> -:2 d2:1 e2:1 -:2 g2:2 e2:2 b1:2 d2:2 | c2:3> -:5 g2:3 -:1 b2:2 c3:2 | b1:3> -:1 b1:3> -:5 a1:2 d#2:2`,
      drums: [
        { inst: 'kick', hits: 'X...X...x..x.... | X..x......x.x...' }, { inst: 'boom', hits: 'X...X...........', bars: [0, 2, 4] },
        { inst: 'brake', hits: '..x...x....x..x.', bars: [0, 2, 4, 6], pan: 0.3, gain: 0.8 }, { inst: 'anvil', hits: '...........x....', bars: [0, 2, 4], pan: 0.3 },
        { inst: 'snare', hits: '....X..o.o..X...', bars: [1, 3, 5] }, { inst: 'snare', hits: 'X...X...xoxxXXXX', bars: [7] },
      ],
      hats: { inst: 'hat', hits: '................ | x.oxx.oxx.oxx.o.', pan: 0.25 }, shake: SHAKE,
      figure: { play: '................ | 0241.324130241.3' }, keys: { play: '................ | x..x..x...x..x..', long: 1.4 },
    },
    B2: {
      bars: 8, key: [8, 'lydian'], chords: 'Abmaj9 | Abmaj7#11 | Gm7 | Cm9 | Fm9 | Bb/Ab | Dbmaj7#11 | F#m7b5 B7#5',
      song: `eb5:3 d5:1 eb5:4 bb5:8 | -:2 g5:1 bb5:1 c6:4 bb5:2 g5:2 d5:4 | f5:3 eb5:1 f5:4 c6:8 | -:2 bb5:1 c6:1 d6:4 c6:2 bb5:2 g5:4 |
        g5:3 f5:1 g5:4 c6:4 eb6:4 | d6:6 bb5:2 f5:8 | g5:3 f5:1 g5:4 c6:8 | a5:4 e5:4 d#5:8`,
      songLow: `c5:8 eb5:8 | d5:16 | bb4:8 d5:8 | eb5:12 d5:4 | c5:8 eb5:8 | d5:8 bb4:8 | c5:8 f4:8 | c5:8 b4:8`,
      answer: `-:16 | -:16 | -:16 | -:16 | -:8 eb5:1 f5:1 ab5:2 g5:4 | -:8 d5:1 f5:1 bb5:2 ab5:4 | -:8 f5:1 ab5:1 c6:2 g5:4 | -:16`,
      bass: `ab1:3> -:1 ab1:1 -:1 ab2:2' eb2:1 g2:2 -:1 ab2:2 eb2:2 | ab1:3> -:1 ab1:1 -:1 ab2:2' eb2:1 d2:2 -:1 eb2:2 g1:2 |
        g1:3> -:1 g1:1 -:1 g2:2' d2:1 f2:2 -:1 g2:2 d2:2 | c2:3> -:1 c2:1 -:1 c3:2' g2:1 bb2:2 -:1 g2:2 eb2:2 |
        f2:3> -:1 f2:1 -:1 c3:2' ab2:1 f2:2 -:1 c2:2 f1:2 | ab1:3> -:1 ab1:1 -:1 f2:2' d2:1 bb1:2 -:1 d2:2 ab1:2 |
        db2:3> -:1 db2:1 -:1 ab2:2' c3:1 db3:2 -:1 ab2:2 g2:2 | f#2:3> -:1 f#2:1 -:1 c2:2 b1:3> d#2:3 a2:2`,
      lead: `-:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:16 | -:14 b4:2`,
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true }, hum: { play: 'x-------x-------' },
      keys: { play: PUSH }, drums: DRUMS, hats: HATS, hands: HANDS, shake: SHAKE,
    },
    A3: {
      bars: 8, chords: 'Em69 | A9sus/E | Gmaj9 | A69 | Em9 | Bm11 | Cmaj7#11 | D69/F#', lead: PIP, edge: PIP, double: PIP, bass: BASS_A,
      drums: [...DRUMS, { inst: 'crash', hits: 'x...............', bars: [0], pan: -0.3 }], hats: HATS, hands: HANDS, shake: SHAKE,
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true }, keys: { play: PUSH }, hum: { play: 'x---------------' },
      strings: `b5:12 a5:4 | g5:8 f#5:8 | b5:12 a5:4 | f#5:8 e5:8 | g5:12 f#5:4 | d5:8 f#5:8 | e5:8 b5:8 | a5:8 f#5:8`,
      answer: `-:16 | -:8 e5:1 g5:1 b5:2 a5:4 | -:16 | -:8 c#5:1 e5:1 a5:2 b5:4 | -:16 | -:16 | -:16 | -:8 f#5:1 a5:1 d6:2 b5:4`,
    },
    turn: {
      bars: 4, chords: 'Em9 | Bm11 | Cmaj7#11 | D69',
      lead: `e5:3 f#5:3 c#6:6> -:4 | b5:3 a5:3 e5:8 -:2 | g5:3 f#5:3 e5:3 d5:3 b4:4 | a4:3 b4:3 e5:6 -:2 b4:2`,
      edge: `e5:3 f#5:3 c#6:6> -:4 | b5:3 a5:3 e5:8 -:2 | g5:3 f#5:3 e5:3 d5:3 b4:4 | a4:3 b4:3 e5:6 -:4`,
      strings: `g4:16 | f#4:16 | e4:8 g4:8 | f#4:8 a4:8`,
      bass: `e2:3> -:1 e2:1 -:1 b1:2 d2:1 e2:2 -:1 g2:2 a2:2 | b2:3> -:1 b2:1 -:1 f#2:2 a2:1 b2:2 -:1 b1:2 b1:2 | c2:3 g2:3 b2:3 c3:3 g2:2 c2:2 | d2:3 a2:3 d3:6 -:2 b1:2`,
      figure: { play: FIGURE }, pad: { play: 'x---------------', still: true }, hum: { play: 'x---------------' }, keys: { play: PUSH },
      drums: [{ inst: 'kick', hits: 'X.....x...x..... | X..x......x..x.. | X..x..x..x..x... | X..x..X.........' }, { inst: 'snare', hits: '....X..o.o..X... | ....X..o.o..X..o | ...x..x..x..X.x. | ......X.x.xxXXXX' }],
      hats: HATS, hands: HANDS, shake: SHAKE,
    },
  },
};
