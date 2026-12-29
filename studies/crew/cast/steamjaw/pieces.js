// Parts of him that are off: the corners each one lies on, and how it flies, falls and comes to rest.
import * as T from 'three';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { cornersOf, lowPoint } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
import { H } from './model.js';
import { JAW, TEETH } from './numbers.js';
const { PI, abs, cos, exp, max, min, sin } = Math;
const SKY = new T.Vector3(0, 1, 0),
  AHEAD = new T.Vector3(1, 0, 0),
  // the skid he lands on, to the last corner
  SKID = [
    [1.1, -0.12],
    [1.1, 1.3],
    [0.85, 1.55],
  ],
  // the winding key sweeps these circles: [radius, z]
  KEY = [
    [0.87, -2.62],
    [0.78, -2.76],
    [0.54, -2.91],
  ];
// Only for the length of one call. `v` and `q`: where the piece in hand goes and how it is turned, for settle().
const q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  qa = new T.Quaternion(),
  v = new T.Vector3(),
  pa = new T.Vector3(),
  size = new T.Vector3(),
  M = new T.Matrix4(),
  N = new T.Matrix4();

// The outermost points of each piece in 386 directions, for floors and falls.
export function cornersOfAll(me) {
  const J = me.joints,
    skip = new Set(['cracks', 'steam ring', 'throat light', 'face']),
    corners = (root, more = []) => cornersOf(J, [root, ...more], skip);
  me.root.updateMatrixWorld(true);
  const all = { lower: corners('lower'), upper: corners('upper') };
  for (const n of ['roof', 'denture', 'capL', 'capR', 'snack', 'crumb']) all[n] = corners(n);
  for (const s of 'LR') {
    all['cyl' + s] = corners('cyl' + s, ['rod' + s]);
    for (const n of ['foot', 'thigh', 'shin']) all[n + s] = corners(n + s);
  }
  for (const [x, z] of SKID) for (const s of [-1, 1]) all.lower.push(new T.Vector3(s * x, 0.39 - H[1], z - H[2]));
  for (let i = 0; i < 16; i++)
    for (const [r, z] of KEY) {
      const a = (i * PI) / 8;
      all.upper.push(new T.Vector3(r * cos(a), 1.2 + r * sin(a), z));
    }
  return all;
}
// How far below its joint a piece reaches when it is turned so.
export const lowOf = ({ corners }, n, turned) => lowPoint(corners[n], turned);

// Everything that is off him flies from where its joint would be now.
export function flyAll(him) {
  const { J, P } = him;
  // First where they all are: one may hang on another.
  for (const f of P.fl) {
    f.pa = new T.Vector3();
    f.qa = new T.Quaternion();
    matrixIn(J.all, J[f.n], M).decompose(f.pa, f.qa, size);
  }
  for (const f of P.fl) {
    if (f.jaw) jawDown(him, f);
    else fly(him, f);
  }
  if (P.dent > 0) denture(him, P.dent);
}
function fly(him, { n, t, to, lie, up, e: springy = 0.36, quick = 0, pa: from, qa: turned }) {
  const { J, P } = him,
    thrownAt = thrown(t, max(0, from.y + lowOf(him, n, turned)), up, 62, springy),
    k = quick ? 1 - (1 - min(1, t / quick)) ** 3 : thrownAt[1]; // quick: a blow, fastest at the start
  q.copy(turned).slerp(lie, ease(k));
  v.set(mix(from.x, to.x, k), 0, mix(from.z, to.z, k));
  if (n === 'denture') {
    v.z += 2.6 * min(1, k * 9, t / 0.12) * (1 - k); // out past the tusks, not through the face
    if (P.chat) {
      q.multiply(q2.setFromAxisAngle(AHEAD, 0.16 * abs(sin(P.t * 40)) * P.chat));
      v.x += 0.3 * P.chat;
    }
  }
  v.y = thrownAt[0] - lowOf(him, n, q);
  settle(J, J[n]);
}
// Puts a joint where v and q say, in the space of `all`.
function settle(J, j) {
  N.compose(v, q, size.set(1, 1, 1));
  if (j.parent !== J.all) N.premultiply(matrixIn(J.all, j.parent, M).invert());
  N.decompose(j.position, j.quaternion, size);
}
// The jaw without its hinge: straight down, hard, one bounce over a corner that leaves it askew, a small one. When he squats in it he shoves it straight again (crook 0) and tips it up before his eyes.
function jawDown(him, { t, pa: from, qa: turned }) {
  const { J, P, e } = him,
    FALL = 0.13,
    f = clamp01(t / FALL),
    a = clamp01((t - FALL) / 0.24),
    b = clamp01((t - FALL - 0.24) / 0.12),
    k = ease((t - 0.1) / 0.34) * P.crook,
    free = ease(t / FALL);
  q2.setFromEuler(e.set(-P.tip + 0.16 * sin(PI * a), JAW.yaw * k, -0.2 * sin(PI * a) + 0.05 * sin(PI * b), 'YXZ'));
  q.copy(turned).slerp(q2, free);
  v.set(mix(from.x, JAW.x * k, free), 0, mix(from.z, mix(H[2], JAW.z, k), free));
  v.y =
    max(0, from.y + lowOf(him, 'lower', turned)) * (1 - f * f) + 0.42 * hop(a) + 0.09 * hop(b) - lowOf(him, 'lower', q);
  settle(J, J.lower);
}
// The upper teeth after the great peck: stuck between the tusks, a wobble, over the side, a bounce. (After that they lie like any other piece.)
function denture(him, t) {
  const { J, e } = him,
    j = J.denture,
    a = ease((t - 0.34) / 0.17),
    f = clamp01((t - 0.51) / 0.35),
    g = clamp01((t - 0.86) / 0.2),
    l = clamp01((t - 1.06) / 0.1);
  matrixIn(J.all, j, M).decompose(pa, qa, size);
  q.setFromEuler(e.set(0, 0, 0.05 * sin(t * 55) * exp(-t * 9) - 0.42 * a, 'YXZ'));
  q.premultiply(q2.setFromAxisAngle(SKY, JAW.yaw)).slerp(TEETH.lie, ease((f - 0.35) / 0.65));
  const flat = -lowOf(him, 'denture', q);
  v.set(0.4 * a, 0, 2.14 + 0.35 * a - H[2]).applyAxisAngle(SKY, JAW.yaw); // in the jaw, as it lies
  v.set(
    mix(JAW.x + v.x, 3.5, f) + 0.4 * g,
    mix(2.5 + 0.12 * a, flat, f ** 1.5) + 0.4 * hop(g) + 0.08 * hop(l),
    mix(JAW.z + v.z, TEETH.to.z, f) + 0.9 * hop(f),
  );
  v.y = max(v.y, flat);
  const stay = 1 - ease(t / 0.05);
  v.lerp(pa, stay);
  q.slerp(qa, stay);
  settle(J, j);
}
