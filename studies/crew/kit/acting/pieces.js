// A two-bone reach, throws, a boot, the frame he stands in, and how he goes to pieces.
import * as T from 'three';
const { sin, cos, abs, max, min, sqrt } = Math;
// V: a vector. mix: from a to b, k = 0..1.
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  mix = (a, b, k) => a + (b - a) * k;
const d = V(),
  u = V();
// Elbow between S and Q for bones a and h, bending towards `pole`. Too far: Q is pulled along (and changed).
export function reach(S, Q, a, h, pole, E) {
  d.subVectors(Q, S);
  let l = d.length();
  const far = (a + h) * 0.995,
    near = abs(a - h) * 1.02 + 0.02;
  if (l > far || l < near) {
    const k = l > far ? far : near;
    d.multiplyScalar(k / max(l, 1e-6));
    Q.copy(S).add(d);
    l = k;
  }
  d.divideScalar(l);
  const x = (a * a - h * h + l * l) / (2 * l),
    y = sqrt(max(0, a * a - x * x));
  u.copy(pole).addScaledVector(d, -d.dot(pole));
  if (u.lengthSq() < 1e-8) u.set(d.y, -d.x, 0);
  u.normalize();
  return E.copy(S).addScaledVector(d, x).addScaledVector(u, y);
}
const X = V(),
  Y = V(),
  Z = V(),
  B = new T.Matrix4();
// Turns a joint so that its y points along `up` and its z as near to `fwd` as it can.
export function stand(joint, up, fwd) {
  Y.copy(up).normalize();
  Z.copy(fwd).addScaledVector(Y, -Y.dot(fwd));
  if (Z.lengthSq() < 1e-8) Z.set(Y.y, Y.z, Y.x);
  Z.normalize();
  X.crossVectors(Y, Z);
  joint.quaternion.setFromRotationMatrix(B.makeBasis(X, Y, Z));
}
// A thrown thing: height after `t` seconds from y0 with speed v under gravity g, bouncing on `floor`.
// Gives [height, 0..1 how much it still slides].
export function flight(y0, v, t, floor = 0, g = 26, give = 0.34) {
  let y = y0;
  for (let i = 0; i < 4; i++) {
    const w = y - floor,
      land = (v + sqrt(max(0, v * v + 2 * g * w))) / g;
    if (t < land) return [y + v * t - (g * t * t) / 2, 1 - i * 0.3];
    t -= land;
    v = give * (g * land - v);
    y = floor;
    if (v < 0.6) break;
  }
  return [floor, 0];
}
// Way covered sideways by such a throw at speed 1: full in the air, less after each bounce, then it lies.
export function slide(y0, v, t, floor = 0, g = 26, give = 0.34) {
  let y = y0,
    s = 0,
    k = 1;
  for (let i = 0; i < 4; i++) {
    const land = (v + sqrt(max(0, v * v + 2 * g * (y - floor)))) / g;
    if (t < land) return s + t * k;
    t -= land;
    s += land * k;
    k *= 0.5;
    v = give * (g * land - v);
    y = floor;
    if (v < 0.6) break;
  }
  return s;
}
const chain = new T.Matrix4(),
  inv = new T.Matrix4();
// The matrix of a joint in the space of `all`, whatever it hangs on.
export function inAll(j, all, m = new T.Matrix4()) {
  j.updateMatrix();
  m.copy(j.matrix);
  for (let p = j.parent; p && p !== all; p = p.parent) {
    p.updateMatrix();
    m.premultiply(p.matrix);
  }
  return m;
}
// Moves a joint to a matrix given in the space of `all`.
export function putInAll(j, all, m) {
  if (j.parent !== all) {
    inAll(j.parent, all, inv);
    chain.copy(inv).invert().multiply(m);
  } else chain.copy(m);
  chain.decompose(j.position, j.quaternion, j.scale);
}
// Only the outermost points along many directions matter for what touches the floor.
const WAYS = Array.from({ length: 90 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 90,
    r = sqrt(1 - y * y),
    a = i * 2.39996;
  return V(cos(a) * r, y, sin(a) * r);
});
const hullOf = (l) => [
  ...new Set(
    WAYS.map((w) => {
      let best = null,
        m = -1e9;
      for (const p of l) {
        const q = p.dot(w);
        if (q > m) {
          m = q;
          best = p;
        }
      }
      return best;
    }),
  ),
];
// He goes to pieces: every joint of `list` becomes a thing of its own that flies, bounces and comes to rest ON the
// floor, however it lies. Call fly(seconds) after the joints have their pose.
//   list: [joint, its middle, radius while it flies, speed, [axis * angle]]
//   A sixth entry names the way of his own axes that ends straight up or down (only down with a seventh, true): so
//   plates come to lie flat.
export function pieces(J, all, list) {
  const names = new Set(list.map((l) => l[0])),
    hold = list.map(() => new T.Matrix4()),
    cm = V(),
    axis = V(),
    lay = V(),
    UP = V(0, 1, 0),
    DOWN = V(0, -1, 0),
    fix = new T.Quaternion(),
    I = new T.Quaternion(),
    turn = new T.Quaternion(),
    A = new T.Matrix4(),
    M = new T.Matrix4(),
    v = V();
  const pts = list.map(([n]) => {
    const out = [],
      top = J[n];
    const walk = (o, m) => {
      if (o !== top && !o.isMesh && names.has(o.name)) return;
      if (o.isMesh && !o.isInstancedMesh && !['cable', 'gush'].includes(o.name)) {
        const P = o.geometry.attributes.position,
          s = 1;
        for (let i = 0; i < P.count; i += s) out.push(V().fromBufferAttribute(P, i).applyMatrix4(m));
      }
      for (const c of o.children) {
        c.updateMatrix();
        walk(c, m.clone().multiply(c.matrix));
      }
    };
    walk(top, new T.Matrix4());
    return hullOf(out);
  });
  return (s) => {
    list.forEach(([n], i) => inAll(J[n], all, hold[i]));
    list.forEach(([n, c, r, sp, ro, flat, down], i) => {
      cm.set(...c).applyMatrix4(hold[i]);
      const y = flight(cm.y, sp[1], s, r)[0],
        k = slide(cm.y, sp[1], s, r),
        far = slide(cm.y, sp[1], 9, r);
      axis.set(...ro);
      const ang = axis.length() * min(1, k / far);
      turn.setFromAxisAngle(axis.normalize(), ang);
      if (flat) {
        lay
          .set(...flat)
          .transformDirection(hold[i])
          .applyQuaternion(turn);
        fix.setFromUnitVectors(lay, down || lay.y < 0 ? DOWN : UP);
        const q = min(1, max(0, (k / far - 0.35) / 0.6));
        turn.premultiply(I.identity().slerp(fix, q * q * (3 - 2 * q)));
      }
      M.makeTranslation(cm.x + sp[0] * k * 0.75, y, cm.z + sp[2] * k * 0.75)
        .multiply(A.makeRotationFromQuaternion(turn))
        .multiply(A.makeTranslation(-cm.x, -cm.y, -cm.z))
        .multiply(hold[i]);
      let lo = 9;
      for (const p of pts[i]) lo = min(lo, v.copy(p).applyMatrix4(M).y);
      const settled = min(1, max(0, (k / far - 0.6) / 0.4));
      M.elements[13] += lo < 0 ? -lo : -lo * settled;
      putInAll(J[n], all, M);
    });
  };
}
const L0 = new T.Matrix4(),
  l0 = V(),
  ls = V(),
  lq = new T.Quaternion(),
  lt = new T.Quaternion(),
  le = new T.Euler();
// One thing that has come off flies from where its joint is now to `end` [x, z], turns to `turn` and stays there.
// `low` = height of its origin when it lies.
export function lie(j, all, s, end, turn, vy, low) {
  inAll(j, all, L0).decompose(l0, lq, ls);
  const y = flight(l0.y, vy, s, low)[0],
    far = slide(l0.y, vy, 9, low),
    k = min(1, slide(l0.y, vy, s, low) / far);
  l0.set(mix(l0.x, end[0], k), y, mix(l0.z, end[1], k));
  lq.slerp(lt.setFromEuler(le.set(...turn)), min(1, k * 1.15));
  putInAll(j, all, L0.compose(l0, lq, ls.set(1, 1, 1)));
}
const f0 = V(),
  fe = new T.Euler();
// The frame he stands in turns as one stiff thing about a point: that is how he rocks, topples and flies.
export function frame(j, [px, py, pz], x, y, z, rx, ry, rz) {
  j.quaternion.setFromEuler(fe.set(rx, ry, rz, 'YXZ'));
  f0.set(-px, -py, -pz).applyQuaternion(j.quaternion);
  j.position.set(px + x + f0.x, py + y + f0.y, pz + z + f0.z);
}
// A cast boot as saw and bomb wear it: sole black, blue above. Origin on the floor under the ankle.
export function boot(b, parts, node, m, w, h, back, tip) {
  const o = (k, y, a, t, c) => [
    [-w * k, y, a],
    [w * k, y, a],
    [w * k, y, t - 1.8 * c],
    [w * k - c, y, t],
    [-w * k + c, y, t],
    [-w * k, y, t - 1.8 * c],
  ];
  b.block([...o(1.03, 0.01, back - 0.02, tip + 0.02, 0.16), ...o(1.03, 0.12, back - 0.02, tip + 0.02, 0.16)], {
    at: m,
    bevel: 0.02,
  });
  parts.push(b.take(node, 'black', 'sole'));
  b.block(
    [
      ...o(1, 0.12, back, tip, 0.16),
      ...o(0.97, h * 0.5, back, tip - 0.04, 0.15),
      ...o(0.8, h, back + 0.06, tip * 0.42, 0.1),
    ],
    { at: m, bevel: 0.055, band: 0.08, wear: 0.6 },
  );
  parts.push(b.take(node, 'blue', 'boot'));
}
// A number 0..1 that looks random and is the same for the same n.
export const hash = (n) => {
  const v = sin(n * 91.7 + 3.1) * 43758.5;
  return v - Math.floor(v);
};
