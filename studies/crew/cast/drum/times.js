// When what happens, in seconds. Clips and effects both read it here: how long each clip takes, the moments several of them need, and CUES = [when, which effect of cues.js].
import { SHOULDER } from './model.js';
import { GRAV, side } from './numbers.js';
import { COUNT, FALLEN, KNOCKS, LAND1, MISS, TICKS, bar, roll } from './song.js';
const { sqrt } = Math;

export const TOTAL = {
  notice: 0.55,
  wind: COUNT,
  recover: 2.3,
  bwind: 1.35,
  bstrike: 1.35,
  brecover: 1.7,
  laugh: 2.95,
  fidget: 8.4,
  disarmed: 7.6,
  surrender: 4.8,
  helps: 4,
  die: 4.15,
};

// ---- the solo and after
export const LASTNOTE = 1.72, // after the solo he plays the one that was missing
  FLOPS = [0.62, 1.0, 1.26, 1.44, 1.56]; // his hood, flung open, flaps itself to rest
// With no stick left: his shoulders jerk [when, which, how much], he hops once, then he lets it be.
export const BUMPS = [
    [0.16, 0, 1],
    [0.46, 1, 1],
    [0.64, 0, 0.8],
    [0.82, 1, 0.9],
    [3.35, 0, 0.7],
    [3.8, 1, 0.5],
  ],
  LEAP = [1.12, 1.42],
  DROOP = 4.25;

// ---- one big BOOM
export const BLOW = 0.13,
  AIR = 0.8, // so long he is up
  DROP2 = 0.2, // with one mallet the second tread comes down so much later
  TOK = 0.5;
// The two nuts that come down on his hood: when after the blow, where on the hood (in its own space), where they stood, where they end on the skin.
export const NUTFALL = [
  { at: TOTAL.bstrike - BLOW + 0.42, on: [-0.75, 0.62, 2.35], by: [-0.95, 0.95], rest: [-0.8, 0.75] },
  { at: TOTAL.bstrike - BLOW + 0.82, on: [0.7, 0.62, 2.35], by: [1.1, 0.75], rest: [0.85, 0.6] },
];
export const TOKS = NUTFALL.map((n) => n.at - (TOTAL.bstrike - BLOW)); // the same, counted from the start of `recover`

// ---- standing about
export const TWIRL = 4.2, // after tuning, the trick with the stick
  SLIPS = 1.3, // then, in the trick, the stick is no longer in his hand
  GRIP = 2.98; // and here he has it again
export const TAPS = [0, 1].map((gone) => {
  const o = 1 - gone;
  return [
    [0.78, o, 0.5, 0, side[o] * 0.6],
    [1.0, o, 0.6, 0, side[o] * 0.6],
    [3.5, o, 0.5, 0, side[gone] * 0.7],
    [3.72, o, 0.6, 0, side[gone] * 0.7],
  ];
});
export const TUNING = [
  [1.4, 0, 0.5],
  [1.62, 0, 0.6],
  [3.12, 0, 0.5],
  [3.34, 0, 0.6],
];
export const SULK = bar(0.32, 0.6);
export const CYMBAL = 1.92,
  JOKE = [...roll(0.05, 1.15, 18, 0.45), [1.4, 0, 0.8], [1.62, 1, 0.8]];

// ---- arms that come off: [where they land, x and z, how fast they go up]
export const DROP = [
  [4.08, 0.4, 6.5],
  [4.0, -0.75, 7.6],
];
export const dropAt = (i) => (DROP[i][2] + sqrt(DROP[i][2] ** 2 + 2 * GRAV * (SHOULDER[1] - 0.36))) / GRAV;
// Without the right arm the song has holes: the beats he has, and the empty shoulder in between. At GONE the other one goes as well.
export const SAD = [
    [1.75, 1, 0.7],
    [2.55, 1, 0.45],
    [3.15, 1, 0.55],
    [3.75, 1, 0.3],
  ],
  MISSED = [2.35, 2.75],
  GONE = 4.62;

// ---- the end
// The little one's jumps: [start, long, where he comes from], and how hard it is pulled down again.
export const HELP = [
    [0, 0.95, 0],
    [0.95, 0.95, 1.25],
    [1.9, 0.85, 0],
    [2.75, 1.25, 0],
  ],
  HG = 10;
// The seams fly open and snap shut again: [when, how far]. At BURST he is a set of parts.
export const CRACKS = [
    [0.16, 0.33],
    [0.48, 0.67],
    [0.8, 1.17],
  ],
  RATTLE = [0.89, 0.94, 0.99, 1.04, 1.09],
  BURST = 1.36;
export const LASTROLL = [
  ...CRACKS.map(([x], i) => [x, 2, 0.6 + 0.2 * i]),
  [0.3, 0, 0.3],
  [0.38, 1, 0.3],
  [0.58, 0, 0.4],
  [0.64, 1, 0.4],
  [0.7, 0, 0.45],
  ...RATTLE.map((x, i) => [x, 1 - (i % 2), [0.5, 0.5, 0.55, 0.55, 0.6][i]]),
];

const all = (name, times) => times.map((x) => [x, name]);
export const CUES = {
  none: [],
  count: all('tick', TICKS),
  countOne: all('knock', KNOCKS),
  countBare: all('click', TICKS.slice(0, 2)),
  miss: [
    [MISS, 'clang'],
    [FALLEN, 'clack'],
  ],
  spun: [
    [MISS + 0.02, 'whoosh'],
    [MISS + 0.3, 'skid'],
    [LAND1, 'bonk'],
    ...FLOPS.map((x, i) => [LAND1 + x, i < 2 ? 'clack' : 'soft']),
  ],
  soloBare: [...BUMPS.map(([x]) => [x, 'click']), [LEAP[1], 'plop'], [5.95, 'soft']],
  cough: [[0.98, 'clack']],
  heave: [[0.92, 'drop']],
  load: all('jig', [0.78, 0.92, 1.03, 1.12, 1.19, 1.25, 1.31]),
  slam: [
    [BLOW, 'boom'],
    [BLOW + AIR, 'thud'],
  ],
  slamOne: [
    [BLOW, 'boom'],
    [BLOW + AIR, 'thud'],
    [BLOW + AIR + DROP2, 'thud2'],
  ],
  slamBare: [[BLOW, 'plop']],
  rain: TOKS.map((x, i) => [x, 'tok' + i]),
  rainBare: [[0.95, 'soft']],
  tune: [
    [0.55, 'creak'],
    [0.72, 'creak'],
    [1.68, 'clack'],
    [2.42, 'creak'],
    [2.55, 'creak'],
  ],
  twirl: [
    [SLIPS + 0.95, 'clatter'],
    [SLIPS + 1.22, 'clatter'],
    [GRIP, 'grip'],
  ],
  listen: all('click', [2.2, 2.62]),
  listenBare: [[4.3, 'soft']],
  laugh: [[CYMBAL, 'tss']],
  gasp: [[0.02, 'start']],
  ouch: [[0.02, 'dong']],
  stun: [[0.02, 'dong']],
  disarmed: [
    [0.02, 'pop0'],
    [0.1 + dropAt(0), 'drop0'],
    [0.4 + dropAt(0), 'slap0'],
    [GONE, 'pop1'],
    [GONE + dropAt(1), 'drop1'],
    [GONE + 0.3 + dropAt(1), 'slap1'],
    ...all('click', [...MISSED, GONE + 0.28, GONE + 0.7]),
  ],
  surrender: [
    ...all('clack', [0.16, 0.25, 0.32, 0.4]),
    [2.98, 'soft'],
    [4.45, 'sigh'],
    ...all('shiver', [0.56, 0.7, 0.84, 1.3, 1.44, 1.58, 3.06, 3.17, 3.28]),
  ],
  helps: HELP.map(([x]) => [x + 0.005, 'boing']),
  die: [
    [BURST, 'burst'],
    [BURST + 0.75, 'clatter'],
    [BURST + 1.15, 'clatter'],
    [BURST + 2.05, 'soft'],
  ],
};
