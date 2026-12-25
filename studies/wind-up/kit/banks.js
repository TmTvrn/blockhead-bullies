// Lines beside the river. Owner: the director.
import { RIVER } from '../layout.js';
const N = RIVER.shore.length - 1, { max, min, hypot } = Math;
// The line moved `k` metres away from the water, at height y. The whole line decides which side is away, since banks bend.
export function beside(name, k, y) {
  const line = RIVER[name], other = RIVER[name === 'shore' ? 'far' : 'shore'], across = (i) => { const a = line[max(0, i - 1)], b = line[min(N, i + 1)], l = hypot(b[2] - a[2], a[0] - b[0]) || 1; return [(b[2] - a[2]) / l, (a[0] - b[0]) / l]; };
  const sign = line.reduce((s, p, i) => { const n = across(i); return s + n[0] * (other[i][0] - p[0]) + n[1] * (other[i][2] - p[2]); }, 0) > 0 ? -1 : 1;
  return line.map((p, i) => { const n = across(i); return [p[0] + n[0] * sign * k, y, p[2] + n[1] * sign * k]; });
}
// A skin over several such lines, one after the other. `up`: which way its first strip should look, to turn it the right way round.
export function strip({ T, own }, kind, name, rows, { edge = () => 0, way = false } = {}) {
  const P = rows.flat(2), C = rows[0].length, I = [], E = [], W = []; rows.forEach((r, j) => { let s = 0; r.forEach((p, i) => { if (i) s += hypot(p[0] - r[i - 1][0], p[2] - r[i - 1][2]); E.push(edge(j)); W.push(s, j * 0.2, 1); }); });
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < C; i++) { const a = (j - 1) * C + i - 1, b = a + 1, c = a + C, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(E, 1)); if (way) g.setAttribute('way', new T.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeVertexNormals();
  return own(kind, name, g);
}
export const flip = (part) => { const i = part.geometry.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } part.geometry.computeVertexNormals(); return part; };
export const facing = (part, test) => { const n = part.geometry.attributes.normal; let s = 0; for (let i = 0; i < n.count; i++) s += test(n.getX(i), n.getY(i), n.getZ(i)); return s < 0 ? flip(part) : part; };
