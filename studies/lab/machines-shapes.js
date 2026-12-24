// Turned, swept and boxed solids for the machines. Many parts go into one mesh; every
// vertex knows its tint, whether it sits on an edge, how its plastic wall lies, and
// which pulse of slime shakes it.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const { cos, sin, min, max, abs, PI, tan, acos, hypot } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
const SIZES = { position: 3, normal: 3, color: 3, edge: 1, shade: 1, way: 4, sort: 3, beat: 4, uv: 2 };

// A line of corners [x, y] with every inner corner turned into a short arc: [x, y, edge].
export function round(line, r = 0.06, n = 2) {
  const out = [];
  line.forEach((p, i) => {
    const a = line[i - 1],
      b = line[i + 1],
      want = p[2] ?? r;
    if (!a || !b || !want) return void out.push([p[0], p[1], 0]);
    const la = hypot(a[0] - p[0], a[1] - p[1]),
      lb = hypot(b[0] - p[0], b[1] - p[1]),
      u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la],
      v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb],
      half = acos(max(-1, min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    if (half > PI / 2 - 0.02) return void out.push([p[0], p[1], 0]);
    const t = min(want / tan(half), la * 0.48, lb * 0.48);
    for (let k = 0; k <= n; k++) {
      // Close enough to an arc: a quadratic curve pulled toward its corner.
      const s = k / n,
        w = 0.8 * 2 * s * (1 - s),
        q = (1 - s) ** 2 + w + s * s,
        A = (1 - s) ** 2 / q,
        B = (s * s) / q;
      out.push([p[0] + u[0] * t * A + v[0] * t * B, p[1] + u[1] * t * A + v[1] * t * B, want < 0.4 ? 1 : 0]);
    }
  });
  return out;
}
// A path in space with rounded bends, in small steps.
export function bend(points, r = 1, step = 0.35) {
  const out = [points[0].clone()];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i],
      a = points[i - 1].clone().sub(p),
      b = points[i + 1].clone().sub(p),
      la = a.length(),
      lb = b.length();
    a.normalize();
    b.normalize();
    const half = a.angleTo(b) / 2;
    if (half > PI / 2 - 0.02) {
      out.push(p.clone());
      continue;
    }
    const t = min(r / tan(half), la * 0.49, lb * 0.49),
      R = t * tan(half),
      c = a.clone().add(b).normalize().multiplyScalar(R / sin(half)).add(p),
      s = a.clone().multiplyScalar(t).add(p).sub(c),
      e = b.clone().multiplyScalar(t).add(p).sub(c),
      ang = s.angleTo(e),
      n = max(4, Math.ceil(ang / 0.13));
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      out.push(s.clone().multiplyScalar(sin((1 - f) * ang) / sin(ang)).addScaledVector(e, sin(f * ang) / sin(ang)).add(c));
    }
  }
  out.push(points.at(-1).clone());
  const fine = [out[0]];
  for (let i = 1; i < out.length; i++) {
    const n = max(1, Math.ceil(out[i].distanceTo(out[i - 1]) / step));
    for (let k = 1; k <= n; k++) fine.push(out[i - 1].clone().lerp(out[i], k / n));
  }
  return fine;
}
// Puts something that stands along y at `at`, along `dir`.
export const stand = (at, dir = V(0, 1, 0), turn = 0) => {
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
  if (turn) q.multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), turn));
  return new T.Matrix4().compose(at, q, V(1, 1, 1));
};

export class Bag {
  // `fine`: how many of the asked segments around a part to use.
  constructor(fine = 1) {
    this.fine = fine;
    this.a = Object.fromEntries(Object.keys(SIZES).map((k) => [k, []]));
    this.index = [];
    this.coarse = [];
  }
  // Where the next part begins, and: move everything from there on away from an eye without changing how it looks from there.
  get mark() {
    return this.a.position.length / 3;
  }
  push(from, eye, k) {
    const { position: p, beat: b, sort } = this.a;
    for (let i = from; i < p.length / 3; i++)
      for (let c = 0; c < 3; c++) {
        const e = [eye.x, eye.y, eye.z][c];
        p[i * 3 + c] = e + (p[i * 3 + c] - e) * k;
        if (b[i * 4 + 3] >= 0) b[i * 4 + c] = e + (b[i * 4 + c] - e) * k;
      }
  }
  // o: tint, at (matrix), metal, rough, glow, k (inner wall by outer), axis, beat [center, run], flip
  add(pos, index, extra, o, coarse = []) {
    const base = this.a.position.length / 3;
    for (const i of coarse) this.coarse.push(base + i);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setIndex(index);
    if (o.at) g.applyMatrix4(o.at);
    g.computeVertexNormals();
    this.geo(g, o, extra);
    g.dispose();
    return this;
  }
  geo(g, o, extra) {
    const { a } = this,
      base = a.position.length / 3,
      p = g.attributes.position,
      n = g.attributes.normal,
      c = new T.Color(o.tint ?? '#ffffff'),
      ax = o.axis ?? (o.at ? V(0, 1, 0).transformDirection(o.at) : V(0, 1, 0));
    for (let i = 0; i < p.count; i++) {
      const e = extra?.(i) ?? {},
        x = e.axis ?? ax,
        t = e.tint ?? c,
        b = e.beat ?? o.beat;
      a.position.push(p.getX(i), p.getY(i), p.getZ(i));
      a.normal.push(n.getX(i), n.getY(i), n.getZ(i));
      a.color.push(t.r, t.g, t.b);
      a.edge.push(e.edge ?? 0);
      a.shade.push(e.shade ?? o.shade ?? 0);
      a.way.push(x.x, x.y, x.z, e.k ?? o.k ?? 0.86);
      a.sort.push(e.metal ?? o.metal ?? 0, e.rough ?? o.rough ?? 0, e.glow ?? o.glow ?? 0);
      a.uv.push(...(e.uv ?? [0, 0]));
      if (b) a.beat.push(b[0].x, b[0].y, b[0].z, b[1]);
      else a.beat.push(0, 0, 0, -1);
    }
    if (g.index) for (const i of g.index.array) this.index.push(base + i);
    else for (let i = 0; i < p.count; i++) this.index.push(base + i);
  }
  // Something only the shadow map sees.
  low(g) {
    const keep = this.index.length;
    this.geo(g, {});
    this.coarse.push(...this.index.splice(keep));
    return this;
  }
  // A coarse net over a grid of rows and segments.
  net(rows, seg) {
    const out = [],
      dj = max(1, Math.floor(seg / 8));
    for (let i = 0; i < rows - 1; ) {
      const e = min(rows - 1, i + (rows > 6 ? 2 : 1));
      for (let j = 0; j < seg; j += dj) {
        const k = j + 2 * dj > seg ? seg : j + dj,
          a = i * seg + j,
          b = i * seg + (k % seg),
          c = e * seg + j,
          d = e * seg + (k % seg);
        out.push(a, c, b, b, c, d);
        if (k === seg) break;
      }
      i = e;
    }
    return out;
  }
  // Turned around y. `line` from round(); `square` bends the circle toward a square.
  lathe(line, seg, o) {
    seg = o.lift ? seg : max(8, Math.round((seg * this.fine) / 4) * 4);
    const pos = [],
      idx = [],
      m = line.length;
    for (const [r, y] of line)
      for (let j = 0; j < seg; j++) {
        const t = (j / seg) * 2 * PI + (o.square ? PI / 4 : 0),
          c = cos(t),
          s = sin(t),
          q = o.square ? 1 / (abs(c) ** o.square + abs(s) ** o.square) ** (1 / o.square) : 1;
        pos.push(r * c * q, o.lift ? o.lift(t, r, y) : y, r * s * q);
      }
    for (let i = 0; i < m - 1; i++)
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg,
          a = i * seg + j,
          b = i * seg + k,
          c = a + seg,
          d = b + seg;
        if (line[i][0] > 1e-5) idx.push(a, c, b);
        if (line[i + 1][0] > 1e-5) idx.push(b, c, d);
      }
    return this.add(pos, idx, (i) => ({ edge: line[(i / seg) | 0][2], shade: line[(i / seg) | 0][3], ...o.each?.(line[(i / seg) | 0], ((i % seg) / seg) * 2 * PI) }), o, this.net(m, seg));
  }
  // A round pipe along a path. With `fill` it is the slime inside: cut off at that height (-1 to 1).
  tube(path, r, seg, o = {}) {
    seg = max(8, Math.round((seg * this.fine) / 2) * 2);
    const n = path.length,
      pos = [],
      idx = [],
      axis = [],
      along = [],
      up = V(),
      side = V();
    let run = o.run ?? 0;
    for (let i = 0; i < n; i++) {
      const t = path[min(n - 1, i + 1)].clone().sub(path[max(0, i - 1)]).normalize();
      if (!i) up.copy(o.up ?? (abs(t.y) > 0.9 ? V(0.3, 0, -1) : V(0, 1, 0)));
      up.addScaledVector(t, -up.dot(t)).normalize();
      side.crossVectors(t, up);
      axis.push(t);
      if (i) run += path[i].distanceTo(path[i - 1]) * (o.back ? -1 : 1);
      along.push(run);
      const R = typeof r === 'function' ? r(i / (n - 1), run) : r;
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * 2 * PI,
          x = sin(a) * R;
        let y = -cos(a) * R;
        if (o.fill !== undefined) {
          const h = (o.fill + 0.06 * sin(run * 2.3) + 0.04 * sin(run * 5.1 + 1)) * R + abs(x) ** 4 * 0.12 / R ** 3;
          y = y > h ? h + (y - h) * 0.06 : y;
        }
        pos.push(path[i].x + side.x * x + up.x * y, path[i].y + side.y * x + up.y * y, path[i].z + side.z * x + up.z * y);
      }
      if (i < n - 1)
        for (let j = 0; j < seg; j++) {
          const k = (j + 1) % seg,
            a = i * seg + j,
            b = i * seg + k;
          idx.push(a, a + seg, b, b, a + seg, b + seg);
        }
    }
    if (o.cap)
      for (const i of [0, n - 1])
        for (let j = 1; j < seg - 1; j++) idx.push(i * seg, i * seg + (i ? j + 1 : j), i * seg + (i ? j : j + 1));
    return this.add(pos, idx, (i) => ({ axis: axis[(i / seg) | 0], beat: [path[(i / seg) | 0], along[(i / seg) | 0]], uv: [along[(i / seg) | 0], (i % seg) / seg] }), o, this.net(n, seg));
  }
  box(w, h, d, r, at, o = {}) {
    const g = new RoundedBoxGeometry(w, h, d, o.fine ?? 1, r),
      n = g.attributes.normal,
      e = Array.from({ length: n.count }, (_, i) => (max(abs(n.getX(i)), abs(n.getY(i)), abs(n.getZ(i))) < 0.99 ? 1 : 0));
    if (o.front) {
      // Drop what faces away from the hall.
      const keep = [], pos = g.attributes.position, A = V(), B = V(), C = V();
      const ix = g.index?.array ?? Array.from({ length: pos.count }, (_, i) => i);
      for (let i = 0; i < ix.length; i += 3) {
        A.fromBufferAttribute(pos, ix[i]);
        B.fromBufferAttribute(pos, ix[i + 1]).sub(A);
        C.fromBufferAttribute(pos, ix[i + 2]).sub(A);
        if (B.cross(C).normalize().z > 0.1) keep.push(ix[i], ix[i + 1], ix[i + 2]);
      }
      g.setIndex(keep);
    }
    g.applyMatrix4(at);
    this.geo(g, { ...o, at }, (i) => ({ edge: e[i], ...(o.k ? { k: e[i] ? 2 + (o.lip ?? 0.4) : o.k, axis: V(0, 0, 0) } : {}) }));
    g.dispose();
    return this;
  }
  // The domed head of a Phillips screw, lying on y 0 of `at`.
  screw(r, at, fine = 1) {
    const seg = 48 * fine | 0,
      rings = 13 * fine | 0,
      pos = [],
      tint = [],
      idx = [],
      chrome = new T.Color('#b4afc0'),
      pit = new T.Color('#1c1722'),
      sm = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j < seg; j++) {
        const u = i / rings,
          a = (j / seg) * 2 * PI,
          x = cos(a) * u,
          z = sin(a) * u,
          arm = (p, q) => (1 - sm(0.07, 0.15, abs(p))) * (1 - sm(0.36, 0.46, abs(q))),
          c = max(arm(x, z), arm(z, x));
        pos.push(x * r, r * (0.52 * Math.sqrt(max(0, 1 - u * u * 0.98)) - 0.06 - 0.2 * c), z * r);
        tint.push(chrome.clone().lerp(pit, c * 0.9));
      }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < seg; j++) {
        const k = (j + 1) % seg,
          a = i * seg + j,
          b = i * seg + k;
        idx.push(a, b, a + seg, b, b + seg, a + seg);
      }
    return this.add(pos, idx, (i) => ({ tint: tint[i] }), { at, metal: 0.95, rough: 0.0 });
  }
  build(names) {
    const g = new T.BufferGeometry();
    for (const k of ['position', 'normal', ...names]) g.setAttribute(k, new T.Float32BufferAttribute(this.a[k], SIZES[k]));
    g.setIndex(this.index.concat(this.coarse));
    g.setDrawRange(0, this.index.length);
    g.userData = { full: this.index.length, coarse: this.coarse.length };
    return g;
  }
}
