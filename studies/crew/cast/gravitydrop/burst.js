// Knocked out: he falls apart, and every part flies to its own place. Hooks that a blow has knocked off fly the same way.
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { lowPoint } from '../../kit/hull.js';
import { TAU } from './numbers.js';
import { lies } from './pose.js';
import { Q, V, keys, thrown } from './tools.js';
const { PI, hypot, max, min } = Math;

// [joint, to x, z, how it lies there, speed up, spin, turns]
export const PIECES = [
  ['hips', -2.9, -2.6, lies(0, 0.9, 0), 20, [1, 0, 0.2], 2],
  ['armL', 4.0, 0.2, lies(PI / 2, 0.5, 0), 21, [1, 0, 0], 2],
  ['armR', -3.6, 0.2, lies(PI / 2, 2.6, 0), 19, [1, 0, 0], 2],
  ['wheelL', 3.0, 4.6, lies(PI / 2, 0, 0), 24, [1, 0, 0.3], 2],
  ['wheelR', -3.5, 3.2, lies(PI / 2, 0.4, 0), 22, [1, 0, -0.3], 2],
  ['trayL', 4.7, 2.5, lies(0, 0.5, 0), 15, [0, 0, 1], 1],
  ['trayR', -5.0, 2.0, lies(PI, 0.8, 0), 17, [0, 0, -1], 1],
  ['gemL', 1.3, 4.9, lies(PI / 2, 0.8, 0), 25, [1, 0, 0.5], 2],
  ['gemR', -1.7, 4.6, lies(PI / 2, -0.7, 0), 23, [1, 0, -0.5], 2],
  ['hookL', 5.3, -0.6, lies(PI / 2, 1, 0), 22, [0, 0, 1], 3],
  ['hookR', -2.4, 5.7, lies(PI / 2, 0.3, 0), 20, [0, 0, 1], 3],
  ['legL', 3.3, -2.4, lies(PI / 2, 1.2, 0), 18, [1, 0, 0], 2],
  ['legR', -1.2, 2.9, lies(PI / 2, 1.45, 0), 15, [1, 0, 0], 1],
  ['rodL', 3.0, 1.7, lies(PI / 2, 0.7, 0), 21, [1, 0, 0], 3],
  ['rodR', -4.9, -0.8, lies(PI / 2, 0.2, 0), 23, [1, 0, 0], 3],
  ['bootL', 1.7, 2.7, lies(0, 0.6, 0), 14, [1, 0, 0], 1],
  ['bootR', -0.6, -4.0, lies(0, 0.4, PI / 2), 19, [1, 0, 0], 2],
].map(([n, x, z, lie, up, spin, turns]) => ({ n, to: V(x, 0, z), lie, up, spin: V(...spin).normalize(), turns }));

// The red block has weight: over once in the air, down on its corner, a moment there, one bounce while it goes on turning, flat with a slam, rocks back once.
const FROM = [-1.1, -0.9], // the corner comes down here
  TO = [0.5, -1.2], // and here it lies
  LIE = lies(-0.03, 0.24, 0),
  UP = 17,
  LEAP = 0.3,
  HIT = 0.62,
  LEAVES = HIT + 0.1,
  SLAM = LEAVES + LEAP;
export const BLOCK = { from: FROM, to: TO, hit: HIT, slam: SLAM };
const TURN = [
    [0, 2 * PI],
    [HIT, 0.8, 'l'],
    [LEAVES, 0.68, 'l'],
    [SLAM, 0.1, 'l'],
    [SLAM + 0.035, 0, 'i'],
    [SLAM + 0.13, -0.125, 'o'],
    [SLAM + 0.24, 0, 'i'],
    [SLAM + 0.3, 0.03, 'o'],
    [SLAM + 0.36, 0, 'i'],
  ],
  TIPS = [
    [HIT, 0.8],
    [LEAVES, 0.68, 'l'],
  ],
  AXIS = V(0, 0, 1);

// Only for the length of one call.
const was = V(),
  wasTurned = Q(),
  turn = Q(),
  q = Q(),
  v = V(),
  corner = V();

const tilt = (a) => turn.setFromAxisAngle(AXIS, a).multiply(LIE);
function lowest(points) {
  let low = 1e9,
    at = null;
  for (const p of points) {
    const { y } = v.copy(p).applyQuaternion(turn);
    if (y < low) {
      low = y;
      at = p;
    }
  }
  return at;
}
// Free flight from where he stood to the corner.
function blockFlies(body, points, s) {
  const start = ease(s / 0.12),
    k = s / HIT,
    h0 = max(0, was.y + lowPoint(points, wasTurned)),
    g = (2 * (h0 + UP * HIT)) / HIT ** 2,
    path = (h) => h + UP * s - (g * s * s) / 2;
  tilt(keys(s, TURN));
  if (start < 1) {
    q.copy(turn);
    turn.copy(wasTurned).slerp(q, start);
  }
  const low = lowPoint(points, turn);
  let y = max(0, path(h0)) - low;
  if (start < 1) y = max(-low, mix(path(was.y), y, start));
  body.position.set(mix(was.x, FROM[0], k), y, mix(was.z, FROM[1], k));
}
// On the corner the point that touches stays where it is, he turns over it. Then the leap.
function blockLands(body, points, s) {
  tilt(0.8);
  corner.copy(lowest(points));
  v.copy(corner).applyQuaternion(turn);
  const cx = FROM[0] + v.x,
    cz = FROM[1] + v.z,
    k = clamp01((s - LEAVES) / LEAP);
  tilt(keys(min(s, LEAVES), TIPS));
  v.copy(corner).applyQuaternion(turn);
  const x = cx - v.x,
    z = cz - v.z;
  tilt(keys(s, TURN));
  body.position.set(mix(x, TO[0], k), 0.85 * hop(k) - lowPoint(points, turn), mix(z, TO[1], k));
}
function putBlock({ J: { body }, corners }, s) {
  was.copy(body.position);
  wasTurned.copy(body.quaternion);
  if (s < HIT) blockFlies(body, corners.body, s);
  else blockLands(body, corners.body, s);
  body.quaternion.copy(turn);
}
function fly({ J, corners }, { n, t, to, lie, up, spin, turns }) {
  const joint = J[n],
    points = corners[n];
  was.copy(joint.position);
  wasTurned.copy(joint.quaternion);
  const [h, k] = thrown(t, max(0, was.y + lowPoint(points, wasTurned)), up);
  turn
    .copy(wasTurned)
    .slerp(lie, ease(k))
    .premultiply(q.setFromAxisAngle(spin, turns * TAU * (1 - min(1, k / 0.96)) * ease(t / 0.05)));
  const low = lowPoint(points, turn),
    stay = 1 - ease(t / 0.1);
  v.set(mix(was.x, to.x, k), h - low, mix(was.z, to.z, k));
  if (stay > 0) {
    v.lerp(was, stay);
    v.y = max(v.y, -low);
  }
  joint.position.copy(v);
  joint.quaternion.copy(turn);
}
// The floor kicks what lies about.
function kicked({ J }, { n }, s) {
  const { position } = J[n],
    far = hypot(position.x - 0.5, position.z + 1.2),
    h = 0.75 * max(0, 1 - far / 8.5),
    k = (s - far * 0.008) / (0.16 + 0.16 * h);
  if (k > 0 && k < 1) position.y += h * hop(k);
}
export function fallsApart(him) {
  const { fl, S } = him.P;
  if (S.block > 0) putBlock(him, S.block);
  for (const piece of fl) fly(him, piece);
  if (S.block > SLAM) for (const piece of fl) kicked(him, piece, S.block - SLAM);
}
