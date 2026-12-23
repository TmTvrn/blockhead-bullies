// The city at night, the Queen's court when she is in a good mood: her tango with its
// collar open. F harmonic minor, brushes, a clarinet telling it behind his hand.
const TUNE = `
  -:2 c5:2 ab5:4 g5:2 e5:4 c5:2 | f5:1' -:1 f5:1' -:1 f5:1' -:9 c5:2 | db6:5 c6:3 bb5:2 g5:4 e5:2 | g5:1' -:1 g5:1' -:1 g5:1' -:11 |
  f5:3 g5:1 bb5:4 db6:3 c6:3 bb5:2 | ab5:3 g5:3 c6:6 -:4 | b5:3 c6:1 db6:4 b5:2 f5:4 d5:2 | c5:6 e5:4 bb4:4 -:2`;
const CHORDS = 'Fm6 | Fm9 | C7b9/E | C7b9 | Bbm6 | Fm9/Ab | G7b5/Db | C7#5';
const WALK = `f1:4 c2:4 d2:4 e2:4 | f2:4 eb2:4 d2:4 db2:4 | e2:4 g2:4 bb2:4 g2:4 | c2:4 e2:4 g2:4 a2:4 | bb2:4 f2:4 g2:4 a2:4 | ab2:4 c3:4 g2:4 f2:4 | db2:4 f2:4 g2:4 b1:4 | c2:4 g2:4 bb2:3 g2:2 e2:3`;
const BRUSH = [{ inst: 'shaker', hits: 'x..ox..ox..ox..o', pan: 0.35, gain: 0.7 }, { inst: 'snare', hits: '....o..o....o... | ....o..o....o.oo', gain: 0.8 }, { inst: 'hat', hits: '....x.......x...', pan: 0.3, gain: 0.8 }, { inst: 'kick', hits: 'o.......o.......', gain: 0.8 }];
const SNAP = { inst: 'clap', hits: '....x.......x...', pan: -0.3, gain: 0.7 };
const TICK = { inst: 'block', hits: '..x..x....x..x..', pan: 0.5 };
const COMP = { play: '......X-......x. | ..x.......X-....', long: 2 };
const HELD = { play: 'x---------------' };
const STROLL = { bars: 8, chords: CHORDS, lead: TUNE, bass: WALK, vibes: COMP, drums: BRUSH, snap: SNAP, hum: HELD };

export const city = {
  name: 'city', bpm: 104, key: [5, 'harmonic'], swing: 0.3, gain: 0.89,
  echo: { steps: 3, again: 0.4, wet: 0.45, top: 2700 },
  channels: {
    lead: { inst: 'clarinet', gain: 0.56, pan: 0.05, echo: 0.35 },
    mute: { inst: 'mute', gain: 0.76, pan: -0.2, echo: 0.4 },
    vibes: { inst: 'vibes', gain: 0.094, pan: 0.5, echo: 0.35, lo: 53, hi: 72, voices: 4 },
    tines: { inst: 'vibes', gain: 0.24, pan: 0.4, echo: 0.4 },
    pluck: { inst: 'pizz', gain: 0.18, pan: -0.45, echo: 0.25, lo: 53, hi: 70, voices: 3 },
    strings: { inst: 'strings', gain: 0.16, pan: 0.2, echo: 0.4, lo: 53, hi: 72, voices: 4, flow: [0.2, 0.6], cut: 200 },
    sneak: { inst: 'bassoon', gain: 0.39, pan: -0.25, echo: 0.2 },
    hum: { inst: 'ooh', gain: 0.072, pan: 0, echo: 0.6, lo: 60, hi: 77, voices: 5, hum: true },
    bass: { inst: 'upright', gain: 0.64, pan: 0 },
    drums: { gain: 1.6, echo: 0.12 },
    snap: { gain: 1.9, echo: 0.3 },
  },
  form: ['door', 'A', 'A2', 'roof', 'alley', 'A3'],
  loop: 1,
  sections: {
    door: { bars: 2, chords: 'Fm9 | C7b9', bass: `f1:4 c2:4 d2:4 e2:4 | c2:4 bb1:4 g1:4 e2:4`, snap: SNAP, drums: BRUSH },
    A: STROLL,
    A2: { ...STROLL, pluck: { play: 'x.......x.....x.', long: 1 }, strings: HELD, snap: TICK, mute: `-:16 | -:8 ab4:2 c5:2 d5:4 | -:16 | -:8 e5:2 g5:2 bb5:4 | -:16 | -:16 | -:16 | -:16` },
    // The roofs: D flat lydian, and Pip walking along the gutter.
    roof: {
      bars: 8, key: [1, 'lydian'], chords: 'Dbmaj9 | Eb/Db | Cm7 | Fm9 | Bbm9 | Eb13 | Abmaj9 | C7#5',
      mute: `-:2 ab4:2 db5:3 eb5:3 bb4:6 | -:2 g4:2 bb4:3 db5:3 g4:6 | -:2 c5:2 eb5:2 g5:2 bb5:5 ab5:1 g5:2 | ab5:3 g5:3 c5:10 | -:2 ab4:2 db5:3 eb5:3 ab5:6~ | g5:3 f5:3 c5:6 -:2 db5:2 | eb5:3 g5:3 bb5:6 ab5:4 | g#5:6 e5:4 c5:6`,
      tines: `-:16 | -:8 g5:1 bb5:1 eb6:6 | -:16 | -:8 g5:1 ab5:1 c6:6 | -:16 | -:8 g5:1 c6:1 f6:6 | -:16 | -:16`,
      bass: `db2:4 ab2:4 f2:4 ab2:4 | db2:4 bb2:4 g2:4 eb2:4 | c2:4 g2:4 bb2:4 g2:4 | f2:4 c2:4 ab2:4 g2:4 | bb1:4 f2:4 ab2:4 f2:4 | eb2:4 g2:4 c3:4 bb2:4 | ab1:4 eb2:4 g2:4 ab2:4 | c2:4 e2:4 g#2:4 bb2:4`,
      vibes: COMP, strings: HELD, drums: BRUSH, hum: HELD, snap: SNAP,
    },
    alley: {
      bars: 8, chords: 'Fm6 | Fm6 | G7b5/Db | C7 | Fm6 | Fm6 | Db7 | C7#5',
      sneak: `f3:2' -:2 e3:2' -:2 eb3:2' -:2 d3:2' -:2 | db3:2' -:2 c3:2' -:6 c3:2 e3:2 | f3:2' -:2 g3:2' -:2 b3:2' -:2 db4:2' -:2 | c4:6>v -:10 | f3:2' -:2 e3:2' -:2 eb3:2' -:2 d3:2' -:2 | db3:2' -:2 c3:2' -:6 f3:2 ab3:2 | b3:2' -:2 ab3:2' -:2 f3:2' -:2 d3:2' -:2 | e3:4> ab3:4> bb3:4> e4:4>`,
      lead: `-:16 | -:8 ab5:2' g5:2' e5:2' c5:2' | -:16 | -:4 e5:1' -:1 e5:1' -:1 e5:1' -:7 | -:16 | -:8 c6:2' b5:2' ab5:2' f5:2' | -:16 | -:16`,
      pluck: { play: '..x...x...x...x.', long: 1 }, bass: `f1:2' -:6 c2:2' -:6 | f2:2' -:6 c2:2' -:6 | db2:2' -:6 g1:2' -:6 | c2:3> -:13 | f1:2' -:6 c2:2' -:6 | f2:2' -:6 c2:2' -:6 | db2:2' -:6 ab1:2' -:6 | c2:4> c2:4> c2:4> e2:4>`,
      drums: BRUSH.slice(2), snap: { inst: 'block', hits: 'o...o...o...o... | o...o.....x.x...', pan: -0.5 },
    },
    A3: {
      ...STROLL, strings: HELD, pluck: { play: 'x.......x.....x.', long: 1 }, snap: [SNAP, TICK],
      tines: `-:16 | -:8 g5:1 ab5:1 c6:6 | -:16 | -:8 e5:1 g5:1 bb5:1 db6:5 | -:16 | -:16 | -:8 f5:1 b5:1 db6:6 | -:16`,
    },
  },
};
