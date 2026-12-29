// Small sums about lists of corners and triangles, for far.js and the files round it.
const { floor, imul, sqrt } = Math;

export const count = (g) => (g.index?.count ?? g.attributes.position?.count ?? 0) / 3;
/** All of it is drawn, nothing is held back. */
export const whole = (g) => g.drawRange.start === 0 && g.drawRange.count >= count(g) * 3;

/** The normal of the triangle a, b, c (numbers of corners in P), as long as twice its area. Written into `out`, whose length comes back. */
export function cross(P, a, b, c, out) {
  const A = a * 3;
  const B = b * 3;
  const C = c * 3;
  const ux = P[B] - P[A];
  const uy = P[B + 1] - P[A + 1];
  const uz = P[B + 2] - P[A + 2];
  const vx = P[C] - P[A];
  const vy = P[C + 1] - P[A + 1];
  const vz = P[C + 2] - P[A + 2];
  const x = uy * vz - uz * vy;
  const y = uz * vx - ux * vz;
  const z = ux * vy - uy * vx;
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return sqrt(x * x + y * y + z * z);
}

/** One number for a cell of space. */
export const cellName = (x, y, z) => imul(x, 73856093) ^ imul(y, 19349663) ^ imul(z, 83492791);

const CELLS = 2000; // per unit: corners closer than this are one
const SHIFT = 0.2371; // an odd one: round numbers never fall on the border between two cells, where a seam would tear

/** Corners at the same place with the same tag (and only those) become one. -> { of: corner -> place, first: place -> corner, n } */
export function weldCorners(P, tag, n = P.length / 3) {
  let size = 1;
  while (size < n * 2) size *= 2;
  const table = new Int32Array(size).fill(-1);
  const of = new Int32Array(n);
  const first = new Int32Array(n);
  const cell = new Int32Array(n * 3);
  for (let i = 0; i < n * 3; i++) cell[i] = floor(P[i] * CELLS + SHIFT);
  let places = 0;
  for (let i = 0; i < n; i++) {
    const x = cell[i * 3];
    const y = cell[i * 3 + 1];
    const z = cell[i * 3 + 2];
    const t = tag ? tag[i] : 0;
    let h = cellName(x, y, z) ^ imul(t, 2654435761);
    h = (h ^ (h >>> 15)) & (size - 1);
    for (;;) {
      const place = table[h];
      if (place < 0) {
        table[h] = places;
        first[places] = i;
        of[i] = places++;
        break;
      }
      const f = first[place];
      if (cell[f * 3] === x && cell[f * 3 + 1] === y && cell[f * 3 + 2] === z && (!tag || tag[f] === t)) {
        of[i] = place;
        break;
      }
      h = (h + 1) & (size - 1);
    }
  }
  return { of, first: first.subarray(0, places), n: places };
}

/** Which triangles hang together. -> { of: place -> part, n } */
export function partsOf(I, n) {
  const up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const top = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  for (let i = 0; i < I.length; i += 3) {
    const a = top(I[i]);
    const b = top(I[i + 1]);
    up[b] = a;
    up[top(I[i + 2])] = a;
  }
  const of = new Int32Array(n);
  const number = new Int32Array(n).fill(-1);
  let parts = 0;
  for (let i = 0; i < n; i++) {
    const t = top(i);
    if (number[t] < 0) number[t] = parts++;
    of[i] = number[t];
  }
  return { of, n: parts };
}
