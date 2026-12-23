import { king, KING } from './king.js';
import { compile } from '../notation.js';
import { meadow } from './meadow.js';
import { queen } from './queen.js';

// The trailer: everybody's four notes, once each, in the order the story needs them.
// The Hums and a hole in the world, the bullies' boots, Pip, the Queen's laugh in the
// gap, the King, all of it at once, a slammed door and a wink.
const A = meadow.sections.A, B = meadow.sections.B2, A3 = meadow.sections.A3;
const COURT = king.sections.court3;
const { answer, strings, song, songLow, figure, pad, hum, hands, hats, shake, bass, drums, lead, edge, double, crew, crewLow } = meadow.channels;
const { crown, crownLow, pip, toccata, choir, runs, bell, tuba, growl, chug, chug2, timp, march, kit, organ } = king.channels;
const { diva, laugh, pluck } = queen.channels;
const free = ({ flow: _, round: __, hum: ___, ...rest }) => rest;
const RUSH = `b4:2 e5:2 f#5:2 c#5:2 b4:2 e5:2 f#5:2 a5:2 | d5:2 g5:2 a5:2 e5:2 d5:2 g5:2 a5:2 c6:2 | f5:2 bb5:2 c6:2 g5:2 f5:2 bb5:2 c6:2 eb6:2 | e5:2 a5:2 b5:2 c#6:2 d#6:2> -:2 d#6:2> -:2`;
const RUSH_LOW = `e2:2> e2:1 e2:1 e2:2 e2:1 e2:1 e2:2> e2:2 b2:2 d3:2 | g2:2> g2:1 g2:1 g2:2 g2:1 g2:1 g2:2> g2:2 d3:2 f3:2 | bb2:2> bb2:1 bb2:1 bb2:2 bb2:1 bb2:1 bb2:2> bb2:2 f2:2 ab2:2 | a2:2> a2:1 a2:1 a2:2 a2:1 a2:1 b2:2> -:2 b2:2> -:2`;

export const trailer = {
  name: 'trailer', bpm: 126, key: [4, 'dorian'], swing: 0.08, gain: 0.85, loop: null, levels: { pip: 0.94, pip2: 1.05, king: 0.94, rush: 0.97 }, fixed: { flow: 1, danger: 1, round: 1 },
  echo: { steps: 3, again: 0.46, wet: 0.5, top: 3200 },
  channels: Object.fromEntries(Object.entries({
    answer, strings, song, songLow, figure, pad, hum, hands, hats, shake, bass, drums, lead, edge, double, crew, crewLow,
    crown, crownLow, pip, toccata, choir, runs, bell, tuba, growl, chug, chug2, timp, march, kit, organ, diva, laugh, pluck,
    solo: { ...meadow.channels.figure, gain: 0.7, pan: -0.1, echo: 0.6 },
  }).map(([name, setup]) => [name, free(setup)])),
  form: ['valley', 'boots', 'pip', 'song', 'pip2', 'gap', 'king', 'rush', 'hit', 'wink'],
  sections: {
    // The silence in the third bar is where a Hum is missing.
    valley: {
      bars: 4, bpm: 120, key: [9, 'lydian'], chords: 'Amaj9 | Amaj7#11 | G#m7 | C#m9',
      solo: `e5:3 d#5:1 e5:4 b5:8 | -:4 c#6:2 g#5:2 f#5:2 d#5:6 | f#5:3 e5:1 -:12 | -:8 e5:3 d#5:1 e5:4`,
      song: `-:16 | -:16 | -:16 | -:8 e5:3 d#5:1 e5:4`,
      pad: { play: 'x--------------- | x--------------- | x---............ | ....x-----------', still: true },
      hum: { play: 'x--------------- | x--------------- | ................ | ................', voices: 3 },
    },
    boots: {
      bars: 2, bpm: 120, chords: 'Em7 | Em7 Bb5@8', crew: 'e3:3> -:1 e3:3> -:1 g3:3> bb3:5>v | e3:2> -:2 e3:2> -:2 g3:2> bb3:2> a3:4>v', crewLow: 'e2:3> -:1 e2:3> -:1 g2:3> bb2:5> | e2:2> -:2 e2:2> -:2 g2:2> bb2:2> a2:4>',
      timp: 'e2:4> e2:4> g2:3> bb2:5> | e2:4> e2:4> b2:1 b2:1 b2:1 b2:1 b2:1 b2:1 b2:1 b2:1',
      drums: [{ inst: 'boom', hits: 'X...X...X..X.... | X...X...X.X.X...' }, { inst: 'brake', hits: '..x...x....x..x.', pan: 0.3 }, { inst: 'anvil', hits: '...........x.... | ............x...', pan: 0.3 }, { inst: 'snare', hits: 'oooooooxxxxxXXXX', bars: [1] }],
      lead: '-:16 | -:14 b4:2',
    },
    // Alone with the groove first; the others come in behind him.
    pip: { ...A, hum: undefined, keys: undefined, strings: undefined, drums: [...A.drums, { inst: 'crash', hits: 'x...............', bars: [0], pan: -0.3 }] },
    song: { ...B, drums: [...B.drums, { inst: 'crash', hits: 'x...............', bars: [0, 4], pan: 0.3 }], chords: B.chords.replace('F#m7b5 B7#5', 'G#m7b5 C#7#5'), song: B.song.replace(/\|[^|]*$/, '| b5:4 f#5:4 f5:8'), songLow: B.songLow.replace(/\|[^|]*$/, '| d5:8 c#5:8'),
      bass: B.bass.replace(/\|[^|]*$/, '| g#2:3> -:1 g#2:1 -:1 d2:2 c#2:3> f2:3 b2:2'), lead: B.lead.replace(/\|[^|]*$/, '| -:14 c#5:2') },
    // The same eight bars a step higher, everyone on their feet.
    pip2: { ...A3, up: 2, crown: `-:16 | -:16 | -:16 | -:16 | g4:8 b4:8 | a4:8 d5:8 | e5:8 g5:8 | a5:6> -:10`, chug: `e2:4> -:4 e2:2 e2:2 -:4 | e2:4> -:4 e2:2 e2:2 -:4 | g2:4> -:4 g2:2 g2:2 -:4 | a2:4> -:4 a2:2 a2:2 -:4 | e2:4> -:4 e2:2 e2:2 -:4 | b2:4> -:4 b2:2 b2:2 -:4 | c2:4> -:4 c2:2 c2:2 -:4 | d2:4> -:4 d2:2 d2:2 -:4` },
    gap: {
      bars: 2, bpm: 118, key: [7, 'harmonic'], chords: 'D7b9 | Gm6',
      drums: [{ inst: 'kick', hits: 'X...............', bars: [0] }, { inst: 'crash', hits: 'x...............', bars: [0] }], timp: 'd2:4> -:12 | -:16',
      diva: `-:4 bb5:4> a5:2 f#5:4 d5:2~ | -:16`,
      // Under her voice, which starts a second into the gap: hers are the three notes, not ours.
      laugh: `-:16 | g4:1', -:2 g4:1', -:3 g4:1', -:8`, pluck: { play: 'X............... | X..X...X........', long: 1 },
    },
    king: { ...COURT, up: 2, bpm: 132, key: king.key, drums: undefined, hats: undefined, crown: KING },
    rush: {
      bars: 4, bpm: 152, chords: 'Em7 | Gm7 | Bbmaj7#11 | A7 B7#5@8', lead: RUSH, pip: RUSH, crown: '-:16 | -:16 | -:8 d5:4> f5:4> | e5:8> d#5:2> -:2 d#5:2> -:2', bass: RUSH_LOW, growl: RUSH_LOW, chug: RUSH_LOW, chug2: RUSH_LOW,
      runs: { play: '0123432101234321 | 1234543212345432 | 2345654323456543 | 0246135724683579' }, choir: { play: 'x---------------' },
      kit: [{ inst: 'kick', hits: 'X.xxX.xxX.xxX.xx | X.xxX.xxX.xxX.xx | X.xxX.xxX.xxX.xx | X.X.X.X.X...X...' }, { inst: 'snare', hits: '....X.......X... | ....X.......X... | ....X..x....X.xx | xxxxxxXXX...X...' }, { inst: 'hat', hits: 'x.x.x.x.x.x.x.x.', pan: 0.3 }, { inst: 'crash', hits: 'x...............', pan: -0.3 }],
    },
    hit: {
      bars: 1, bpm: 120, chords: 'E5', bass: `e2:3> -:13`, chug: `e2:3> -:13`, chug2: `e2:3> -:13`, tuba: `e2:3> -:13`, crown: `b4:2> -:14`, crownLow: `e4:2> -:14`, choir: `e5:2> -:14`,
      kit: [{ inst: 'kick', hits: 'X...............' }, { inst: 'snare', hits: 'X...............' }, { inst: 'boom', hits: 'X...............' }, { inst: 'crash', hits: 'X...............' }],
    },
    // Hands in his pockets. The last note is a question.
    wink: { bars: 1, bpm: 96, chords: 'Em9', lead: `b4:2' e5:3 f#5:3 c#5:5^ -:3`, solo: '-:13 c#6:1 -:2', pluck: `-:12 e4:1' -:3`, hands: { inst: 'block', hits: '............x...', pan: 0.2 } },
  },
};

// Where a cut of the picture sits: [section, bar, step, weight].
const MARKS = [
  ['valley', 0, 0, 1], ['valley', 1, 0, 1], ['valley', 2, 4, 2], ['valley', 3, 8, 1],
  ['boots', 0, 0, 3], ['boots', 0, 8, 1], ['boots', 1, 0, 2], ['boots', 1, 8, 1],
  ['pip', 0, 0, 3], ['pip', 1, 0, 1], ['pip', 2, 0, 2], ['pip', 2, 8, 1], ['pip', 3, 0, 1], ['pip', 4, 0, 2], ['pip', 4, 6, 1], ['pip', 5, 0, 1], ['pip', 6, 0, 2], ['pip', 7, 0, 1], ['pip', 7, 12, 1],
  ['song', 0, 0, 3], ['song', 1, 0, 1], ['song', 2, 0, 2], ['song', 3, 0, 1], ['song', 4, 0, 2], ['song', 5, 0, 1], ['song', 6, 0, 2], ['song', 7, 0, 1], ['song', 7, 8, 1],
  ['pip2', 0, 0, 3], ['pip2', 0, 8, 1], ['pip2', 1, 0, 1], ['pip2', 2, 0, 2], ['pip2', 2, 8, 1], ['pip2', 3, 0, 1], ['pip2', 4, 0, 2], ['pip2', 4, 6, 1], ['pip2', 5, 0, 1], ['pip2', 6, 0, 2], ['pip2', 6, 8, 1], ['pip2', 7, 0, 1], ['pip2', 7, 6, 1],
  ['gap', 0, 0, 3], ['gap', 0, 4, 1], ['gap', 1, 0, 2], ['gap', 1, 8, 1],
  ['king', 0, 0, 3], ['king', 1, 0, 1], ['king', 2, 0, 2], ['king', 3, 0, 1], ['king', 4, 0, 2], ['king', 5, 0, 1], ['king', 6, 0, 2], ['king', 7, 0, 1], ['king', 7, 8, 1],
  ['rush', 0, 0, 3], ['rush', 0, 8, 1], ['rush', 1, 0, 2], ['rush', 1, 8, 1], ['rush', 2, 0, 2], ['rush', 2, 8, 1], ['rush', 3, 0, 1], ['rush', 3, 8, 1], ['rush', 3, 12, 1],
  ['hit', 0, 0, 3], ['wink', 0, 0, 2], ['wink', 0, 12, 1],
];
const played = compile(trailer);
export const CUTS = MARKS.map(([name, bar, step, weight]) => {
  const at = played.bars[played.sections.find((s) => s.name === name).bar + bar];
  return { at: Math.round((at.time + step * at.step) * 1000) / 1000, weight, part: name };
});
// The music, and two seconds for the last note to fade in.
export const LENGTH = Math.round((played.length + 1.6) * 1000) / 1000;
