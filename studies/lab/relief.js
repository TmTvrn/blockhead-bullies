// Shapes whose outline is given in pixels of the picture. The inside is cut into small squares, the edge follows the
// outline exactly, and `place(x, y, d, back)` says where in the world a pixel lies that is d pixels inside.
// With `back` there is a second skin behind, sewn to the first along the edge.
import * as T from 'three';
import { clamp } from './ground-solid.js';
const { min, max, hypot, ceil } = Math;

export const within = (list, x, y) => {
  let odd = false;
  for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
    const [a, b] = list[i], [c, d] = list[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};
export const smooth = (line, n = 5) => {
  const p = line.map(([x, y]) => new T.Vector3(x, y, 0));
  return new T.CatmullRomCurve3(p, true, 'centripetal').getPoints(p.length * n).slice(0, -1).map((q) => [q.x, q.y]);
};
export function relief(line, { step = 9, back = true, place }) {
  const xs = line.map((p) => p[0]), ys = line.map((p) => p[1]), x0 = min(...xs) - step, y0 = min(...ys) - step,
    nx = ceil((max(...xs) - x0) / step) + 2, ny = ceil((max(...ys) - y0) / step) + 2, D = new Float32Array(nx * ny),
    pos = [], index = [], far = [], ids = new Map();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, y = y0 + j * step;
    let d = 1e9;
    for (let k = 0; k < line.length; k++) {
      const a = line[k], b = line[(k + 1) % line.length], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-9));
      d = min(d, hypot(x - a[0] - dx * t, y - a[1] - dy * t));
    }
    D[j * nx + i] = within(line, x, y) ? d : -d;
  }
  const point = (key, x, y, d, b) => {
    const k = b && d > 1e-6 ? 'b' + key : key;
    if (ids.has(k)) return ids.get(k);
    const p = place(x, y, max(d, 0), b), id = pos.length / 3;
    ids.set(k, id);
    pos.push(p.x, p.y, p.z);
    far.push(b);
    return id;
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], d = c.map(([a, b]) => D[b * nx + a]);
    if (d.every((v) => v <= 0)) continue;
    for (const b of back ? [false, true] : [false]) {
      const o = [];
      for (let k = 0; k < 4; k++) {
        const [a, q] = c[k], [a2, q2] = c[(k + 1) % 4], u = d[k], v = d[(k + 1) % 4], m = q * nx + a, m2 = q2 * nx + a2;
        if (u > 0) o.push(point(m, x0 + a * step, y0 + q * step, u, b));
        if (u > 0 !== v > 0) { const f = u / (u - v); o.push(point('e' + min(m, m2) + '_' + max(m, m2), x0 + (a + (a2 - a) * f) * step, y0 + (q + (q2 - q) * f) * step, 0, b)); }
      }
      for (let k = 2; k < o.length; k++) index.push(...(b ? [o[0], o[k - 1], o[k]] : [o[0], o[k], o[k - 1]]));
    }
  }
  return { pos, index, far };
}
export function shape({ pos, index }) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
