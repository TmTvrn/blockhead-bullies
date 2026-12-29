// Helps: a stool with a little one on it. The giant fist goes up, everybody holds his breath, and one finger goes tick.
import { track } from './pose.js';
import { OUT, PEGS, SEAT, STOOL } from './stool.js';
import { D, HOPOFF, HOPON, LIFT, LOWER, TICKS } from './times.js';
// The finger tip is this far from the middle of the fist, and so far below its bottom.
const FINGER = { x: 1.06, z: 0.86, long: 0.7 },
  HEAD = 0.17; // of a peg
const over = (i) => ({ wx: STOOL.x + PEGS[i] - FINGER.x, wz: STOOL.z - FINGER.z }),
  high = (y) => ({ wy: SEAT + HEAD + FINGER.long + y });
// Turned to the stool, the face free. The little hand is at his chin.
const WORK = {
  by: 1.6,
  bx: 0.1,
  bz: -0.3,
  brx: 0.1,
  crx: 0.24,
  cry: -0.2,
  aw: 1,
  fl: 1,
  fy: 0,
  fd: 0,
  ft: 0,
  ...over(0),
  ...high(1.2),
  nx: -0.6,
  ny: 0,
  nz: 0.8,
  sx: 1.35,
  sy: 1.75,
  sz: 2.2,
  mx: -0.5,
  my: 0.1,
  mz: -0.8,
  gc: 1,
  gp: 0.2,
  hx: 0.08,
  hy: -0.12,
  look: -0.9,
  up: -0.3,
  brow: 0.2,
  x0: 1.05,
  z0: -0.1,
  x1: -0.95,
  z1: -0.3,
  th: 0,
  c0: 1,
};
// Up, a breath, down like a feather, and proud of it. The first time it goes so high that one fears for the stool.
const tick = (t, i) => {
  const back = [0.62, 0.4, 0.34][i],
    up = [2.7, 0.8, 0.65][i];
  return [
    [
      t - back,
      { ...over(i), ...high(up), shake: 0.1, mood: i ? 'grit' : 'manic', brow: 0.3, up: i ? 0 : 0.5, c0: i ? 0 : 1 },
      'out',
    ],
    [t - back + 0.12, { shake: 0.3 }],
    [t - 0.14, { ...high(OUT + 0.18), sy: 1.95, c0: 0, shake: 0, mood: 'grit', up: -0.6, crx: 0.3 }],
    [t, { ...high(OUT) }, 'in'],
    [t + 0.05, { ...high(0), sy: 1.45 }, 'out'],
    [t + 0.2, { ...high(i > 1 ? 1 : 0.4), sy: 1.85, mood: i > 1 ? 'haha' : 'chuckle', brow: 0.5, crx: 0.22 }],
  ];
};
// The little hand is glad too.
const CHEER = { sx: 2.6, sy: 3.7, sz: 0.9, gc: 0.2, gp: 0, mx: 0, my: 0, mz: -1 };
const THUMB = {
  fl: 0,
  wx: STOOL.x + 1.55,
  wy: 1.75,
  wz: STOOL.z - 1.0,
  ft: 2.1,
  th: 1,
  c0: 1,
  shake: 0,
};
export const helps = track(
  [0, { ...WORK, mood: 'manic' }],
  ...TICKS.flatMap(tick),
  // Well done, all of us. The thumb is a tower.
  [HOPON[0] - 0.08, { ...THUMB, mood: 'haha', hy: -0.1, up: -0.3, brow: 0.4 }],
  [HOPON[1], {}],
  [HOPON[1] + 0.07, { wy: THUMB.wy - 0.15 }],
  [LIFT[1], { wy: 2.35, wz: STOOL.z - 0.3, by: 1.8, crx: 0.1, hx: -0.04, up: 0.6, mood: 'haha', ...CHEER }, 'back'],
  [LOWER[0], {}],
  [LOWER[1], { ...THUMB, by: 1.6, crx: 0.24, hx: 0.08, up: -0.3, mood: 'chuckle' }],
  [HOPOFF[1], { mood: 'haha' }],
  // Oh no. Oh well: again!
  [HOPOFF[1] + 0.1, { mood: 'shock', brow: 1, by: 1.75, crx: 0.08, th: 0.6, c0: 0.7, c1: 0.7, c2: 0.7 }, 'out'],
  [HOPOFF[1] + 0.38, {}],
  [HOPOFF[1] + 0.56, { wy: 2.9, wx: STOOL.x + 0.6, ft: 0.8, sx: 2.2, sy: 2.6, sz: 1.9, mood: 'chuckle', brow: 0.3 }],
  [D.helps, { ...WORK, c1: 1, c2: 1, mood: 'manic' }],
);
