// Act 2, the cranes. Twelve eighths to the bar, because everything here hangs and
// swings. B flat lydian, a walking bass, a trumpet with its hat on one side. In the
// middle the whole key swings out over the drop to G flat and back again.
const TUNE = `
  bb4:3> c5:2 g4:4 -:1 f4:2 | a4:2 bb4:1 c5:2 e5:4> -:1 d5:1 c5:1 | d5:3 a4:2 bb4:4 -:1 g4:2 | c5:2 d5:1 eb5:2 g5:1 f5:3> d5:3 |
  bb4:3> c5:2 f5:4^ -:1 e5:2 | g5:2 e5:1 c5:2 a4:1 f#5:2> eb5:1 c5:3 | d5:3 a5:5>^ g5:2 f5:2 | g5:2 eb5:1 c5:6 -:1 f4:2`;
const CHORDS = 'Bbmaj9 | C/Bb | Gm9 | Cm9 F13@6 | Bbmaj9 | Am7 D7b9@6 | Ebmaj7#11 | F9sus';
const WALK = `bb1:3> f2:2 g2:1 bb2:3 f2:2 d2:1 | bb1:3> e2:2 g2:1 c3:3 g2:2 a2:1 | g2:3> d2:2 f2:1 bb2:3 a2:2 g2:1 | c2:3> g2:3 f2:3> a2:2 c3:1 |
  bb2:3> f2:2 d2:1 bb1:3 d2:2 f2:1 | a2:3> e2:3 d2:3> f#2:2 a2:1 | eb2:3> bb2:2 g2:1 d3:3 bb2:2 g2:1 | f2:3> c3:2 bb2:1 g2:3 f2:2 c2:1`;
const SWING = [
  { inst: 'hat', hits: 'x..x.xx..x.x', pan: 0.3 }, { inst: 'kick', hits: 'X.....x....o | X....ox.....', gain: 0.85 },
  { inst: 'snare', hits: '...X.o.o.X.. | ...X.o.o.X.o', gain: 0.8 }, { inst: 'tamb', hits: '...x.....x..', pan: -0.4, gain: 0.7 },
];
const FILL = [{ inst: 'snare', hits: '......xoxXxX', bars: [7] }, { inst: 'tom', hits: '...x.xx..x..', bars: [7], pan: -0.3 }];
const NUDGE = { play: '.....X.....x | ..x.....X...', long: 1.4 };
const HELD = { play: 'x-----------', still: true };

export const cranes = {
  name: 'cranes', bpm: 108, beat: 3, steps: 12, key: [10, 'lydian'], gain: 0.95, oom: true,
  echo: { steps: 3, again: 0.42, wet: 0.45, top: 3200 },
  levels: { open: 0.9, over: 0.95 },
  channels: {
    lead: { inst: 'trumpet', gain: 0.71, pan: 0.05, echo: 0.32 },
    double: { inst: 'clarinet', gain: 0.21, pan: -0.3, echo: 0.25, flow: [0.4, 0.7] },
    song: { inst: 'violin', gain: 0.85, pan: 0, echo: 0.5 },
    horn: { inst: 'horn', gain: 0.2, pan: -0.4, echo: 0.35 },
    vibes: { inst: 'vibes', gain: 0.2, pan: 0.45, echo: 0.35 },
    keys: { inst: 'vibes', gain: 0.1, pan: 0.55, echo: 0.3, lo: 55, hi: 74, voices: 4 },
    clav: { inst: 'clav', gain: 0.2, pan: -0.55, echo: 0.2, lo: 52, hi: 69, voices: 4, flow: [0.35, 0.6] },
    strings: { inst: 'strings', gain: 0.16, pan: 0.25, echo: 0.3, lo: 53, hi: 70, voices: 4, cut: 200 },
    hum: { inst: 'ooh', gain: 0.072, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    crew: { inst: 'bone', gain: 0.5, pan: -0.3, echo: 0.2 },
    tuba: { inst: 'tuba', gain: 0.32, pan: 0.15 },
    bass: { inst: 'upright', gain: 0.55, pan: 0 },
    drums: { gain: 0.35, flow: [-0.6, 0.3], echo: 0.08 },
    works: { gain: 0.83, echo: 0.2 },
  },
  form: ['open', 'A', 'A2', 'over', 'heave', 'solo', 'A3'],
  loop: 1,
  sections: {
    open: {
      bars: 4, chords: 'Bbmaj9 | C/Bb | Bbmaj9 | F9sus', keys: NUDGE, bass: `bb1:3> f2:2 g2:1 bb2:3 f2:2 d2:1 | bb1:3> e2:2 g2:1 c3:3 g2:2 a2:1 | bb1:3> f2:2 g2:1 bb2:3 f2:2 d2:1 | f2:3> c3:2 bb2:1 g2:3 f2:2 c2:1`,
      drums: SWING.slice(0, 2), works: { inst: 'log', hits: 'x.....o..x.. | x.....o....x', pan: -0.4 }, lead: '-:12 | -:12 | -:12 | -:10 f4:2', strings: HELD,
    },
    A: { bars: 8, chords: CHORDS, lead: TUNE, bass: WALK, keys: NUDGE, clav: { play: '..x..x..x..x', long: 1 }, strings: HELD, hum: HELD, drums: [...SWING, ...FILL], works: { inst: 'log', hits: 'x.....o..x..', pan: -0.4 } },
    A2: {
      bars: 8, chords: CHORDS, lead: TUNE, bass: WALK, keys: NUDGE, clav: { play: '..x..x..x..x', long: 1 }, strings: HELD, hum: HELD, drums: [...SWING, ...FILL], works: { inst: 'log', hits: 'x.....o..x..', pan: -0.4 },
      double: `f4:3> f4:2 d4:4 -:1 d4:2 | e4:2 e4:1 g4:2 c5:4> -:1 a4:1 g4:1 | a4:3 f4:2 g4:4 -:1 d4:2 | g4:2 bb4:1 c5:2 eb5:1 d5:3> a4:3 | f4:3> f4:2 c5:4^ -:1 c5:2 | e5:2 c5:1 a4:2 e4:1 c5:2> c5:1 a4:3 | a4:3 d5:5>^ bb4:2 a4:2 | bb4:2 bb4:1 g4:6 -:3`,
      vibes: `-:12 | -:9 g5:1 a5:1 c6:1 | -:12 | -:12 | -:9 f5:1 a5:1 c6:1 | -:12 | -:8 g5:1 a5:1 d6:2 | -:5 bb5:1 a5:1 g5:1 f5:1 eb5:1 c5:1 bb4:1`,
    },
    // Out over the drop on a hook: slow, huge, sliding.
    over: {
      bars: 8, key: [6, 'lydian'], chords: 'Gbmaj9 | Ab/Gb | Fm7 | Bbm9 | Ebm9 | Ab13 | Dbmaj9 | F7#5',
      song: `bb4:5 ab5:7~ | c5:5 ab5:5~ gb5:2 | ab5:5 eb5:7~ | db5:3 f5:3 c6:6~ | bb5:5 gb5:7~ | f5:5 c6:5~ bb5:2 | ab5:9 f5:3~ | a5:5 c#5:5~ f4:2`,
      horn: `f4:6 bb3:6 | eb4:6 c4:6 | c4:6 ab3:6 | ab3:6 f4:6 | db4:6 bb3:6 | c4:6 f4:6 | eb4:6 ab3:6 | a3:6 c#4:6`,
      vibes: `gb5:1 db5:1 bb4:1 f5:1 db5:1 bb4:1 -:6 | gb5:1 eb5:1 c5:1 ab5:1 eb5:1 c5:1 -:6 | f5:1 eb5:1 c5:1 ab5:1 eb5:1 c5:1 -:6 | f5:1 db5:1 bb4:1 c6:1 ab5:1 f5:1 -:6 | gb5:1 db5:1 bb4:1 f5:1 db5:1 bb4:1 -:6 | gb5:1 eb5:1 c5:1 f5:1 c5:1 bb4:1 -:6 | f5:1 c5:1 ab4:1 eb5:1 c5:1 ab4:1 -:6 | a5:1 f5:1 c#5:1 eb5:1 c#5:1 a4:1 -:6`,
      bass: `gb1:6> gb2:3 db2:3 | gb1:6> gb2:3 eb2:3 | f1:6> f2:3 c2:3 | bb1:6> bb2:3 f2:3 | eb2:6> bb2:3 gb2:3 | ab1:6> ab2:3 eb2:3 | db2:6> ab2:3 f2:3 | f2:3> c#2:3 a1:3 f2:3`,
      strings: HELD, hum: HELD, drums: [{ inst: 'hat', hits: 'x..x..x..x.x', pan: 0.3 }, { inst: 'kick', hits: 'X.......x...', gain: 0.85 }, { inst: 'snare', hits: '......X.....' }, { inst: 'snare', hits: '......xoxXxX', bars: [7] }],
    },
    // The crew hauls in twelve too, and is late every time.
    heave: {
      bars: 8, key: [7, 'dorian'], chords: 'Gm7 | Gm7 | Gm7 | C9 | Gm7 | Gm7 | Ebmaj7#11 | F9sus',
      crew: `g3:3> g3:3> bb3:2 db4:4>v | -:12 | g3:3> g3:3> bb3:2 c4:4>v | -:12 | g3:3> g3:3> bb3:2 db4:4>v | -:12 | d4:3 bb3:3 a3:3 g3:3 | f3:5> eb4:7>v`,
      tuba: `g2:3> g2:3> bb2:2 db3:4> | -:12 | g2:3> g2:3> bb2:2 c3:4> | -:12 | g2:3> g2:3> bb2:2 db3:4> | -:12 | eb2:6 bb1:6 | f2:5> f2:7>`,
      lead: `-:12 | -:3 g5:1' g5:1' -:1 bb5:1 db6:1~ d6:4 | -:12 | -:3 e5:2 d5:1 bb4:2 g4:1 a4:3 | -:12 | -:3 g5:1' g5:1' -:1 bb5:1 db6:1~ d6:2 f6:2 | -:12 | -:10 f4:2`,
      bass: `g1:12> | g2:3> d2:2 f2:1 g2:3 bb2:2 a2:1 | g1:12> | c2:3> g2:2 bb2:1 c3:3 g2:2 e2:1 | g1:12> | g2:3> d2:2 f2:1 g2:3 bb2:2 a2:1 | eb2:3> bb2:2 g2:1 d3:3 bb2:2 g2:1 | f2:3> c3:2 bb2:1 g2:3 f2:2 c2:1`,
      drums: [{ inst: 'kick', hits: 'X..X....x... | X.....x....o' }, { inst: 'boom', hits: 'X..X........', bars: [0, 2, 4] }, { inst: 'snare', hits: '...X.o.o.X..', bars: [1, 3, 5] }, { inst: 'hat', hits: 'x..x.xx..x.x', bars: [1, 3, 5, 6], pan: 0.3 }, ...FILL],
      works: [{ inst: 'brake', hits: '..x..x..x..x', bars: [0, 2, 4], pan: 0.4 }, { inst: 'anvil', hits: '........x...', bars: [0, 2, 4], pan: 0.4 }], keys: { play: '............ | .....X.....x', long: 1.4 }, hum: HELD,
    },
    solo: {
      bars: 8, chords: CHORDS, bass: WALK, keys: { play: 'x-----------', long: 8 }, clav: { play: '..x..x..x..x', long: 1 }, hum: HELD, drums: [...SWING, ...FILL], works: { inst: 'clap', hits: '...x.....x..', pan: -0.4 },
      vibes: `f5:2 a5:1 c6:2 d6:1 bb5:3 -:2 a5:1 | g5:2 e5:1 g5:2 c6:1 e6:4 d6:1 c6:1 | bb5:2 a5:1 f5:2 d5:1 g5:3 -:3 | eb5:1 g5:1 bb5:1 d6:2 c6:1 a5:2 g5:1 eb5:2 d5:1 | f5:2 c5:1 d5:2 f5:1 a5:4 -:2 | c6:2 b5:1 e5:2 g5:1 f#5:2 a5:1 c6:2 eb6:1 | d6:5 bb5:1 g5:2 f5:1 a5:3 | -:2 g5:1 c6:2 bb5:1 g5:2 f5:1 eb5:2 c5:1`,
      lead: `-:12 | -:12 | -:12 | -:12 | -:12 | -:12 | -:12 | -:10 f4:2`,
    },
    A3: {
      bars: 8, chords: CHORDS, lead: TUNE, double: `f5:3> g5:2 d5:4 -:3 | c5:2 e5:1 g5:2 c6:4> -:3 | bb5:3 f5:2 d5:4 -:3 | eb5:2 g5:1 bb5:2 c6:1 a5:3> f5:3 | f5:3> g5:2 a5:4 -:3 | c6:2 g5:1 e5:2 c5:1 a5:2> f#5:1 eb5:3 | bb5:3 d6:5> bb5:2 a5:2 | bb5:2 g5:1 eb5:6 -:3`,
      bass: WALK, keys: NUDGE, clav: { play: '..x..x..x..x', long: 1 }, strings: HELD, hum: HELD, drums: [...SWING, ...FILL, { inst: 'crash', hits: 'x...........', bars: [0], pan: -0.3 }], works: { inst: 'clap', hits: '...x.....x..', pan: -0.4 },
      horn: `d4:6 f4:6 | e4:6 g4:6 | d4:6 bb3:6 | g4:6 f4:6 | f4:6 d4:6 | e4:6 f#4:6 | g4:6 a4:6 | bb4:6 g4:6`,
    },
  },
};
