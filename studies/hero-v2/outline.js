// What the shadow pass draws of him: the same skin with a third of the triangles. A shadow is only an outline, so paint, normals and seams of the sheet
// count for nothing here. It is only a new list of corners; the corners stay, so whatever bends the skin bends its shadow.
// meshoptimizer (it comes with three.js) finds the list. Where a page may not run wasm he throws the shadow of his full skin.
import * as T from 'three';
import { MeshoptSimplifier as mesh } from 'three/addons/libs/meshopt_simplifier.module.js';

const OFF = 0.008, // how far it may be off, in rig units: 3 mm, less than one point of the finest shadow picture
  BENT = [7, 9]; // the stages of the closing glove that are furthest from the open one (POSES in hands.js, without the first): fist and bar

function lean(g, count) {
  const { array } = g.attributes.position,
    n = array.length / 3,
    same = mesh.generatePositionRemap(array, 3), // where the sheet is cut, corners lie twice: here they are one
    list = Uint32Array.from(g.index.array.subarray(0, count), (k) => same[k]),
    stages = g.morphAttributes.position,
    rules = ['ErrorAbsolute', 'Prune'];
  if (!stages) return mesh.simplify(list, array, 3, 0, OFF, rules)[0];
  // In the other stages it must not be off either: what they add to each corner counts as much as its place.
  const wide = BENT.length * 3,
    more = new Float32Array(n * wide);
  BENT.forEach((s, j) => {
    const a = stages[s].array;
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) more[i * wide + j * 3 + c] = a[i * 3 + c];
  });
  return mesh.simplifyWithAttributes(list, array, 3, more, wide, Array(wide).fill(1), null, 0, OFF, rules)[0];
}

// From now on the shadow pass sees only `index` of this mesh. `count`: how many corners of its own list throw a shadow at all.
export function shadowOf(m, index, count = Infinity) {
  const g = m.geometry,
    full = g.index;
  m.onBeforeShadow = () => {
    if (index) g.index = index;
    else g.drawRange.count = count;
  };
  m.onAfterShadow = () => {
    g.index = full;
    g.drawRange.count = Infinity;
  };
}

// The lists for all of these: [mesh, how many corners throw a shadow]. Until they are there, the full ones do.
export function outlines(list) {
  for (const [m, count] of list) shadowOf(m, null, count);
  mesh.ready.then(
    () => {
      for (const [m, count] of list) shadowOf(m, new T.BufferAttribute(lean(m.geometry, count), 1), count);
    },
    () => {},
  );
}
