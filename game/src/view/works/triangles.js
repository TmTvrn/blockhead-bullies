// A list of coloured triangles that grows, with a place to stand (`push` and
// `pop`), and that bakes down to one shape for one material.
import * as T from 'three';

const { hypot } = Math;

const tints = new Map();
const tint = (hex) => {
  let c = tints.get(hex);
  if (!c) tints.set(hex, c = new T.Color(hex));
  return c;
};
const step = new T.Matrix4();
const spin = new T.Quaternion();
const turn = new T.Euler();
const at = new T.Vector3();
const size = new T.Vector3();

// What a triangle takes up in each of the lists.
const LISTS = [['position', 'xyz', Float32Array, 3], ['normal', 'nrm', Float32Array, 3], ['color', 'rgb', Float32Array, 3], ['whole', 'whole', Uint8Array, 1]];

export class Triangles {
  constructor(room = 2048) {
    this.n = 0;
    // Set while something is made that must never thin out before the lens.
    this.solid = false;
    this.marks = [0];
    this.grow(room);
    this.m = new T.Matrix4();
    this.stack = [];
  }

  grow(room) {
    this.room = room;
    for (const [, k, Kind, each] of LISTS) {
      const next = new Kind(room * 3 * each);
      if (this[k]) next.set(this[k]);
      this[k] = next;
    }
  }

  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(step.compose(at.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.setScalar(s)));
    return this;
  }

  pop() {
    this.m = this.stack.pop();
    return this;
  }

  // What comes now is another piece (see Still in batch.js).
  next() {
    if (this.n > this.marks.at(-1)) this.marks.push(this.n);
  }

  // From which triangle to which.
  pieces() {
    this.next();
    return this.marks.slice(1).map((to, i) => [this.marks[i], to]);
  }

  tri(col, a, b, d) {
    if (this.n === this.room) this.grow(this.room * 2);
    const { xyz, nrm, rgb } = this;
    const e = this.m.elements;
    this.whole.fill(this.solid ? 1 : 0, this.n * 3, this.n * 3 + 3);
    const i = this.n++ * 9;
    let j = i;
    for (const q of [a, b, d]) {
      xyz[j++] = e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12];
      xyz[j++] = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13];
      xyz[j++] = e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14];
    }
    const ux = xyz[i + 3] - xyz[i];
    const uy = xyz[i + 4] - xyz[i + 1];
    const uz = xyz[i + 5] - xyz[i + 2];
    const vx = xyz[i + 6] - xyz[i];
    const vy = xyz[i + 7] - xyz[i + 1];
    const vz = xyz[i + 8] - xyz[i + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const l = hypot(nx, ny, nz) || 1;
    const c = tint(col);
    for (let k = i; k < i + 9; k += 3) {
      nrm[k] = nx / l;
      nrm[k + 1] = ny / l;
      nrm[k + 2] = nz / l;
      rgb[k] = c.r;
      rgb[k + 1] = c.g;
      rgb[k + 2] = c.b;
    }
  }

  quad(col, a, b, d, e) {
    this.tri(col, a, b, d);
    this.tri(col, a, d, e);
  }

  // Everything, or only the triangles with these numbers.
  geometry(only) {
    const g = new T.BufferGeometry();
    for (const [name, k, Kind, each] of LISTS) {
      const w = each * 3;
      let list = this[k];
      if (only) {
        list = new Kind(only.length * w);
        only.forEach((from, i) => {
          for (let j = 0; j < w; j++) list[i * w + j] = this[k][from * w + j];
        });
      } else list = list.slice(0, this.n * w);
      g.setAttribute(name, new T.BufferAttribute(list, each));
    }
    g.computeBoundingSphere();
    return g;
  }

  mesh(material, { cast = true, receive = true } = {}) {
    const m = new T.Mesh(this.geometry(), material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}
