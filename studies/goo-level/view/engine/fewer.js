// The same shape with fewer triangles, never further from it than one can see. It only gives a new list of corners: the corners themselves stay and are shared by all versions.
// meshoptimizer (it comes with three.js) does it; it is a small wasm program that is ready long before the first part is built. Where a page may not run wasm: null, and chunks.js snaps corners to a grid.
import { MeshoptSimplifier as mesh } from 'three/addons/libs/meshopt_simplifier.module.js';

let ready = false;
export const prepared = mesh.ready.then(
  () => (ready = true),
  () => false,
);
// What makes the look of a corner: how many numbers it has, and how many metres one of them counts for. A normal turned by one radian counts like 3 cm.
const LOOK = { normal: [3, 0.03], edge: [1, 0.02], color: [3, 0.03] };
// Above 5 it is no wear but the metres along the wall of a basin (view/slime/basin.js): one of them is one metre.
const worn = (e) => (e > 5 ? e / LOOK.edge[1] : e);
const ERROR = 'ErrorAbsolute';
// Borders stay, so that neighbours cut from one piece always meet. From 4 cm on whole bits smaller than the error go too, and from 10 cm on (60 m away) a gap between neighbours is below a pixel.
const rulesFor = (metres) => [ERROR, ...(metres < 0.1 ? ['LockBorder'] : []), ...(metres < 0.04 ? [] : ['Prune'])];

// error: how far it may be off, in the shape's own units; size: how many metres one of them is.
// => the corners, null where next to nothing would be saved, undefined if there is no wasm
export function fewer(g, error, size = 1) {
  if (!ready) return undefined;
  const { position, ...rest } = g.attributes,
    names = Object.keys(rest);
  if (names.some((name) => !LOOK[name])) return null; // it wears something that this knows nothing about
  const n = position.count,
    wide = names.reduce((sum, name) => sum + LOOK[name][0], 0),
    look = new Float32Array(n * wide),
    weights = [];
  for (const name of names) {
    const [k, metres] = LOOK[name],
      { array } = rest[name],
      from = weights.length;
    for (let j = 0; j < k; j++) {
      weights.push(metres / size);
      for (let i = 0; i < n; i++) look[i * wide + from + j] = name === 'edge' ? worn(array[i]) : array[i * k + j];
    }
  }
  const [index] = mesh.simplifyWithAttributes(
    new Uint32Array(g.index.array),
    position.array,
    3,
    look,
    wide,
    weights,
    null,
    0,
    error,
    rulesFor(error * size),
  );
  return index.length < g.index.count * 0.85 ? index : null;
}
