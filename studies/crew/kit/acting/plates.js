// Armour plates with a chamfer per edge, barrels made of them, webbed fins, lights in the seams.
import * as T from 'three';
import { Board } from '../../../bullies-v2/kit/solid.js';
import { V, mix } from './pieces.js';
const { sin, cos, max, min } = Math;
export const RAD = Math.PI / 180;
// One plate, four corners on the outside (counterclockwise from out there); after bomb/model.js.
// Edge i runs from corner i to i + 1.
export function plate(b, q, thick, edges) {
  const P = q.map((p) => (p.isVector3 ? p : V(...p))),
    n = P[2].clone().sub(P[0]).cross(P[3].clone().sub(P[1])).normalize(),
    E = P.map((p, i) => P[(i + 1) % 4].clone().sub(p).normalize()),
    M = E.map((e) => n.clone().cross(e));
  const inset = (g, deep) =>
    P.map((p, i) => {
      const h = (i + 3) % 4,
        c = M[h].dot(M[i]),
        k = 1 - c * c;
      return p
        .clone()
        .addScaledVector(M[h], (g[h] - g[i] * c) / k)
        .addScaledVector(M[i], (g[i] - g[h] * c) / k)
        .addScaledVector(n, -deep(h, i));
    });
  const low = edges.map((e) => e.gap + (e.w * (1 - cos(e.turn))) / 2),
    down = edges.map((e) => max(0.35 * e.w, (e.w * sin(e.turn)) / 2)),
    none = () => 0;
  const top = inset(
      edges.map((e, i) => low[i] + e.w),
      none,
    ),
    band = inset(
      edges.map((e, i) => low[i] + e.w + 0.07),
      none,
    ),
    rim = inset(low, (h, i) => (down[h] + down[i]) / 2),
    foot = inset(
      edges.map((e, i) => low[i] + thick * Math.tan(e.turn / 2)),
      () => thick,
    );
  const quad = (l, N, k) => {
      const v = l.map((p, i) => b.put(p, N, {}, k[i]));
      b.tri(v[0], v[1], v[2]);
      b.tri(v[0], v[2], v[3]);
    },
    side = (l) => l[1].clone().sub(l[0]).cross(l[3].clone().sub(l[0])).normalize();
  quad(band, n, [0, 0, 0, 0]);
  quad([foot[3], foot[2], foot[1], foot[0]], n.clone().negate(), [0, 0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      w = edges[i].worn,
      f = [rim[i], rim[j], top[j], top[i]],
      g = [foot[i], foot[j], rim[j], rim[i]];
    quad([top[i], top[j], band[j], band[i]], n, [w, w, 0, 0]);
    quad(f, side(f), [w, w, w, w]);
    quad(g, side(g), [0, 0, w * 0.6, w * 0.6]);
  }
}
// Edges for a plate: a free one, one along a seam, and one where the armour folds by `turn`.
export const FREE = { w: 0.055, turn: 0.9, gap: 0, worn: 1 },
  SEAM = { w: 0.03, turn: 0.35, gap: 0.008, worn: 0.5 },
  fold = (turn) => ({ w: 0.05, turn, gap: 0.007, worn: 0.75 });
// A point on a barrel lying along x; a = angle from +z up over the top.
export const spot = (x, r, a) => V(x, sin(a * RAD) * r, cos(a * RAD) * r);
// Such a barrel out of plates: stations S = [[x, r], ...], ring i, angles A.
export function barrel(b, S, A, i, thick, { left = SEAM, right = SEAM, from = FREE, to = FREE } = {}) {
  const [[x0, r0], [x1, r1]] = [S[i], S[i + 1]];
  for (let k = 0; k + 1 < A.length; k++) {
    const f = fold((A[k + 1] - A[k]) * RAD);
    plate(b, [spot(x0, r0, A[k]), spot(x1, r1, A[k]), spot(x1, r1, A[k + 1]), spot(x0, r0, A[k + 1])], thick, [
      k ? f : from,
      right,
      k + 2 < A.length ? f : to,
      left,
    ]);
  }
}
// The inside of such a barrel, seen from its axis (or its outside with out = 1), as a plain geometry.
export function lining(S, A, out = -1) {
  const P = [],
    I = [];
  for (let i = 0; i + 1 < S.length; i++)
    for (let k = 0; k + 1 < A.length; k++) {
      const n = P.length / 3;
      for (const [s, a] of [
        [i, k],
        [i + 1, k],
        [i + 1, k + 1],
        [i, k + 1],
      ])
        P.push(...spot(...S[s], A[a]).toArray());
      if (out > 0) I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      else I.push(n, n + 2, n + 1, n, n + 3, n + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// Draws a plain geometry on a board.
export const onBoard = (b, g, m) => {
  const p = g.attributes.position,
    n = g.attributes.normal,
    o = { at: m },
    k = [];
  for (let i = 0; i < p.count; i++) k.push(b.put(V().fromBufferAttribute(p, i), V().fromBufferAttribute(n, i), o, 0));
  for (let i = 0; i < g.index.count; i += 3) b.tri(k[g.index.getX(i)], k[g.index.getX(i + 1)], k[g.index.getX(i + 2)]);
};
// A light that shows in the seams: unlit, black until its color is turned up.
export const light = (g, more) => {
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0, ...more }));
  m.castShadow = m.receiveShadow = false;
  m.frustumCulled = false;
  return m;
};
const FLAT = new T.Matrix4().makeBasis(V(0, 0, 1), V(0, 1, 0), V(-1, 0, 0));
// A webbed fin: hub in the origin, ribs [[angle from straight down towards +z, length], ...], flat in y/z.
// Blue web, brass ribs with ball ends.
export function fin(
  parts,
  node,
  ribs,
  { hub = 0.3, thick = 0.1, rib = 0.13, dip = 0.8, m = new T.Matrix4(), balls = 1, pleat = 1 } = {},
) {
  const b = new Board(),
    at = m.clone().multiply(FLAT),
    p = (a, r) => [sin(a * RAD) * r, -cos(a * RAD) * r],
    line = [];
  ribs.forEach(([a, l], i) => {
    line.push(p(a, l * 0.96));
    const n = ribs[i + 1];
    if (n) {
      const q = (a + n[0]) / 2,
        d = min(l, n[1]) * dip;
      line.push(p(mix(a, n[0], 0.28), d * 1.04), p(q, d), p(mix(a, n[0], 0.72), d * 1.04));
    }
  });
  line.push(p(ribs.at(-1)[0], hub * 0.8), p(ribs[0][0], hub * 0.8));
  b.plate(line, -thick / 2, thick / 2, { at, bevel: 0.025, band: 0.05, wear: 0.45 });
  if (pleat)
    ribs.slice(1).forEach(([n], i) => {
      const a = (ribs[i][0] + n) / 2,
        l = min(ribs[i][1], ribs[i + 1][1]) * dip;
      for (const s of [-1, 1]) {
        const f = V(...p(a, hub * 1.25), s * thick * 0.4),
          e = V(...p(a, l * 0.93), s * thick * 0.4),
          w = V(cos(a * RAD), sin(a * RAD), 0);
        b.block(
          [
            f.clone().addScaledVector(w, 0.02),
            f.clone().addScaledVector(w, -0.02),
            e.clone().addScaledVector(w, 0.09),
            e.clone().addScaledVector(w, -0.09),
            f.clone().setZ(s * thick * 1.0),
            e.clone().setZ(s * thick * 1.15),
          ],
          { at, bevel: 0.012, band: 0.03, wear: 0.5 },
        );
      }
    });
  parts.push(b.take(node, 'blue', 'web'));
  for (const [a, l] of ribs) {
    const w = V(cos(a * RAD), sin(a * RAD), 0),
      pts = [];
    for (const [r, k] of [
      [hub * 0.5, 1],
      [l - rib * 0.4, 0.72],
    ]) {
      const c = V(...p(a, r));
      for (const s of [-1, 1])
        for (const z of [-1, 1])
          pts.push(
            c
              .clone()
              .addScaledVector(w, (s * rib * k) / 2)
              .setZ(z * (thick / 2 + 0.045) * (k * 0.5 + 0.5)),
          );
    }
    b.block(pts, { at, bevel: 0.022, band: 0.03 });
    if (balls) {
      const c = V(...p(a, l - rib * 0.55)).applyMatrix4(at),
        r = rib * 0.74;
      b.turned(
        [
          [0, -r],
          [r * 0.7, -r * 0.71],
          [r, 0, 0.6],
          [r * 0.7, r * 0.71],
          [0, r],
        ],
        9,
        { at: new T.Matrix4().setPosition(c) },
      );
    }
  }
  parts.push(b.take(node, 'brass', 'ribs'));
}
