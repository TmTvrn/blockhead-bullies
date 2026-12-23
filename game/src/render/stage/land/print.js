// Everything printed on the valley, in one picture: two prints for the tops,
// four for the fields in the drop, and trims that run round an edge for ever.
// The picture is computed, not drawn, so it needs no page and is the same
// everywhere. A texel is a factor: 1 leaves the paint alone.
import * as T from 'three';

const { floor, hypot, min, max, round } = Math;
const SIZE = 1024;
const GUTTER = 16;

const mod = (a, n) => ((a % n) + n) % n;
const near = (u) => Math.abs(mod(u + 0.5, 1) - 0.5);

// Overlapping circles. What two of them share is a petal.
const petals = (u, v) => {
  const d = [];
  const x = mod(u * 2, 1);
  const y = mod(v * 2, 1);
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) d.push(hypot(x - i, y - j));
  d.sort((a, b) => a - b);
  return (Math.SQRT1_2 * 0.985 - d[1]) / 2;
};
// Fans, every row laid over the one behind it.
const fans = (u, v, n = 2) => {
  const y = v * n * 2;
  for (let row = floor(y) + 1; row >= floor(y) - 1; row--) {
    const x = mod(u * n + (mod(row, 2) ? 0.5 : 0), 1) - 0.5;
    const d = hypot(x, (row + 1 - y) * 0.5);
    if (d > 0.5 || row + 1 < y) continue;
    const r = d / 0.5;
    return max(min(r - 0.8, 0.93 - r), min(r - 0.36, 0.6 - r), 0.16 - r) * 0.5 / n;
  }
  return -0.1;
};
const rings = (u, v) => {
  const y = v * 2;
  const x = mod(u * 2 + (mod(floor(y), 2) ? 0.5 : 0), 1) - 0.5;
  const r = hypot(x, mod(y, 1) - 0.5) / 0.5;
  return max(min(r - 0.7, 0.9 - r), min(r - 0.3, 0.5 - r)) * 0.25;
};
const stripes = (u, v) => (0.25 - near(v * 5 + 0.09 * Math.sin(u * 2 * Math.PI))) / 5;
const dots = (u, v) => {
  const y = v * 4;
  const x = mod(u * 3 + (mod(floor(y), 2) ? 0.5 : 0), 1) - 0.5;
  return (0.3 - hypot(x, (mod(y, 1) - 0.5) * 0.75)) / 3;
};
const LAWN = [0.72, 0.85, 0.83];
const SAND = [0.88, 0.85, 0.79];
const DEEP = [0.6, 0.77, 0.82];

export const PRINT = {
  petals: { x: 0, y: 0, size: 512, of: petals, tint: LAWN },
  fans: { x: 512, y: 0, size: 512, of: fans, tint: SAND },
  fields: { x: 0, y: 512, size: 256, of: stripes, tint: DEEP },
  orchard: { x: 256, y: 512, size: 256, of: dots, tint: DEEP },
  ponds: { x: 512, y: 512, size: 256, of: rings, tint: DEEP },
  scales: { x: 768, y: 512, size: 256, of: (u, v) => fans(u, v, 2), tint: DEEP },
};

// Trims. `per` is how many of the shape fit in one turn of the texture.
// `u` counts shapes, v runs 0 at the top to 1 at the bottom.
const half = (u) => mod(u, 1) - 0.5;
export const TRIM = {
  // A cut-out edge: straight cloth above, a half circle below.
  scallop: { y: 772, h: 96, per: 8, alpha: (u, v) => (v < 0.28 ? 1 : 0.5 - hypot(half(u), (v - 0.28) * 0.66)) },
  // Seeds in the flesh, two rows, leaning on each other.
  seeds: {
    y: 876, h: 80, per: 8, tint: [0.4, 0.26, 0.3], of: (u, v) => {
      const a = (du, dv) => {
        const x = half(u + du);
        const y = (v - dv) * 0.62;
        return 0.075 - hypot(x * (1.5 - y * 3.4), y * 0.72);
      };
      return max(a(0, 0.36), a(0.5, 0.72));
    },
  },
  // Pale stitches: the thread is the paint, the cloth is the factor.
  stitch: { y: 964, h: 40, per: 8, tint: [0.42, 0.66, 0.56], of: (u, v) => -0.02 - (0.17 - hypot(max(0, Math.abs(half(u)) - 0.12), (v - 0.5) * 0.7)) },
};
const WHITE = [512, 1014];

function paint() {
  const data = new Uint8Array(SIZE * SIZE * 4).fill(255);
  const put = (x, y, k, tint, a = 255) => {
    const i = (x + y * SIZE) * 4;
    for (let c = 0; c < 3; c++) data[i + c] = round(255 * (1 - k * (1 - tint[c])));
    data[i + 3] = a;
  };
  const soft = (d, px) => min(1, max(0, d * px + 0.5));
  for (const p of Object.values(PRINT)) {
    const n = p.size - GUTTER * 2;
    for (let y = 0; y < p.size; y++) for (let x = 0; x < p.size; x++) {
      put(p.x + x, p.y + y, soft(p.of((x + 0.5 - GUTTER) / n, (y + 0.5 - GUTTER) / n), n), p.tint);
    }
  }
  const wide = SIZE / 8;
  for (const t of Object.values(TRIM)) {
    for (let y = -4; y < t.h + 4; y++) for (let x = 0; x < SIZE; x++) {
      const u = (x + 0.5) / wide;
      const v = min(1, max(0, (y + 0.5) / t.h));
      if (t.of) put(x, t.y + y, soft(t.of(u, v), wide), t.tint);
      else put(x, t.y + y, 0, [1, 1, 1], 255 * soft(t.alpha(u, v), wide));
    }
  }
  return data;
}

export function makePrint() {
  const map = new T.DataTexture(paint(), SIZE, SIZE);
  map.wrapS = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

export const plain = [WHITE[0] / SIZE, WHITE[1] / SIZE];
// Where a point of a tile lies. u and v run 0 to 1 over one tile.
export const onTile = (p, u, v) => [
  (p.x + GUTTER + u * (p.size - GUTTER * 2)) / SIZE, (p.y + GUTTER + v * (p.size - GUTTER * 2)) / SIZE,
];
export const onTrim = (t, u, v) => [u / t.per, (t.y + v * t.h) / SIZE];
