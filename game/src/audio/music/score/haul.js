// Act 4, above the clouds on the long cable. A flat lydian, a fast floor and a slow sky:
// Pip's four notes at half speed on strings and horn. The Hums' tune gets its big hour
// in E, a third away, where the same notes shine differently.
const TUNE = `
  ab5:6> bb5:6 f5:4 | f5:4 g5:2 eb5:10 | d5:6 f5:6 bb5:4~ | bb5:4 ab5:4 f5:4 d5:4 | c5:6 eb5:6 g5:4 | ab5:4 g5:2 c5:10 | g5:6 f5:6 c5:4 | f5:10 -:2 eb5:4 |
  ab5:6> bb5:6 c6:4 | bb5:4 g5:2 eb5:10 | d5:4 f5:4 bb5:4 d6:4~ | d6:6 bb5:2 g5:8 | c6:6 ab5:6 g5:4 | f5:4 bb5:4 d6:8~ | c6:6 ab5:2 g5:4 f5:4 | bb5:10 -:2 eb5:4`;
const LOW = `
  c5:6 d5:6 bb4:4 | c5:16 | bb4:12 d5:4 | f5:8 bb4:8 | ab4:12 c5:4 | c5:16 | f4:12 g4:4 | ab4:8 bb4:8 | c5:6 d5:6 eb5:4 | d5:6 bb4:10 | bb4:8 f5:8 | g5:8 d5:8 | ab5:6 c5:10 | d5:8 f5:8 | eb5:8 c5:8 | ab4:8 db5:8`;
const CHORDS = 'Abmaj7#11 | Abmaj9 | Bb/Ab | Bb/Ab | Fm9 | Fm9 | Dbmaj7#11 | Eb9sus | Abmaj7#11 | Cm9 | Bb/D | Ebmaj9 | Fm9 | Gm7 | Dbmaj7#11 | Eb9sus';
const ROOTS = 'ab1 ab1 ab1 ab1 f1 f1 db2 eb2 ab1 c2 d2 eb2 f2 g2 db2 eb2'.split(' ');
// Straight eighths that never stop, an octave thrown in on the way.
const run = (roots) => roots.map((r) => { const up = r.replace(/\d/, (d) => Number(d) + 1); return `${r}:2> ${r}:2' ${r}:2' ${up}:2' ${r}:2' ${r}:2' ${up}:1' ${up}:1' ${r}:2'`; }).join(' | ');
const RUSH = [
  { inst: 'kick', hits: 'X.....x...X..... | X.....x..xX...x.' }, { inst: 'snare', hits: '....X..o.o..X..o | ....X..o....X.o.' },
  { inst: 'hat', hits: 'x.x.x.x.x.x.x.x. | x.xxx.x.x.x.x.xx', pan: 0.3 },
];
const AIR = { inst: 'shaker', hits: 'x.oxx.oxx.oxx.ox', pan: -0.4 };
const HELD = { play: 'x---------------', still: true };
const FAST = '0123432123454321 | 1234543212343210';

export const haul = {
  name: 'haul', bpm: 140, key: [8, 'lydian'], gain: 0.94, oom: true,
  echo: { steps: 6, again: 0.42, wet: 0.5, top: 3400 },
  levels: { open: 0.9, chase: 0.97, last: 1.05 },
  channels: {
    lead: { inst: 'strings', gain: 0.88, pan: 0.1, echo: 0.4, a: 0.04 },
    double: { inst: 'horn', gain: 0.19, pan: -0.35, echo: 0.35, flow: [0.3, 0.6] },
    edge: { inst: 'mute', gain: 0.36, pan: 0.05, echo: 0.3, flow: [0.6, 0.85] },
    low: { inst: 'strings', gain: 0.35, pan: -0.45, echo: 0.3 },
    song: { inst: 'ocarina', gain: 0.21, pan: 0, echo: 0.5 },
    harp: { inst: 'harp', gain: 0.32, pan: 0.55, echo: 0.3, lo: 60, hi: 79, voices: 4 },
    keys: { inst: 'fmkey', gain: 0.15, pan: -0.5, echo: 0.3, lo: 54, hi: 71, voices: 4, cut: 180 },
    pad: { inst: 'pad', gain: 0.12, pan: 0.2, echo: 0.3, lo: 50, hi: 68, voices: 4, cut: 200 },
    hum: { inst: 'ooh', gain: 0.072, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    crew: { inst: 'bone', gain: 0.52, pan: -0.3, echo: 0.2 },
    runs: { inst: 'spic', gain: 0.31, pan: 0.5, echo: 0.2, lo: 60, hi: 77, voices: 4 },
    bass: { inst: 'ebass', gain: 0.3, pan: 0, top: 4000 },
    drums: { gain: 0.29, echo: 0.05 },
    air: { gain: 0.89, flow: [0.25, 0.5] },
  },
  form: ['open', 'sky', 'hums', 'chase', 'last'],
  loop: 1,
  sections: {
    open: { bars: 4, chords: 'Abmaj9 | Abmaj9 | Bb/Ab | Eb9sus', harp: { play: FAST }, pad: HELD, bass: `ab1:16> | ab1:16> | ab1:16> | ${run(['eb2'])}`, drums: [{ inst: 'hat', hits: 'x...x...x...x...', pan: 0.3 }, { inst: 'snare', hits: 'oooooooxxxxxXXXX', bars: [3] }], lead: '-:16 | -:16 | -:16 | -:12 eb5:4' },
    sky: { bars: 16, chords: CHORDS, lead: TUNE, double: TUNE.replace(/([a-g]b?)(\d)/g, (_, n, o) => n + (o - 1)), low: LOW, harp: { play: FAST }, keys: { play: 'x-----x-----x---' }, pad: HELD, hum: HELD, bass: run(ROOTS), drums: RUSH, air: AIR,
      song: `-:16 | -:8 bb5:2 c6:2 eb6:4 | -:16 | -:16 | -:16 | -:8 g5:2 bb5:2 eb6:4 | -:16 | -:16 | -:16 | -:8 bb5:2 d6:2 f6:4 | -:16 | -:16 | -:16 | -:16 | -:16 | -:4 ab5:2 bb5:2 db6:2 bb5:2 -:4` },
    hums: {
      bars: 8, key: [4, 'lydian'], chords: 'Emaj9 | F#/E | D#m7 | G#m9 | C#m9 | F#13 | Bmaj9 | Bb7#5 Eb9sus',
      song: `b4:3 a#4:1 b4:4 f#5:8 | -:4 g#5:2 d#5:2 c#5:2 a#4:6 | c#5:3 b4:1 c#5:4 g#5:8 | -:4 f#5:2 g#5:2 d#5:2 a#4:6 | b4:3 a#4:1 b4:4 g#5:4 d#5:4 | c#5:6 a#4:2 f#5:8~ | d#5:3 c#5:1 d#5:4 a#5:8 | ab5:8 f5:4 bb4:4`,
      lead: `g#5:16 | a#5:16 | f#5:16 | d#5:8 b5:8 | e5:8 g#5:8 | a#5:8 e5:8 | f#5:16 | d5:8 -:4 eb5:4`, low: `b4:8 d#5:8 | c#5:16 | a#4:8 c#5:8 | b4:16 | b4:8 e5:8 | e5:8 c#5:8 | d#5:8 a#4:8 | ab4:8 f4:8`,
      harp: { play: '0.1.2.3.4.3.2.1.' }, pad: HELD, hum: { play: 'x-------x-------' }, keys: { play: 'x---------------' },
      bass: `e2:12> b1:4 | e2:12> f#2:4 | d#2:12> a#1:4 | g#1:12> d#2:4 | c#2:12> g#1:4 | f#1:12> c#2:4 | b1:12> f#2:4 | bb1:8> eb2:8>`, drums: [{ inst: 'kick', hits: 'X.........x.....' }, { inst: 'snare', hits: '........X.......' }, { inst: 'hat', hits: 'x...x...x...x.x.', pan: 0.3 }, { inst: 'snare', hits: '........xoxxXXXX', bars: [7] }], air: AIR,
    },
    // They have seen him. The floor gets faster without the tempo changing.
    chase: {
      bars: 8, key: [5, 'dorian'], chords: 'Fm7 | Fm7 | Abm6 | Bb9 | Fm7 | Fm7 | Dbmaj7#11 | C7#9',
      crew: `f3:3> -:1 f3:3> -:1 ab3:3 cb4:5>v | -:16 | ab3:3> -:1 ab3:3> -:1 cb4:3 d4:5>v | -:16 | f3:3> -:1 f3:3> -:1 ab3:3 cb4:5>v | -:16 | c4:4> ab3:4> g3:4> f3:4> | e3:4> g3:4> bb3:4> eb4:4>`,
      edge: `-:16 | -:4 f5:1' f5:1' -:2 ab5:1 b5:1~ c6:4 -:2 | -:16 | -:4 d6:2 c6:1 bb5:1 ab5:3 f5:1 d5:4 | -:16 | -:4 f5:1' f5:1' -:2 ab5:1 b5:1~ c6:4 eb6:2 | -:16 | -:16`,
      lead: `-:16 | -:16 | -:16 | -:16 | c5:8 eb5:8 | ab5:8 c6:8 | g5:8 f5:8 | e5:4 g5:4 bb5:4 eb5:4`,
      runs: { play: FAST }, bass: run(['f1', 'f1', 'ab1', 'bb1', 'f1', 'f1', 'db2', 'c2']), hum: HELD, keys: { play: '..x..x..x..x..x.', long: 1 },
      drums: [{ inst: 'kick', hits: 'X..xX..xX..xX.x.' }, { inst: 'snare', hits: '....X.......X..o' }, { inst: 'hat', hits: 'x.x.x.x.x.x.x.x.', pan: 0.3 }, { inst: 'brake', hits: '..x..x..x..x..x.', bars: [0, 2, 4], pan: -0.5 }, { inst: 'tom', hits: '........x.xxX.XX', bars: [7], pan: -0.3 }], air: AIR,
    },
    last: { bars: 16, chords: CHORDS, lead: TUNE, double: TUNE.replace(/([a-g]b?)(\d)/g, (_, n, o) => n + (o - 1)), edge: TUNE, low: LOW, runs: { play: FAST }, keys: { play: 'x-----x-----x---' }, pad: HELD, hum: HELD, bass: run(ROOTS), drums: [...RUSH, { inst: 'crash', hits: 'x...............', bars: [0, 8], pan: -0.3 }], air: AIR,
      song: `-:16 | -:8 bb5:2 c6:2 eb6:4 | -:16 | -:16 | -:16 | -:8 g5:2 bb5:2 eb6:4 | -:16 | -:16 | -:16 | -:8 bb5:2 d6:2 f6:4 | -:16 | -:16 | -:16 | -:16 | -:16 | -:4 ab5:2 bb5:2 db6:2 bb5:2 -:4` },
  },
};
