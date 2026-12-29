// The outermost points of each part, so that whatever lies about really lies on the floor.
import { Farthest, cube } from '../../kit/hull.js';
const WAYS = cube(3);
export function hullsOf(J) {
  const hulls = {};
  for (const [n, j] of Object.entries(J)) {
    const far = new Farthest(WAYS);
    for (const m of j.children) if (m.isMesh && m.name !== 'face') far.addMesh(m);
    hulls[n] = far.corners().flatMap((p) => p.toArray());
  }
  return hulls;
}
// Only the height counts, so only that row of the matrix is carried down to the children.
function low4(hulls, j, a, b, c, d) {
  let y = 1e9;
  const H = hulls[j.name];
  if (H)
    for (let i = 0; i < H.length; i += 3) {
      const h = a * H[i] + b * H[i + 1] + c * H[i + 2] + d;
      if (h < y) y = h;
    }
  const l = j.children;
  for (let i = 0; i < l.length; i++) {
    const o = l[i];
    if (!o.visible || !hulls[o.name]) continue;
    o.updateMatrix();
    const m = o.matrix.elements,
      h = low4(
        hulls,
        o,
        a * m[0] + b * m[1] + c * m[2],
        a * m[4] + b * m[5] + c * m[6],
        a * m[8] + b * m[9] + c * m[10],
        a * m[12] + b * m[13] + c * m[14] + d,
      );
    if (h < y) y = h;
  }
  return y;
}
// The lowest point of everything that hangs on a joint.
export const lowest = ({ hulls }, j, { elements: m }) => low4(hulls, j, m[1], m[5], m[9], m[13]);
// Its lowest point is laid at height y.
export function rest({ hulls }, j, y) {
  j.updateMatrix();
  const m = j.matrix.elements;
  j.position.y = y - low4(hulls, j, m[1], m[5], m[9], 0);
}
