// The front of his head: a cut plate with its screws, the hole somebody punched into its corner, and the face (kit/face.js) laid on it.
import * as T from 'three';
import { makeFace } from '../kit/face.js';
import { BIG } from './frame.js';
import { screw, many } from '../kit/hardware.js';
const { cos, sin, PI } = Math,
  N = 13;
export const TEAR = { x: 1.04, y: 2.93, r: 0.36 },
  FRONT = 1.7;
const V = (v) => new T.Vector3(v[0], v[1], v[2]);
// The ragged outline of the hole.
const rag = (r) =>
  Array.from({ length: N }, (_, i) => {
    const a = (i / N) * 2 * PI,
      k = 1 + 0.16 * sin(i * 5.3 + 1) + 0.08 * sin(i * 9.1);
    return [TEAR.x + r * k * cos(a), TEAR.y + r * k * sin(a)];
  });
export function headFace(b, parts, take) {
  const w = 1.6,
    y0 = 0.115,
    y1 = 3.485;
  b.plate(
    [
      [-w, y0],
      [w, y0],
      [w, y1],
      [-w, y1],
    ],
    1.46,
    FRONT,
    { bevel: 0.03, band: 0.012 },
    [rag(TEAR.r).reverse()],
  );
  take('head', 'yellow', 'face plate');
  crater(b);
  take('head', 'yellow', 'torn sheet');
  // The fourth corner lost its screw to the punch.
  parts.push(
    ...many(
      [
        [-1.33, 0.38],
        [1.33, 0.38],
        [-1.33, 3.22],
      ],
      (p, i) => screw('head', { at: [...p, FRONT], r: 0.125, spin: i * 1.1 + 0.3, washer: true, n: 14 }),
    ),
  );
  parts.push(
    ...many(
      [
        [-1.43, 1.92],
        [1.43, 1.92],
      ],
      (p, i) => screw('head', { at: [...p, FRONT], r: 0.07, spin: i, n: 12 }),
    ),
  );
  const face = makeFace('walker', { node: 'head', size: 3.2 * BIG, z: FRONT * BIG, y: 1.78 * BIG });
  parts.push(...face.parts);
  return face;
}
// Sheet metal punched in from the front: a crumpled bowl, and torn tongues that curl out over the edge.
function crater(b) {
  const facet = (...l) => {
    const [p, q, r] = l.map(V),
      n = q.clone().sub(p).cross(r.clone().sub(p)).normalize();
    b.tri(...l.map((v, i) => b.put([p, q, r][i], n, {}, v[3])));
  };
  const pts = [
      [1.02, 0.015, 0.4],
      [0.8, -0.05, 1],
      [0.52, -0.13, 0.7],
      [0.24, -0.145, 1],
    ].map(([k, z, e], j) =>
      rag(TEAR.r * k).map(([x, y], i) => [x, y, FRONT + z + (j ? 0.035 * sin(i * 7.7 + j * 2.1) : 0), e]),
    ),
    mid = [TEAR.x + 0.03, TEAR.y - 0.02, FRONT - 0.16, 0];
  for (let j = 0; j + 1 < pts.length; j++)
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N,
        [a, c, d, e] = [pts[j][i], pts[j][k], pts[j + 1][k], pts[j + 1][i]];
      if ((i + j) % 2) {
        facet(a, c, d);
        facet(a, d, e);
      } else {
        facet(a, c, e);
        facet(c, d, e);
      }
    }
  for (let i = 0; i < N; i++) {
    const p = pts[0][i],
      q = pts[0][(i + 1) % N],
      x = (p[0] + q[0]) / 2,
      y = (p[1] + q[1]) / 2,
      a = Math.atan2(y - TEAR.y, x - TEAR.x),
      l = 0.05 + 0.09 * (0.5 + 0.5 * sin(i * 3.7));
    facet(pts.at(-1)[i], pts.at(-1)[(i + 1) % N], mid);
    const t = [x + cos(a) * l, y + sin(a) * l, FRONT + 0.035 + 0.05 * (0.5 + 0.5 * sin(i * 2.3)), 1],
      lo = (v) => [v[0], v[1], FRONT - 0.01, 1],
      hi = (v) => [v[0], v[1], FRONT + 0.03, 1];
    facet(hi(p), t, hi(q));
    facet(lo(p), t, hi(p));
    facet(hi(q), t, lo(q));
    facet(lo(q), t, lo(p));
  }
}
