// Soft solids melted into each other, turned into a mesh with surface nets.
// Used for the hands and boots, which no lathe or sphere can give.
import * as T from 'three';

const { min, max, hypot, sqrt } = Math;

export const ball =
  (x, y, z, a, b = a, c = a) =>
  (p) => {
    const u = (p[0] - x) / a,
      v = (p[1] - y) / b,
      w = (p[2] - z) / c,
      k = hypot(u, v, w),
      g = hypot(u / a, v / b, w / c);
    return g < 1e-6 ? -min(a, b, c) : (k * (k - 1)) / g;
  };
// A finger: a rod with round ends that may swell toward its tip.
export const rod =
  (a, b, ra, rb = ra) =>
  (p) => {
    const x = p[0] - a[0],
      y = p[1] - a[1],
      z = p[2] - a[2],
      u = b[0] - a[0],
      v = b[1] - a[1],
      w = b[2] - a[2],
      t = max(0, min(1, (x * u + y * v + z * w) / (u * u + v * v + w * w)));
    return hypot(x - u * t, y - v * t, z - w * t) - (ra + (rb - ra) * t);
  };
export const melt =
  (k, ...parts) =>
  (p) => {
    let d = parts[0](p);
    for (let i = 1; i < parts.length; i++) {
      const e = parts[i](p),
        h = max(k - Math.abs(d - e), 0) / k;
      d = min(d, e) - h * h * k * 0.25;
    }
    return d;
  };
export const above = (y, f) => (p) => max(f(p), y - p[1]);

export function mesh(f, lo, hi, step) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / step) + 1),
    [nx, ny, nz] = n,
    at = (i, j, k) => i + nx * (j + ny * k);
  const d = new Float32Array(nx * ny * nz),
    id = new Int32Array(nx * ny * nz).fill(-1),
    pos = [],
    index = [];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) d[at(i, j, k)] = f([lo[0] + i * step, lo[1] + j * step, lo[2] + k * step]);
  const grad = (p) => {
    const e = 0.004,
      g = [0, 1, 2].map((a) => {
        const q = [...p],
          r = [...p];
        q[a] += e;
        r[a] -= e;
        return f(q) - f(r);
      }),
      l = hypot(...g) || 1;
    return [g.map((v) => v / l), l / (2 * e)];
  };
  const C = [];
  for (let c = 0; c < 8; c++) C.push([c & 1, (c >> 1) & 1, c >> 2]);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let inside = 0;
        const v = C.map(([a, b, c]) => d[at(i + a, j + b, k + c)]);
        for (const x of v) if (x < 0) inside++;
        if (!inside || inside === 8) continue;
        const s = [0, 0, 0];
        let m = 0;
        for (let a = 0; a < 8; a++)
          for (const bit of [1, 2, 4]) {
            const b = a | bit;
            if (b === a || v[a] < 0 === v[b] < 0) continue;
            const t = v[a] / (v[a] - v[b]);
            for (let q = 0; q < 3; q++) s[q] += C[a][q] + (C[b][q] - C[a][q]) * t;
            m++;
          }
        let p = [lo[0] + (i + s[0] / m) * step, lo[1] + (j + s[1] / m) * step, lo[2] + (k + s[2] / m) * step];
        // Pull the point onto the true surface.
        for (let r = 0; r < 2; r++) {
          const [g, l] = grad(p),
            e = max(-step, min(step, f(p) / max(l, 0.3)));
          p = p.map((x, q) => x - g[q] * e * 0.9);
        }
        id[at(i, j, k)] = pos.length / 3;
        pos.push(...p);
      }
  const quad = (a, b, c, e, flip) => (flip ? index.push(a, c, b, a, e, c) : index.push(a, b, c, a, c, e));
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const s = d[at(i, j, k)] < 0;
        if (s !== d[at(i + 1, j, k)] < 0)
          quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
        if (s !== d[at(i, j + 1, k)] < 0)
          quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
        if (s !== d[at(i, j, k + 1)] < 0)
          quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
      }
  const g = new T.BufferGeometry(),
    nor = [];
  for (let i = 0; i < pos.length; i += 3) nor.push(...grad([pos[i], pos[i + 1], pos[i + 2]])[0]);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}
export { sqrt };
