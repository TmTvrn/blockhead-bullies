// Forms the cobra needed and others may use, drawn on a Board: `beam`, a cast bar with chamfered edges bent along a line in x/y;
// `tile`, a small chamfered plate for 18 triangles; `loft`, a round bar of changing radius.
import * as T from 'three';
const V = (x, y, z) => new T.Vector3(x, y, z);
// `line`: [[x, y], ...] evenly spaced. w = width in the plane, d = depth, z = its middle (numbers or u => number), c = chamfer.
export function beam(b, line, { w = 0.3, d = 0.3, c = 0.05, z = 0, at, start = true, end = true } = {}) {
  const o = at ? { at } : {},
    n = line.length - 1,
    W = typeof w === 'function' ? w : () => w,
    Z = typeof z === 'function' ? z : () => z,
    rings = line.map(([x, y], i) => {
      const a = line[Math.max(0, i - 1)],
        e = line[Math.min(n, i + 1)],
        l = Math.hypot(e[0] - a[0], e[1] - a[1]),
        N = [-(e[1] - a[1]) / l, (e[0] - a[0]) / l],
        h = W(i / n) / 2,
        k = (typeof d === 'function' ? d(i / n) : d) / 2;
      return {
        t: V((e[0] - a[0]) / l, (e[1] - a[1]) / l, 0),
        N,
        p: [
          [h, -k + c],
          [h, k - c],
          [h - c, k],
          [-h + c, k],
          [-h, k - c],
          [-h, -k + c],
          [-h + c, -k],
          [h - c, -k],
        ].map(([u, v]) => V(x + N[0] * u, y + N[1] * u, Z(i / n) + v)),
      };
    });
  const faces = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1],
  ];
  faces.forEach(([u, v], f) => {
    const g = (f + 1) % 8,
      worn = f % 2;
    let last = null;
    for (const r of rings) {
      const m = V(r.N[0] * u, r.N[1] * u, v).normalize(),
        q = [b.put(r.p[f], m, o, worn), b.put(r.p[g], m, o, worn)];
      if (last) {
        b.tri(last[0], q[1], q[0]);
        b.tri(last[0], last[1], q[1]);
      }
      last = q;
    }
  });
  for (const [r, s, on] of [
    [rings[0], -1, start],
    [rings[n], 1, end],
  ])
    if (on) {
      const m = r.t.clone().multiplyScalar(s),
        v = r.p.map((p) => b.put(p, m, o, 0.6));
      for (let i = 2; i < 8; i++) s > 0 ? b.tri(v[0], v[i - 1], v[i]) : b.tri(v[0], v[i], v[i - 1]);
    }
}
// A small plate with chamfered rim, 18 triangles: half width and length at the foot, foot and top height, chamfer. `m` puts it in place, +z out.
export function tile(b, w, l, z0, z1, e, m) {
  const o = m ? { at: m } : {},
    ringOf = (k, z) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([x, y]) => V(x * (w - k), y * (l - k), z)),
    A = ringOf(0, z0),
    B = ringOf(e * 0.7, z1 - e),
    C = ringOf(e * 1.7, z1),
    n = V(0, 0, 1);
  const quad = (p, q, N, wear) => {
    const v = [...p, ...q].map((x) => b.put(x, N, o, wear));
    b.tri(v[0], v[1], v[2]);
    b.tri(v[0], v[2], v[3]);
  };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      d = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)][i];
    quad(
      [A[i], A[j]],
      [B[j], B[i]],
      d
        .clone()
        .add(V(0, 0, 0.12))
        .normalize(),
      0.3,
    );
    quad([B[i], B[j]], [C[j], C[i]], d.clone().add(n).normalize(), 1);
  }
  quad([C[0], C[1]], [C[2], C[3]], n, 0.15);
}
// `points` [[x, y, z], ...], `radius(u)`.
export function loft(b, points, radius, sides = 14, steps = 12, o = {}) {
  const line = new T.CatmullRomCurve3(points.map((p) => V(...p))),
    F = line.computeFrenetFrames(steps, false),
    L = line.getLength();
  let last = null;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      c = line.getPointAt(u),
      r = radius(u),
      row = [],
      sl = (radius(Math.min(1, u + 0.02)) - radius(Math.max(0, u - 0.02))) / (0.04 * L);
    for (let k = 0; k <= sides; k++) {
      const a = (k / sides) * 2 * Math.PI,
        d = V(0, 0, 0).addScaledVector(F.normals[i], Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a));
      row.push(
        b.put(
          c.clone().addScaledVector(d, r),
          d.clone().addScaledVector(F.tangents[i], -sl).normalize(),
          o,
          i === steps ? 0.8 : 0.2,
        ),
      );
    }
    if (last)
      for (let k = 0; k < sides; k++) {
        b.tri(last[k], last[k + 1], row[k + 1]);
        b.tri(last[k], row[k + 1], row[k]);
      }
    last = row;
  }
}
