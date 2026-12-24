// Tools for the hero of the opening picture. His parts are modelled the way the picture shows them: x and y are its
// pixels, z comes towards us, 1 is 100 pixels. `warp` then puts every corner into space so that it lands on its pixel.
// All solids become one mesh; `kind` tells the shader (hero-shade.js) what a part is made of.
import * as T from 'three';
import { SHOT, ray } from './place.js';

const { cos, sin, max, min, PI, sqrt } = Math;
export const AT = [230, 760, 12.9]; // the middle of the frame: a pixel, and how far away it stands
const FAR = SHOT.f / 100,
  MID = [(AT[0] - SHOT.w / 2) / 100, (SHOT.h / 2 - AT[1]) / 100];
export const warp = (p) => {
  const k = 1 - p.z / FAR;
  return p.set((p.x - SHOT.w / 200) * k - MID[0], (p.y + SHOT.h / 200) * k - MID[1], p.z);
};
export const V = (x, y, z) => new T.Vector3(x, y, z);
export const P = (x, y, z = 0) => new T.Vector3(x / 100, -y / 100, z);
export const p3 = (...a) => P(...a).toArray();
export const KIND = { black: 0, white: 1, pink: 2, steel: 3, head: 4, ink: 5, sole: 6, collar: 7, cuff: 8, spring: 9 };
export const spline = (list, n, closed = false) => {
  const c = new T.CatmullRomCurve3(list.map((q) => (q.isVector3 ? q : P(...q))), closed, 'centripetal');
  return Array.from({ length: n }, (_, i) => c.getPoint(i / (closed ? n : n - 1)));
};
export const tube = (pts, r, n = 40, k = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), n, r, k, false);
export const turned = (pts, n = 48) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(max(x, 1e-4), y)), n);
export const stand = (at, up, s = V(1, 1, 1)) => new T.Matrix4().compose(at, new T.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...up).normalize()), s);
// Rings of points sewn together, closed around.
export function loft(rings) {
  const n = rings[0].length,
    pos = [],
    uv = [],
    index = [];
  rings.forEach((r, j) => {
    for (let i = 0; i <= n; i++) (pos.push(...r[i % n].toArray()), uv.push(i / n, j / (rings.length - 1)));
    if (j)
      for (let i = 0; i < n; i++) {
        const a = (j - 1) * (n + 1) + i,
          b = a + n + 1;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const N = g.attributes.normal;
  for (let j = 0; j < rings.length; j++) {
    const a = j * (n + 1),
      b = a + n,
      v = V(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    (N.setXYZ(a, v.x, v.y, v.z), N.setXYZ(b, v.x, v.y, v.z));
  }
  return g;
}
// A round body with exactly this outline: a closed list of pixels, and how thick it is towards us. Also says how high it
// stands over a pixel.
export function dough(list, mid, deep, z = 0, n = 88) {
  const c = P(...mid),
    turn = (p) => Math.atan2(p.y - c.y, p.x - c.x),
    fine = spline(list, 720, true).map((p) => [turn(p), Math.hypot(p.x - c.x, p.y - c.y)]).sort((a, b) => a[0] - b[0]),
    reach = (a) => {
      let lo = 0, hi = fine.length - 1;
      if (a <= fine[0][0] || a >= fine[hi][0]) return fine[0][1];
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (fine[m][0] <= a) lo = m; else hi = m; }
      return fine[lo][1] + ((fine[hi][1] - fine[lo][1]) * (a - fine[lo][0])) / (fine[hi][0] - fine[lo][0] || 1);
    },
    rim = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI - PI, r = reach(a); return [cos(a) * r, sin(a) * r]; }),
    // Tighter rings toward the outline, and a little past it.
    rings = [0.004, 0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.89, 1.0, 1.1, 1.2, 1.29, 1.37, 1.44, 1.5, PI / 2, 1.66, 1.9].map((t) => rim.map(([x, y]) => V(c.x + x * sin(t), c.y + y * sin(t), z + deep * cos(t))));
  const over = (x, y) => {
    const p = P(x, y), r = Math.hypot(p.x - c.x, p.y - c.y) / reach(turn(p));
    return z + deep * sqrt(max(0, 1 - r * r));
  };
  return { solid: loft(rings), over };
}
// Collects parts into one mesh. `live` is how much a part sways, `shade(p, n)` how much light a corner gets.
export function heap() {
  const pos = [],
    nor = [],
    pix = [],
    info = [],
    uvs = [],
    index = [];
  const p = V(),
    n = V();
  return {
    add(g, kind, { live = 0, shade, out, uv } = {}) {
      const A = g.attributes,
        first = pos.length / 3,
        count = A.position.count;
      // Outside is where a part's middle is not.
      let turn = 1;
      if (out !== false) {
        g.computeBoundingBox();
        const c = g.boundingBox.getCenter(V());
        let s = 0;
        for (let i = 0; i < count; i++) s += p.fromBufferAttribute(A.position, i).sub(c).dot(n.fromBufferAttribute(A.normal, i));
        if (s < 0) turn = -1;
      }
      for (let i = 0; i < count; i++) {
        p.fromBufferAttribute(A.position, i);
        n.fromBufferAttribute(A.normal, i).multiplyScalar(turn).normalize();
        nor.push(n.x, n.y, n.z);
        pix.push(p.x * 100, -p.y * 100);
        const l = typeof live === 'function' ? live(p) : live;
        info.push(kind, shade ? (typeof shade === 'function' ? shade(p, n) : shade) : 1, l);
        const u = uv ? uv(p, n) : A.uv ? [A.uv.getX(i), A.uv.getY(i)] : [0, 0];
        uvs.push(...u);
        warp(p);
        pos.push(p.x, p.y, p.z);
      }
      if (g.index) for (const i of g.index.array) index.push(first + i);
      else for (let i = 0; i < count; i++) index.push(first + i);
    },
    mesh(material) {
      const g = new T.BufferGeometry();
      for (const [name, a, k] of [['position', pos, 3], ['normal', nor, 3], ['pix', pix, 2], ['info', info, 3], ['uv', uvs, 2]]) g.setAttribute(name, new T.Float32BufferAttribute(a, k));
      g.setIndex(index);
      return new T.Mesh(g, material);
    },
  };
}
// A cross-head screw, `r` wide, looking along `up`.
export function screw(h, at, up, r, o = {}, s) {
  const m = stand(at, up, s);
  h.add(turned([[r, -r * 0.3], [r, r * 0.06], [r * 0.93, r * 0.24], [r * 0.75, r * 0.42], [r * 0.45, r * 0.54], [0, r * 0.58]].reverse(), 24).applyMatrix4(m), KIND.steel, o);
  h.add(turned([[r * 1.2, 0.0], [r * 1.14, r * 0.03], [r * 0.95, r * 0.03]].reverse(), 24).applyMatrix4(m), KIND.ink, { ...o, out: false });
  for (const a of [o.spin ?? 0.2, (o.spin ?? 0.2) + PI / 2]) h.add(new T.BoxGeometry(r * 0.78, r * 0.12, r * 0.2).rotateY(a).translate(0, r * 0.55, 0).applyMatrix4(m), KIND.ink, o);
}
export { cos, sin, max, min, PI, sqrt };
