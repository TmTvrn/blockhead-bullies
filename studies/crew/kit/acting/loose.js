// Parts that come off: they fly, bounce twice, and come to lie on their flat side. Everything is a plain function of
// the time since they left, so any moment can be drawn on its own.
//   const loose = makeLoose(me, 'all', ['cyl0', 'block', ...])   parents before children; what hangs on a piece and is
//                                not named goes with it
//   loose.where('cyl0')          his place now, in the space of the root node (a new Matrix4)
//   loose.fly('cyl0', from, { v: [x, y, z], spin: [x, y, z] rad/s, face: +-1 }, t)   sets the joint t seconds after it
//                                left `from`
import * as T from 'three';
const { floor, sqrt, max, min } = Math,
  G = 34,
  UP = new T.Vector3(0, 1, 0),
  V = () => new T.Vector3(),
  smooth = (x) => {
    x = max(0, min(1, x));
    return x * x * (3 - 2 * x);
  };
// Measures every piece once and gives { where, fly }.
export function makeLoose(me, root, names) {
  const J = me.joints,
    set = new Set(names),
    size = {},
    back = new T.Matrix4(),
    a = V(),
    c = V(),
    p = V(),
    s = V(),
    q = new T.Quaternion(),
    r = new T.Quaternion(),
    e = V();
  // The matrix of a joint in the space of the root node.
  const where = (name, m = new T.Matrix4()) => {
    m.identity();
    for (let j = J[name] ?? name; j && j !== J[root]; j = j.parent) {
      j.updateMatrix();
      m.premultiply(j.matrix);
    }
    return m;
  };
  for (const n of names) {
    const box = new T.Box3(),
      inv = where(n).invert(),
      b = new T.Box3();
    (function walk(o) {
      if (o.isMesh && !o.isInstancedMesh && o.geometry && o.name !== 'face' && o.name !== 'flames') {
        o.geometry.computeBoundingBox();
        b.copy(o.geometry.boundingBox).applyMatrix4(where(o).premultiply(inv));
        box.union(b);
      }
      for (const k of o.children) if (!(k.name !== n && set.has(k.name))) walk(k);
    })(J[n]);
    const mid = box.getCenter(V()),
      half = box.getSize(V()).multiplyScalar(0.5),
      l = half.toArray(),
      k = l.indexOf(min(...l));
    size[n] = { mid, half, flat: V().setComponent(k, 1) };
  }
  // How far the middle of a turned box is above its lowest corner.
  const tall = (h, w) => {
    let y = 0;
    for (const [i, k] of [
      [0, h.x],
      [1, h.y],
      [2, h.z],
    ]) {
      e.setScalar(0).setComponent(i, 1).applyQuaternion(w);
      y += Math.abs(e.y) * k;
    }
    return y;
  };
  // Works out the whole flight, then sets the joint to moment t of it.
  function fly(name, from, { v = [0, 6, 4], spin = [3, 1, 0], face = 0 } = {}, t) {
    const { mid, half, flat } = size[name];
    from.decompose(p, q, s);
    c.copy(mid).applyMatrix4(from);
    // How it will lie: flattest side down, by the shortest turn, or `face` up as told.
    a.copy(flat).applyQuaternion(q);
    if (face ? face < 0 : a.y < 0) a.negate();
    const end = r.setFromUnitVectors(a, UP).multiply(q).clone(),
      low = tall(half, end);
    let y = c.y,
      w = v[1],
      at = 0,
      far = 0,
      slow = 1,
      done = 0,
      rest = 0;
    for (let n = 0; n < 4; n++) {
      const hit = (w + sqrt(max(0, w * w + 2 * G * max(0, y - low)))) / G;
      rest += n < 3 ? hit : 0;
      if (!done) {
        if (t < at + hit || n === 3) {
          const u = n === 3 ? 0 : t - at;
          y = n === 3 ? low : y + w * u - (G * u * u) / 2;
          far += u * slow;
          done = 1;
        } else {
          far += hit * slow;
          at += hit;
          w = (G * hit - w) * 0.34;
          y = low;
          slow *= 0.45;
        }
      }
    }
    const angle = Math.hypot(...spin),
      k = smooth(t / max(0.2, rest * 0.92));
    r.setFromAxisAngle(a.fromArray(spin).normalize(), angle * min(t, rest))
      .multiply(q)
      .slerp(end, k);
    p.set(c.x + v[0] * far, max(y, tall(half, r)), c.z + v[2] * far);
    p.sub(e.copy(mid).multiply(s).applyQuaternion(r));
    const j = J[name],
      m = back.compose(p, r, s);
    m.premultiply(where(j.parent).invert());
    m.decompose(j.position, j.quaternion, j.scale);
  }
  return { where, fly };
}
const clamp01 = (x) => max(0, min(1, x)),
  mix = (a, b, k) => a + (b - a) * k;
// A smooth way through [p, value] that never overshoots.
export function course(keys) {
  const n = keys.length,
    d = keys.slice(1).map(([x, y], i) => (y - keys[i][1]) / (x - keys[i][0])),
    m = keys.map((_, i) =>
      !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
    );
  return (p) => {
    if (p <= keys[0][0]) return keys[0][1];
    let i = 0;
    while (i < n - 2 && p > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0],
      t = min(1, (p - keys[i][0]) / h),
      a = t * t,
      b = a * t;
    return (
      (2 * b - 3 * a + 1) * keys[i][1] +
      (b - 2 * a + t) * h * m[i] +
      (3 * a - 2 * b) * keys[i + 1][1] +
      (b - a) * h * m[i + 1]
    );
  };
}
// The whole way of a changing speed, ending at `end`.
export function rev(speed, total, end) {
  const n = 300,
    S = [0];
  for (let i = 0; i < n; i++) S.push(S[i] + speed((i + 0.5) / n));
  return (p) => {
    const x = clamp01(p) * n,
      i = min(n - 1, floor(x));
    return end - total * (1 - mix(S[i], S[i + 1], x - i) / S[n]);
  };
}
