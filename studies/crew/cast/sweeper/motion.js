// The mathematics Sweeper needs: moves as lists of stations, springs, hulls, things that fall and lie on the floor, boots on sliding rods.
import * as T from 'three';
import { HIP, ANKLE, ROD, SOLE } from './model.js';
const { min, max, cos, sin, abs, sqrt, exp, round } = Math;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  TAU = 2 * Math.PI,
  Q = (x = 0, y = 0, z = 0, o = 'XYZ') => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, o));
export const clamp = (u) => min(1, max(0, u)),
  mix = (a, b, k) => a + (b - a) * k,
  soft = (u) => ((u = clamp(u)), u * u * (3 - 2 * u)),
  part = (t, a, b) => clamp((t - a) / (b - a)),
  bump = (t, a, b, c, d) => soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c)));
const HOW = {
  in: (u) => u * u,
  out: (u) => 1 - (1 - u) ** 2,
  lin: (u) => u,
  slam: (u) => u ** 3,
  back: (u) => 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2,
};
// [[when, { numbers }, how], ...]: a number not named keeps its last value; null = what it was before.
export function track(P, t, list) {
  const seen = {};
  for (const [, o] of list) for (const n in o) seen[n] = 1;
  for (const n in seen) {
    let a = P[n],
      ta = 0,
      v = null;
    for (const [at, o, how] of list) {
      if (!(n in o)) continue;
      const b = o[n] === null ? P[n] : o[n];
      if (t <= at) {
        v = mix(a, b, (HOW[how] ?? soft)(at > ta ? clamp((t - ta) / (at - ta)) : 1));
        break;
      }
      a = b;
      ta = at;
    }
    P[n] = v ?? a;
  }
}
// `x` only ever adds to the pose; `lag`: how much of a change of the pose it keeps back at first.
export const spring = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want, push = 0) {
  if (s.was !== null) {
    let d = want - s.was;
    if (abs(d) > 3) d -= TAU * round(d / TAU);
    s.x -= d * s.lag;
  }
  s.was = want;
  for (let left = dt; left > 1e-6; left -= 1 / 240) {
    const h = min(left, 1 / 240);
    s.v += (push - s.w * s.w * s.x - 2 * s.damp * s.w * s.v) * h;
    s.x += s.v * h;
  }
  if (!Number.isFinite(s.x + s.v)) {
    s.x = s.v = 0;
    s.was = null;
  }
  if (abs(s.x) > s.limit) {
    s.x = max(-s.limit, min(s.limit, s.x));
    s.v *= 0.4;
  }
}
// Outermost corners of a joint in 400 directions, with everything hanging on it except joints named in `not`.
export function hulls(J, not) {
  const kept = {};
  return (n) =>
    (kept[n] ??= (() => {
      const all = [],
        M = new T.Matrix4(),
        c = V(),
        walk = (o, m) => {
          for (const k of o.children) {
            if (not.has(k.name) && !k.isMesh) continue;
            const w = new T.Matrix4().multiplyMatrices(m, M.compose(k.position, k.quaternion, k.scale));
            if (k.isMesh && !k.isInstancedMesh && k.name !== 'hot core') {
              const A = k.geometry.attributes.position;
              for (let i = 0; i < A.count; i++) all.push(c.fromBufferAttribute(A, i).applyMatrix4(w).clone());
            }
            walk(k, w);
          }
        };
      walk(J[n], new T.Matrix4());
      const pts = new Set();
      for (let k = 0; k < 400; k++) {
        const y = 1 - (2 * k + 1) / 400,
          r = sqrt(1 - y * y),
          g = k * 2.39996;
        c.set(r * cos(g), y, r * sin(g));
        let best = null,
          most = -1e9;
        for (const p of all) {
          const d = p.dot(c);
          if (d > most) {
            most = d;
            best = p;
          }
        }
        if (best) pts.add(best);
      }
      return [...pts];
    })());
}
const u = V();
export const lowest = (pts, q) => {
  let y = 9;
  for (const p of pts) y = min(y, u.copy(p).applyQuaternion(q).y);
  return pts.length ? y : 0;
};
// Height of something thrown up with speed vy from y0, bouncing on `floor`.
export function bounce(t, y0, vy, floor = 0, back = 0.36, g = 30) {
  let y = y0,
    v = vy;
  for (let left = t; left > 0; left -= 1 / 120) {
    const h = min(left, 1 / 120);
    v -= g * h;
    y += v * h;
    if (y < floor) {
      y = floor;
      v = v < -2 ? -back * v : 0;
    }
  }
  return y;
}
// A small thing flies from one place to another in `time` seconds, tumbling, and lies there.
export function toss(t, from, to, vy, time, pts, lie, turn = 14) {
  const k = clamp(t / time),
    at = from.clone().lerp(to, 1 - (1 - k) ** 1.7),
    q = Q(turn * (1 - k) ** 1.5 * (k < 1 ? 1 : 0), 0, 0.6 * turn * (1 - k) ** 1.5 * (k < 1 ? 1 : 0)).multiply(lie);
  at.y = max(bounce(t, from.y, vy), 0);
  at.y = max(at.y, -lowest(pts, q));
  return { at, q };
}

const soles = SOLE.map(([x, z]) => V(x, 0, z)),
  q = Q(),
  v = V(),
  w = V(),
  A = V(),
  B = V(),
  D = V(),
  UP = V(0, 1, 0);
// Boots stand round the middle (fx, fz) in a frame turned by fy: per side i (0 right, 1 left) x out, y up, z, p pitch, w yaw. h: they dangle from him.
export function boots(J, P, lean) {
  const c = cos(P.fy),
    n = sin(P.fy);
  for (const [i, s, side] of [
    [0, -1, 'R'],
    [1, 1, 'L'],
  ]) {
    const boot = J['boot' + side],
      leg = J['leg' + side],
      lx = s * (HIP[0] + P['x' + i]),
      lz = P['z' + i];
    q.setFromAxisAngle(UP, P.fy + s * P['w' + i]).multiply(Q(P['p' + i]));
    let low = 9;
    for (const p of soles) low = min(low, v.copy(p).applyQuaternion(q).y);
    boot.quaternion.copy(q);
    boot.position.set((P.fx ?? P.x) + lx * c + lz * n, max(0, P['y' + i]) - low, (P.fz ?? P.z) - lx * n + lz * c);
    B.set(s * HIP[0] * c, HIP[1], -s * HIP[0] * n)
      .applyQuaternion(lean)
      .add(J.body.position);
    if (P.hang > 0) {
      v.copy(B)
        .setY(B.y - 1.6)
        .setX(B.x + lz * n)
        .setZ(B.z + lz * c);
      boot.position.lerp(v, P.hang);
      boot.position.y = max(boot.position.y, -low);
    }
    A.set(0, ANKLE, 0).applyQuaternion(boot.quaternion).add(boot.position);
    D.subVectors(B, A);
    const far = D.length();
    if (far > 1.2 && P.sit < 1) {
      w.copy(D).multiplyScalar(((far - 1.2) / far) * (1 - P.sit));
      boot.position.add(w);
      A.add(w);
      D.subVectors(B, A);
    }
    D.y = mix(max(D.y, 0.06 + 0.7 * Math.hypot(D.x, D.z)), D.y, P.sit);
    leg.position.copy(A);
    leg.quaternion.setFromUnitVectors(UP, D.lengthSq() > 1e-6 ? D.normalize() : v.copy(UP));
    const rod = J['thigh' + side];
    rod.quaternion.copy(leg.quaternion);
    rod.position.copy(A).addScaledVector(D, max(0.06, B.distanceTo(A) - ROD + 0.12));
  }
}
// Every piece flies from where it was at the bang, turns, bounces and lies still. pieces: { joint: [vx, vy, vz, whole turns in the air] }
// Its last pose is worked out first and the tumble runs INTO it, so nothing can flip over on the floor. The pose at the bang must be the same in every picture.
const FALL = 30,
  BACK = 0.28,
  SPREAD = 0.82;
export function burst(J, pieces, age, hull) {
  const root = J.all;
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    list = Object.entries(pieces),
    done = list.map(([n]) => new T.Matrix4().multiplyMatrices(inv, J[n].matrixWorld)),
    M = new T.Matrix4(),
    M2 = new T.Matrix4(),
    one = V(1, 1, 1);
  list.forEach(([n, [vx, vy, vz, turns = 1]], i) => {
    const p = V(),
      r0 = Q(),
      s = V();
    done[i].decompose(p, r0, s);
    const flat = n === 'ring' || n === 'race' || n === 'lid' || n.startsWith('boot') || n === 'plate';
    // It comes to rest on its flat side: the face, the lid, the ring and the boots look up, all else takes the nearer side.
    const d = (
        n === 'plate'
          ? V(0, 0, 1)
          : flat || n === 'key'
            ? V(0, 1, 0)
            : n.startsWith('leg') || n.startsWith('thigh') || n.startsWith('latch')
              ? V(1, 0, 0)
              : V(0, 0, 1)
      ).applyQuaternion(r0),
      turn = new T.Quaternion();
    if (d.y < 0 && !flat) turn.setFromUnitVectors(d.negate(), UP);
    else turn.setFromUnitVectors(d, UP);
    const end = turn.multiply(r0),
      rest = -lowest(hull(n), end);
    // Two flights and it lies: when, and how high now.
    const up = max(0.01, p.y - rest),
      t1 = (vy + sqrt(vy * vy + 2 * FALL * up)) / FALL,
      v2 = BACK * (FALL * t1 - vy),
      t2 = t1 + (2 * v2) / FALL,
      y =
        age < t1
          ? p.y + vy * age - (FALL / 2) * age * age
          : age < t2
            ? rest + v2 * (age - t1) - (FALL / 2) * (age - t1) ** 2
            : rest;
    const u = clamp(age / t2),
      e = 1 - (1 - u) ** 1.7,
      far = SPREAD * (1 - (1 - u) ** 2),
      side = (0.7 + i * 2.4) % TAU,
      q =
        n === 'ring'
          ? Q(0, TAU * turns * (e - 1), 0)
          : new T.Quaternion().setFromAxisAngle(V(cos(side), 0.35, sin(side)).normalize(), TAU * turns * (e - 1));
    q.multiply(r0.slerp(end, e));
    // The ring is heavy and wide: it lands on its edge and rattles round it before it lies.
    if (n === 'ring' && age > t1 * 0.6 && age < t2 + 0.12) {
      const k = soft((age - t1 * 0.6) / (t1 * 0.4)) * clamp((t2 + 0.12 - age) / (t2 + 0.12 - t1)) ** 1.3 * 0.26,
        a = age * 19;
      q.premultiply(new T.Quaternion().setFromAxisAngle(V(cos(a), 0, sin(a)), k));
    }
    p.set(p.x + vx * far, max(y, u < 1 || n === 'ring' ? -lowest(hull(n), q) : rest), p.z + vz * far);
    const j = J[n];
    j.parent.updateWorldMatrix(true, false);
    M.multiplyMatrices(inv, j.parent.matrixWorld)
      .invert()
      .multiply(M2.compose(p, q, one))
      .decompose(j.position, j.quaternion, s);
    j.updateWorldMatrix(false, true);
  });
}
