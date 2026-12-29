// The steel of the spring: the cut through the band, and its paint.
import * as T from 'three';
import { ease, mix } from '../../../../game/src/core/math.js';
import { BROAD, THICK } from './band.js';
const { PI, floor, max, min, sin } = Math;

// The cut through the band: [x, y, nx, ny, u]. Flat faces blued, narrow bevels ground bright. u: the column of the paint.
const w = BROAD,
  h = THICK / 2,
  e = 0.036,
  k2 = Math.SQRT1_2,
  CUT = [];
for (const s of [1, -1]) {
  CUT.push([
    [-w + e, h * s, 0, s, 0.03],
    [w - e, h * s, 0, s, 0.8],
  ]);
  CUT.push([
    [w * s, h - e, s, 0, 0.84],
    [w * s, -(h - e), s, 0, 0.93],
  ]);
  for (const q of [1, -1])
    CUT.push([
      [(w - e) * s, h * q, s * k2, q * k2, 0.975],
      [w * s, (h - e) * q, s * k2, q * k2, 0.975],
    ]);
}
export const FLAT = Float64Array.from(CUT.flat().flatMap((q) => q.slice(0, 4))); // the same without lists, for draw()
export const ROUND = CUT.flat(), // the points of one ring
  RIM = [
    [-w + e, h],
    [w - e, h],
    [w, h - e],
    [w, -h + e],
    [w - e, -h],
    [-w + e, -h],
    [-w, -h + e],
    [-w, h - e],
  ];

// Bright spring steel with only a breath of blue (the family's steel, not a colour of its own), scuffed along its way, worn where the edges begin. Last columns: plain side, ground edge.
export function paint() {
  const W = 128,
    H = 1024,
    D = new Uint8Array(W * H * 4);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    soft1 = Array.from({ length: 17 * 33 }, rnd);
  const cloud = (x, y) => {
      const X = (x / W) * 16,
        Y = (y / H) * 32,
        i = floor(X),
        j = floor(Y),
        a = ease(X - i),
        b = ease(Y - j),
        q = (m, n) => soft1[(n % 32) * 17 + m];
      return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b);
    },
    F = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) F[y * W + x] = 0.2 * (cloud(x, y) - 0.5);
  for (let i = 0; i < 90; i++) {
    let x = 3 + rnd() * 96;
    const y = floor(rnd() * H),
      long = 14 + rnd() * rnd() * 170,
      drift = (rnd() - 0.5) * 0.12,
      p = 0.28 + 0.6 * rnd() * rnd();
    for (let k = 0; k < long; k++) {
      x += drift;
      const f = p * sin((k / long) * PI),
        X = floor(x);
      if (X > 0 && X < 100) F[((y + k) % H) * W + X] += f;
    }
  }
  for (let y = 0; y < H; y++) {
    const a = 0.5 + 0.5 * sin(y * 0.09) * sin(y * 0.031 + 1);
    for (let x = 0; x < 100; x++) {
      const near = min(x - 3, 101 - x),
        edge = 1.4 + 5.5 * a * cloud(x, (y * 7) % H);
      F[y * W + x] += 0.85 * ease(1 - near / edge);
    }
  }
  const dark = [128, 140, 156],
    worn = [204, 207, 209],
    ground = [216, 217, 216];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4,
        f = F[y * W + x],
        g = x >= 122 ? 1 : 0;
      for (let c = 0; c < 3; c++)
        D[i + c] = g
          ? ground[c] * (0.93 + 0.5 * f)
          : x > 104
            ? dark[c] * (1.08 + 0.7 * f)
            : mix(dark[c] * (1 + min(0, f)), worn[c], min(0.9, max(0, f)));
      D[i + 3] = 255;
    }
  const t = new T.DataTexture(D, W, H);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
