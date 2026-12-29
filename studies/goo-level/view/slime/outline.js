// The edge of a pool, and bands along it.
import * as T from 'three';
import { TAU } from './goo.js';
import { clamp } from './chance.js';

const { sin, cos, min, max, hypot, abs, ceil, atan2 } = Math;

// The pool's edge as a list of { x, z, nx, nz, s }: n points away from the slime, s = metres along. Sharp corners get a fan of normals.
export function outline(p, step = 0.4) {
  const out = [];
  let s = 0;
  const push = (x, z, nx, nz) => {
    const q = out.at(-1);
    if (q) s += hypot(x - q.x, z - q.z);
    out.push({ x, z, nx, nz, s });
  };
  if (p.r) {
    const n = max(24, ceil((TAU * p.r) / step));
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      push(p.x + p.r * sin(a), p.z + p.r * cos(a), sin(a), cos(a));
    }
    return out;
  }
  let l = p.poly ?? [
      [p.x - p.w / 2, p.z - p.d / 2],
      [p.x + p.w / 2, p.z - p.d / 2],
      [p.x + p.w / 2, p.z + p.d / 2],
      [p.x - p.w / 2, p.z + p.d / 2],
    ],
    area = 0;
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length];
    area += a[0] * b[1] - b[0] * a[1];
  });
  if (area > 0) l = [...l].reverse();
  const n = l.length,
    dir = l.map((a, i) => {
      const b = l[(i + 1) % n],
        q = hypot(b[0] - a[0], b[1] - a[1]);
      return { x: (b[0] - a[0]) / q, z: (b[1] - a[1]) / q, q };
    });
  for (let i = 0; i < n; i++) {
    const a = l[i],
      d = dir[i],
      e = dir[(i + 1) % n],
      b = l[(i + 1) % n],
      m = max(1, ceil(d.q / step));
    for (let j = i ? 1 : 0; j < m; j++) push(a[0] + (d.x * d.q * j) / m, a[1] + (d.z * d.q * j) / m, -d.z, d.x);
    const a0 = atan2(d.x, -d.z),
      turn = atan2(d.x * e.z - d.z * e.x, d.x * e.x + d.z * e.z),
      c = max(1, ceil(abs(turn) / 0.26));
    for (let j = 0; j <= c; j++) {
      const w = a0 + (turn * j) / c;
      push(b[0], b[1], cos(w), sin(w));
    }
  }
  // It begins where the last corner ended.
  const f = out.at(-1);
  out[0].nx = f.nx;
  out[0].nz = f.nz;
  return out;
}
// How far a point is from the edge of the pool, positive inside.
export function inward(p, x, z) {
  if (p.r) return p.r - hypot(x - p.x, z - p.z);
  if (!p.poly) {
    const a = p.w / 2 - abs(x - p.x),
      b = p.d / 2 - abs(z - p.z);
    return a > 0 || b > 0 ? min(a, b) : -hypot(a, b);
  }
  let best = 1e9;
  p.poly.forEach((a, i) => {
    const b = p.poly[(i + 1) % p.poly.length],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz));
    best = min(best, hypot(x - a[0] - dx * t, z - a[1] - dz * t));
  });
  return p.inside(x, z, 0) ? best : -best;
}
// A band along the outline. profile: [[out, up, edge], ...]; f(point, j, row) may move it. Profiles run up the outside, over the top and down the inside; then faces look out.
export function band(line, profile, f) {
  const P = [],
    N = [],
    E = [],
    I = [],
    n = line.length,
    m = profile.length,
    v = (i, j) => {
      const q = line[i],
        [o, y] = f ? f(q, j, profile[j]) : profile[j];
      return [q.x + q.nx * o, y, q.z + q.nz * o];
    };
  const a = new T.Vector3(),
    b = new T.Vector3(),
    u = (i, j) => new T.Vector3(...v(clamp(i, 0, n - 1), clamp(j, 0, m - 1)));
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const q = line[i];
      P.push(...v(i, j));
      a.set(q.nz, 0, -q.nx);
      if (f) {
        a.copy(u(i + 1, j)).sub(u(i - 1, j));
        if (a.lengthSq() < 1e-6) a.set(q.nz, 0, -q.nx);
      }
      b.copy(u(i, j + 1)).sub(u(i, j - 1));
      a.cross(b).normalize();
      N.push(a.x, a.y, a.z);
      E.push(profile[j][2] ?? 0);
      if (i < n - 1 && j < m - 1) {
        const k = j * n + i;
        I.push(k, k + 1, k + n + 1, k, k + n + 1, k + n);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('edge', new T.Float32BufferAttribute(E, 1));
  g.setIndex(I);
  return g;
}
