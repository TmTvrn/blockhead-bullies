// Armour plates with a chamfer per edge, barrels made of them, lights in the seams.
import * as T from 'three';
import { V } from '../../kit/acting/pieces.js';
const { sin, cos, max } = Math;
const RAD = Math.PI / 180;
// One plate, four corners on the outside (counterclockwise from out there); after bomb/model.js.
// Edge i runs from corner i to i + 1.
function plate(b, q, thick, edges) {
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
  SEAM = { w: 0.03, turn: 0.35, gap: 0.008, worn: 0.5 };
const fold = (turn) => ({ w: 0.05, turn, gap: 0.007, worn: 0.75 });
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
