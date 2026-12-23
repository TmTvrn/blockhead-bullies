// Queen Trapezia's tango, G harmonic minor. Four notes that fall from too high to too
// low, then a gap exactly as long as her "ho ho ho": staccato in the band, and room for
// her voice. The middle is what she would dance if nobody were watching.
const HEAD = `
  bb5:6> a5:2 f#5:6 d5:2 | g5:1' -:1 g5:1' -:1 g5:1' -:7 d5:2 g5:2 | eb6:6>~ d6:2 c6:4 a5:2 f#5:2 | a5:1' -:1 a5:1' -:1 a5:1' -:7 d5:2 f#5:2 |
  g5:3 a5:1 c6:4 eb6:4~ d6:2 c6:2 | bb5:3 a5:1 d6:6 -:2 c6:2 g5:2 |`;
const HEAD_LOW = `
  g5:6> f#5:2 d5:6 d5:2 | d5:1' -:1 d5:1' -:1 d5:1' -:7 d5:2 d5:2 | c6:6>~ bb5:2 a5:4 f#5:2 eb5:2 | f#5:1' -:1 f#5:1' -:1 f#5:1' -:7 c5:2 d5:2 |
  eb5:3 f#5:1 g5:4 c6:4~ bb5:2 a5:2 | g5:3 f#5:1 bb5:6 -:2 a5:2 d5:2 |`;
const TUNE = `${HEAD} c#6:3> d6:1 eb6:4 g6:4^ eb6:2 c#6:2 | d6:2 c6:2 bb5:2 a5:2 f#5:4 -:2 d5:2`;
const TUNE_LOW = `${HEAD_LOW} a5:3> bb5:1 c#6:4 eb6:4^ c#6:2 g5:2 | bb5:2 a5:2 f#5:2 eb5:2 c5:4 -:4`;
const STRUT = 'Gm6 | Gm6 | D7b9/F# | D7b9 | Cm6 | Gm/Bb |';
const HOPS = `g2:3> -:1 d2:3' -:1 g2:3> -:1 f#2:2 g2:2 | g2:2' -:2 g2:2' -:2 g2:3> -:1 a2:2 g2:2 | f#2:3> -:1 d2:3' -:1 f#2:3> -:1 eb2:2 d2:2 | d2:2' -:2 d2:2' -:2 d2:3> -:1 eb2:2 d2:2 |
  c2:3> -:1 g2:3' -:1 c2:3> -:1 eb2:2 c2:2 | bb1:3> -:1 g2:3' -:1 d2:3> -:1 f#2:2 g2:2 |`;
const HOPS_END = `eb2:3> -:1 a2:3' -:1 eb2:3> -:1 e2:2 eb2:2 | d2:2> -:2 a2:2 -:2 d2:2 c3:2 a2:2 f#2:2`;
const PLUCK = { play: 'X...x...X...x.x. | X...x...X.....x.', long: 1.2 };
const SQUEEZE = { play: 'X-....x-..x-X-.. | X-..X-..X-......', long: 1.5 };
const HO = "g4:1' -:1 g4:1' -:1 g4:1'", HO2 = "f#4:1' -:1 f#4:1' -:1 f#4:1'";
const CLICKS = [
  { inst: 'kick', hits: 'X.......x....... | X.......x.....x.', gain: 0.8 }, { inst: 'cajon', hits: '....x..o....x.oo | ....x..o....x...', pan: -0.15 },
  { inst: 'snare', hits: 'o.oo..o.o.oo..oo | o.oo..o.o.oxxxX.', gain: 0.55, pan: 0.2 }, { inst: 'block', hits: 'x..xx.x.x..xx.x. | x...x...x..xxxx.', gain: 0.8, pan: -0.6 },
];

export const queen = {
  name: 'queen', bpm: 118, key: [7, 'harmonic'], swing: 0.06, gain: 0.97,
  echo: { steps: 3, again: 0.36, wet: 0.42, top: 3000 },
  levels: { dream: 0.92, stalk: 0.95, strut3: 1.06 },
  channels: {
    diva: { inst: 'violin', gain: 0.8, pan: 0.05, echo: 0.34 },
    pair: { inst: 'clarinet', gain: 0.25, pan: -0.3, echo: 0.25 },
    reed: { inst: 'harmonica', gain: 0.21, pan: -0.5, echo: 0.2, lo: 57, hi: 74, voices: 4, cut: 220 },
    reed2: { inst: 'harmonica', gain: 0.22, pan: -0.25, echo: 0.2, lo: 57, hi: 74, voices: 4, cut: 220, tune: 13 },
    laugh: { inst: 'trumpet', gain: 0.33, pan: 0.45, echo: 0.3 },
    pluck: { inst: 'pizz', gain: 0.13, pan: 0.5, echo: 0.2, lo: 55, hi: 72, voices: 3 },
    song: { inst: 'strings', gain: 0.87, pan: 0.15, echo: 0.4 },
    horn: { inst: 'horn', gain: 0.19, pan: -0.4, echo: 0.35 },
    harp: { inst: 'harp', gain: 0.33, pan: 0.6, echo: 0.35, lo: 55, hi: 74, voices: 4 },
    sneak: { inst: 'bassoon', gain: 0.42, pan: -0.2, echo: 0.2 },
    sneakUp: { inst: 'marimba', gain: 0.33, pan: 0.3, echo: 0.25 },
    chairs: { inst: 'harpsi', gain: 0.19, pan: 0.45, echo: 0.2, lo: 60, hi: 77, voices: 4 },
    bass: { inst: 'upright', gain: 0.5, pan: 0 },
    clicks: { gain: 0.93, echo: 0.12 },
  },
  form: ['curtain', 'strut', 'strut2', 'dream', 'stalk', 'strut3', 'bow'],
  loop: 1,
  sections: {
    curtain: {
      bars: 4, chords: 'Gm | A7b5/Eb | D7b9 | D7b9',
      diva: `d5:3^> eb5:1 d5:2 c#5:2 d5:4 g5:4~ | a5:3> bb5:1 a5:2 g#5:2 a5:4 c#6:4~ | d6:4> eb6:12~ | -:14 d5:2`,
      reed: { play: 'x---------------', bars: [0, 1, 2] }, reed2: { play: 'x---------------', bars: [0, 1, 2] },
      bass: `g2:16> | eb2:16> | d2:16> | d2:3> -:1 d2:3' -:1 d2:2 eb2:2 e2:2 f#2:2`, harp: { play: '0123456776543210 | 0123456776543210 | 0123456789876543 | ................' },
      clicks: [{ inst: 'cajon', hits: '........x..xx.x.', bars: [2] }, { inst: 'clap', hits: 'x...x...x.......', bars: [3], pan: 0.3 }, { inst: 'snare', hits: '..........oxxxXX', bars: [3], pan: 0.2 }],
    },
    strut: {
      bars: 8, chords: `${STRUT} A7b5/Eb | D7#5`, diva: TUNE, bass: HOPS + HOPS_END, pluck: PLUCK, reed: SQUEEZE, reed2: SQUEEZE, clicks: CLICKS,
      laugh: `-:16 | ${HO} -:11 | -:16 | ${HO2} -:11 | -:16 | -:16 | -:16 | -:16`,
    },
    strut2: {
      bars: 8, chords: `${STRUT} A7b5/Eb D7b9 | G7b9`, diva: `${HEAD} c#6:3> d6:1 eb6:4 d6:3 c6:1 a5:2 f#5:2 | g5:4> ab5:4 b5:4 d6:2 f6:2`,
      pair: `${HEAD_LOW} a5:3> bb5:1 c#6:4 a5:3 a5:1 f#5:2 eb5:2 | d5:4> f5:4 ab5:4 b5:4`, bass: `${HOPS} eb2:3> -:1 a2:3' -:1 d2:3> -:1 f#2:2 a2:2 | g2:3> -:1 f2:3' -:1 d2:3> -:1 b1:2 g1:2`,
      pluck: PLUCK, reed: SQUEEZE, reed2: SQUEEZE, clicks: CLICKS, laugh: `-:16 | ${HO} -:7 bb4:4>v | -:16 | ${HO2} -:7 a4:4>v | -:16 | -:16 | -:16 | -:16`, chairs: { play: '..x...x...x...x.', long: 1 },
    },
    // E flat lydian. She forgets herself for eight bars.
    dream: {
      bars: 8, key: [3, 'lydian'], chords: 'Cm9 | F13/C | Bbmaj9 | Ebmaj7#11 | Am7 | D7b9/F# | Gm9 | A7b5/Eb D7#5',
      song: `eb5:6 d5:2 g5:8 | f5:6 eb5:2 d5:4 a5:4 | c6:8 bb5:4 f5:4 | a5:6 g5:2 d5:8 | c5:4 e5:4 g5:4 c6:4~ | eb6:6 d6:2 c6:4 a5:4 | bb5:10 a5:2 g5:2 d5:2 | c#5:4 eb5:4 f#5:4 a5:4`,
      horn: `g4:16 | a4:8 f4:8 | d4:8 f4:8 | g4:16 | e4:8 g4:8 | f#4:8 eb4:8 | d4:8 f4:8 | eb4:8 f#4:8`,
      diva: `-:16 | -:8 c6:2 d6:1 c6:1 a5:4 | -:16 | -:8 d6:2 eb6:1 d6:1 a5:4 | -:16 | -:16 | -:8 f6:2 g6:1 f6:1 d6:4 | -:14 d5:2`,
      harp: { play: '0246753102467531 | 0246753124687642' }, reed: { play: 'o---------------', lo: 55, hi: 69 },
      bass: `c2:6 g2:2 c3:4 g2:4 | c2:6 a2:2 c3:4 a2:4 | bb1:6 f2:2 bb2:4 f2:4 | eb2:6 bb2:2 d3:4 bb2:4 | a1:6 e2:2 a2:4 g2:4 | f#2:6 a2:2 c3:4 eb2:4 | g1:6 d2:2 g2:4 f2:4 | eb2:4 a2:4 d2:4 f#2:4`,
      clicks: [{ inst: 'shaker', hits: 'x..ox..ox..ox.oo', pan: 0.4 }, { inst: 'cajon', hits: 'x.....o.x...o...' }, { inst: 'triangle', hits: 'x...............', bars: [0, 2, 4, 6], pan: 0.5 }],
    },
    // On tiptoe behind somebody.
    stalk: {
      bars: 8, chords: 'Gm | Gm | A7b5/Eb | D7 | Gm | Gm | Eb7 | D7#5',
      sneak: `g3:2' -:2 f#3:2' -:2 f3:2' -:2 e3:2' -:2 | eb3:2' -:2 d3:2' -:6 d3:2 f#3:2 | g3:2' -:2 a3:2' -:2 c#4:2' -:2 eb4:2' -:2 | d4:6>v -:10 | g3:2' -:2 f#3:2' -:2 f3:2' -:2 e3:2' -:2 | eb3:2' -:2 d3:2' -:6 g3:2 bb3:2 | db4:2' -:2 bb3:2' -:2 g3:2' -:2 e3:2' -:2 | f#3:4> bb3:4> c4:4> f#4:4>`,
      sneakUp: `g4:2' -:2 f#4:2' -:2 f4:2' -:2 e4:2' -:2 | eb4:2' -:2 d4:2' -:6 d4:2 f#4:2 | g4:2' -:2 a4:2' -:2 c#5:2' -:2 eb5:2' -:2 | d5:2 -:14 | g4:2' -:2 f#4:2' -:2 f4:2' -:2 e4:2' -:2 | eb4:2' -:2 d4:2' -:6 g4:2 bb4:2 | db5:2' -:2 bb4:2' -:2 g4:2' -:2 e4:2' -:2 | f#4:4> bb4:4> c5:4> f#5:4>`,
      laugh: `-:16 | -:16 | -:16 | -:4 a4:1' -:1 a4:1' -:1 a4:1' -:1 c5:6>v | -:16 | -:16 | -:16 | -:16`,
      diva: `-:16 | -:8 bb5:2' a5:2' f#5:2' d5:2' | -:16 | -:4 f#5:1' -:1 f#5:1' -:1 f#5:1' -:7 | -:16 | -:8 d6:2' c#6:2' bb5:2' g5:2' | -:16 | -:8 f#5:1 g5:1 a5:1 bb5:1 c6:2 d6:2`,
      pluck: { play: '..x...x...x...x.', long: 1 }, bass: `g2:2' -:6 d2:2' -:6 | g2:2' -:6 d2:2' -:6 | eb2:2' -:6 a1:2' -:6 | d2:3> -:9 c2:2 a1:2 | g1:2' -:6 d2:2' -:6 | g2:2' -:6 d2:2' -:6 | eb2:2' -:6 bb1:2' -:6 | d2:4> d2:4> d2:4> d2:4>`,
      clicks: [{ inst: 'block', hits: 'o...o...o...o... | o...o.....x.x...', pan: -0.6 }, { inst: 'hat', hits: '....o.......o...', pan: 0.4 }, { inst: 'cajon', hits: 'X...X...X...X.xx', bars: [7] }],
    },
    strut3: {
      bars: 8, chords: `${STRUT} A7b5/Eb | D7#5`, diva: TUNE, pair: TUNE_LOW, bass: HOPS + HOPS_END, pluck: PLUCK, reed: SQUEEZE, reed2: SQUEEZE, clicks: [...CLICKS, { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: 0.4, gain: 0.7 }],
      laugh: `-:16 | ${HO} -:7 bb4:4>v | -:16 | ${HO2} -:7 a4:4>v | -:16 | -:16 | c#5:4> eb5:12> | -:16`,
      song: `d5:12 f#5:4 | g5:16 | c5:8 eb5:8 | d5:16 | g5:8 eb5:8 | d5:8 bb4:8 | c#5:8 a4:8 | bb4:8 c5:8`, horn: `bb3:16 | d4:16 | a3:16 | c4:16 | eb4:16 | d4:16 | eb4:16 | f#4:16`,
      chairs: { play: '..x...x...x...x.', long: 1 },
    },
    bow: {
      bars: 4, chords: 'Gm6 | D7b9/F# | Gm6 | D7b9',
      diva: `bb5:3> a5:1 f#5:2 d5:2 g5:8~ | a5:3> g5:1 f#5:2 eb5:2 c5:8~ | bb5:3> a5:1 f#5:2 d5:2 g6:8~ | -:14 d5:2`,
      bass: `g2:3> -:1 d2:3' -:1 g2:4> g2:4 | f#2:3> -:1 c3:3' -:1 a2:4> d2:4 | g2:3> -:1 d2:3' -:1 g1:4> -:4 | d2:3> -:1 d2:3' -:1 d2:2 eb2:2 e2:2 f#2:2`,
      pluck: PLUCK, reed: SQUEEZE, reed2: SQUEEZE, laugh: `-:16 | -:16 | -:16 | d5:1' -:1 d5:1' -:1 d5:1' -:11`,
      clicks: [...CLICKS.filter((c) => c.inst !== 'snare').map((c) => ({ ...c, bars: [0, 1, 2] })), { inst: 'clap', hits: 'x.x.x...........', bars: [3], pan: 0.3 }, { inst: 'snare', hits: '..........oxxxXX', bars: [3], pan: 0.2 }],
    },
  },
};
