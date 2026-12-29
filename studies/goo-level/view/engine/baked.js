// Soft shapes (goo-room/kit/shapes.js `soft`: sponges, slime, foam) are felt out on a grid, some hundred thousand depths each, and come out the same on
// every load. So build.mjs does it once (bake.js), and their skins lie packed in the page.
// None of them can be stale: they are made in the same build, and one is only taken where some depths, asked anew, say that it is this very shape.
// Any other shape is felt out here and now, as if this file did not exist.
import { BufferAttribute, BufferGeometry } from 'three';

const { abs, ceil, hypot, round } = Math;
// How the packed parts follow each other, and what each is made of. bake.js writes them in this order.
export const PARTS = {
  grids: Float32Array, // one after the other: first corner, cell, steps x y z, points of the skin, bytes of `runs`, some depths
  runs: Uint8Array, // how many steps of the grid lie outside, inside, outside ...
  spots: Uint8Array, // where in its cell a corner lies, all x, all y, all z, each as the step from the one before
  turns: Uint8Array, // normals on an octahedron: u high, v high, both low halves
  hero: Uint8Array, // not a soft shape: hero-v2/packed.js knows what it is
};
const DEPTHS = 32; // how many depths tell one shape from another; bake.js stops the build if they are too few
const GRID = 9 + DEPTHS; // numbers of one soft shape in `grids`
export const NEAR = 2e-4; // metres; another browser rounds the last digit of a sine another way

let softs = null;
export const notes = { soft: null }; // bake.js listens here: soft(call, geometry)

// A small number is one byte, a larger one several (see `put` in bake.js). `reader(bytes, at)()` gives one after the other.
const reader =
  (bytes, at = 0) =>
  () => {
    let n = 0,
      k = 0,
      b;
    do {
      b = bytes[at++];
      n |= (b & 127) << k;
      k += 7;
    } while (b > 127);
    return n;
  };

// The grid of a soft shape, counted as in shapes.js.
export const gridOf = ([lo, hi], cell) => ({
  first: lo.map((v) => v - cell),
  n: lo.map((v, i) => ceil((hi[i] - v) / cell) + 3),
});
// Some depths on the diagonals of the box: enough to tell one shape from another.
export const depthsOf = (f, { first, n }, cell) =>
  Array.from({ length: DEPTHS }, (_, i) =>
    f(...first.map((v, k) => v + n[k] * cell * (0.2 + 0.6 * (((i + 1) * [0.17, 0.39, 0.71][k]) % 1)))),
  );
// Normals: 12 bits each way on an unfolded octahedron.
const FINE = 4095;
export function fold(x, y, z) {
  const s = abs(x) + abs(y) + abs(z),
    a = x / s,
    b = z / s,
    [u, v] = y >= 0 ? [a, b] : [(1 - abs(b)) * (a < 0 ? -1 : 1), (1 - abs(a)) * (b < 0 ? -1 : 1)];
  return [round((u * 0.5 + 0.5) * FINE), round((v * 0.5 + 0.5) * FINE)];
}
function unfold(u, v, out, at) {
  let a = (u / FINE) * 2 - 1,
    b = (v / FINE) * 2 - 1;
  const y = 1 - abs(a) - abs(b);
  if (y < 0) [a, b] = [(1 - abs(b)) * (a < 0 ? -1 : 1), (1 - abs(a)) * (b < 0 ? -1 : 1)];
  const l = hypot(a, y, b);
  out[at] = a / l;
  out[at + 1] = y / l;
  out[at + 2] = b / l;
}
// The cells through which the skin runs, in the order of shapes.js, and the squares between them.
export function net(inside, [nx, ny, nz], each) {
  const id = new Int32Array(inside.length).fill(-1),
    I = [],
    row = nx,
    layer = nx * ny;
  let points = 0;
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0, a = nx * (j + ny * k); i < nx - 1; i++, a++) {
        const b = a + layer,
          all =
            inside[a] +
            inside[a + 1] +
            inside[a + row] +
            inside[a + row + 1] +
            inside[b] +
            inside[b + 1] +
            inside[b + row] +
            inside[b + row + 1];
        if (!all || all === 8) continue;
        id[a] = points;
        each(points++, i, j, k);
      }
  const square = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) I.push(a, c, b, a, d, c);
    else I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1, a = 1 + nx * (j + ny * k); i < nx - 1; i++, a++) {
        const d = inside[a];
        if (d !== inside[a + 1]) square(id[a - row - layer], id[a - layer], id[a], id[a - row], !d);
        if (d !== inside[a + row]) square(id[a - 1 - layer], id[a - 1], id[a], id[a - layer], !d);
        if (d !== inside[a + layer]) square(id[a - 1 - row], id[a - row], id[a], id[a - 1], !d);
      }
  return I;
}
function softOf(f, box, cell) {
  const grid = gridOf(box, cell),
    list = softs?.get(grid.n.join());
  if (!list) return null;
  const depths = depthsOf(f, grid, cell),
    one = list.find(
      (o) =>
        abs(o.head[3] - cell) < 1e-5 &&
        grid.first.every((v, k) => abs(o.head[k] - v) < NEAR) &&
        depths.every((d, k) => abs(o.head[GRID - DEPTHS + k] - d) < NEAR),
    );
  if (!one) return null;
  const { first, n } = grid,
    { points, spots, turns } = one,
    inside = new Uint8Array(n[0] * n[1] * n[2]),
    P = new Float32Array(points * 3),
    N = new Float32Array(points * 3);
  const next = reader(one.runs);
  for (let at = 0, isIn = false; at < inside.length; isIn = !isIn) {
    const from = at;
    at += next();
    if (isIn) inside.fill(1, from, at);
  }
  const spot = [0, 0, 0],
    way = [0, 0];
  const I = net(inside, n, (p, i, j, layer) => {
    const cellAt = [i, j, layer];
    for (let k = 0; k < 3; k++) {
      spot[k] = (spot[k] + spots[points * k + p]) & 255;
      P[p * 3 + k] = first[k] + (cellAt[k] + spot[k] / 255) * cell;
    }
    const low = turns[points * 2 + p];
    way[0] = (way[0] + turns[p]) & 255;
    way[1] = (way[1] + turns[points + p]) & 255;
    unfold((way[0] << 4) | (low >> 4), (way[1] << 4) | (low & 15), N, p * 3);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3));
  g.setAttribute('normal', new BufferAttribute(N, 3));
  g.setIndex(I);
  return g;
}
// The kit's `soft`, that looks here first.
export const quick = (soft) =>
  function (kind, name, f, box, cell = 0.06) {
    const geometry = softOf(f, box, cell);
    if (geometry) return { kind, name, geometry };
    const made = soft(kind, name, f, box, cell);
    notes.soft?.({ name, f, box, cell }, made.geometry);
    return made;
  };

// Lays the packed bytes out. Each part is as long as the first numbers say. -> the bytes of the hero
export function open(bytes) {
  const many = Object.keys(PARTS).length,
    long = new Uint32Array(bytes, 0, many),
    all = {};
  let at = many * 4;
  Object.entries(PARTS).forEach(([name, Kind], i) => {
    all[name] = new Kind(bytes, at, long[i] / Kind.BYTES_PER_ELEMENT);
    at += ceil(long[i] / 4) * 4;
  });
  softs = new Map();
  let r = 0,
    p = 0;
  for (let i = 0; i < all.grids.length; i += GRID) {
    const head = all.grids.subarray(i, i + GRID),
      points = head[7],
      n = head.subarray(4, 7).join(),
      one = {
        head,
        points,
        runs: all.runs.subarray(r, (r += head[8])),
        spots: all.spots.subarray(p, p + points * 3),
        turns: all.turns.subarray(p, (p += points * 3)),
      };
    softs.has(n) ? softs.get(n).push(one) : softs.set(n, [one]);
  }
  return all.hero;
}
