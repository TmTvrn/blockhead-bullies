// What has come off him flies in an arc to where it will lie.
import * as T from 'three';
import { PI, cos, max, min, sin } from '../../../../game/src/actors/kit/curves.js';
import { clamp01, ease, hop, mix } from '../../../../game/src/core/math.js';
import { thrown } from '../../kit/fall.js';
import { matrixIn } from '../../kit/joints.js';
import { lowOf } from './hulls.js';
import { OUT } from './model.js';
import { Q, TAU, V } from './numbers.js';
import { cue } from './pose.js';
const { exp } = Math;

// Only for the length of one call.
const v0 = V(),
  qa = Q(),
  qb = Q(),
  Y = V(),
  Z = V(),
  q = Q(),
  q2 = Q(),
  v = V(),
  w = V(),
  M = new T.Matrix4(),
  N = new T.Matrix4(),
  ONE = V(1, 1, 1),
  axis = V();

const LAY = PI / 2 - 0.02;
// The last dancer: his point stands on its tip among the pieces, spins, wobbles, and lies down.
export function lastDance(him, s) {
  const { J, P } = him,
    T1 = 0.42,
    h = s < T1 ? 2.6 * hop(s / T1) * 0.9 + OUT * (1 - s / T1) * 0.6 : 0,
    q = clamp01((s - T1) / 1.05),
    l = 0.1 + 1.32 * q ** 3.2,
    way = 5 + 9 * q + 6 * q * q,
    j = J.point;
  Y.set(cos(way), 0, -sin(way));
  qa.setFromAxisAngle(Y, min(l, LAY)).multiply(qb.setFromAxisAngle(Z.set(0, 1, 0), 34 * s - 9 * s * s));
  v0.set(mix(0, 2.3, ease(s / T1)) + 0.25 * sin(q * 5), h, mix(0, 2.4, ease(s / T1)) + 0.2 * cos(q * 4));
  const y = v0.y - lowOf(him, 'point', qa);
  v0.set(2.3 * ease(s / T1) + 0.25 * sin(q * 5), y, 2.4 * ease(s / T1) + 0.2 * cos(q * 4));
  N.compose(v0, qa, ONE);
  N.premultiply(matrixIn(J.all, J.body, M).invert());
  N.decompose(j.position, j.quaternion, w);
  cue(P, 'topple', q > 0.97);
}

export function flung(him, { n, t, to, lie, up, spin, turns, w: whole }) {
  const { J, corners, own } = him,
    j = J[n],
    pts = whole ? him.withBlade[n] : corners[n],
    late = whole ? 0.09 : 0;
  q2.identity();
  const h0 = him.rest[n].y + (whole ? 0 : 0.3) + lowOf(him, n, q2, pts),
    [h, k] = thrown(t - late, max(0, h0), up);
  q.slerpQuaternions(q2, lie, ease(k));
  q2.setFromAxisAngle(axis.set(...spin).normalize(), turns * TAU * (1 - (whole ? ease(k / 0.96) : min(1, k / 0.96))));
  q.premultiply(q2);
  const stay = 1 - ease(t / 0.14);
  if (whole) {
    // half a skirt first shoots out sideways, along the plane it was turning in, and only when it is clear of him it rises and turns over
    const kk = 0.88 * (1 - exp(-t / 0.055)) + 0.12 * k,
      y = h - lowOf(him, n, q, pts);
    v.set(to.x * kk, 0, to.z * k * k);
    q.slerp(own[n].q, stay);
    q2.identity().slerp(J.body.quaternion, stay);
    v.applyQuaternion(q2);
    v.x += own[n].p.x * stay;
    v.z += own[n].p.z * stay;
    v.y += mix(y, own[n].p.y, stay);
    v.y = max(v.y, -lowOf(him, n, q, pts));
  } else {
    v.set(mix(him.rest[n].x, to.x, k), 0, mix(him.rest[n].z, to.z, k));
    v.y = h - lowOf(him, n, q, pts);
    if (stay > 0) {
      v.lerp(own[n].p, stay);
      q.slerp(own[n].q, stay);
      v.y = max(v.y, -lowOf(him, n, q, pts));
    }
  }
  N.compose(v, q, ONE);
  if (j.parent !== J.all) N.premultiply(matrixIn(J.all, j.parent, M).invert());
  N.decompose(j.position, j.quaternion, w);
}
