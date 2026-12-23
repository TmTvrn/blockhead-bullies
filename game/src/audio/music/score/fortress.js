// Act 5, the Overhang. The King's scale, D with a flat second, at walking pace with
// something heavy on its feet. Pip's four notes keep their own second and sixth: they do
// not fit this house, and that is how you can hear him in it.
import { octave } from './king.js';

const TUNE = `
  -:2 a4:2 d5:3 e5:3 b4:6 | -:2 bb4:2 a4:3 g4:3 eb4:6 | -:2 a4:2 d5:3 e5:3 g5:6~ | f5:3 eb5:3 c5:6 -:2 a4:2 |
  d5:3 e5:3 a5:8^ -:2 | g5:3 f5:3 d5:6 -:2 bb4:2 | bb4:3 d5:3 g5:4 f5:2 e5:4 | c#5:6> eb5:4 g4:6`;
const CHORDS = 'D5 | Ebmaj7#11/D | D5 | Cm/D | Dm9 | Bbmaj7 | Gm6 | A7b5';
const TREAD = `d2:4> -:4 d2:2 eb2:2 d2:2 a1:2 | d2:4> -:4 eb2:2 d2:2 bb1:4 | d2:4> -:4 d2:2 eb2:2 f#2:2 g2:2 | c2:4> -:4 eb2:2 d2:2 c2:4 |
  d2:4> -:4 d2:2 eb2:2 d2:2 a1:2 | bb1:4> -:4 d2:2 f2:2 bb2:2 a2:2 | g1:4> -:4 g2:2 d2:2 bb1:2 g1:2 | a1:4> -:4 eb2:4> c#2:4>`;
const SAW = `d3:2> d3:1 eb3:1 d3:2 a2:2 d3:2> d3:1 eb3:1 f#3:2 eb3:2 | d3:2> d3:1 eb3:1 d3:2 g3:2 bb3:2> g3:1 eb3:1 d3:2 eb3:2 | d3:2> d3:1 eb3:1 d3:2 a2:2 d3:2> d3:1 eb3:1 f#3:2 a3:2 | c4:2> bb3:1 g3:1 eb3:2 g3:2 c4:2> bb3:1 g3:1 eb3:2 c3:2 |
  d3:2> d3:1 eb3:1 d3:2 a2:2 d3:2> f3:1 a3:1 c4:2 a3:2 | bb3:2> a3:1 f3:1 d3:2 f3:2 bb3:2> a3:1 f3:1 d3:2 bb2:2 | g3:2> d3:1 g3:1 bb3:2 d4:2 e4:2> d4:1 bb3:1 g3:2 d3:2 | a3:2> g3:1 e3:1 c#3:2 e3:2 bb3:2> g3:1 e3:1 c#3:2 a2:2`;
const FEET = [
  { inst: 'rope', hits: 'X.......x....... | X.......x...x...' }, { inst: 'boom', hits: 'X...............' },
  { inst: 'brake', hits: '....x.......x... | ....x.......x.o.', pan: 0.45, gain: 0.8 }, { inst: 'rope', hits: '....o.oo..o.o.oo', pan: -0.3 },
];
const PUSH = [{ inst: 'kick', hits: 'X.....xxX..x..x.' }, { inst: 'snare', hits: '....X..o....X.oo | ....X..o....XxXX' }, { inst: 'hat', hits: 'x.x.x.x.x.x.x.xx', pan: 0.3 }];
const HELD = { play: 'x---------------', still: true };
const TOLL = 'd5:16 | -:16 | -:16 | -:16 | d5:16 | -:16 | -:16 | c#5:16';
const HALL = { bars: 8, chords: CHORDS, lead: TUNE, saw: SAW, tuba: TREAD, growl: TREAD, feet: FEET, push: PUSH, organ: HELD, hum: HELD, bell: TOLL };

export const fortress = {
  name: 'fortress', bpm: 100, key: [2, 'spanish'], gain: 0.9, oom: true,
  echo: { steps: 3, again: 0.5, wet: 0.55, top: 2500 },
  levels: { hall: 0.95, light: 0.95 },
  channels: {
    lead: { inst: 'mute', gain: 0.76, pan: 0.05, echo: 0.5 },
    double: { inst: 'sax', gain: 0.26, pan: -0.25, echo: 0.3, flow: [0.5, 0.8] },
    saw: { inst: 'spic', gain: 0.23, pan: -0.35, echo: 0.2 },
    organ: { inst: 'organ', gain: 0.13, pan: 0.4, echo: 0.3, lo: 53, hi: 70, voices: 4, cut: 180 },
    choir: { inst: 'aah', gain: 0.11, pan: 0, echo: 0.6, lo: 55, hi: 74, voices: 4, cut: 200 },
    hum: { inst: 'ooh', gain: 0.081, pan: -0.2, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    song: { inst: 'ocarina', gain: 0.48, pan: -0.05, echo: 0.6 },
    strings: { inst: 'strings', gain: 0.4, pan: 0.35, echo: 0.3 },
    crown: { inst: 'bone', gain: 0.47, pan: 0.25, echo: 0.4 },
    bell: { inst: 'bell', gain: 0.87, pan: -0.45, echo: 0.5 },
    harp: { inst: 'harp', gain: 0.36, pan: 0.5, echo: 0.4, lo: 57, hi: 76, voices: 4 },
    tuba: { inst: 'tuba', gain: 0.42, pan: 0 },
    growl: { inst: 'growl', gain: 0.29, pan: 0, flow: [0.35, 0.65], top: 3000 },
    feet: { gain: 0.35, echo: 0.2 },
    push: { gain: 0.31, echo: 0.05, flow: [0.3, 0.6] },
  },
  form: ['gate', 'hall', 'hall2', 'court', 'light', 'hall3'],
  loop: 1,
  sections: {
    gate: { bars: 2, chords: 'D5 | Eb/D', saw: SAW.split('|').slice(0, 2).join('|'), tuba: TREAD.split('|').slice(0, 2).join('|'), feet: FEET, bell: 'd5:16 | -:16' },
    hall: HALL,
    hall2: { ...HALL, double: octave(TUNE, -1), choir: HELD, strings: `f#5:16 | g5:12 eb5:4 | a5:16 | g5:8 c5:8 | a5:8 c6:8 | bb5:8 a5:8 | g5:8 bb5:8 | a5:8 c#5:8` },
    // His portrait on every wall.
    court: {
      bars: 8, chords: 'D5 | Eb/D | Gb/Db | A7b5/Eb | D5 | Eb/D | Bb/D | A7b5',
      crown: `a3:4> f#3:4> bb3:6> a3:2 | -:16 | bb3:4> gb3:4> db4:8>v | -:16 | a3:4> f#3:4> bb3:6> a3:2 | -:8 g3:4 bb3:4 | f3:4> d3:4> bb3:8> | a3:4> c#4:4> eb4:8>v`,
      lead: `-:16 | -:8 g5:2' eb5:2' -:4 | -:16 | -:4 g5:3 a5:3 e5:6 | -:16 | -:8 g5:2' eb5:2' -:4 | -:16 | -:14 a4:2`,
      saw: { play: 'X.xxx.x.X.xxx.x. | X.xxx.x.X.x.X.x.', long: 1, lo: 50, hi: 64, voices: 2 }, tuba: `d2:4> -:4 d2:4 a1:4 | d2:4> -:4 eb2:4 bb1:4 | db2:4> -:4 gb2:4 db2:4 | eb2:4> -:4 a2:4 eb2:4 | d2:4> -:4 d2:4 a1:4 | d2:4> -:4 eb2:4 bb1:4 | d2:4> -:4 bb2:4 f2:4 | a1:4> eb2:4> c#2:4> a1:4>`,
      choir: HELD, organ: HELD, feet: FEET, push: PUSH, hum: HELD,
    },
    // A slit in the wall, and through it the valley.
    light: {
      bars: 8, key: [10, 'lydian'], chords: 'Bbmaj9 | C/Bb | Am7 | Dm9 | Gm9 | C13 | Fmaj9 | A7b9',
      song: `f5:3 e5:1 f5:4 c6:8 | -:4 d6:2 a5:2 g5:2 e5:6 | g5:3 f5:1 g5:4 e5:8 | -:4 c6:2 a5:2 f5:2 e5:6 | f5:3 e5:1 f5:4 d6:4 a5:4 | g5:6 e5:2 d5:8 | a5:3 g5:1 a5:4 e5:8 | c#5:8 -:8`,
      strings: `d5:16 | e5:8 c5:8 | c5:16 | a4:16 | bb4:8 d5:8 | e5:8 d5:8 | c5:16 | bb4:8 c#5:8`,
      tuba: `bb1:12 f2:4 | bb1:12 g2:4 | a1:12 e2:4 | d2:12 a1:4 | g1:12 d2:4 | c2:12 g2:4 | f1:12 c2:4 | a1:8> eb2:8>`,
      harp: { play: '0123454321012345 | 0234565432123456' }, hum: HELD, feet: [{ inst: 'rope', hits: 'x...............' }, { inst: 'rope', hits: '........x.x.xxxX', bars: [7] }], push: { inst: 'hat', hits: 'x...x...x...x...', pan: 0.3 },
    },
    hall3: {
      ...HALL, double: octave(TUNE, -1), choir: HELD, crown: `-:8 a3:2> f#3:2> bb3:4>v | -:16 | -:8 a3:2> f#3:2> bb3:4>v | -:16 | -:8 a3:2> f3:2> c4:4> | -:16 | bb3:8> d4:8> | c#4:8> eb4:8>`,
      strings: `d5:8 a5:8 | bb5:8 g5:8 | f#5:8 a5:8 | c6:8 g5:8 | f5:8 c6:8 | d6:8 bb5:8 | bb5:8 d6:8 | c#6:8 bb5:8`,
    },
  },
};
