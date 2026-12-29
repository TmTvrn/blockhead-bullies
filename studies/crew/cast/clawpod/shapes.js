// Shapes of one finger: [yaw, bone, shank, tip]. 0 hangs, a quarter turn points out, half a turn points up, negative curls in.
import { mix } from '../../../../game/src/core/math.js';
import { DEG, OUT, ROOT, SX, SZ, solve } from './hand.js';
import { ALL } from './numbers.js';
const { atan2, cos, hypot, sin } = Math;

export const wrap = (a) => atan2(sin(a), cos(a));
// Written in degrees.
export const d4 = (l) => l.map((v) => v * DEG);
export const HANG = d4([0, 58, 6, -24]);
export const OPEN = d4([0, 128, 61, 12]);
export const UP = d4([0, 158, 176, 180]);
export const FLOP = d4([0, 96, 84, 88]);
export const LAP = d4([0, 108, 38, 8]);
export const LAP2 = d4([0, 128, 96, 62]);
// Wrist to a place on the standing drawing (body space), tip at an absolute angle: for touching his own body.
export const touch = (i, x, y, z, c, bend = 1) => [
  ...solve(i, x - SX[i] * ROOT[0], y - ROOT[1], z - SZ[i] * ROOT[2], bend),
  c * DEG,
];
// The closed hand: four hooks point to point under the belly. `k` squeezes: knuckles and wrists come up, the points stay together.
export const CORE = hypot(ROOT[0], ROOT[2]);
export const fist = (i, k = 0) =>
  touch(i, (SX[i] * ROOT[0] * 1.5) / CORE, ROOT[1] - 0.98 + 0.2 * k, (SZ[i] * ROOT[2] * 1.5) / CORE, -40 - 8 * k);
export const FIST = ALL.map((i) => fist(i));
// The whole finger turned so that it points a certain way round (0 = ahead).
export const aimed = (i, way, a, b, c) => [wrap(way * DEG - OUT[i]), a * DEG, b * DEG, c * DEG];
export const blend = (a, b, k) => a.map((v, n) => mix(v, b[n], k));
