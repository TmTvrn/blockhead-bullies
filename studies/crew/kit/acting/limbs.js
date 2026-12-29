// Keyframes, a leg of two bones between a hip and a sole, a rope that really winds on its drum, and falling to pieces.
import * as T from 'three';
import { mix } from '../../../../game/src/core/math.js';
import { Tube } from '../stuff.js';
const { min, max, abs, sqrt, hypot, cos, sin, acos, atan2, PI } = Math;
// A vector.
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
// Eases for keys: 's' slow in and out (default), 'i' falls into it, 'o' shoots off and settles, 'l' straight, 'c' late.
const EASE = {
  s: (u) => u * u * (3 - 2 * u),
  i: (u) => u * u,
  o: (u) => 1 - (1 - u) * (1 - u),
  l: (u) => u,
  c: (u) => u * u * u,
};
// Keyframes [[time, value, ease?], ...]: the value at time t.
export function keys(t, l) {
  if (t <= l[0][0]) return l[0][1];
  for (let i = 1; i < l.length; i++)
    if (t < l[i][0]) {
      const [a, x] = l[i - 1],
        [b, y, e = 's'] = l[i];
      return x + (y - x) * EASE[e]((t - a) / (b - a));
    }
  return l.at(-1)[1];
}
// Struck at 0, rings out.
export const ring = (t, f, d) => (t <= 0 ? 0 : sin(2 * PI * f * t) * Math.exp(-d * t));
const y0 = V(),
  x0 = V(),
  z0 = V(),
  z1 = V(),
  K = V(),
  d0 = V(),
  kn = V(),
  end = V(),
  M = new T.Matrix4(),
  QT = new T.Quaternion(),
  QS = new T.Quaternion(),
  q = new T.Quaternion();
// Turns thigh, shin and foot so that the sole stands. Bones hang along -y of their node; the knee is a hinge about x.
// `hip`, `ankle`, `pole` and `turned` (quaternion of the foot) are in the space of the root, `body` is the joint the
// thigh hangs on. Returns how much farther the ankle is than the leg can reach (0 = fine).
export function leg(thigh, shin, foot, body, hip, ankle, pole, turned, A, B) {
  d0.subVectors(ankle, hip);
  const far = d0.length(),
    l = min(A + B - 1e-3, max(abs(A - B) + 0.05, far));
  d0.divideScalar(far || 1);
  z0.copy(pole).addScaledVector(d0, -pole.dot(d0)).normalize();
  const c = (A * A + l * l - B * B) / (2 * A * l),
    s = sqrt(max(0, 1 - c * c));
  K.copy(d0).multiplyScalar(c).addScaledVector(z0, s);
  y0.copy(K).negate();
  x0.crossVectors(d0, z0).normalize().negate();
  z1.crossVectors(x0, y0);
  QT.setFromRotationMatrix(M.makeBasis(x0, y0, z1));
  kn.copy(hip).addScaledVector(K, A);
  end.copy(hip).addScaledVector(d0, l);
  y0.subVectors(kn, end).normalize();
  z1.crossVectors(x0, y0);
  QS.setFromRotationMatrix(M.makeBasis(x0, y0, z1));
  thigh.quaternion.copy(q.copy(body.quaternion).invert()).multiply(QT);
  shin.quaternion.copy(q.copy(QT).invert()).multiply(QS);
  foot.quaternion.copy(q.copy(QS).invert()).multiply(turned);
  return max(0, far - (A + B - 1e-3));
}
// A rope from a drum (axis x, middle `c`, radius r) to a point p, all in the space the tube hangs in. It leaves the
// drum on a tangent and the rest is wound on: `long` is all the rope there is. `side` -1: the rope leaves on the far
// side (-z when it goes up).
export class Winch {
  // `wire` = thickness of the rope, `pitch` = way from turn to turn, `n` and `sides` = how fine the tube is.
  constructor({ c, r, wire, long, material, side = -1, x = 0, pitch = wire * 2.05, n = 74, sides = 7 }) {
    Object.assign(this, { c: V(...c), r, wire, long, side, x, pitch, n });
    this.tube = new Tube(n, wire, material, sides);
    this.mesh = this.tube.mesh;
    this.free = 0;
    this.angle = 0;
  }
  // Lays the rope from the drum to p. `slack` lets it hang through, in units.
  set(p, slack = 0) {
    const { c, r, side, n } = this,
      R = r + this.wire,
      dy = p.y - c.y,
      dz = p.z - c.z,
      d = max(R + 1e-3, hypot(dy, dz)),
      phi = atan2(dy, dz),
      a = phi - side * acos(R / d),
      free = sqrt(max(0, d * d - R * R));
    // Angles count from +z over +y. Winding goes on beyond the tangent point, away from the free end.
    const w = max(0.4, (this.long - free) / R),
      m = Math.round(n * min(0.72, w / (w + 3.5))),
      ey = c.y + sin(a) * R,
      ez = c.z + cos(a) * R,
      leave = this.x + this.pitch * (w / (2 * PI) - 1.2),
      way = -side;
    this.free = free;
    this.tube.set((u, o, i) => {
      if (i <= m) {
        const k = (1 - i / m) * w,
          b = a + way * k;
        o.set(leave - this.pitch * (k / (2 * PI)), c.y + sin(b) * R, c.z + cos(b) * R);
      } else {
        const k = (i - m) / (n - m);
        o.set(mix(leave, p.x, k), mix(ey, p.y, k) - 4 * k * (1 - k) * slack, mix(ez, p.z, k));
      }
    });
    // Turning about +x takes +y to +z, which counts down in our angles.
    return (this.angle = -(a + way * w));
  }
}
const W = new T.Matrix4(),
  IM = new T.Matrix4(),
  one = V(1, 1, 1),
  ps = V(),
  sc = V();
// The matrix of a joint in the space of `stop`. Always the same object: clone it to keep it.
export function world(j, stop) {
  W.identity();
  for (let o = j; o && o !== stop; o = o.parent) {
    o.updateMatrix();
    W.premultiply(o.matrix);
  }
  return W;
}
// Moves a joint to a place given in the space of the root, whatever it hangs on. Everything above it must have its
// matrix up to date.
function placeAt(j, stop, pos, quat) {
  IM.copy(world(j.parent, stop)).invert();
  M.compose(pos, quat, one).premultiply(IM).decompose(j.position, j.quaternion, sc);
}
const UPRIGHT = [0, 0, 0];
// Every joint back where the model hung it (burst moves them).
export const rehang = (joints, nodes) => {
  for (const { name, at, turn = UPRIGHT } of nodes) {
    const j = joints[name];
    j.position.set(at[0], at[1], at[2]);
    j.rotation.set(turn[0], turn[1], turn[2]);
  }
};
const G = 30,
  e0 = new T.Euler(),
  axis = V();
// Pieces fly from where they are and come to lie. Works for any `t` alone: call it right after the last whole pose has
// been set. `list`, parents first: [name, { v: [x, y, z] start speed, lie: [rx, ry, rz], r: height of its middle when
// it lies, spin }].
export function burst(joints, stop, list, t) {
  const from = list.map(([n, o]) => {
    if (o.from) return { p: V(...o.from[0]), k: new T.Quaternion().setFromEuler(e0.set(...o.from[1])) };
    const m = world(joints[n], stop).clone(),
      p = V(),
      k = new T.Quaternion();
    m.decompose(p, k, sc);
    return { p, k };
  });
  list.forEach(([n, o], i) => {
    const { p, k } = from[i],
      [vx, vy, vz] = o.v,
      r = o.r ?? 0.4,
      h = max(0, p.y - r),
      t1 = (vy + sqrt(vy * vy + 2 * G * h)) / G,
      land = G * t1 - vy,
      t2 = (2 * land * 0.32) / G,
      t3 = t2 * 0.35,
      all = t1 + t2 + t3;
    let y, go;
    if (t < t1) {
      y = p.y + vy * t - (G / 2) * t * t;
      go = t;
    } else if (t < t1 + t2) {
      const u = t - t1;
      y = r + land * 0.32 * u - (G / 2) * u * u;
      go = t1 + u * 0.55;
    } else if (t < all) {
      const u = t - t1 - t2;
      y = r + land * 0.112 * u - (G / 2) * u * u;
      go = t1 + t2 * 0.55 + u * 0.3;
    } else {
      y = r;
      go = t1 + t2 * 0.55 + t3 * 0.3;
    }
    ps.set(p.x + vx * go, max(y, min(r, p.y)), p.z + vz * go);
    const u = min(1, t / (t1 * 1.02)),
      w = u * u * (3 - 2 * u);
    q.copy(k).slerp(QT.setFromEuler(e0.set(...o.lie)), w);
    axis.set(sin(i * 2.4 + 1), 0.4 * cos(i * 1.7), cos(i * 3.1)).normalize();
    q.premultiply(QS.setFromAxisAngle(axis, 2 * PI * (o.spin ?? 1) * w));
    placeAt(joints[n], stop, ps, q);
  });
}
