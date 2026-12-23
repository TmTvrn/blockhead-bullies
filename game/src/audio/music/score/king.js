// King Vertex, three rounds. D phrygian with a major third: the scale of someone who
// has decided he is an emperor. His tune is the bullies' taunt in a robe and will not
// leave its four notes. In the middle Pip's own four notes answer him in B flat lydian.
// Every round lifts the key and brings in more of the band.
export const KING = `
  a4:4> f#4:4> bb4:6> a4:2 | g4:2 a4:1 g4:1 eb4:4> -:2 d4:2 eb4:2 g4:2 | a4:4> f#4:4> bb4:4> c5:2 bb4:2 | a4:3 g4:3 eb5:6>^ d5:2 c5:2 |
  d5:4> a4:4> eb5:6>~ d5:2 | c5:2 bb4:1 a4:1 g4:4> -:2 a4:2 bb4:2 c5:2 | eb5:3> d5:3 c5:3 bb4:3 g4:4 | a4:7> -:1 c#5:4> eb5:4>`;
// The same line some octaves away.
export const octave = (text, by) => text.replace(/([a-g][#b]?)(\d)(?=[:\s])/g, (_, n, o) => n + (Number(o) + by));
const KING_LOW = octave(KING, -1);
const COURT = 'D | Eb/D | D | Cm/Eb | D | Gm | Eb | A7b5';
const STOMP = `d2:4' a1:4' d2:4' eb2:2 f#2:2 | d2:4' g1:4' eb2:2 d2:2 bb1:4' | d2:4' a1:4' d2:4' c2:2 d2:2 | eb2:4' g2:4' c2:4' eb2:4' |
  d2:4' a1:4' d2:4' f#2:4' | g2:4' d2:4' bb1:4' a1:2 bb1:2 | eb2:4' bb1:4' g2:4' eb2:4' | a1:3> a1:3> eb2:2> a1:4> eb2:4>`;
const GROWL = `d2:2> d2:1' d2:1' a2:2 d2:1' d2:1' bb2:2> a2:2 f#2:2 eb2:2 | d2:2> d2:1' d2:1' g2:2 d2:1' d2:1' eb2:2> g2:2 bb2:2 g2:2 |
  d2:2> d2:1' d2:1' a2:2 d2:1' d2:1' bb2:2> a2:2 c3:2 bb2:2 | eb2:2> eb2:1' eb2:1' g2:2 eb2:1' eb2:1' c3:2> bb2:2 g2:2 eb2:2 |
  d2:2> d2:1' d2:1' a2:2 d2:1' d2:1' eb3:2>~ d3:2 a2:2 f#2:2 | g2:2> g2:1' g2:1' d2:2 g2:1' g2:1' bb2:2> a2:2 g2:2 f#2:2 |
  eb2:2> eb2:1' eb2:1' bb2:2 eb2:1' eb2:1' g2:2> bb2:2 eb3:2 d3:2 | a2:3> a2:3> eb2:2> a2:2> g2:2 eb2:2 c#2:2`;
const CHUG = `d2:2> d2:1 d2:1 -:2 d2:1 d2:1 eb2:4> d2:4 | d2:2> d2:1 d2:1 -:2 d2:1 d2:1 eb2:4> g2:4 | d2:2> d2:1 d2:1 -:2 d2:1 d2:1 eb2:4> d2:4 | eb2:2> eb2:1 eb2:1 -:2 eb2:1 eb2:1 c2:4> eb2:4 |
  d2:2> d2:1 d2:1 -:2 d2:1 d2:1 eb2:4> d2:4 | g2:2> g2:1 g2:1 -:2 g2:1 g2:1 f2:4> g2:4 | eb2:2> eb2:1 eb2:1 -:2 eb2:1 eb2:1 bb2:4> eb2:4 | a2:3> a2:3> eb2:2> a2:4> eb2:4>`;
const COURT_PARTS = { bars: 8, crown: KING, crownLow: KING_LOW, tuba: STOMP, growl: GROWL, chug: CHUG, chug2: CHUG };

const MARCH = [
  { inst: 'rope', hits: 'X...x...X...x.x. | X...x...X.x.x...', not: [7] },
  { inst: 'snare', hits: 'o.xoo.xoo.xoooxX | o.xoo.xoo.xXx.x.', gain: 0.8, pan: -0.2, not: [7] },
  { inst: 'brake', hits: '....x.......x... | ....x.......x..x', gain: 0.8, pan: 0.45 },
  { inst: 'rope', hits: 'X..X..X.X...X...', bars: [7] }, { inst: 'snare', hits: 'X..X..X.xooxooXX', bars: [7], pan: -0.2 },
  { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: 0.3 },
];
const DRIVE = [
  { inst: 'kick', hits: 'X.xx..x.X.xx..x. | X.xx..x.X.x.x.xx', not: [7] }, { inst: 'snare', hits: '....X.......X..o | ....X..o....X.xx', not: [7] },
  { inst: 'kick', hits: 'X..X..X.X...X...', bars: [7] }, { inst: 'tom', hits: '........x.xxX.XX', bars: [7], pan: -0.3 },
  { inst: 'hat', hits: 'x.x.x.x.x.x.x.x. | x.x.x.x.x.x.xxx.', pan: 0.3 }, { inst: 'anvil', hits: '..............x. | ................', pan: -0.5 },
];
const short = (drums) => drums.map((d) => ({ ...d, not: undefined })).filter((d) => !d.bars);
const HELD = { play: 'x---------------' };
const STABS = { play: 'X...x.....X...x. | X.....x...X.....', long: 1.6 };
const TOCCATA = '0123432101234321 | 2345654321234543';

const PIP = `bb5:3 c6:3 g5:6 -:2 f5:2 | a5:3 bb5:3 f5:8 -:2 | -:2 d5:2 f5:2 a5:2 c6:5 bb5:1 a5:2 | bb5:3 a5:3 d5:6 -:2 g5:2 |
  bb5:3 c6:3 eb6:6^ -:2 d6:2 | c6:3 a5:3 f5:4 a5:2 c6:4 | d6:3> c6:3 bb5:4 a5:6 | bb5:3 a5:3 g5:3 c#5:3 e5:4`;
const HERO_CHUG = 'eb2:16> | eb2:16> | d2:16> | g2:16> | c2:16> | d2:16> | eb2:16> | a2:3> a2:3> a2:2> c#2:4> e2:4>';
const RIFF_CHUG = `d2:3> d2:3> eb2:2> d2:8 | d2:3> d2:3> eb2:2> d2:8 | f2:3> f2:3> gb2:2> f2:8 | eb2:3> eb2:3> gb2:2> eb2:8 | d2:3> d2:3> eb2:2> d2:8 | d2:3> d2:3> eb2:2> d2:8 | ab2:3> ab2:3> a2:2> ab2:8 | a2:2> eb2:2> a2:2> eb2:2> a2:8>`;
const RIFF = `d2:3> d2:3> eb2:2> d2:2 c2:2 d2:2 f#2:2 | g2:3> f#2:3> eb2:2> d2:4 -:2 a1:1 c2:1 | f2:3> f2:3> gb2:2> f2:2 eb2:2 f2:2 a2:2 | bb2:3> a2:3> gb2:2> eb2:4 -:2 c2:1 d2:1 |
  d2:3> d2:3> eb2:2> d2:2 c2:2 d2:2 f#2:2 | g2:3> f#2:3> eb2:2> d2:4 -:2 eb2:1 g2:1 | ab2:3> ab2:3> a2:2> ab2:2 gb2:2 eb2:2 c2:2 | a2:2> eb2:2> a2:2> eb2:2> a2:2 g2:2 eb2:2 c#2:2`;

export const king = {
  name: 'king', bpm: 146, key: [2, 'spanish'], gain: 0.82,
  rounds: [{ up: 0, pace: 1 }, { up: 1, pace: 1.03 }, { up: 2, pace: 1.06 }],
  echo: { steps: 3, again: 0.42, wet: 0.45, top: 2800 },
  levels: { gate: 0.9, mad: 0.94 },
  channels: {
    crown: { inst: 'trumpet', gain: 0.62, pan: -0.15, echo: 0.3 },
    crownLow: { inst: 'bone', gain: 0.37, pan: 0.2, echo: 0.2 },
    pip: { inst: 'lead', gain: 0.7, pan: 0.1, echo: 0.4 },
    pipMute: { inst: 'mute', gain: 0.4, pan: -0.1, echo: 0.3 },
    organ: { inst: 'organ', gain: 0.14, pan: 0.35, echo: 0.3, lo: 55, hi: 74, voices: 4, cut: 160 },
    toccata: { inst: 'organ', gain: 0.49, pan: -0.45, echo: 0.35, lo: 60, hi: 76, voices: 4 },
    choir: { inst: 'aah', gain: 0.11, pan: 0, echo: 0.5, lo: 55, hi: 74, voices: 4, round: 3, cut: 200 },
    runs: { inst: 'spic', gain: 0.33, pan: 0.55, echo: 0.25, lo: 62, hi: 80, voices: 4, round: 2 },
    strings: { inst: 'strings', gain: 0.44, pan: 0.4, echo: 0.3 },
    horns: { inst: 'horn', gain: 0.065, pan: -0.45, echo: 0.3, lo: 53, hi: 69, voices: 3 },
    bell: { inst: 'bell', gain: 0.77, pan: -0.3, echo: 0.5 },
    tuba: { inst: 'tuba', gain: 0.45, pan: -0.05 },
    growl: { inst: 'growl', gain: 0.29, pan: 0, round: 2, top: 3800 },
    chug: { inst: 'chug', gain: 0.35, pan: -0.5, round: 2 },
    chug2: { inst: 'chug', gain: 0.35, pan: 0.5, round: 2, tune: 9 },
    timp: { inst: 'timp', gain: 0.75, pan: 0.15 },
    march: { gain: 0.36, echo: 0.12 },
    kit: { gain: 0.24, round: 2, echo: 0.04 },
  },
  form: ['gate', 'court', 'court2', 'hero', 'mad', 'riff', 'court3', 'turn'],
  loop: 1,
  sections: {
    gate: {
      bars: 4, chords: 'D5 | D5 | Eb/D | A7b5',
      tuba: `d2:12> -:4 | d2:12> -:4 | d2:4' d2:4' eb2:4' eb2:4' | a1:4> eb2:4> a1:4> eb2:4>`,
      timp: `d2:4> -:12 | d2:4> -:8 d2:2 d2:2 | d2:4 d2:4 d2:2 d2:2 d2:2 d2:2 | a2:2> a2:2 a2:2 a2:2 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1`,
      crownLow: `-:16 | a3:4> f#3:4> bb3:8>v | -:16 | -:16`, organ: { play: 'x--------------- | ................ | x--------------- | x-------x-------' },
      bell: `d5:16 | -:16 | d5:16 | eb5:8 a4:8`, toccata: { play: '................ | ................ | 0123432101234321 | 2345654323456765' },
      march: [{ inst: 'rope', hits: 'X............... | X.........x.x...', bars: [0, 1] }, ...short(MARCH).map((m) => ({ ...m, bars: [2, 3] }))],
      kit: { inst: 'crash', hits: 'x...............', bars: [2] },
    },
    court: {
      ...COURT_PARTS, chords: COURT, march: MARCH, kit: DRIVE, organ: STABS, choir: HELD,
      timp: `d2:4> -:12 | -:16 | d2:4> -:12 | -:12 d2:2 d2:2 | d2:4> -:12 | -:16 | d2:4> -:12 | a2:3> a2:3> a2:2> a2:2 a2:2 a2:2 a2:2`,
    },
    // Second time the strings get above themselves.
    court2: {
      ...COURT_PARTS, chords: 'D | Eb/D | D | Cm/Eb | D | Gm | Eb | A7b5', march: MARCH, kit: DRIVE, organ: STABS, choir: HELD, runs: { play: TOCCATA },
      strings: `f#5:8 g5:8 | g5:12 bb5:4 | a5:8 f#5:8 | g5:4 c6:8 bb5:4 | f#5:8 a5:8 | bb5:12 a5:4 | g5:8 bb5:8 | a5:16`,
      timp: `d2:4> -:12 | -:16 | d2:4> -:12 | -:12 d2:2 d2:2 | d2:4> -:12 | -:16 | d2:4> -:12 | a2:3> a2:3> a2:2> f2:2 f2:2 f2:2 f2:2`,
    },
    // A door opens and it is Pip.
    hero: {
      bars: 8, key: [10, 'lydian'], chords: 'Ebmaj9 | F/Eb | Dm7 | Gm9 | Cm9 | Dm7 | Ebmaj7#11 | A7b9', pip: PIP, pipMute: octave(PIP, -1),
      strings: `g5:16 | f5:8 c5:8 | a5:16 | d5:8 f5:8 | g5:12 eb5:4 | f5:8 a5:8 | g5:8 a5:8 | bb5:8 c#5:8`,
      horns: HELD, choir: HELD, runs: { play: '0121324321213243' }, chug: HERO_CHUG, chug2: HERO_CHUG,
      tuba: `eb2:6> bb1:2 eb2:4' bb1:4' | eb2:6> c2:2 f2:4' c2:4' | d2:6> a1:2 d2:4' f2:4' | g1:6> d2:2 g2:4' f2:4' | c2:6> g1:2 c2:4' g2:4' | d2:6> a1:2 d2:4' c2:4' | eb2:6> bb1:2 eb2:4' g2:4' | a1:3> a1:3> a1:2> c#2:4> e2:4>`,
      growl: `eb2:2> eb2:1' eb2:1' bb2:2 eb2:2 d3:2 bb2:2 g2:2 eb2:2 | eb2:2> eb2:1' eb2:1' c3:2 eb2:2 a2:2 c3:2 f2:2 eb2:2 | d2:2> d2:1' d2:1' a2:2 d2:2 c3:2 a2:2 f2:2 d2:2 | g2:2> g2:1' g2:1' d2:2 g2:2 bb2:2 a2:2 g2:2 d2:2 |
        c2:2> c2:1' c2:1' g2:2 c2:2 bb2:2 g2:2 eb2:2 c2:2 | d2:2> d2:1' d2:1' a2:2 d2:2 c3:2 a2:2 f2:2 d2:2 | eb2:2> eb2:1' eb2:1' bb2:2 eb2:2 d3:2 bb2:2 a2:2 g2:2 | a2:3> a2:3> a2:2> g2:2 e2:2 c#2:2 bb1:2`,
      march: [{ inst: 'rope', hits: 'X.....x.X...x... | X.....x.X.x.x...' }, { inst: 'snare', hits: '....X..o....X..o', pan: -0.1 }, { inst: 'tamb', hits: 'o.x.o.x.o.x.o.x.', pan: 0.4 }, { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: 0.3 }], kit: DRIVE,
    },
    // He sulks at the organ: the same triad through every third, no way out.
    mad: {
      bars: 8, chords: 'D | Bb/D | Gb/Db | Gb/Db | Eb | B/D# | G/D | A7b5',
      toccata: { play: TOCCATA }, choir: HELD, organ: { play: '................ | ................ | ................ | ................ | x--------------- | x--------------- | x--------------- | x---------------' },
      crownLow: `-:8 a3:2> f#3:2> bb3:4>v | -:16 | -:8 bb3:2> gb3:2> db4:4>v | -:16 | -:8 bb3:2> g3:2> c4:4>v | -:16 | g3:4> d4:4> b3:8> | a3:4> c#4:4> eb4:8>`,
      bell: `d5:16 | -:16 | db5:16 | -:16 | eb5:16 | -:16 | d5:16 | c#5:8 eb5:8`,
      tuba: `d2:14> -:2 | d2:14> -:2 | db2:14> -:2 | db2:8> bb1:8 | eb2:14> -:2 | d#2:14> -:2 | d2:14> -:2 | a1:8> eb2:8>`,
      growl: `d2:8> -:2 d2:2 d2:4 | d2:8> -:2 f2:2 bb2:4 | db2:8> -:2 db2:2 gb2:4 | db2:4 gb2:4 bb2:8 | eb2:8> -:2 eb2:2 g2:4 | d#2:8> -:2 f#2:2 b2:4 | d2:8> -:2 g2:2 b2:4 | a2:4> g2:4 eb2:4 c#2:4`,
      timp: `d2:4> -:12 | -:8 d2:2 d2:2 d2:4 | -:16 | -:16 | -:16 | -:16 | d2:4> -:4 d2:4> -:4 | a2:2 a2:2 a2:2 a2:2 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1`,
      march: [{ inst: 'rope', hits: 'X.........x.x... | X...............' }, { inst: 'snare', hits: 'oooooooxxxxxXXXX', bars: [7], pan: -0.2 }], kit: { inst: 'hat', hits: 'x...x...x...x...', pan: 0.3 },
    },
    riff: {
      bars: 8, chords: 'D5 | D5 | F5 | Eb5 | D5 | D5 | Ab5 | A7b5', growl: RIFF, tuba: RIFF, crownLow: octave(RIFF, 1), chug: RIFF_CHUG, chug2: RIFF_CHUG,
      crown: `-:16 | -:8 a4:1' a4:1' f#4:1' a4:1' bb4:4>v | -:16 | -:8 c5:1' c5:1' a4:1' c5:1' db5:4>v | -:16 | -:8 a4:1' a4:1' f#4:1' a4:1' bb4:4>v | eb5:8> c5:4 ab4:4 | g4:2> c#5:2> g4:2> c#5:2> eb5:8>`,
      pipMute: `-:16 | -:16 | -:16 | -:16 | a4:3 b4:3 f#4:6 -:4 | -:16 | -:16 | -:16`,
      choir: `d5:16 | eb5:16 | f5:16 | gb5:16 | a5:16 | g5:16 | ab5:16 | a5:8 g5:8`,
      march: [{ inst: 'rope', hits: 'X..X..X.X...x...' }, { inst: 'snare', hits: 'o..o..X.o.xoo.xo | o..o..X.X.xoxxXX', pan: -0.2 }, { inst: 'brake', hits: '......x...x...x.', pan: 0.45 }, { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: 0.3 }],
      kit: [{ inst: 'kick', hits: 'X..X..X.x.x.x.x.' }, { inst: 'snare', hits: '....X.......X...' }, { inst: 'hat', hits: 'x.x.x.x.x.x.x.x.', pan: 0.3 }, { inst: 'anvil', hits: '......x.........', pan: -0.5 }],
    },
    court3: {
      ...COURT_PARTS, chords: COURT, march: MARCH, kit: DRIVE, organ: HELD, choir: HELD, runs: { play: TOCCATA }, bell: `d5:16 | -:16 | d5:16 | -:16 | d5:16 | -:16 | eb5:16 | a4:8 eb5:8`,
      strings: `d5:4 eb5:4 f#5:4 g5:4 | bb5:8 g5:8 | a5:4 bb5:4 c6:4 a5:4 | g5:8 c6:8 | d6:8 a5:8 | bb5:4 a5:4 g5:4 bb5:4 | eb6:8 bb5:8 | c#6:8 a5:8`,
      timp: `d2:4> -:12 | -:16 | d2:4> -:12 | -:12 d2:2 d2:2 | d2:4> -:12 | -:16 | d2:4> -:12 | a2:3> a2:3> a2:2> a2:2 a2:2 a2:2 a2:2`,
    },
    turn: {
      bars: 4, chords: 'D5 | Eb/D | D5 | A7b5', crownLow: `a3:4> f#3:4> bb3:8>v | -:16 | a3:4> f#3:4> bb3:4> c4:4> | c#4:8> eb4:8>`,
      tuba: `d2:4' a1:4' d2:4' eb2:2 f#2:2 | d2:4' g1:4' eb2:2 d2:2 bb1:4' | d2:4' a1:4' d2:4' c2:2 d2:2 | a1:4> eb2:4> a1:4> eb2:4>`,
      growl: `d2:2> d2:1' d2:1' a2:2 d2:1' d2:1' bb2:2> a2:2 f#2:2 eb2:2 | % | % | a2:3> a2:3> eb2:2> a2:2> g2:2 eb2:2 c#2:2`,
      toccata: { play: TOCCATA }, organ: { play: 'X...X...X...X...', bars: [3], long: 2 }, march: short(MARCH), kit: short(DRIVE),
      timp: `d2:4> -:12 | -:16 | d2:4> -:12 | a2:2 a2:2 a2:2 a2:2 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1`,
    },
  },
};
