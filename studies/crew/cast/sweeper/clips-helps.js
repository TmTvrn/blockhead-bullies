// The garden: he presses planting holes, and a little one sows.
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { ease, mix } from '../../../../game/src/core/math.js';
import { without } from './clips-bare.js';
import { Q, V, part, track, moves } from './clockwork.js';
import { BED, ELBOW, ROWS, STUD } from './model.js';
import { face } from './pose.js';
import { SEED1, SEED2 } from './times.js';
const { PI, abs, floor, hypot, min, sin } = Math;

// ---- Later. One log is back on, and there is a garden. The bed stands still and he works along it: log up, hold, down with his whole weight, up, and there is a row. One small shuffle back, the next row.
// Hiccup! The log hops, and one hole is out of line. He stops dead. Log high, aim, one short push, and it is where it belongs. Proud. The little one puts a seed in each and jumps it shut, so the bed is smooth again for the next day.
export const R1 = 1.1;
export const R2 = -0.6;
export const HOLE = ROWS.map((x) => ELBOW + x);
const CROOK = [HOLE[1] - 0.28, R2 + 1.22];
// where the little one is: it throws from beside the row and lands on the hole .28 s later. [when, x, z]
const PATHP = [
  [0, HOLE[1], 2.05],
  [1.2, HOLE[1], 2.05],
  [1.45, HOLE[2], R1 + 0.72],
  ...SEED1.flatMap((a, i) => [
    [a, HOLE[2 - i], R1 + 0.72],
    [a + 0.2, HOLE[2 - i], R1],
    ...(i < 2 ? [[a + 0.42, HOLE[1 - i], R1 + 0.72]] : []),
  ]),
  [2.95, HOLE[0] - 0.05, R1 + 0.7],
  [4.6, HOLE[0] - 0.05, R1 + 0.7],
  [4.85, HOLE[0], R2 + 0.72],
  ...SEED2.flatMap((a, i) => [
    [a, HOLE[i], R2 + 0.72],
    [a + 0.2, HOLE[i], R2],
    ...(i < 2 ? [[a + 0.42, HOLE[i + 1], R2 + 0.72]] : []),
  ]),
  [6.25, HOLE[2] - 0.2, 0.4],
  [6.5, HOLE[1] + 0.2, 1.2],
  [6.75, HOLE[1], 2.05],
  [9, HOLE[1], 2.05],
];
function little(s) {
  let i = 0;
  while (s >= PATHP[i + 1][0]) i++;
  const [a, x, z] = PATHP[i],
    [b, x2, z2] = PATHP[i + 1],
    u = (s - a) / (b - a),
    far = hypot(x2 - x, z2 - z),
    e = ease(u);
  return {
    x: mix(x, x2, e),
    z: mix(z, z2, e),
    y: far > 0.05 ? min(0.34, 0.6 * far) * 4 * u * (1 - u) : 0,
    go: far > 0.05,
  };
}

// Holes: there as soon as the log is off them; shut when the little one lands.
function bedAt(s) {
  const open = [],
    tall = [0, 1, 2].map((i) => [HOLE[i] - BED.x, 2.75, 0.85 + 0.15 * (i % 2) + 0.05 * sin(s * 4 + i)]),
    fall = [],
    shut = (a) => 1 - ease((s - a - 0.17) / 0.08);
  for (let i = 0; i < 3; i++) {
    if (s > 0.6) open.push([HOLE[i] - BED.x, R1, shut(SEED1[2 - i])]);
    if (s > 2.38 && i !== 1) open.push([HOLE[i] - BED.x, R2, shut(SEED2[i])]);
  }
  if (s > 2.6 && s < 4.1) open.push([CROOK[0] - BED.x, CROOK[1], 1 - part(s, 3.99, 4.06)]);
  if (s > 4.0) open.push([HOLE[1] - BED.x, R2, shut(SEED2[1])]);
  for (const [when, z, back] of [
    [SEED1, R1, 0],
    [SEED2, R2, 1],
  ])
    when.forEach((a, i) => {
      const u = part(s, a - 0.16, a + 0.08);
      if (u > 0 && u < 1)
        fall.push([HOLE[back ? i : 2 - i] - BED.x, BED.soil + 0.4 * (1 - u) + 1.4 * u * (1 - u), mix(z + 0.45, z, u)]);
    });
  return { open, tall, fall };
}
function palAt(s) {
  const o = little(s),
    jump = 0.3 * beat(s, 2.6, 2.7, 2.7, 2.82) + 0.42 * beat(s, 4.02, 4.12, 4.12, 4.26),
    nodP = beat(s, 5.02, 5.1, 5.12, 5.24),
    toHim = beat(s, 3.42, 3.56, 4.4, 4.55),
    toHole = beat(s, 2.98, 3.06, 3.36, 3.46);
  return {
    at: V(o.x, BED.soil + o.y + jump + 0.12 * abs(sin(s * 9)) * beat(s, 0, 0.1, 0.9, 1.1) * 0.5, o.z),
    q: Q(
      0.14 * nodP + 0.22 * toHole,
      -0.35 - 1.6 * toHim + 2.95 * toHole + (o.go ? 0.2 * sin(s * 14) : 0),
      0.05 * sin(s * 7),
      'YXZ',
    ),
  };
}

const HELPS_MOVES = moves([
  [0.36, { up: 1 }],
  [0.5, { up: 1 }],
  [0.62, { up: 0, push: 0.9 }, 'in'],
  [0.7, { push: 1.1 }, 'out'],
  [0.92, { up: 0, push: 1 }],
  [1.18, { up: 0.62, push: 0 }, 'back'],
  [2.0, { up: 0.62 }],
  [2.2, { up: 0.95 }],
  [2.28, { up: 0.95 }],
  [2.38, { up: 0, push: 0.9 }, 'in'],
  [2.5, { up: 0, push: 1 }],
  [2.57, { up: 0.3, push: 0.2 }, 'out'],
  [2.65, { up: 0, push: 0.8 }, 'in'],
  [2.78, { up: 0, push: 0.8 }],
  [3.0, { up: 0.6, push: 0 }],
  [3.4, { up: 0.6 }],
  [3.62, { up: 1.2 }],
  [3.92, { up: 1.2 }],
  [4.0, { up: 0, push: 1.1 }, 'in'],
  [4.24, { up: 0, push: 1.25 }],
  [4.44, { up: 0.9, push: 0 }, 'out'],
  [6.35, { up: 1.0 }],
  [7.1, { up: 0.6 }],
  [7.4, { up: 0.45 }],
]);
const HELPS_FACE = [
  [0, 'chuckle', 0.7, -0.6, 0.6],
  [0.36, 'grit', 0.8, -0.8, 0.7],
  [0.95, 'chuckle', 0.8, -0.9, 0.6],
  [2.1, 'smug', 0.7, -0.6],
  [2.48, 'shock', 0, 0.2, 0.7],
  [2.68, 'chuckle', 0.6, -0.5, 0.5],
  [3.04, 'shock', 0.8, -1],
  [3.42, 'sniff', 0.9, -0.9],
  [3.62, 'wink', 0.9, -0.8],
  [3.92, 'grit', 0.9, -0.9],
  [4.26, 'idle', 0.9, -1],
  [4.88, 'smug', 0.5, -0.2],
  [5.55, 'chuckle', 0.8, -0.9, 0.6],
];

export function helps(him, s) {
  const { F, P } = him;
  without(him);
  F.nut = F.L = F.pinL = null;
  F.R = F.pinR = { gone: true };
  P.offL = 0;
  // up: how far the log is lifted (1 = he leans right back), push: his weight on it
  const H = { up: 0.45, push: 0, z: R1, turn: 0.42 };
  track(H, s, HELPS_MOVES);
  const slide = (a, b) => ease(part(s, a, b)),
    way = (k) => {
      let z = R1;
      for (const [i, a] of [
        [0, 1.22],
        [1, 1.62],
        [2, 6.3],
        [3, 6.7],
      ])
        z += (i < 2 ? -1 : 1) * 0.85 * (k === 2 ? slide(a, a + 0.4) : slide(a + 0.2 * k, a + 0.2 * k + 0.2));
      return z;
    },
    step = (k) => {
      let h = 0;
      for (const a of [1.22, 1.62, 6.3, 6.7]) h += sin(PI * part(s, a + 0.2 * k, a + 0.2 * k + 0.2));
      return h;
    };
  P.z = way(2);
  P.fx = P.fz = 0;
  P.z0 = way(0);
  P.z1 = way(1);
  P.y0 = 0.2 * step(0);
  P.y1 = 0.2 * step(1);
  const hop = beat(s, 2.44, 2.5, 2.52, 2.68),
    stare = beat(s, 3.04, 3.14, 3.38, 3.5),
    aimed = beat(s, 3.5, 3.66, 3.9, 3.98),
    nods = beat(s, 4.94, 5.04, 5.06, 5.18) + 0.7 * beat(s, 5.22, 5.32, 5.34, 5.48),
    proud = beat(s, 4.7, 4.92, 6.1, 6.35),
    walk = step(0) - step(1);
  P.AR = 0;
  P.AL = 0;
  P.lv = 0;
  P.Y = 0;
  P.s = STUD + BED.soil - 0.14 + 0.36 * H.up;
  P.tz = 0.26 * H.up;
  P.RL =
    (PI / 5) * (1 - part(s, 0.62, 0.9)) * (s < 1.5 ? 1 : 0) -
    0.9 * ease(part(s, 2.5, 2.6)) * (s < 3.2 ? 1 : 0) +
    (s >= 3.2 && s < 4.0 ? -0.9 * (1 - part(s, 3.2, 3.5)) : 0);
  P.rz = 0.15 * H.up - 0.25 * H.push + 0.07 * walk;
  P.x = -0.12 * H.up + 0.3 * H.push;
  P.y = -0.13 * H.push + 0.06 * abs(walk) + 0.05 * proud + 0.13 * hop + 0.02 * sin(s * 5) * H.up;
  P.rx = 0.02 + 0.05 * stare + 0.1 * nods - 0.05 * proud;
  P.ry = 0.42 + 0.2 * stare + 0.14 * aimed - 0.1 * proud + 0.03 * sin(s * 3.1) * proud;
  P.shake = 0.8 * H.push + 0.5 * aimed;
  P.lid = 0.05 * min(1, H.push) + 0.3 * hop;
  P.lt = 0.1 * hop;
  P.key = -(PI / 4) * (floor(s / 0.4625) + ease(((s / 0.4625) % 1) / 0.24));
  F.bed = bedAt(s);
  F.pal = palAt(s);
  face(F, HELPS_FACE, s);
  F.brow = s > 3.04 && s < 3.42 ? 1 : s > 3.42 && s < 4.2 ? -0.5 : 0.4;
}
