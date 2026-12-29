// When what happens, in seconds. Clips and effects both read it here: how long each clip takes (D), his loot, the moments several files need, and CUES = [when, which effect of cues.js, a number for it].
import { RAD } from './model.js';
const { PI, cos, max } = Math;

export const D = {
  notice: 0.65,
  pull: 1.6,
  count: 0.9,
  shoot: 1.92,
  after: 3.5,
  wrong: 6.0,
  disarmed: 6.6,
  surrender: 4,
  helps: 6.6,
  die: 3.3,
  fidget: 9,
  laugh: 2.2,
  gasp: 0.8,
  panic: 2.45,
  ouch: 0.5,
  stun: 2.4,
};

// ---- his loot: where each piece lies [x, z, turn], when it lets go of the floor, where it lands on him [joint, place, way out, spin].
const ELBOW = [RAD * cos(PI / 6), 2.3 + RAD * 0.5];
export const LOOT = [
    { at: [4.6, 2.6, 0.4], go: 0.62, on: ['lowerL', [RAD + 0.42 - ELBOW[0], 1.95 - ELBOW[1], 0.66], [0, 0, 1], 0.4] },
    {
      at: [-5.0, 1.4, 1.2],
      go: 0.74,
      on: ['lowerR', [-(RAD + 0.4 - ELBOW[0]), 2.15 - ELBOW[1], 0.66], [0, 0, 1], 0.2],
    },
    { at: [2.0, 4.6, 0.7], go: 0.4, on: ['footL', [0.1, 0.3, 0.84], [0, 0, 1], 0.25] },
    { at: [-2.6, 4.2, 0], go: 0.48, on: ['footR', [-0.35, 0.5, 0.82], [0, 0, 1], 0] },
    { at: [3.0, 4.4, 0.9], go: 1.08, on: ['block', [0.35, 1.3, 0.35], [0, 1, 0], 0.5] },
    { at: [-4.2, -2.6, 0.5], go: 0.98, on: ['upperR', [-1.42, -0.14, 0.0], [-0.72, 0.69, 0], 0] },
    { at: [5.9, 0.2, 0.2], go: 0.92, on: ['upperL', [1.2, -0.24, 0.62], [0, 0, 1], 0.9] },
    { at: [-3.4, 4.6, 1.9], go: 0.84, on: ['footR', [-0.8, 0.46, 0.05], [-1, 0, 0], 0] },
  ],
  FLY = 0.32,
  HITS = LOOT.map((l) => l.go + FLY),
  LAST = max(...HITS);

// ---- the pull: two heaves, the second one long and with all of him. When each begins, is at its deepest, lets go and is over; how deep, and to which side he throws himself (1 = his left).
export const HEAVES = [
  { from: 0.16, down: 0.3, go: 0.36, over: 0.48, deep: 0.55, side: -1 },
  { from: 0.54, down: 0.7, go: 1.28, over: 1.5, deep: 1, side: 0.8 },
];

// ---- the shot. From the first heave to here no more than 3.6 s: longer is no warning, it is waiting.
export const FLIP = 0.6, // the arch is over
  SHOT = 1.0, // it all leaves
  RECOIL = 0.07,
  JUMP_BACK = 0.34; // so long the shot throws him off the floor

// One nut went straight up. It has not forgotten him: the smallest piece of all knocks the great magnet over.
export const BONK = 0.85,
  HOP = 0.5,
  CLONK = BONK - HOP,
  SLIP = BONK + 0.06,
  DOWN = 0.34,
  RISE = 2.82;

// Knock-kneed with fear: his own two poles have stuck together, sole to sole, right before his eyes. Three tugs, each stronger, then they burst apart.
export const TUG = [
    [0.46, 0.76, 0.35],
    [0.92, 1.26, 0.65],
    [1.44, 1.88, 1],
  ],
  OFF = 1.88;

// ---- wrong pole: the lever tips over, he slams down, the first shoe comes off, he waves with it and it slaps back, the lever is put right, he sits up.
export const TIP = 0.62,
  SLAM = 1.0,
  FALL = 0.17,
  FREE = 2.55,
  CLICK = 3.76;

// ---- helps: the little one steps on a bolt; each piece jumps to him from where it lay [which, when, x, z]; they all go into the crate, one after the other; the crate comes along; it is pulled off, and spills what was in it.
export const OUCH = 0.6,
  FINDS = [
    [0, 1.62, 1.75, 3.35],
    [2, 2.04, 2.5, 2.1],
    [4, 2.44, 3.1, 2.95],
  ],
  JUMP = 0.22,
  CRATE = [5.05, 1.25], // where it stands
  DROP = 3.12,
  dropOf = (j) => DROP + j * 0.06,
  PAT = 3.6, // the shoe pats the lot down
  LIFT = 3.82, // and the crate comes along
  GRAB = 5.0,
  LET = 5.52, // it lets go of him
  CRASH = LET + 0.24;

// The pull goes wild: his arch claps shut round his own face, hums, glows... and everything lets go of everything.
export const POP = 1.24,
  STEP = [0.34, 0.52, 0.7, 0.86];

// He laughs like a bell: BEAT swings a second.
export const BEAT = 1.9,
  BONGS = Array.from({ length: 9 }, (_, i) => (i + 0.5) / (2 * BEAT)).filter((x) => x < D.laugh - 0.3);

export const CUES = {
  none: [],
  pull: HITS.map((x, i) => [x, 'clack', i]),
  shoot: [
    [FLIP, 'over'],
    [SHOT, 'shot'],
    [SHOT + RECOIL + JUMP_BACK, 'thud'],
  ],
  after: [
    [CLONK, 'clonk'],
    [BONK, 'bonk'],
    [SLIP + DOWN, 'flop'],
    [SLIP + DOWN + 0.99, 'flop'],
  ],
  wrong: [
    [TIP, 'tick'],
    [SLAM + FALL, 'slam'],
    [FREE, 'plop'],
    [3.13, 'slap'],
    [CLICK, 'tick'],
    [4.7, 'thud'],
  ],
  lost: [[1.15, 'click']],
  polish: [
    [0.86, 'huff'],
    [1.26, 'huff'],
    [2.2, 'gleam'],
  ],
  laugh: BONGS.map((x, i) => [x, 'bong', i]),
  panic: [
    [0.24, 'clap'],
    [TUG[0][1] + 0.02, 'clap'],
    [TUG[1][1] + 0.02, 'clap'],
    [OFF, 'apart'],
    [OFF + 0.26, 'thud'],
  ],
  stun: [[2.1, 'tick']],
  disarmed: [
    [0, 'pin'],
    [0.62, 'armdown'],
    [2.21, 'stomp'],
    [2.66, 'stomp'],
    [4.32, 'cough'],
    [4.86, 'thud'],
  ],
  helps: [
    ...FINDS.flatMap(([i, x], j) => [
      [x + JUMP, 'clink', i],
      [dropOf(j) + JUMP, 'in', i],
    ]),
    [PAT, 'clink'],
    [LIFT + 0.36, 'swings'],
    [LET, 'click'],
    [CRASH, 'crash'],
  ],
  die: [[0.16, 'clap'], ...STEP.map((x, i) => [x, 'crack', i]), [POP, 'pop']],
};
