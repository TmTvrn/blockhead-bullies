// The hall in one draw: its shapes stand in cells, and for every picture the graphics card gets the list of the cells that are in it, near ones first.
// Far cells are drawn with fewer triangles. meshoptimizer finds them (as in view/engine/fewer.js, which does not know what a point of the hall wears);
// they share the points of the fine ones. Drawn after everything else, because the level hides most of the hall: what is hidden is then never painted.
import * as T from 'three';
import { MeshoptSimplifier as mesh } from 'three/addons/libs/meshopt_simplifier.module.js';
import { makeSeen } from '../../view/engine/seen.js';

const { floor, max } = Math;
const CELL = 26; // metres
// From so many metres on, on the highest quality, the shape may be so many metres off: about a pixel.
const FAR = [
  [55, 0.04, ['LockBorder']],
  [95, 0.09, []],
];
// How many metres one of the numbers of a point counts for: normal, color, light of the lamps, place in the pattern.
const LOOK = [0.04, 0.04, 0.04, 0.05, 0.05, 0.05, 0.04, 0.04, 0.04, 0.1, 0.1];
export const LAST = 9; // place in the list of what is drawn: view/engine/kit.js ends at 2; what one sees through has a list of its own

let ready = false;
mesh.ready.then(
  () => (ready = true),
  () => {},
);
const seen = makeSeen();
const eye = new T.Vector3();

// The corners of the same shapes with fewer triangles.
function fewer(g, error, rules) {
  const { position, normal, ink, lit, kind } = g.attributes;
  const n = position.count;
  const wide = LOOK.length;
  const look = new Float32Array(n * wide);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      look[i * wide + k] = normal.array[i * 3 + k];
      look[i * wide + 3 + k] = ink.array[i * 3 + k];
      look[i * wide + 6 + k] = lit.array[i * 3 + k];
    }
    look[i * wide + 9] = kind.array[i * 4 + 2];
    look[i * wide + 10] = kind.array[i * 4 + 3];
  }
  const all = ['ErrorAbsolute', ...rules];
  return mesh.simplifyWithAttributes(g.index.array, position.array, 3, look, wide, LOOK, null, 0, error, all)[0];
}

// Which cell each point belongs to. A shape is never cut; one that is longer than a cell is a cell of its own.
function sortIntoCells(m) {
  const { P, I } = m;
  const cells = [];
  const byPlace = new Map();
  const cellOf = new Int32Array(P.length / 3);
  const at = new T.Vector3();
  const starts = [...new Set([0, ...m.S])].filter((s) => s < I.length);
  starts.forEach((from, k) => {
    const to = starts[k + 1] ?? I.length;
    const box = new T.Box3();
    for (let i = from; i < to; i++) box.expandByPoint(at.fromArray(P, I[i] * 3));
    const s = box.getSize(at);
    const place =
      max(s.x, s.y, s.z) > CELL
        ? `long ${k}`
        : [0, 1, 2].map((j) => floor((box.min.getComponent(j) + box.max.getComponent(j)) / 2 / CELL)).join();
    if (!byPlace.has(place)) {
      byPlace.set(place, cells.length);
      cells.push({ box: new T.Box3(), at: [], d: 0 });
    }
    const c = byPlace.get(place);
    cells[c].box.union(box);
    for (let i = from; i < to; i++) cellOf[I[i]] = c;
  });
  return { cells, cellOf };
}

// Lays the triangles of `corners` into `I` cell by cell, and notes in every cell where they begin and how many corners they have.
function lay(cells, cellOf, corners, I, from) {
  const many = new Uint32Array(cells.length);
  for (let i = 0; i < corners.length; i += 3) many[cellOf[corners[i]]] += 3;
  const next = [];
  cells.forEach((c, k) => {
    next.push(from);
    c.at.push([from * 4, many[k]]);
    from += many[k];
  });
  for (let i = 0; i < corners.length; i += 3) {
    const k = cellOf[corners[i]];
    for (let j = 0; j < 3; j++) I[next[k]++] = corners[i + j];
  }
  return from;
}

// three.js takes it for its own BatchedMesh (as view/engine/herd.js does), but nothing here needs a matrix of its own.
class Cells extends T.Mesh {
  constructor(geometry, material, cells, ctx) {
    super(geometry, material);
    const n = cells.length;
    Object.assign(this, {
      isBatchedMesh: true,
      frustumCulled: false,
      matrixAutoUpdate: false,
      renderOrder: LAST,
      cells,
      ctx,
      _matricesTexture: null,
      _indirectTexture: null,
      _colorsTexture: null,
      _multiDrawStarts: new Int32Array(n),
      _multiDrawCounts: new Int32Array(n),
      _multiDrawCount: 0,
    });
  }
  onBeforeRender(r, s, camera) {
    const { cells } = this;
    seen.look(camera);
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const c of cells) c.d = c.box.distanceToPoint(eye);
    // They change places seldom, so putting each where it belongs is next to no work.
    for (let i = 1; i < cells.length; i++) {
      const c = cells[i];
      let j = i;
      for (; j > 0 && cells[j - 1].d > c.d; j--) cells[j] = cells[j - 1];
      cells[j] = c;
    }
    let n = 0;
    for (const c of cells) {
      if (!seen.box(c.box)) continue;
      const [from, many] = c.at[FAR.findLastIndex(([metres]) => c.d >= metres * this.ctx.detail) + 1];
      if (!many) continue;
      this._multiDrawStarts[n] = from;
      this._multiDrawCounts[n++] = many;
    }
    this._multiDrawCount = n;
  }
}

// m: a Mass, lamps: those whose light is baked into it.
export function cellsOf(ctx, m, lamps, material) {
  const g = m.take(lamps);
  const { cells, cellOf } = sortIntoCells(m);
  const versions = [g.index.array];
  for (const [, error, rules] of FAR) versions.push(ready ? fewer(g, error, rules) : g.index.array);
  const I = new Uint32Array(versions.reduce((sum, v) => sum + v.length, 0));
  let from = 0;
  for (const v of versions) from = lay(cells, cellOf, v, I, from);
  g.setIndex(new T.BufferAttribute(I, 1));
  return new Cells(g, material, cells, ctx);
}
