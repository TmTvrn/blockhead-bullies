// Slime lying on a block: a thick skin over the top with runs down the sides, and the splash it leaves on a floor.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { sin, cos, PI, max } = Math,
  rnd = (n) => {
    const v = sin(n * 127.1 + 31.7) * 43758.5453;
    return v - Math.floor(v);
  };
// Only corners and normals, no index: so that any two shapes can be joined.
export const clean = (g) => {
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  return g.index ? g.toNonIndexed() : g;
};
// Many shapes in one.
export const join = (l) => mergeGeometries(l.map(clean));
// A block with round edges.
export const block = (w, h, d, r = 0.09, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, r);
// A run of slime from (x, y, z) down by `long`, thick at its end.
export function run(x, y, z, long, r, n = 5) {
  const line = [];
  for (let i = 0; i <= 5; i++) {
    const u = [0, 0.55, 0.78, 0.88, 0.96, 1][i],
      k = u < 0.8 ? 0.62 + 0.38 * (u / 0.8) ** 3 : Math.sqrt(max(0, 1 - ((u - 0.8) / 0.2) ** 2));
    line.push(new T.Vector2(max(0.0001, r * k * 1.05), -long * u));
  }
  const g = new T.LatheGeometry(line.reverse(), n);
  g.translate(x, y, z);
  return g;
}
// The skin over a block of w x h x d with `runs` runs down its sides, `long` = how far down they get.
export function soak(w, h, d, seed = 1, runs = 6, long = 0.55) {
  const l = [block(w + 0.07, 0.13, d + 0.07, 0.06, 1).translate(0, h / 2 + 0.01, 0)];
  for (let i = 0; i < runs; i++) {
    const s = i % 4,
      u = (rnd(seed + i * 3.1) - 0.5) * 0.76,
      r = 0.055 + 0.045 * rnd(seed + i * 5.7),
      e = 0.012;
    const [x, z] =
      s === 0 ? [u * w, d / 2 + e] : s === 1 ? [w / 2 + e, u * d] : s === 2 ? [u * w, -d / 2 - e] : [-w / 2 - e, u * d];
    l.push(run(x, h / 2, z, h * (0.25 + long * rnd(seed + i * 9.3)), r));
  }
  return join(l);
}
// A flat splash of radius 1 with arms, thick at the rim.
export function splash(arms = 9, seed = 3) {
  const n = 45,
    R = [0, 0.35, 0.62, 0.8, 0.92, 1],
    H = [0.05, 0.05, 0.055, 0.075, 0.06, 0],
    P = [],
    I = [];
  for (let j = 0; j < R.length; j++)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI,
        k = 0.72 + 0.28 * Math.pow(0.5 + 0.5 * cos(a * arms + 1.3 * sin(a * 2 + seed)), 1.6),
        r = R[j] * (j > 1 ? k : 0.75);
      P.push(cos(a) * r, H[j], sin(a) * r);
    }
  for (let j = 0; j < R.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * n + i,
        b = j * n + ((i + 1) % n);
      I.push(a, b, a + n, b, b + n, a + n);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
