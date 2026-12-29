// The boards, each as far down as the hoop has pressed it, and the little ones on them.
import * as T from 'three';
import { beat } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, mix } from '../../../../game/src/core/math.js';
import { tween } from '../../kit/fall.js';
import { KEYS, R } from './model.js';
import { TAU } from './numbers.js';
import { out } from './pose.js';
import { HOMEWARD, KX, SEATZ, THERE, X0, X1, alongX, rim } from './ride.js';
import { HOMEW, PLOP, SET, SLAM } from './times.js';
const { PI, abs, cos, exp, max, min, sin, sqrt } = Math;

const e = new T.Euler(),
  q = new T.Quaternion(),
  ONE = new T.Vector3(1, 1, 1),
  v = new T.Vector3(),
  m4 = new T.Matrix4(),
  one = new T.Vector3(); // only for the length of one call

// k = which board, and which little one: the board it begins on.
const BIG = 1.3, // the size of a little one
  FALLS = 30, // how hard it falls
  HIGH = [0.95, 1.3, 1.65], // how high each hops when he comes, and when he comes back
  LOW = 0.42,
  SHIFT = [6.16, 6.07, 5.98]; // when each moves one board on
const hopTime = (h) => 2 * sqrt((2 * h) / FALLS);
function tiltOf(P, k, u) {
  const x = abs(alongX(u) - KX[k]),
    gap = P.lift - 0.03 + rim(max(0, x - KEYS.w)),
    top0 = KEYS.h + KEYS.th;
  let want = 1; // 1 = the little one's end is down, -1 = up
  if (k < 3)
    for (const [a, h] of [
      [THERE[k], HIGH[k]],
      [HOMEWARD[k], LOW],
    ]) {
      const l = a + hopTime(h);
      if (u >= a && u < l + 0.4) want = u < l ? -1 : 1 - 2 * exp(-(u - l) * 16) * cos((u - l) * 14);
    }
  else want = u < SLAM ? 1 : u < 6.26 ? -1 : 1 - 2 * exp(-(u - 6.26) * 16) * cos((u - 6.26) * 14);
  return max(-KEYS.tilt, min(want * KEYS.tilt, Math.asin(max(-1, min(1, (gap - top0) / KEYS.z)))));
}

// How high the little one's end of a board is.
const endOf = (tilt) => KEYS.h + KEYS.th - (SEATZ - KEYS.z) * sin(tilt);
export function props(him) {
  const { P, me } = him;
  const on = P.help >= 0,
    u = P.help;
  me.keys.visible = me.kid.visible = on;
  me.keys.count = me.kid.count = on ? 4 : 0;
  if (!on) return;
  const tilt = KX.map((_, k) => tiltOf(P, k, u));
  KX.forEach((x, k) =>
    me.keys.setMatrixAt(k, m4.compose(v.set(x, KEYS.h, KEYS.z), q.setFromEuler(e.set(tilt[k], 0, 0)), ONE)),
  );
  for (let k = 0; k < 3; k++) hopper(him, k, u, tilt);
  flier(him, u, tilt);
  me.keys.instanceMatrix.needsUpdate = me.kid.instanceMatrix.needsUpdate = true;
}

// sq = how tall a little one is just now: it keeps its size, thin when it flies, flat when it lands.
const place = ({ me }, i, x, y, z, sq, ry = 0, rz = 0) =>
  me.kid.setMatrixAt(
    i,
    m4.compose(
      v.set(x, y, z),
      q.setFromEuler(e.set(0, ry, rz, 'YXZ')),
      one.set(1 / sqrt(sq), sq, 1 / sqrt(sq)).multiplyScalar(BIG),
    ),
  );
const squash = (u, a, k = 0.3) => (u > a ? k * exp(-(u - a) * 9) * cos((u - a) * 24) : 0);
const TOP = endOf(-KEYS.tilt);
// Those on the first three boards: up when he comes, up again when he comes back, and at the end each moves one board on.
function hopper(him, k, u, tilt) {
  const a = THERE[k],
    b = HOMEWARD[k],
    near = beat(u, a - 0.75, a - 0.3, a - 0.1, a),
    S0 = SHIFT[k],
    c = clamp01((u - S0) / 0.28);
  let y = endOf(tilt[k]),
    x = KX[k],
    sq = 1 + 0.05 * sin(u * 9 + k * 2) - 0.2 * near,
    ry = 0.35 * sin(k * 2.1 + u);
  for (const [t0, h] of [
    [a, HIGH[k]],
    [b, LOW],
  ]) {
    const s = u - t0,
      T0 = hopTime(h);
    if (s >= 0 && s < T0) {
      y = TOP + (FALLS / 2) * s * (T0 - s);
      sq = 1.18 - 0.2 * (s / T0);
      ry += h > 1 ? TAU * ease(s / T0) : 0;
    }
    sq -= squash(u, t0 + T0);
  }
  if (c > 0) {
    x = mix(KX[k], KX[k + 1], c);
    y = mix(endOf(tilt[k]), endOf(tilt[k + 1]), c) + 3.2 * c * (1 - c);
    sq = c < 1 ? 1.12 : 1 - squash(u, S0 + 0.28);
    ry = 0.35 * sin((c < 1 ? k : k + 1) * 2.1 + u) + 0.9 * sin(PI * c);
  }
  place(him, k, x, y, SEATZ, sq, ry);
}

// The one that flies: up past his right side, down on top of his hoop, home on it, off at the bottom, and on to the first board.
function flier(him, u, tilt) {
  const { P } = him;
  const s = u - SLAM,
    T0 = PLOP - SLAM,
    ringY = R + P.lift;
  if (s < 0) {
    const near = beat(u, SLAM - 0.7, SLAM - 0.35, SLAM - 0.05, SLAM);
    place(him, 3, KX[3], endOf(tilt[3]), SEATZ, 1 + 0.05 * sin(u * 9 + 6) - 0.2 * near, 0.35 * sin(6.3 + u));
  } else if (s < T0) {
    const y1 = ringY + R,
      g = 34,
      v0 = (y1 - TOP) / T0 + (g / 2) * T0,
      k = s / T0;
    place(
      him,
      3,
      KX[3] + 1.9 * sin(PI * k) + (P.x - KX[3]) * k,
      TOP + v0 * s - (g / 2) * s * s,
      mix(SEATZ, 0.05, ease(k)),
      1.2 - 0.15 * k,
      0,
      -2 * TAU * ease(k),
    );
  } else rider(him, u, tilt, ringY);
}

const OFF = SET + 0.06;
const DOWN = [X0 - 0.7, 2.75];
// On the hoop, then off it.
function rider(him, u, tilt, ringY) {
  const { P } = him;
  const A = PI / 2 + (X1 + 0.3 - P.x) / R - (u < HOMEW ? (X1 + 0.3 - P.x) / R : 0),
    down = tween(A, PI / 2 + 0.15, PI / 2 + 0.9),
    rr = mix(R, 2.35, down),
    px = P.x + cos(A) * rr,
    py = ringY + sin(A) * rr - 0.45 * down,
    pz = mix(0.05, 0.98, down);
  if (u < OFF) {
    place(
      him,
      3,
      px,
      py,
      pz,
      1 - squash(u, PLOP, 0.4) + 0.05 * sin(u * 8),
      0.2 * sin(u * 3),
      0.1 * sin(u * 5) + 0.12 * tween(u, HOMEW, HOMEW + 0.3) * out(u, SET - 0.4, SET),
    );
    return;
  }
  const c = clamp01((u - OFF) / 0.26),
    d = clamp01((u - 6.22) / 0.27);
  let x = mix(px, DOWN[0], c),
    y = mix(py, 0, c) + 1.6 * c * (1 - c),
    z = mix(pz, DOWN[1], c),
    sq = c < 1 ? 1.1 : 1 - squash(u, OFF + 0.26);
  if (d > 0) {
    x = mix(DOWN[0], KX[0], d);
    y = mix(0, endOf(tilt[0]), d) + 3.4 * d * (1 - d);
    z = mix(DOWN[1], SEATZ, d);
    sq = d < 1 ? 1.12 : 1 - squash(u, 6.49);
  }
  place(him, 3, x, y, z, sq, mix(0, 0.35 * sin(u), d) + 0.7 * sin(PI * d));
}
