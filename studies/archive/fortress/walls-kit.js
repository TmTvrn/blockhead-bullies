// Construction-toy steel for the walls: plates with rounded edges and real holes, laid out in pixels of the
// picture on any upright plane. Everything goes into one mesh. Bolts, bulbs and halos are instanced.
import * as T from 'three';
import { ray, spot } from './place.js';

const EYE = new T.Vector3(0, 1.6, 0),
  UP = new T.Vector3(0, 1, 0),
  V = (x, y, z) => new T.Vector3(x, y, z);
export const STEEL = 0,
  RED = 0.5,
  BRASS = 1,
  FLAME = 2;

// A plane to build on: u along it, v up it, w out of it.
export class Frame {
  constructor(o, w, u = V(0, 1, 0).cross(w).normalize()) {
    this.o = o;
    this.w = w.clone().normalize();
    this.u = u;
    this.v = V(0, 0, 0).crossVectors(this.w, this.u);
  }
  // From a pixel to this plane, `lift` in front of it.
  on([px, py], lift = 0) {
    const dir = ray(px, py, 1).sub(EYE),
      o = this.o.clone().addScaledVector(this.w, lift),
      p = dir.multiplyScalar(o.clone().sub(EYE).dot(this.w) / dir.dot(this.w)).add(EYE).sub(this.o);
    return [p.dot(this.u), p.dot(this.v)];
  }
  at(u, v, w = 0) {
    return this.o.clone().addScaledVector(this.u, u).addScaledVector(this.v, v).addScaledVector(this.w, w);
  }
  matrix(u, v, w, s, spin = 0) {
    const m = new T.Matrix4().makeBasis(this.u, this.v, this.w);
    m.multiply(new T.Matrix4().makeRotationZ(spin)).scale(V(s, s, s));
    return m.setPosition(this.at(u, v, w));
  }
}
export const front = (d) => new Frame(V(0, 0, -d), V(0, 0, 1));
// The upright plane through two pixels that lie at the same height y (left one first).
export const slant = (a, b, y) => {
  const p = spot(...a, y),
    q = spot(...b, y).sub(p).normalize();
  return new Frame(p, q.clone().cross(UP), q);
};
export const between = (a, b) => {
  const q = b.clone().sub(a).setY(0).normalize();
  return new Frame(a, q.clone().cross(UP), q);
};
const flat = (y) => new Frame(V(0, y, 0), UP.clone(), V(1, 0, 0));

export const row = (x0, y0, x1, y1, n, r, r1 = r) =>
  Array.from({ length: n }, (_, i) => {
    const k = n > 1 ? i / (n - 1) : 0;
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, r + (r1 - r) * k];
  });
const LOW = -9; // legs end here, deep in the mist

export class Works {
  constructor() {
    Object.assign(this, { pos: [], nor: [], col: [], edge: [], shade: [], index: [], bolts: [], bulbs: [], halos: [] });
  }
  put(F, u, v, w, n, e, o, dark = 0) {
    const p = F.at(u, v, w);
    this.pos.push(p.x, p.y, p.z);
    p.set(0, 0, 0).addScaledVector(F.u, n[0]).addScaledVector(F.v, n[1]).addScaledVector(F.w, n[2]);
    this.nor.push(p.x, p.y, p.z);
    this.col.push(o.kind ?? STEEL, o.tone ?? 1, Math.max(dark, o.dark ?? 0));
    this.edge.push(e * (o.wear ?? 1));
    this.shade.push(Math.max(dark, o.shade ?? 0));
    return this.pos.length / 3 - 1;
  }
  tri(...a) {
    this.index.push(...a);
  }
  // A plate: its outline and holes in pixels (or in units of the plane with `raw`). `foot`: its lower two corners
  // go on down into the mist.
  plate(F, line, o = {}) {
    const lift = o.lift ?? 0,
      t = o.t ?? 0.5,
      b = o.b ?? 0.06,
      band = o.band ?? 0.07,
      map = (p) => (o.raw ? p : F.on(p, lift)),
      N = o.seg ?? 16,
      holes = (o.holes ?? []).map(([x, y, r]) => {
        const c = map([x, y]),
          e = o.raw ? r : Math.abs(map([x + r, y])[0] - c[0]);
        return { c, r: e };
      });
    let L = line.map(map);
    if (o.foot) {
      // The two lowest points slide down along their sides.
      const n = L.length,
        low = L.map((p, i) => [p[1], i]).sort((a, c) => a[0] - c[0]).slice(0, 2).map((q) => q[1]);
      for (const i of low) {
        const other = low.includes((i + 1) % n) ? L[(i + n - 1) % n] : L[(i + 1) % n],
          p = L[i],
          k = (LOW - F.o.y - p[1]) / (p[1] - other[1]);
        L[i] = [p[0] + (p[0] - other[0]) * k * 0.6, LOW - F.o.y];
      }
    }
    if (o.top) L = L.map(([x, y]) => [x, Math.min(y, o.top - F.o.y)]);
    L = L.map((p) => new T.Vector2(...p));
    if (T.ShapeUtils.isClockWise(L)) L.reverse();
    const m = L.length,
      out = L.map((p, i) => {
        const q = L[(i + 1) % m],
          l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        return [(q.y - p.y) / l, (p.x - q.x) / l];
      }),
      inset = (w) =>
        L.map((p, i) => {
          const a = out[(i + m - 1) % m],
            c = out[i],
            k = w / Math.max(0.35, 1 + a[0] * c[0] + a[1] * c[1]);
          return new T.Vector2(p.x - (a[0] + c[0]) * k, p.y - (a[1] + c[1]) * k);
        }),
      r1 = inset(b),
      r2 = inset(b + band),
      Z = [0, 0, 1],
      lay = (r, e) => r.map((p) => this.put(F, p.x, p.y, lift, Z, e, o)),
      A = lay(r1, 1),
      D = lay(r2, 0);
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m,
        n = [...out[i], 0],
        s = (p, w, e) => this.put(F, p.x, p.y, lift + w, n, e, o);
      this.tri(A[i], A[j], D[j], A[i], D[j], D[i]);
      const c = s(L[i], -b, 1),
        d = s(L[j], -b, 1),
        far = Math.min(t, b + band * 1.5),
        g = s(L[i], -far, 0),
        h = s(L[j], -far, 0);
      this.tri(c, d, A[j], c, A[j], A[i], g, h, d, g, d, c);
      if (t > far) {
        const e = s(L[i], -t, 0),
          f = s(L[j], -t, 0);
        this.tri(e, f, h, e, h, g);
      }
    }
    const rings = holes.map(({ c, r }) => {
      const hb = Math.min(b, r * 0.22),
        hd = o.deep ?? Math.max(0.35, r * 1.6),
        ring = (R, w, f, e, dark) =>
          Array.from({ length: N }, (_, i) => {
            const a = (i / N) * 2 * Math.PI,
              x = Math.cos(a),
              y = Math.sin(a);
            return this.put(F, c[0] + x * R, c[1] + y * R, lift + w, f(x, y), e, o, dark);
          }),
        face = () => Z,
        wall = (x, y) => [-x, -y, 0],
        top = ring(r + hb, 0, face, 0, 0),
        lip = ring(r, -hb, wall, 1, 0.15),
        low = ring(r, -hd, wall, 0, 0.9),
        mid = this.put(F, c[0], c[1], lift - hd, Z, 0, o, 1),
        end = ring(r, -hd, face, 0, 1);
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        this.tri(top[i], top[j], lip[j], top[i], lip[j], lip[i], lip[i], lip[j], low[j], lip[i], low[j], low[i], mid, end[i], end[j]);
      }
      return { ids: top.slice().reverse(), pts: Array.from({ length: N }, (_, i) => new T.Vector2(c[0] + Math.cos((i / N) * 2 * Math.PI) * (r + hb), c[1] + Math.sin((i / N) * 2 * Math.PI) * (r + hb))).reverse() };
    });
    const ids = [...D, ...rings.flatMap((r) => r.ids)];
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(r2, rings.map((r) => r.pts))) this.tri(ids[i], ids[j], ids[k]);
    return this;
  }
  // A bar between two pixels, w pixels wide, with n holes.
  bar(F, a, c, w, o = {}) {
    const p = new T.Vector2(...a),
      d = new T.Vector2(...c).sub(p),
      n = new T.Vector2(-d.y, d.x).normalize().multiplyScalar(w / 2),
      q = p.clone().add(d);
    const ends = o.holesAt ?? row(0.09, 0, 0.91, 0, o.n ?? 0, 0).map((h) => h[0]);
    return this.plate(F, [[p.x + n.x, p.y + n.y], [q.x + n.x, q.y + n.y], [q.x - n.x, q.y - n.y], [p.x - n.x, p.y - n.y]], {
      ...o,
      holes: ends.map((k) => [p.x + d.x * k, p.y + d.y * k, o.r ?? w * 0.2]),
    });
  }
  // An upright block in space: front, sides, and a top to stand on.
  box(x0, x1, y0, y1, z0, z1, o = {}) {
    const q = { t: 0.1, ...o, raw: true };
    this.plate(new Frame(V(0, 0, z1), V(0, 0, 1)), [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], q);
    this.plate(new Frame(V(x0, 0, 0), V(-1, 0, 0)), [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], q);
    this.plate(new Frame(V(x1, 0, 0), V(1, 0, 0)), [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]], q);
    return this.top([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y1, q);
  }
  top(line, y, o = {}) {
    return this.plate(flat(y), line.map(([x, z]) => [x, -z]), { t: 0.1, ...o, raw: true });
  }
  bolt(F, x, y, r, lift = 0) {
    const [u, v] = F.on([x, y], lift),
      s = Math.abs(F.on([x + r, y], lift)[0] - u);
    this.bolts.push(F.matrix(u, v, lift - 0.02, s, x));
    return this;
  }
  bulb(F, x, y, r, lift = 0, o = {}) {
    const [u, v] = F.on([x, y], lift),
      s = o.size ?? Math.abs(F.on([x + r, y], lift)[0] - u);
    this.bulbs.push(F.matrix(u, v, lift - 0.02, s, 0));
    this.halo(F.at(u, v, lift + 0.1), s * (o.halo ?? 4), s * (o.halo ?? 4), o.power ?? 0.13);
    return this;
  }
  halo(p, sx, sy, power, color = [1, 0.44, 0.1]) {
    this.halos.push({ p, sx, sy, c: color.map((x) => x * power) });
    return this;
  }
  geometry() {
    const g = new T.BufferGeometry(),
      set = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k));
    set('position', this.pos, 3);
    set('normal', this.nor, 3);
    set('color', this.col, 3);
    set('edge', this.edge, 1);
    set('shade', this.shade, 1);
    g.setIndex(this.index);
    return g;
  }
}
