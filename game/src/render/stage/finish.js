// Flat faces and square-cut boxes in one mesh, with four spare numbers (`aux`)
// at every corner for whatever a shader wants to know there. The boss ring is
// built from these.
import * as T from 'three';

const { cos, hypot, sin } = Math;
const paints = new Map();
const paint = (hex) => {
  if (!paints.has(hex)) paints.set(hex, new T.Color(hex));
  return paints.get(hex);
};
const SIDES = [
  [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]],
  [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]],
  [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
];

export class Bin {
  constructor() {
    this.n = 0;
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.aux = [];
    this.idx = [];
  }

  // A flat polygon, corners counter-clockwise seen from the front. `aux` is one
  // set of four for all of it, or one for every corner.
  face(pts, color, aux) {
    const [a, b, c] = pts;
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const l = hypot(...n) || 1;
    const k = typeof color === 'number' ? paint(color) : color;
    const first = this.n;
    pts.forEach((p, i) => {
      this.pos.push(...p);
      this.nor.push(n[0] / l, n[1] / l, n[2] / l);
      this.col.push(k.r, k.g, k.b);
      this.aux.push(...(Array.isArray(aux[0]) ? aux[i] : aux));
      if (i > 1) this.idx.push(first, first + i - 1, first + i);
    });
    this.n += pts.length;
  }

  box(x, y, z, w, h, d, color, { yaw = 0, aux }) {
    const c = cos(yaw);
    const s = sin(yaw);
    const at = ([i, j, k]) => [x + i * w / 2 * c + k * d / 2 * s, y + j * h / 2, z - i * w / 2 * s + k * d / 2 * c];
    for (const side of SIDES) this.face(side.map(at), color, aux);
  }

  geometry() {
    const g = new T.BufferGeometry();
    const put = (name, list, n) => g.setAttribute(name, new T.Float32BufferAttribute(list, n));
    put('position', this.pos, 3);
    put('normal', this.nor, 3);
    put('color', this.col, 3);
    put('aux', this.aux, 4);
    g.setIndex(this.idx);
    return g;
  }
}
