// Act 3, the works. Seven eighths, four and three, like a press that never quite comes
// round. F sharp phrygian: the half step above home is the heat from below. The saxophone
// has Pip's four notes with their second step squeezed flat. The glow opens it to D lydian.
const TUNE = `
  f#5:3> g5:3 d5:4 -:2 c#5:2 | b4:3 c#5:3 d5:4 -:2 b4:2 | a4:2 c#5:2 e5:2 g5:2 f#5:6~ | e5:3 d5:3 b4:6 -:2 |
  f#5:3> g5:3 b5:4^ -:2 a5:2 | g5:3 d5:3 b4:2 d5:2 g5:4 | f#5:3 e5:3 d5:2 c#5:2 a4:4 | b4:3> d5:3 f5:4> g#5:2 c#5:2`;
const CHORDS = 'Gmaj7/F# | Bm7/F# | F#m7 | Em9 | Gmaj7/F# | G/F# | Bm9 | C#7b9';
const PRESS = `f#2:2> f#2:1' f#3:1' e3:2 c#3:2 g2:3> f#2:3> | f#2:2> f#2:1' f#3:1' e3:2 b2:2 a2:3> g2:3> | f#2:2> f#2:1' f#3:1' e3:2 c#3:2 g2:3> f#2:3> | e2:2> e2:1' e3:1' d3:2 b2:2 g2:3> e2:3> |
  f#2:2> f#2:1' f#3:1' e3:2 c#3:2 g2:3> f#2:3> | f#2:2> f#2:1' f#3:1' e3:2 b2:2 a2:3> g2:3> | b1:2> b1:1' b2:1' a2:2 f#2:2 d2:3> b1:3> | c#2:2> c#2:1' c#3:1' b2:2 g#2:2 f2:3> d2:3>`;
const BEAT = [
  { inst: 'kick', hits: 'X..x..x.X..x.. | X..x..x.X..x.x' }, { inst: 'snare', hits: '....X..o..oX.. | ....X..o.o.X.o' },
  { inst: 'hat', hits: 'x.xxx.xxx.xx.x', pan: 0.3 },
];
const SHOP = [
  { inst: 'anvil', hits: '........x..x.. | ........x.....', pan: 0.5 }, { inst: 'brake', hits: '..x..x........ | ..x..x......x.', pan: -0.5 },
  { inst: 'ratchet', hits: '.............. | .............. | .............. | ....x.........', pan: 0.6 }, { inst: 'block', hits: 'x.x.x.x.x..x.. | x.x.x.x.x..x.x', pan: -0.35, gain: 0.7 },
];
const HELD = { play: 'x-------------', still: true };
const STAB = { play: 'X.....x.X..... | ..x...x.X..x..', long: 1.3 };
const COGS = '01230123012012 | 12341234123123';

export const works = {
  name: 'works', bpm: 134, steps: 14, key: [6, 'phrygian'], gain: 0.91, oom: true,
  echo: { steps: 3, again: 0.44, wet: 0.45, top: 2800 },
  levels: { open: 0.92, glow: 0.94 },
  channels: {
    lead: { inst: 'sax', gain: 0.66, pan: 0.05, echo: 0.32 },
    double: { inst: 'mute', gain: 0.38, pan: -0.25, echo: 0.3, flow: [0.5, 0.75] },
    mock: { inst: 'mute', gain: 0.86, pan: -0.1, echo: 0.35 },
    song: { inst: 'flute', gain: 0.32, pan: -0.1, echo: 0.5 },
    songLow: { inst: 'strings', gain: 0.4, pan: 0.35, echo: 0.3 },
    cogs: { inst: 'marimba', gain: 0.22, pan: 0.5, echo: 0.3, lo: 57, hi: 74, voices: 4 },
    clav: { inst: 'clav', gain: 0.19, pan: -0.5, echo: 0.2, lo: 52, hi: 69, voices: 4 },
    pad: { inst: 'pad', gain: 0.12, pan: 0.15, echo: 0.3, lo: 50, hi: 67, voices: 4, cut: 200 },
    hum: { inst: 'ooh', gain: 0.076, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    crew: { inst: 'bone', gain: 0.51, pan: -0.25, echo: 0.2 },
    tuba: { inst: 'tuba', gain: 0.37, pan: 0.2 },
    bass: { inst: 'growl', gain: 0.26, pan: 0, top: 3400 },
    beat: { gain: 0.29, echo: 0.05 },
    shop: { gain: 1.3, echo: 0.22, flow: [0, 0.35] },
  },
  form: ['open', 'A', 'A2', 'glow', 'shift', 'glow2', 'cogs', 'A3'],
  loop: 1,
  sections: {
    open: { bars: 4, chords: 'F#m7 | G/F# | F#m7 | C#7b9', cogs: { play: COGS }, shop: SHOP, bass: `-:14 | -:14 | ${PRESS.split('|')[0]} | ${PRESS.split('|')[7]}`, pad: HELD, lead: '-:14 | -:14 | -:14 | -:12 c#5:2', beat: { inst: 'kick', hits: 'X.......X..x..' } },
    A: { bars: 8, chords: CHORDS, lead: TUNE, bass: PRESS, cogs: { play: COGS }, clav: STAB, hum: HELD, beat: BEAT, shop: SHOP },
    A2: {
      bars: 8, chords: CHORDS, lead: TUNE, bass: PRESS, cogs: { play: COGS }, clav: STAB, hum: HELD, pad: HELD, beat: BEAT, shop: SHOP,
      double: `c#5:3> d5:3 b4:4 -:4 | g4:3 g4:3 b4:4 -:4 | f#4:2 a4:2 c#5:2 e5:2 c#5:6~ | b4:3 b4:3 g4:6 -:2 | c#5:3> d5:3 f#5:4^ -:4 | d5:3 b4:3 g4:2 b4:2 d5:4 | d5:3 c#5:3 b4:2 a4:2 f#4:4 | g#4:3> b4:3 d5:4> f5:4`,
      song: `-:14 | -:14 | -:14 | -:8 b5:2 g5:1 e5:3 | -:14 | -:14 | -:14 | -:14`,
    },
    // The furnaces, seen from above: for a moment it is simply beautiful.
    glow: {
      bars: 8, key: [2, 'lydian'], chords: 'Dmaj9 | E6/D | C#m7 | F#m9 | Bm9 | Gmaj9 | Dmaj9/F# | C#7#9',
      song: `a5:8 f#5:6 | g#5:8 b5:6 | e5:4 g#5:4 b5:6 | a5:10 c#5:4 | d5:4 f#5:4 a5:6 | b5:8 c#6:6 | c#6:6 a5:4 f#5:4 | e5:7 f5:7`,
      songLow: `f#5:8 c#5:6 | e5:8 g#5:6 | b4:8 e5:6 | c#5:10 a4:4 | a4:8 c#5:6 | d5:8 f#5:6 | a5:6 f#5:4 c#5:4 | b4:7 c#5:7`,
      bass: `d2:8> a2:3 d2:3 | d2:8> b2:3 d2:3 | c#2:8> g#2:3 c#2:3 | f#2:8> c#2:3 f#2:3 | b1:8> f#2:3 b1:3 | g2:8> d2:3 g2:3 | f#2:8> a2:3 d2:3 | c#2:8> g#2:3 f2:3`,
      cogs: { play: '0...1...2..3.. | 3...2...1..2..' }, pad: HELD, hum: HELD, beat: [{ inst: 'kick', hits: 'X.......x.....' }, { inst: 'hat', hits: 'x...x...x..x..', pan: 0.3 }], shop: { inst: 'triangle', hits: 'x.............', bars: [0, 2, 4, 6], pan: 0.5 },
    },
    shift: {
      bars: 8, chords: 'F#5 | F#5 | F#5 | G5 | F#5 | F#5 | B5 | C#7b9',
      crew: `f#3:2> -:2 f#3:2> -:2 a3:3> c4:3>v | -:14 | f#3:2> -:2 f#3:2> -:2 a3:3> b3:3>v | -:14 | f#3:2> -:2 f#3:2> -:2 a3:3> c4:3>v | -:14 | d4:4> b3:4> a3:3> f#3:3> | f3:4> g#3:4> b3:3> d4:3>`,
      tuba: `f#2:2> -:2 f#2:2> -:2 a2:3> c3:3> | -:14 | f#2:2> -:2 f#2:2> -:2 a2:3> b2:3> | -:14 | f#2:2> -:2 f#2:2> -:2 a2:3> c3:3> | -:14 | b1:4> d2:4> a1:3> b1:3> | c#2:4> f2:4> g#2:3> c#2:3>`,
      mock: `-:14 | -:4 c#6:1' c#6:1' a5:1' c#6:1' d6:3> c#6:3 | -:14 | -:4 b5:2 g5:2 d5:3 b4:3 | -:14 | -:4 c#6:1' c#6:1' a5:1' c#6:1' e6:3> d6:3 | -:14 | -:14`,
      lead: '-:14 | -:14 | -:14 | -:14 | -:14 | -:14 | -:14 | -:12 c#5:2',
      bass: `f#1:8> f#1:6> | ${PRESS.split('|')[1]} | f#1:8> f#1:6> | g2:2> g2:1' g3:1' f#3:2 d3:2 b2:3> g2:3> | f#1:8> f#1:6> | ${PRESS.split('|')[1]} | b1:8> d2:6> | ${PRESS.split('|')[7]}`,
      beat: BEAT, shop: [...SHOP, { inst: 'boom', hits: 'X...X.........', bars: [0, 2, 4] }], clav: { play: '.............. | X.x...x.X..x..', long: 1.2 }, hum: HELD,
    },
    glow2: {
      bars: 8, key: [2, 'lydian'], chords: 'Dmaj9 | E6/D | C#m7 | F#m9 | Bm9 | Gmaj9 | Dmaj9/F# | C#7#9',
      song: `a5:8 f#5:6 | g#5:8 b5:6 | e5:4 g#5:4 b5:6 | a5:4 b5:2 c#6:8 | d6:4 a5:4 f#5:6 | b5:8 d6:6 | c#6:6 a5:4 e5:4 | e5:7 f5:7`,
      songLow: `f#5:8 c#5:6 | e5:8 g#5:6 | b4:8 e5:6 | c#5:10 a4:4 | a4:8 c#5:6 | d5:8 f#5:6 | a5:6 f#5:4 c#5:4 | b4:7 c#5:7`,
      double: `-:14 | -:14 | -:8 g#4:3 b4:3 | c#5:10 -:4 | -:8 f#5:3 a5:3 | f#5:10 -:4 | -:14 | -:14`,
      bass: `d2:2> d2:1' d3:1' c#3:2 a2:2 f#2:3> d2:3> | d2:2> d2:1' d3:1' b2:2 g#2:2 e2:3> d2:3> | c#2:2> c#2:1' c#3:1' b2:2 g#2:2 e2:3> c#2:3> | f#2:2> f#2:1' f#3:1' e3:2 c#3:2 a2:3> f#2:3> | b1:2> b1:1' b2:1' a2:2 f#2:2 d2:3> b1:3> | g2:2> g2:1' g3:1' f#3:2 d3:2 b2:3> g2:3> | f#2:2> f#2:1' f#3:1' e3:2 d3:2 a2:3> f#2:3> | c#2:2> c#2:1' c#3:1' b2:2 g#2:2 f2:3> c#2:3>`,
      cogs: { play: COGS }, pad: HELD, hum: HELD, beat: BEAT, shop: SHOP.slice(3),
    },
    // Only wheels, then everything the wheels drive.
    cogs: {
      bars: 8, chords: 'F#m7 | F#m7 | G/F# | G/F# | Bm9 | Bm9 | C#7b9 | C#7b9', cogs: { play: '01230123012012 | 02130213021021' }, clav: { play: '..x...x...x..x | x...x...x..x..', long: 1, bars: [2, 3, 4, 5, 6, 7] },
      bass: `-:14 | -:14 | f#2:2> -:6 g2:3> f#2:3> | f#2:2> -:6 a2:3> g2:3> | b1:2> b1:1' b2:1' a2:2 f#2:2 d2:3> b1:3> | b1:2> b1:1' b2:1' a2:2 f#2:2 e2:3> d2:3> | c#2:2> c#2:1' c#3:1' b2:2 g#2:2 f2:3> d2:3> | c#2:2> c#2:2> f2:2> g#2:2> b2:3> c#3:3>`,
      lead: `-:14 | -:14 | -:14 | -:14 | -:8 f#4:3 a4:3 | c#5:14 | d5:4 f5:4 g#5:6 | b5:4> g#5:4 f5:4 c#5:2`,
      beat: [{ inst: 'kick', hits: 'X.......X..x..' }, { inst: 'snare', hits: 'oooooooooooxxx | xxxxxxxxXxxXXX', bars: [6, 7] }], shop: SHOP, hum: HELD,
    },
    A3: { bars: 8, chords: CHORDS, lead: TUNE, bass: PRESS, cogs: { play: COGS }, clav: STAB, hum: HELD, pad: HELD, beat: [...BEAT, { inst: 'crash', hits: 'x.............', bars: [0, 4], pan: -0.3 }], shop: SHOP,
      double: `c#6:3> d6:3 b5:4 -:4 | g5:3 g5:3 b5:4 -:4 | -:14 | b5:3 a5:3 g5:6 -:2 | c#6:3> d6:3 f#6:4^ -:4 | d6:3 b5:3 g5:2 b5:2 d6:4 | d6:3 c#6:3 b5:2 a5:2 f#5:4 | g#5:3> b5:3 d6:4> f6:4`,
      songLow: `a4:8 b4:6 | g4:8 b4:6 | c#5:14 | b4:8 g4:6 | a4:8 c#5:6 | d5:8 b4:6 | f#5:8 d5:6 | f5:14` },
  },
};
