// Faceted solids whose corners were read off a picture: four corners of a face are then never quite in one plane.
// Works like Toy.block, but lets nearly flat neighbors count as one face, so that no stray edge shows.
import * as T from 'three';
import { Toy } from '../valley/shapes.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const { min, max } = Math;
export class Solid extends Toy {
  block(points, o) {
    const P = points.map((p) => (p.isVector3 ? p : V(...p))),
      F = faces(P, o.flat ?? 0.965),
      b = o.bevel ?? 0.04,
      sides = new Map(),
      caps = P.map(() => []);
    for (const f of F) {
      const L = f.ids.length,
        e = f.ids.map((q, i) => V().subVectors(P[f.ids[(i + 1) % L]], P[q]).normalize()),
        inward = e.map((d) => V().crossVectors(f.n, d).normalize()),
        mid = f.ids.reduce((s, q) => s.add(P[q]), V()).divideScalar(L),
        room = max(1e-3, min(...f.ids.map((q, i) => inward[i].dot(V().subVectors(mid, P[q]))))),
        b1 = min(b, room * 0.4),
        b2 = min(b1 + (o.band ?? b * 1.4), room * 0.8),
        ring = (w, edge) =>
          f.ids.map((q, i) => {
            const m0 = inward[(i + L - 1) % L],
              m1 = inward[i],
              k = w / max(0.3, 1 + m0.dot(m1));
            // Faces swell a little toward their corners, so that light changes across them.
            const at = V().addVectors(m0, m1).multiplyScalar(k).add(P[q]);
            return this.put(at, V().subVectors(at, mid).normalize().multiplyScalar(o.swell ?? 0.13).add(f.n).normalize(), o, edge);
          });
      const r1 = ring(b1, 1),
        r2 = ring(b2, 0);
      for (let i = 0; i < L; i++) {
        const j = (i + 1) % L;
        this.tri(r1[i], r1[j], r2[j]);
        this.tri(r1[i], r2[j], r2[i]);
        if (i > 1) this.tri(r2[0], r2[i - 1], r2[i]);
        const [p, q] = [f.ids[i], f.ids[j]],
          key = p < q ? `${p},${q}` : `${q},${p}`;
        if (sides.has(key)) {
          const [c, d] = sides.get(key);
          this.tri(r1[j], r1[i], c);
          this.tri(r1[j], c, d);
        } else sides.set(key, [r1[j], r1[i]]);
        caps[p].push({ v: r1[i], n: f.n });
      }
    }
    caps.forEach((c) => {
      if (c.length < 3) return;
      const n = c.reduce((s, x) => s.add(x.n), V()).normalize(),
        u = V().copy(c[0].n).addScaledVector(n, -n.dot(c[0].n)).normalize(),
        v = V().crossVectors(n, u);
      c.sort((x, y) => Math.atan2(x.n.dot(v), x.n.dot(u)) - Math.atan2(y.n.dot(v), y.n.dot(u)));
      for (let i = 2; i < c.length; i++) this.tri(c[0].v, c[i - 1].v, c[i].v);
    });
    return this;
  }
}
function faces(P, same) {
  // The skin of the points as triangles, then neighbors that look the same way are joined.
  const tris = [], n = P.length, a = V(), b = V();
  const mid = P.reduce((s, p) => s.add(p), V()).divideScalar(n),
    Q = P.map((p, i) => p.clone().add(V(Math.sin(i * 12.9), Math.sin(i * 78.2), Math.sin(i * 37.7)).multiplyScalar(2e-5))); // no four in one plane
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++) {
        const nor = a.subVectors(Q[j], Q[i]).cross(b.subVectors(Q[k], Q[i])).clone(), area = nor.length();
        if (area < 1e-10) continue;
        nor.divideScalar(area);
        const d = nor.dot(Q[i]);
        let lo = 0, hi = 0;
        for (let q = 0; q < n && !(lo && hi); q++) if (q !== i && q !== j && q !== k) nor.dot(Q[q]) > d ? hi++ : lo++;
        if (lo && hi) continue;
        if (nor.dot(mid) > d) nor.negate();
        const cw = a.subVectors(Q[j], Q[i]).cross(b.subVectors(Q[k], Q[i])).dot(nor) > 0;
        tris.push({ v: cw ? [i, j, k] : [i, k, j], n: nor, area, g: -1 });
      }
  const edge = new Map();
  tris.forEach((t, q) => t.v.forEach((p, i) => edge.set(p + ',' + t.v[(i + 1) % 3], q)));
  const out = [];
  [...tris.keys()].sort((x, y) => tris[y].area - tris[x].area).forEach((seed) => {
    if (tris[seed].g >= 0) return;
    const id = out.length, list = [seed], sum = tris[seed].n.clone().multiplyScalar(tris[seed].area);
    tris[seed].g = id;
    for (let q = 0; q < list.length; q++)
      tris[list[q]].v.forEach((p, i, v) => {
        const o = edge.get(v[(i + 1) % 3] + ',' + p);
        if (o === undefined || tris[o].g >= 0) return;
        if (tris[o].n.dot(tris[seed].n) < same) return;
        tris[o].g = id;
        list.push(o);
        sum.addScaledVector(tris[o].n, tris[o].area);
      });
    // Walk around the border.
    const next = new Map();
    for (const q of list) tris[q].v.forEach((p, i, v) => { const r = v[(i + 1) % 3], o = edge.get(r + ',' + p); if (o === undefined || tris[o].g !== id) next.set(p, r); });
    const ids = [];
    let p = next.keys().next().value;
    while (p !== undefined && !ids.includes(p)) (ids.push(p), (p = next.get(p)));
    out.push({ n: sum.normalize(), ids });
  });
  return out;
}
