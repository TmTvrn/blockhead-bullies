// Lumps of slime grown from rounded shapes that melt into each other, turned into one smooth skin.
import * as T from 'three';

const { min, max, abs, hypot, sqrt, floor, ceil, sin, cos, PI } = Math;
export const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const ellipse = (x, z, e) => {
  const c = cos(e.turn ?? 0),
    s = sin(e.turn ?? 0),
    u = (x - e.x) * c + (z - e.z) * s,
    v = (z - e.z) * c - (x - e.x) * s,
    k0 = hypot(u / e.rx, v / e.rz),
    k1 = hypot(u / (e.rx * e.rx), v / (e.rz * e.rz));
  return k1 < 1e-6 ? -min(e.rx, e.rz) : (k0 * (k0 - 1)) / k1;
};
// A puddle: `edge(x, z)` is below 0 inside. It has a fat round rim, and is a little lower in the middle.
export const puddle = (e, y, rim, deep) => {
  const ring = hypot(e + rim, y) - rim,
    slab = max(e + rim, y - deep);
  return melt(ring, slab, rim);
};
// A string through points [x, y, z, r]: rounded, thick where r is.
export function string(points, k = 0.16) {
  const lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (const p of points)
    for (let i = 0; i < 3; i++) {
      lo[i] = min(lo[i], p[i] - p[3] - k);
      hi[i] = max(hi[i], p[i] + p[3] + k);
    }
  const at = (x, y, z) => {
    let d = 1e9;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))),
        e = hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t;
      d = i === 1 ? e : melt(d, e, 0.03);
    }
    return d;
  };
  return { at, lo, hi, k };
}
// Bends a string through a few points.
export const bend = (points, n = 7) => {
  const c = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[1], p[2]))),
    r = (t) => {
      const u = t * (points.length - 1),
        i = min(points.length - 2, floor(u)),
        f = u - i;
      return points[i][3] + (points[i + 1][3] - points[i][3]) * f * f * (3 - 2 * f);
    };
  return Array.from({ length: n }, (_, i) => {
    const p = c.getPoint(i / (n - 1));
    return [p.x, p.y, p.z, r(i / (n - 1))];
  });
};
// The skin of base(x, z)(y), a column at a time, with strings melted in. Skips what lies flat on the floor, unseen.
export function skin(base, strings, lo, hi, cell, hidden = () => false) {
  const n = [0, 1, 2].map((i) => ceil((hi[i] - lo[i]) / cell) + 1),
    [nx, ny, nz] = n,
    v = new Float32Array(nx * ny * nz),
    id = (i, j, k) => i + nx * (j + ny * k),
    near = (x, z) => strings.filter((s) => x > s.lo[0] && x < s.hi[0] && z > s.lo[2] && z < s.hi[2]),
    field = (x, y, z, list, column = base(x, z)) => {
      let d = column(y);
      for (const s of list) if (y > s.lo[1] && y < s.hi[1]) d = melt(d, s.at(x, y, z), s.k);
      return d;
    };
  for (let k = 0; k < nz; k++)
    for (let i = 0; i < nx; i++) {
      const x = lo[0] + i * cell,
        z = lo[2] + k * cell,
        list = near(x, z),
        column = base(x, z);
      for (let j = 0; j < ny; j++) v[id(i, j, k)] = field(x, lo[1] + j * cell, z, list, column);
    }
  const spots = new Int32Array(v.length).fill(-1),
    pos = [],
    nor = [],
    index = [];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let sx = 0,
          sy = 0,
          sz = 0,
          c = 0;
        const cross = (a, b, x, y, z, ax) => {
          if (a < 0 === b < 0) return;
          const t = a / (a - b);
          sx += x + (ax === 0 ? t : 0);
          sy += y + (ax === 1 ? t : 0);
          sz += z + (ax === 2 ? t : 0);
          c++;
        };
        const o = id(i, j, k),
          X = 1,
          Y = nx,
          Z = nx * ny,
          g = (a, b, d) => v[o + a * X + b * Y + d * Z];
        const s0 = g(0, 0, 0) < 0;
        if (s0 === g(1, 0, 0) < 0 && s0 === g(0, 1, 0) < 0 && s0 === g(1, 1, 0) < 0 && s0 === g(0, 0, 1) < 0 && s0 === g(1, 0, 1) < 0 && s0 === g(0, 1, 1) < 0 && s0 === g(1, 1, 1) < 0) continue;
        for (let a = 0; a < 2; a++)
          for (let b = 0; b < 2; b++) {
            cross(g(0, a, b), g(1, a, b), 0, a, b, 0);
            cross(g(a, 0, b), g(a, 1, b), a, 0, b, 1);
            cross(g(a, b, 0), g(a, b, 1), a, b, 0, 2);
          }
        let x = lo[0] + (i + sx / c) * cell,
          y = lo[1] + (j + sy / c) * cell,
          z = lo[2] + (k + sz / c) * cell,
          gx, gy, gz;
        const list = near(x, z),
          e = cell * 0.35;
        for (let it = 0; it < 3; it++) {
          const column = base(x, z),
            f = field(x, y, z, list, column);
          gx = (field(x + e, y, z, list) - field(x - e, y, z, list)) / (2 * e);
          gy = (field(x, y + e, z, list, column) - field(x, y - e, z, list, column)) / (2 * e);
          gz = (field(x, y, z + e, list) - field(x, y, z - e, list)) / (2 * e);
          const l2 = max(gx * gx + gy * gy + gz * gz, 0.05),
            m = max(-cell * 0.6, min(cell * 0.6, f / l2));
          if (it < 2) {
            x -= gx * m;
            y -= gy * m;
            z -= gz * m;
          }
        }
        const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
        spots[o] = pos.length / 3;
        pos.push(x, y, z);
        nor.push(gx / l, gy / l, gz / l);
      }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (hidden(pos, a) && hidden(pos, b) && hidden(pos, c) && hidden(pos, d)) return;
    if (flip) index.push(a, c, b, b, c, d);
    else index.push(a, b, c, b, d, c);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = id(i, j, k),
          a = v[o] < 0;
        if (a !== v[o + 1] < 0) quad(spots[o - nx - nx * ny], spots[o - nx * ny], spots[o - nx], spots[o], !a);
        if (a !== v[o + nx] < 0) quad(spots[o - 1 - nx * ny], spots[o - nx * ny], spots[o - 1], spots[o], a);
        if (a !== v[o + nx * ny] < 0) quad(spots[o - 1 - nx], spots[o - nx], spots[o - 1], spots[o], !a);
      }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  return g;
}
