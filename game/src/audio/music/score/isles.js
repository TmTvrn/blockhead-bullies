// Crash Isles. Six eight, twice to the bar, A dorian: a rowing song somebody left on the
// beach. Squeeze box, fiddle and a drum made of the ship. Pip's four notes turn up in the
// answer. In the middle the tide goes out and there is only the wreck's bell.
const TUNE = `
  e5:2 a5:1 a5:2 b5:1 c6:3> b5:2 a5:1 | g5:2 e5:1 d5:2 e5:1 a4:5 -:1 | a4:2 c5:1 e5:2 g5:1 f#5:3> e5:2 d5:1 | e5:2 b4:1 d5:2 c5:1 a4:5 -:1 |
  e5:2 a5:1 a5:2 b5:1 c6:2 d6:1 e6:3> | d6:2 b5:1 g5:2 a5:1 b5:5 -:1 | c6:2 b5:1 a5:2 g5:1 f#5:2 d5:1 a5:3 | g5:2 e5:1 d5:2 b4:1 a4:5 -:1`;
const CHORDS = 'Am9 | G/A | Am7 D9@6 | Em7 Am@6 | Am9 | G6 | Fmaj7#11 D9@6 | Em7 Am@6';
const ROW = `a1:3> e2:2 g2:1 a2:3 e2:3 | a1:3> d2:2 g2:1 b2:3 g2:3 | a1:3> e2:3 d2:3> a2:2 f#2:1 | e2:3> b2:3 a2:3> e2:3 |
  a1:3> e2:2 g2:1 a2:3 e2:3 | g1:3> d2:2 e2:1 g2:3 d2:3 | f2:3> c3:3 d2:3> f#2:3 | e2:3> g2:3 a2:3> e2:2 g2:1`;
const DECK = [
  { inst: 'rope', hits: 'X..x..X..x.x' }, { inst: 'cajon', hits: '...x.o...x.o', pan: -0.2 }, { inst: 'tamb', hits: 'x.xx.xx.xx.x', pan: 0.4, gain: 0.8 },
  { inst: 'clap', hits: '...x.....x..', pan: -0.4, gain: 0.8 }, { inst: 'block', hits: '..x..x..x.xx', pan: 0.55, gain: 0.7 },
];
const HELD = { play: 'x-----------', still: true };
const CREW = 'a3:3 a3:3 e4:3 d4:3 | d4:6 e4:6 | a3:3 c4:3 d4:3 d4:3 | b3:6 a3:6 | a3:3 a3:3 e4:3 e4:3 | d4:6 b3:6 | c4:6 d4:6 | b3:6 a3:6';
const SONG = { bars: 8, chords: CHORDS, lead: TUNE, lead2: TUNE, bass: ROW, squeeze: { play: '..x..x..x..x', long: 1 }, deck: DECK, hum: HELD };

export const isles = {
  name: 'isles', bpm: 112, beat: 3, steps: 12, key: [9, 'dorian'], gain: 0.66,
  echo: { steps: 2, again: 0.36, wet: 0.4, top: 3000 },
  levels: { tide: 0.88 },
  channels: {
    lead: { inst: 'harmonica', gain: 0.73, pan: 0, echo: 0.3 },
    lead2: { inst: 'harmonica', gain: 0.37, pan: 0.25, echo: 0.2, tune: 11 },
    fiddle: { inst: 'violin', gain: 0.38, pan: -0.3, echo: 0.35 },
    whistle: { inst: 'ocarina', gain: 0.51, pan: 0.1, echo: 0.5 },
    squeeze: { inst: 'harmonica', gain: 0.21, pan: 0.5, echo: 0.2, lo: 55, hi: 70, voices: 4, cut: 220 },
    harp: { inst: 'harp', gain: 0.37, pan: -0.5, echo: 0.4, lo: 57, hi: 76, voices: 4 },
    mute: { inst: 'mute', gain: 0.77, pan: 0.05, echo: 0.35 },
    hum: { inst: 'ooh', gain: 0.084, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 3, hum: true },
    men: { inst: 'aah', gain: 0.34, pan: -0.1, echo: 0.3, flow: [0.2, 0.5] },
    bell: { inst: 'bell', gain: 0.86, pan: 0.45, echo: 0.6 },
    bass: { inst: 'upright', gain: 0.55, pan: 0 },
    deck: { gain: 0.41, echo: 0.12 },
  },
  form: ['shore', 'A', 'A2', 'pip', 'tide', 'A3'],
  loop: 1,
  sections: {
    shore: { bars: 4, chords: 'Am9 | G/A | Am9 | Em7', squeeze: { play: 'x-----------' }, bell: 'a4:12 | -:12 | a4:12 | -:12', deck: [{ inst: 'shaker', hits: 'ooxxxoo.....', pan: 0.4 }, { inst: 'rope', hits: 'X..x..X..x.x', bars: [2, 3] }], bass: `-:12 | -:12 | a1:3> e2:2 g2:1 a2:3 e2:3 | e2:3> b2:3 g2:3 e2:3` },
    A: SONG,
    A2: {
      ...SONG, harp: { play: '012345432121' }, men: CREW,
      fiddle: `c5:2 e5:1 e5:2 g5:1 a5:3> g5:2 e5:1 | d5:2 b4:1 b4:2 b4:1 e5:5 -:1 | e4:2 a4:1 c5:2 e5:1 d5:3> c5:2 a4:1 | b4:2 g4:1 b4:2 g4:1 e4:5 -:1 | c5:2 e5:1 e5:2 g5:1 a5:2 b5:1 c6:3> | b5:2 g5:1 d5:2 e5:1 g5:5 -:1 | a5:2 g5:1 f5:2 e5:1 d5:2 a4:1 f#5:3 | e5:2 b4:1 b4:2 g4:1 e4:5 -:1`,
    },
    pip: {
      bars: 8, key: [2, 'mixolydian'], chords: 'D9 | D9 | Am9 | Am9 | Gmaj9 | F#m7 | Fmaj7#11 | E7#9',
      mute: `a4:2 d5:2 e5:2 b4:4 -:2 | c5:2 d5:2 a4:6 -:2 | g4:2 b4:1 c5:2 e5:4 d5:3 | b4:2 c5:1 a4:7 -:2 | a4:2 d5:2 a5:2 f#5:4 -:2 | e5:2 c#5:2 a4:6 g#4:2 | a4:3 c5:2 e5:1 b5:6 | g#5:3 g5:3 e5:6`,
      harp: { play: '012321012321 | 123432123432' }, squeeze: { play: 'x-----------' }, hum: HELD,
      bass: `d2:3> a2:2 c3:1 d3:3 a2:3 | d2:3> f#2:2 a2:1 c3:3 a2:3 | a1:3> e2:2 g2:1 c3:3 g2:3 | a1:3> e2:2 g2:1 b2:3 e2:3 | g1:3> d2:2 f#2:1 b2:3 d2:3 | f#1:3> c#2:2 e2:1 a2:3 c#2:3 | f1:3> c2:2 e2:1 b2:3 c2:3 | e2:3> g#2:3 b2:3 d3:3`,
      deck: [{ inst: 'kick', hits: 'X.....x..x..' }, { inst: 'cajon', hits: '...X.o...X.o', pan: -0.2 }, { inst: 'shaker', hits: 'x.xx.xx.xx.x', pan: 0.4 }],
    },
    tide: {
      bars: 8, chords: 'Am9 | Am9 | Fmaj7#11 | Fmaj7#11 | Dm9 | Bm7b5 | E9sus | E7b9',
      whistle: `e5:3 d#5:1 e5:2 b5:6 | -:3 c6:1 b5:2 g5:2 e5:4 | e5:3 d5:1 e5:2 b5:6 | -:3 b5:1 g5:2 e5:6 | f5:3 e5:1 f5:2 c6:6 | -:3 d6:1 b5:2 g5:2 f5:4 | f#5:3 e5:1 f#5:2 b5:6 | g#5:6 f5:6`,
      harp: { play: '0..1..2..3.. | 4..3..2..1..' }, hum: HELD, bell: 'a4:12 | -:12 | a4:12 | -:12 | a4:12 | -:12 | b4:12 | -:12', bass: `a1:12 | a1:6 e2:6 | f1:12 | f1:6 c2:6 | d2:12 | b1:12 | e2:12 | e2:3 g#2:3 b2:3 d3:3`,
      deck: [{ inst: 'shaker', hits: 'ooxxxoo.....', pan: 0.4 }, { inst: 'rope', hits: 'x..xx.xxxXXX', bars: [7] }],
    },
    A3: {
      ...SONG, deck: [...DECK, { inst: 'crash', hits: 'x...........', bars: [0], pan: -0.3 }], harp: { play: '012345432121' }, men: CREW,
      fiddle: `-:6 e6:3 d6:2 c6:1 | b5:6 c6:6 | -:6 a5:3 c6:2 a5:1 | b5:6 e5:6 | -:6 e6:3 g6:3 | b5:6 d6:6 | e6:6 f#6:6 | b5:6 a5:6`,
    },
  },
};
