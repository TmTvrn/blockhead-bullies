// Parts of him that are off: the corners each one lies on, and how it flies, falls and comes to rest.
import * as T from 'three';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { WAYS, cornersOf, cube, lowPoint } from '../../kit/hull.js';
import { matrixIn } from '../../kit/joints.js';
import { ALL, PINL, ROTL } from './numbers.js';
import { CRASH } from './times.js';
const { PI, cos, exp, max, min, sin, sqrt } = Math;
const ONE = new T.Vector3(1, 1, 1),
  AS_IT_IS = new T.Quaternion();
// Only for the length of one call. `v` and `q`: where the piece in hand goes and how it is turned; `pa` and `qa`: where its joint is now.
const e = new T.Euler(),
  q = new T.Quaternion(),
  q2 = new T.Quaternion(),
  qa = new T.Quaternion(),
  v = new T.Vector3(),
  w = new T.Vector3(),
  pa = new T.Vector3(),
  size = new T.Vector3(),
  axis = new T.Vector3(),
  M = new T.Matrix4(),
  N = new T.Matrix4();

// The outermost points of each piece, for floors and falls.
export function cornersOfAll(me) {
  const J = me.joints,
    skip = new Set(['cracks', 'warning', 'face', 'welded']),
    few = cube(2),
    corners = (root, more = [], ways = WAYS) => cornersOf(J, [root, ...more], skip, ways);
  me.root.updateMatrixWorld(true);
  const all = {
    body: corners('body', ['post0', 'post1', 'post2', 'post3']),
    rotor: corners('rotor', ['bent']),
    bent: corners('bent'),
    nut: corners('nut'),
    pin: corners('pin'),
  };
  for (const i of ALL)
    for (const n of ['bone', 'shank', 'tip']) all[n + i] = corners(n + i, [], n === 'tip' ? WAYS : few);
  // The winding key sweeps this circle.
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    all.body.push(new T.Vector3(0.82 * cos(a), 0.32 + 0.82 * sin(a), -2.67));
  }
  return all;
}
// Where the joint of each piece is in the room while he stands still. From there they fly.
export function placesOf(J, corners) {
  const places = {};
  for (const n in corners) places[n] = new T.Vector3().setFromMatrixPosition(matrixIn(J.all, J[n], M));
  return places;
}
// How far below its joint a piece reaches when it is turned so.
const lowOf = ({ corners }, n, turned) => lowPoint(corners[n], turned);

export function fly(him, f) {
  const { J } = him,
    j = J[f.n];
  matrixIn(J.all, j, M).decompose(pa, qa, size);
  if (f.fly) flyRotor(him, f.t);
  else if (f.drop) dropPin(him, f.t);
  else toss(him, f);
  N.compose(v, q, ONE);
  if (j.parent !== J.all) N.premultiply(matrixIn(J.all, j.parent, M).invert());
  N.decompose(j.position, j.quaternion, j.scale); // the scale undoes a squeezed parent
}
// For its first `long` seconds it is still partly where its joint is.
function stayAtFirst(t, long) {
  const stay = 1 - ease(t / long);
  if (stay <= 0) return false;
  v.lerp(pa, stay);
  q.slerp(qa, stay);
  return true;
}
function toss(him, { n, t, to, lie, up, spin, turns, rock }) {
  const from = him.places[n],
    [h, k] = thrown(t, max(0, from.y + 0.3 + lowOf(him, n, AS_IT_IS)), up);
  q.identity().slerp(lie, ease(k));
  if (rock && k > 0.86) {
    const s = (k - 0.86) / 0.14;
    q.premultiply(q2.setFromAxisAngle(axis.set(0.3, 0, 1).normalize(), rock * sin(s * 9.4) * (1 - s)));
  }
  q.premultiply(q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * 2 * PI * (1 - min(1, k / 0.96))));
  v.set(mix(from.x, to.x, k), 0, mix(from.z, to.z, k));
  v.y = h - lowOf(him, n, q);
  if (stayAtFirst(t, 0.14)) v.y = max(v.y, -lowOf(him, n, q));
}
// The loose rotor screws itself off the mast, tours the room by itself, and comes down like a dropped plate.
function flyRotor(him, t) {
  const T0 = 0.42,
    T1 = CRASH - 0.06,
    a = him.P.rot,
    [to] = ROTL;
  if (t < T0) {
    v.set(0, 1.1 * ease(t / T0) ** 1.4, 0).applyQuaternion(qa);
    pa.add(v);
    q.copy(qa);
    v.copy(pa);
  } else {
    const k = clamp01((t - T0) / (T1 - T0)),
      s = max(0, t - T1),
      x = ease(k),
      r = exp(-s * 5);
    q.setFromEuler(
      e.set(
        0.3 * sin(k * 8) * hop(k) + 0.42 * r * cos(s * 24) * (k >= 1 ? 1 : ease((k - 0.7) / 0.3)),
        a + (k >= 1 ? 2.2 * (1 - exp(-s * 3)) : 0),
        0.35 * sin(k * 6) * hop(k) + 0.42 * r * sin(s * 24) * (k >= 1 ? 1 : 0),
        'XZY',
      ),
    );
    const low = -lowOf(him, 'rotor', q);
    v.set(
      mix(0, to.x, x) - 2.2 * sin(PI * k),
      mix(4.9, low, k * k) + 2.4 * hop(k) + (s > 0 ? thrown(s, 0, 9)[0] : 0),
      mix(0, to.z, x),
    );
    v.y = max(v.y, low);
    if (k < 0.15) {
      v.lerp(w.copy(pa).add(size.set(0, 1.1, 0)), 1 - ease(k / 0.15));
      size.set(1, 1, 1);
    }
  }
}
// The grip pin falls straight down out of the palm, rings on the floor, hops forward under the face and rolls to where it stays.
function dropPin(him, t) {
  const G = 62, // how hard it falls, and how fast it is at the start
    V = 8,
    h = him.places.pin.y - 0.25 + lowOf(him, 'pin', AS_IT_IS),
    t1 = (sqrt(V ** 2 + 2 * G * h) - V) / G,
    s = t - t1,
    k = s > 0 ? 1 - exp(-s * 4.2) : 0,
    [to, lie] = PINL;
  q.identity()
    .slerp(lie, ease(k * 1.3))
    .premultiply(q2.setFromAxisAngle(axis.set(1, 0, 0), -2 * PI * (1 - k) + (s > 0 ? 0 : (0.25 * t) / t1)));
  v.set(to.x * k * k, (s > 0 ? thrown(s, 0, 6.6)[0] : h - V * t - (G * t * t) / 2) - lowOf(him, 'pin', q), to.z * k);
  stayAtFirst(t, 0.06);
}
