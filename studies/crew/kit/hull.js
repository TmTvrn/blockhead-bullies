// The corners of a part that lie farthest out: enough to find its lowest point, whichever way it is turned.
import * as T from 'three';
const { max, min, abs, round, floor, ceil, sqrt, sin, cos } = Math;
const AS_IT_IS = new T.Matrix4();

// Directions through the grid points on the skin of a cube, `n` steps from its middle to a side.
export function cube(n) {
  const ways = [];
  for (let x = -n; x <= n; x++)
    for (let y = -n; y <= n; y++)
      for (let z = -n; z <= n; z++)
        if (max(abs(x), abs(y), abs(z)) === n) ways.push(new T.Vector3(x, y, z).normalize());
  return ways;
}
export const WAYS = cube(4); // 386 of them, close enough for every part

// `n` directions along a spiral from the top of a ball to its bottom, `step` = how far one turns to the next.
export const spiral = (n, step = 2.39996) =>
  Array.from({ length: n }, (_, i) => {
    const y = 1 - (2 * i + 1) / n,
      r = sqrt(1 - y * y);
    return new T.Vector3(cos(i * step) * r, y, sin(i * step) * r);
  });

// The number toFixed(2) would write, as a whole number (-0.00 is not 0.00). Writing it out for every corner takes half the search.
function hundredth(x) {
  const a = abs(x) * 100,
    close = abs(a - floor(a) - 0.5) < 1e-6, // too close to the middle to trust the product
    n = round(close ? Number(abs(x).toFixed(2)) * 100 : a);
  return x < 0 ? -n - 1 : n;
}

const BLOCK = 24 * 3, // so many numbers share one box: corners that follow each other lie close together
  SLACK = 1e-9, // more than the last digits of a sum can differ
  CLOSE_BY = [1, 9, 21, 34]; // so many directions back lies a neighbour: on the cube 1 and 9, on the spiral 21 and 34
const flat = new WeakMap(); // a list of directions -> its numbers in a row
function numbersOf(ways) {
  if (!flat.has(ways)) flat.set(ways, Float64Array.from(ways.flatMap((d) => [d.x, d.y, d.z])));
  return flat.get(ways);
}

// The middle and half the size of the box round each block of corners.
function boxesOf(at, n) {
  const boxes = new Float64Array(ceil(n / BLOCK) * 6);
  for (let from = 0, o = 0; from < n; from += BLOCK, o += 6)
    for (let a = 0; a < 3; a++) {
      let low = Infinity,
        high = -Infinity;
      for (let i = from + a, end = min(n, from + BLOCK); i < end; i += 3) {
        if (at[i] < low) low = at[i];
        if (at[i] > high) high = at[i];
      }
      boxes[o + a] = (low + high) / 2;
      boxes[o + 3 + a] = (high - low) / 2;
    }
  return boxes;
}

// Which corner of `at` (n numbers) is the farthest in each direction, the first one of equals; -1 = none.
// A block is only looked through where its box reaches farther than the best corner so far, and that is a good one from the start: the winner of a direction close by.
function search(ways, at, n) {
  const boxes = boxesOf(at, n),
    who = new Int32Array(ways.length / 3).fill(-1);
  for (let k = 0; k < who.length; k++) {
    const x = ways[k * 3],
      y = ways[k * 3 + 1],
      z = ways[k * 3 + 2],
      X = abs(x),
      Y = abs(y),
      Z = abs(z);
    let far = -1e9,
      last = -1;
    for (const step of CLOSE_BY) {
      const i = k < step ? -1 : who[k - step];
      if (i < 0) continue;
      const s = x * at[i] + y * at[i + 1] + z * at[i + 2] - SLACK;
      if (s > far) {
        far = s;
        last = i;
      }
    }
    for (let o = 0, from = 0; from < n; o += 6, from += BLOCK) {
      const most =
        x * boxes[o] + y * boxes[o + 1] + z * boxes[o + 2] + X * boxes[o + 3] + Y * boxes[o + 4] + Z * boxes[o + 5];
      if (most + SLACK <= far) continue;
      for (let i = from, end = min(n, from + BLOCK); i < end; i += 3) {
        const s = x * at[i] + y * at[i + 1] + z * at[i + 2];
        if (s > far) {
          far = s;
          last = i;
        }
      }
    }
    who[k] = last;
  }
  return who;
}

// Takes corners one by one; best() and corners() then look for the farthest in each direction.
// `once`: of corners in the same hundredth only the first counts.
export class Farthest {
  constructor(ways, once = false) {
    this.ways = numbersOf(ways);
    this.at = new Float64Array(3072);
    this.n = 0; // numbers in `at`
    this.known = once ? new Set() : null;
    this.found = null;
  }
  add(x, y, z) {
    const { known } = this;
    if (known) {
      const id = ((hundredth(x) + 8192) * 16384 + hundredth(y) + 8192) * 16384 + hundredth(z) + 8192;
      if (known.has(id)) return;
      known.add(id);
    }
    if (this.n === this.at.length) {
      const more = new Float64Array(this.n * 2);
      more.set(this.at);
      this.at = more;
    }
    this.at[this.n] = x;
    this.at[this.n + 1] = y;
    this.at[this.n + 2] = z;
    this.n += 3;
    this.found = null;
  }
  // All corners of an attribute, moved by a matrix: the sums of Vector3.applyMatrix4.
  addCorners(at, matrix = AS_IT_IS) {
    const [a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p] = matrix.elements;
    for (let q = 0; q < at.count; q++) {
      const x = at.getX(q),
        y = at.getY(q),
        z = at.getZ(q),
        w = 1 / (d * x + h * y + l * z + p);
      this.add((a * x + e * y + i * z + m) * w, (b * x + f * y + j * z + n) * w, (c * x + g * y + k * z + o) * w);
    }
  }
  addMesh(mesh, matrix) {
    this.addCorners(mesh.geometry.attributes.position, matrix);
  }
  // All meshes that hang on these joints, in the space of the first one. The matrices of the world have to be up to date.
  addJoints(J, joints, skip) {
    const back = J[joints[0]].matrixWorld.clone().invert(),
      M = new T.Matrix4();
    for (const n of joints)
      for (const m of J[n].children)
        if (m.isMesh && !skip.has(m.name)) this.addMesh(m, M.multiplyMatrices(back, m.matrixWorld));
    return this;
  }
  // One per direction, in their order. A corner that is the farthest in several is the same object each time.
  best() {
    if (this.found) return this.found.slice();
    const { ways, at, n } = this,
      made = new Map();
    this.found = [];
    for (const i of search(ways, at, n)) {
      if (i < 0) continue;
      if (!made.has(i)) made.set(i, new T.Vector3(at[i], at[i + 1], at[i + 2]));
      this.found.push(made.get(i));
    }
    return this.found.slice();
  }
  // Each corner once.
  corners() {
    return [...new Set(this.best())];
  }
}
export const cornersOf = (J, joints, skip, ways = WAYS) =>
  new Farthest(ways, true).addJoints(J, joints, skip).corners();

// The lowest y of these corners when they are turned, `low` if none is lower.
// The very sum of Vector3.applyQuaternion, without a copy of each corner.
export function lowPoint(points, { x, y, z, w }, low = 1e9) {
  for (const p of points) {
    const tx = 2 * (y * p.z - z * p.y),
      ty = 2 * (z * p.x - x * p.z),
      tz = 2 * (x * p.y - y * p.x);
    low = min(low, p.y + w * ty + z * tx - x * tz); // min and not <: a bad number has to show
  }
  return low;
}

// The six corners of a sole [half its width, heel, ball, tip]; `nose` = how wide the tip is, of the width.
export const soleCorners = ([w, heel, ball, tip], nose = 0.8) =>
  [
    [-w, heel],
    [w, heel],
    [w, ball],
    [-w, ball],
    [w * nose, tip],
    [-w * nose, tip],
  ].map(([x, z]) => new T.Vector3(x, 0, z));
