// How far it is from every spot of a pool to the next thing in it, as a picture for the shader:
// red = to the nearest thing, green = how high that is, blue = to the bank.
import * as T from 'three';
import { clamp } from './chance.js';
import { inward } from './outline.js';

const { min, max, abs, sqrt, ceil, floor } = Math;
const NO_SHORE = 900; // the height of what never sinks

// Some pictures are slimmer down there than the ground above them: a stand on a stalk, a drum on its storey, the glass of the dam.
const slim = (s) => {
  if (s.skin === 'stand' && s.depth > 3) return s.r * 0.38;
  if (s.skin === 'tower') return s.r * 0.14;
  return s.skin === 'dam' ? 0.45 : 0;
};
const standsIn = (p, lo, hi) => (s) =>
  !s.move &&
  !s.gx &&
  !s.gz &&
  s.on !== false &&
  s.skin !== 'hidden' &&
  !s.sponge &&
  s.top > lo &&
  s.top - s.depth < (lo + hi) / 2 + 0.01 &&
  inward(p, s.x, s.z) > -s.reach - 1;

function pictureOf(D, H, B, nx, nz) {
  const A = new Uint16Array(nx * nz * 4),
    half = T.DataUtils.toHalfFloat;
  for (let q = 0; q < D.length; q++) {
    A[q * 4] = half(D[q]);
    A[q * 4 + 1] = half(H[q]);
    A[q * 4 + 2] = half(B[q]);
  }
  const t = new T.DataTexture(A, nx, nz, T.RGBAFormat, T.HalfFloatType);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// o: a pool of pools.js, slime between lo and hi. A deck that only the highest slime reaches is no wall (else its shape lies on the low slime).
// Gives { picture, far(x, z) }: how far the nearest thing is.
export function survey(solids, o, lo, hi) {
  const { p, w, d } = o,
    k = clamp(sqrt(42000 / (w * d)), 1.6, 5),
    nx = ceil(w * k),
    nz = ceil(d * k),
    D = new Float32Array(nx * nz),
    H = new Float32Array(nx * nz),
    B = new Float32Array(nx * nz),
    still = solids.filter(standsIn(p, lo, hi));
  function measure(q, x, z) {
    let v = inward(p, x, z),
      t = NO_SHORE,
      b = v;
    for (const s of still) {
      if (abs(x - s.x) - s.reach > max(v, 0) || abs(z - s.z) - s.reach > max(v, 0)) continue;
      const e = s.probe(x, z) + slim(s),
        bank = s.top > hi + 0.2;
      if (bank) b = min(b, e);
      if (e < v || (e === v && s.top > t)) {
        v = e;
        t = bank ? NO_SHORE : s.top;
      }
    }
    D[q] = v;
    H[q] = t;
    B[q] = b;
  }
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++)
      measure(j * nx + i, p.x - w / 2 + ((i + 0.5) / nx) * w, p.z - d / 2 + ((j + 0.5) / nz) * d);
  return {
    picture: pictureOf(D, H, B, nx, nz),
    far: (x, z) =>
      D[
        clamp(floor(((z - p.z + d / 2) / d) * nz), 0, nz - 1) * nx +
          clamp(floor(((x - p.x + w / 2) / w) * nx), 0, nx - 1)
      ],
  };
}
