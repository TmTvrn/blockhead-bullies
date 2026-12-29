// The corners of a part that lie farthest out: enough to find its lowest point, whichever way it is turned.
import * as T from 'three';
const { max, min, abs, round, floor, sqrt, sin, cos } = Math;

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

// Takes corners one by one and keeps the farthest in each direction.
// `once`: of corners in the same hundredth only the first counts.
export class Farthest {
  constructor(ways, once = false) {
    this.ways = Float64Array.from(ways.flatMap((d) => [d.x, d.y, d.z]));
    this.far = new Float64Array(ways.length).fill(-1e9);
    this.points = ways.map(() => null);
    this.known = once ? new Set() : null;
  }
  add(x, y, z) {
    const { ways, far, points, known } = this;
    if (known) {
      const id = ((hundredth(x) + 8192) * 16384 + hundredth(y) + 8192) * 16384 + hundredth(z) + 8192;
      if (known.has(id)) return;
      known.add(id);
    }
    let point = null;
    for (let k = 0, i = 0; k < far.length; k++, i += 3) {
      const s = ways[i] * x + ways[i + 1] * y + ways[i + 2] * z;
      if (s > far[k]) {
        far[k] = s;
        points[k] = point ??= new T.Vector3(x, y, z);
      }
    }
  }
  // All corners of a mesh, moved by a matrix.
  addMesh(mesh, matrix) {
    const at = mesh.geometry.attributes.position,
      v = new T.Vector3();
    for (let i = 0; i < at.count; i++) {
      v.fromBufferAttribute(at, i);
      if (matrix) v.applyMatrix4(matrix);
      this.add(v.x, v.y, v.z);
    }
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
  // One per direction, in their order.
  best() {
    return this.points.filter(Boolean);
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
