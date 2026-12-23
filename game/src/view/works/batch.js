// Many parts in one draw call. Each is still left out by itself when it is
// behind the camera or cannot throw a shadow into the picture.
import * as T from 'three';
import { dist } from '../../core/math.js';

const { hypot, floor, max, min } = Math;
const m4 = new T.Matrix4();
const at = new T.Vector3();
const spin = new T.Quaternion();
const turn = new T.Euler();
const size = new T.Vector3();

class Batch extends T.BatchedMesh {
  constructor(shapes, room, material, { cast = true, receive = true, name = '' } = {}) {
    super(max(1, room), shapes.reduce((n, g) => n + g.attributes.position.count, 0), 0, material);
    this.shapes = shapes.map((g) => this.addGeometry(g));
    this.frustumCulled = false;
    this.castShadow = cast;
    this.receiveShadow = receive;
    this.name = name;
  }
}

// Things that move. Every frame says anew where they are, how many and which.
export class Swarm extends Batch {
  constructor(shapes, room, material, more) {
    super(shapes, room, material, more);
    this.sortObjects = false;
    this.n = 0;
    this.shown = 0;
    for (let i = 0; i < room; i++) this.setVisibleAt(this.addInstance(this.shapes[0]), false);
  }

  begin() {
    this.n = 0;
  }

  put(x, y, z, s = 1, ry = 0, rx = 0, rz = 0, shape = 0) {
    const i = this.n++;
    this.setMatrixAt(i, m4.compose(at.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.setScalar(s)));
    if (this.shapes.length > 1) this.setGeometryIdAt(i, this.shapes[shape]);
    this.setVisibleAt(i, true);
  }

  end() {
    for (let i = this.n; i < this.shown; i++) this.setVisibleAt(i, false);
    this.shown = this.n;
  }
}

// Things that stand still. A big piece is cut into cubes of `cell` metres.
export class Still extends Batch {
  constructor(forge, material, { cell = 28, ...more } = {}) {
    const cubes = forge.pieces().flatMap(([from, to]) => cut(forge, from, to, cell));
    super(cubes.map((q) => forge.geometry(q.list)), cubes.length, material, more);
    this.spots = cubes.map((q) => q.spot);
    for (const id of this.shapes) this.addInstance(id);
  }

  // Leaves out what is more than `most` metres from `h` on the map. A piece is
  // there or it is not, but never half of it.
  near(h, most) {
    this.spots.forEach((o, i) => this.setVisibleAt(i, dist(o, h) < most));
  }
}

function cut({ xyz }, from, to, cell) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = from * 9; i < to * 9; i++) {
    lo[i % 3] = min(lo[i % 3], xyz[i]);
    hi[i % 3] = max(hi[i % 3], xyz[i]);
  }
  const spot = { x: (lo[0] + hi[0]) / 2, z: (lo[2] + hi[2]) / 2, r: hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2 };
  const cubes = new Map();
  for (let t = from; t < to; t++) {
    const i = t * 9;
    let key = 0;
    for (let k = 0; k < 3; k++) key = key * 1024 + floor(((xyz[i + k] + xyz[i + k + 3] + xyz[i + k + 6]) / 3 - lo[k]) / cell);
    if (!cubes.has(key)) cubes.set(key, { spot, list: [] });
    cubes.get(key).list.push(t);
  }
  return [...cubes.values()];
}
