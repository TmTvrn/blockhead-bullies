// What came off the lathe and the saw: trees, coils, gears, and the round hill with a gear in it.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PAINT } from './bullies.js';
import { Toy, at, circle, cog } from './shapes.js';

const { sin, cos, PI, min, max } = Math;
const lathe = (l, n) => new T.LatheGeometry(l.map(([a, b]) => new T.Vector2(max(a, 1e-4), b)), n);
const paint = (g, hex) => {
  const c = new T.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
const LEAF = '#3f6a35', PEG = '#b0783f';
const peg = (r, h) => paint(lathe([[r, -0.14], [r, h]], 14), PEG);
// One tier: a straight cone with a round rim and a flat underside. Every corner gets its own points, so that it stays crisp.
function tier(y0, r0, y1, r1, tip, N = 28) {
  const b = 0.016, slope = Math.atan2(r0 - r1, y1 - y0), side = [], K = N > 20 ? 3 : 2;
  for (let i = 0; i <= K; i++) { const a = -PI / 2 + (i / K) * (PI / 2 + slope); side.push([r0 - b + b * cos(a), y0 + b + b * sin(a)]); }
  if (K > 2) for (let i = 1; i < 3; i++) side.push([r0 + ((r1 - r0) * i) / 3, y0 + b + ((y1 - y0 - b) * i) / 3]);
  if (tip) for (let i = 0; i <= K; i++) { const a = slope + (i / K) * (PI / 2 - slope); side.push([r1 * cos(a), y1 - r1 + r1 * sin(a)]); }
  else side.push([r1, y1]);
  return mergeGeometries([lathe(side, N), lathe([[0, y0], [r0 - b, y0]].reverse(), N)].map((g) => paint(g, LEAF)));
}
// One unit tall from the foot of the peg.
export const coneTree = (tiers) =>
  mergeGeometries(tiers === 2 ? [peg(0.13, 0.3), tier(0.262, 0.298, 0.6, 0.155), tier(0.585, 0.211, 1, 0.03, 1)] : [peg(0.12, 0.2), tier(0.16, 0.385, 0.47, 0.215, 0, 18), tier(0.44, 0.31, 0.72, 0.145, 0, 18), tier(0.69, 0.212, 1, 0.03, 1, 18)]);
export const ballTree = () => mergeGeometries([peg(0.128, 0.3), paint(new T.SphereGeometry(0.39, 24, 15).translate(0, 0.61, 0), '#617a34')]);

// A coil one unit tall; its tube is round when it is stretched to 1.9.
export function coil() {
  const pos = [], index = [], nor = [], N = 100, K = 8, r = 0.155, TURN = 4.35;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * TURN * 2 * PI - 1.2, h = min(1, max(0, (t - 0.08) / 0.84)), wide = 0.94 + 0.2 * min(1, max(0, (t - 0.7) / 0.12));
    for (let k = 0; k <= K; k++) {
      const b = (k / K) * 2 * PI, R = wide + r * cos(b);
      pos.push(cos(a) * R, h + (r / 1.9) * sin(b), sin(a) * R);
      nor.push(cos(a) * cos(b), sin(b), sin(a) * cos(b));
      if (i < N && k < K) { const q = i * (K + 1) + k; index.push(q, q + 1, q + K + 2, q, q + K + 2, q + K + 1); }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setIndex(index);
  return g;
}

// A cast gear, one unit from hub to tooth, looking along +z: four broad spokes, a bead inside the rim, a domed nut.
export function gear() {
  const t = new Toy(), B = { paint: PAINT.brass, bevel: 0.022, band: 0.025, bareSides: true }, up = at(0, 0, 0, PI / 2, 0, 0);
  t.plate(cog(20, 0.845, 1, 0.62, 0.4), -0.12, 0.12, B, [circle(0.68, 32)]);
  t.turned([[0.665, -0.12], [0.655, 0.02], [0.655, 0.13, 1], [0.675, 0.155], [0.715, 0.155], [0.735, 0.13, 1], [0.74, 0.1]].reverse(), 36, { ...B, at: up });
  for (let i = 0; i < 4; i++) t.plate([[0.2, -0.1], [0.45, -0.115], [0.6, -0.14], [0.69, -0.2], [0.69, 0.2], [0.6, 0.14], [0.45, 0.115], [0.2, 0.1]], -0.07, 0.075, { ...B, at: at(0, 0, 0, 0, 0, (i / 4) * 2 * PI) });
  t.turned([[0.3, -0.1], [0.3, 0.13, 1], [0.27, 0.165, 1], [0.15, 0.165], [0.15, 0.21], [0.14, 0.24, 1], [0.105, 0.30], [0.05, 0.325], [0, 0.33]], 26, { ...B, at: up });
  return t.geometry(false);
}

// A round hill, hollow in front where a gear of radius `r`/1.12 sits. It looks along +z, its middle is the hub.
export function loaf(r, deep) {
  const l = [[0, -deep], [r * 0.97, -deep], [r, -deep + 0.05], [r + 0.02, 0.2], [r + 0.14, 0.78], [r + 0.2, 0.86], [r + 0.3, 0.85]],
    side = new T.CatmullRomCurve3([[r + 0.3, 0.85], [r + 0.7, 0.45], [r + 1.05, -0.5], [r + 1.2, -1.9], [r + 1.0, -3.6], [r * 0.85, -5.4], [r * 0.4, -6.4], [0, -6.7]].map(([a, b]) => new T.Vector3(a, b, 0)), false, 'centripetal');
  for (const q of side.getPoints(16).slice(1)) l.push([max(0, q.x), q.y]);
  const g = lathe(l.reverse(), 72).rotateX(PI / 2), p = g.attributes.position, d = [];
  for (let i = 0; i < p.count; i++) d.push(Math.atan2(p.getY(i), p.getX(i)) * r * 0.7 + 3, p.getZ(i) * 0.9 + Math.hypot(p.getX(i), p.getY(i)) * 0.6);
  g.setAttribute('dome', new T.Float32BufferAttribute(d, 2));
  return g;
}
