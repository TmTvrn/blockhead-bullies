// Drawing kit for the great hall: big plain shapes that carry their own color, joined into a few meshes. Its material: materials.js.
//   const m = new Mass();  m.at(matrix)  m.ink('#6d3380', KIND.paint, glow)  m.box m.drum m.tube m.sheet m.disc    m.take() -> geometry
//   m.far = true: for things nobody comes near. Fewer sides, no cut edges on small boxes.
//   KIND: paint lacquered plastic · plates riveted wall (u along, v up in metres) · slime behind glass, bubbles rise (u round, v up) · lamp shines by itself
//         window warm glass with bars (u -1..1, v 0..1) · fall running slime (u 0..1, v metres) · lake the glowing deep
import * as T from 'three';

const { sin, cos, PI, hypot, max, min } = Math;
export const KIND = { paint: 0, plates: 1, slime: 2, lamp: 3, window: 4, fall: 5, lake: 6 };
const V = new T.Vector3();
const W = new T.Vector3();
const C = new T.Color();

export class Mass {
  constructor(far = false) {
    this.far = far;
    this.P = [];
    this.N = [];
    this.C = [];
    this.K = [];
    this.I = [];
    this.S = []; // where in I a shape begins: cells.js never cuts one
    this.m = null;
    this.lamps = [];
    this.ink('#ffffff');
  }
  at(m) {
    this.m = m ?? null;
    if (m) this.nm = new T.Matrix3().getNormalMatrix(m);
    return this;
  }
  ink(color, kind = 0, glow = 0) {
    C.set(color);
    this.c = [C.r, C.g, C.b];
    this.k = kind;
    this.g = glow;
    this.S.push(this.I.length);
    return this;
  }
  v(x, y, z, nx, ny, nz, u = 0, v = 0) {
    if (this.m) {
      V.set(x, y, z).applyMatrix4(this.m);
      W.set(nx, ny, nz).applyMatrix3(this.nm).normalize();
      this.P.push(V.x, V.y, V.z);
      this.N.push(W.x, W.y, W.z);
    } else {
      this.P.push(x, y, z);
      this.N.push(nx, ny, nz);
    }
    this.C.push(...this.c);
    this.K.push(this.k, this.g, u, v);
    return this.P.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.I.push(a, b, c, a, c, d);
  }
  // f(u, v) -> [x, y, z, U?, V?]; the side it shows is du x dv
  sheet(f, nu = 1, nv = 1) {
    this.S.push(this.I.length);
    const o = this.P.length / 3;
    const e = 1e-3;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const v = j / nv;
        const p = f(u, v);
        const a = f(min(1, u + e), v);
        const b = f(max(0, u - e), v);
        const c = f(u, min(1, v + e));
        const d = f(u, max(0, v - e));
        const ux = a[0] - b[0];
        const uy = a[1] - b[1];
        const uz = a[2] - b[2];
        const vx = c[0] - d[0];
        const vy = c[1] - d[1];
        const vz = c[2] - d[2];
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const l = hypot(nx, ny, nz) || 1;
        this.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, p[3] ?? u, p[4] ?? v);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = o + j * (nu + 1) + i;
        const r = q + nu + 1;
        this.quad(q, q + 1, r + 1, r);
      }
    return this;
  }
  // Middle and size, edges cut at `b` (bright line of light on every edge).
  box(x, y, z, w, h, d, b = 0) {
    this.S.push(this.I.length);
    if (this.far && min(w, h, d) < 1.25) b = 0;
    const X = w / 2;
    const Y = h / 2;
    const Z = d / 2;
    const face = (n, u, v) => {
      const D = [X, Y, Z];
      const ax = (a) => a.findIndex((q) => q);
      const nu = D[ax(u)] - b;
      const nv = D[ax(v)] - b;
      const nn = D[ax(n)];
      const p = (i, j) =>
        this.v(
          x + n[0] * nn + u[0] * nu * i + v[0] * nv * j,
          y + n[1] * nn + u[1] * nu * i + v[1] * nv * j,
          z + n[2] * nn + u[2] * nu * i + v[2] * nv * j,
          ...n,
          i,
          j,
        );
      this.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1));
    };
    face([1, 0, 0], [0, 0, -1], [0, 1, 0]);
    face([-1, 0, 0], [0, 0, 1], [0, 1, 0]);
    face([0, 1, 0], [1, 0, 0], [0, 0, -1]);
    face([0, -1, 0], [1, 0, 0], [0, 0, 1]);
    face([0, 0, 1], [1, 0, 0], [0, 1, 0]);
    face([0, 0, -1], [-1, 0, 0], [0, 1, 0]);
    if (b) {
      const s = Math.SQRT1_2;
      const D = [X, Y, Z];
      for (let a = 0; a < 3; a++) {
        const i = (a + 1) % 3;
        const j = (a + 2) % 3;
        for (const si of [-1, 1])
          for (const sj of [-1, 1]) {
            const q = (e, f, g) => {
              const p = [0, 0, 0];
              const n = [0, 0, 0];
              p[a] = e * (D[a] - b);
              p[i] = si * (D[i] - (f ? b : 0));
              p[j] = sj * (D[j] - (g ? b : 0));
              n[i] = si * s;
              n[j] = sj * s;
              return this.v(x + p[0], y + p[1], z + p[2], ...n);
            };
            const r = [q(-1, 0, 1), q(1, 0, 1), q(1, 1, 0), q(-1, 1, 0)];
            if (si * sj > 0) this.quad(r[3], r[2], r[1], r[0]);
            else this.quad(r[0], r[1], r[2], r[3]);
          }
      }
    }
    return this;
  }
  // Turned round the y axis: [[r, y], ...] from bottom to top, hard edges. U = angle * r, V = y.
  drum(line, n = 24, from = 0, to = 2 * PI) {
    this.S.push(this.I.length);
    if (this.far) n = max(8, Math.round(n * 0.6));
    for (let i = 0; i < line.length - 1; i++) {
      const [r0, y0] = line[i];
      const [r1, y1] = line[i + 1];
      const l = hypot(r1 - r0, y1 - y0) || 1;
      const nr = (y1 - y0) / l;
      const ny = -(r1 - r0) / l;
      const o = this.P.length / 3;
      const big = max(r0, r1);
      for (let j = 0; j <= n; j++) {
        const a = from + ((to - from) * j) / n;
        const s = sin(a);
        const c = cos(a);
        this.v(s * r0, y0, c * r0, s * nr, ny, c * nr, a * big, y0);
        this.v(s * r1, y1, c * r1, s * nr, ny, c * nr, a * big, y1);
      }
      for (let j = 0; j < n; j++) {
        const q = o + j * 2;
        // Where it ends in a point there is only half of a square.
        if (r0) this.I.push(q, q + 2, q + 3);
        if (r1) this.I.push(q, q + 3, q + 1);
      }
    }
    return this;
  }
  // A pipe through points, corners rounded with radius k (0: a sharp bend). U = round, V = length in metres.
  tube(points, r, n = 12, k = r * 2.2) {
    this.S.push(this.I.length);
    const turns = k ? (this.far ? 3 : 6) : 0;
    if (this.far) n = max(5, Math.round(n * 0.6));
    const L = [];
    const a = new T.Vector3();
    const b = new T.Vector3();
    points = points.map((p) => new T.Vector3(...p));
    L.push(points[0]);
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      a.subVectors(points[i - 1], p);
      b.subVectors(points[i + 1], p);
      const q = min(k, a.length() * 0.49, b.length() * 0.49);
      a.setLength(q).add(p);
      b.setLength(q).add(p);
      for (let j = 0; j <= turns; j++) {
        const u = turns ? j / turns : 0.5;
        L.push(
          new T.Vector3()
            .copy(a)
            .multiplyScalar((1 - u) ** 2)
            .addScaledVector(p, 2 * u * (1 - u))
            .addScaledVector(b, u * u),
        );
      }
    }
    L.push(points.at(-1));
    const t = new T.Vector3();
    const x = new T.Vector3();
    const y = new T.Vector3();
    let o = -1;
    let long = 0;
    t.subVectors(L[1], L[0]).normalize();
    x.set(0, 1, 0);
    if (Math.abs(t.y) > 0.9) x.set(1, 0, 0);
    for (let i = 0; i < L.length; i++) {
      t.subVectors(L[min(L.length - 1, i + 1)], L[max(0, i - 1)]).normalize();
      x.addScaledVector(t, -x.dot(t)).normalize();
      y.crossVectors(t, x);
      if (i) long += L[i].distanceTo(L[i - 1]);
      const q = this.P.length / 3;
      for (let j = 0; j <= n; j++) {
        const g = (j / n) * 2 * PI;
        const c = cos(g);
        const s = sin(g);
        const nx = x.x * c + y.x * s;
        const ny = x.y * c + y.y * s;
        const nz = x.z * c + y.z * s;
        this.v(L[i].x + nx * r, L[i].y + ny * r, L[i].z + nz * r, nx, ny, nz, g * r, long);
      }
      if (o >= 0) for (let j = 0; j < n; j++) this.quad(o + j, o + j + 1, q + j + 1, q + j);
      o = q;
    }
    return this;
  }
  disc(r, y = 0, n = 32, up = 1) {
    this.S.push(this.I.length);
    if (this.far) n = max(8, Math.round(n * 0.6));
    const o = this.v(0, y, 0, 0, up, 0, 0, 0);
    for (let j = 0; j <= n; j++) {
      const a = (j / n) * 2 * PI;
      this.v(sin(a) * r, y, cos(a) * r, 0, up, 0, sin(a), cos(a));
    }
    for (let j = 0; j < n; j++) {
      if (up > 0) this.I.push(o, o + 1 + j, o + 2 + j);
      else this.I.push(o, o + 2 + j, o + 1 + j);
    }
    return this;
  }
  // lamps: [[x, y, z, reach, r, g, b], ...] their light is baked into the points
  take(lamps = []) {
    const g = new T.BufferGeometry();
    const n = this.P.length / 3;
    const B = new Float32Array(n * 3);
    const { P, N, K } = this;
    for (const [lx, ly, lz, far, r, gr, b] of lamps)
      for (let i = 0; i < n; i++) {
        const dx = lx - P[i * 3];
        const dy = ly - P[i * 3 + 1];
        const dz = lz - P[i * 3 + 2];
        if (Math.abs(dx) > far || Math.abs(dy) > far || Math.abs(dz) > far) continue;
        const d = hypot(dx, dy, dz);
        if (d > far || K[i * 4] > 1) continue;
        const f =
          (1 - d / far) ** 2 *
          (0.25 + 0.75 * max(0, (dx * N[i * 3] + dy * N[i * 3 + 1] + dz * N[i * 3 + 2]) / (d || 1)));
        B[i * 3] += r * f;
        B[i * 3 + 1] += gr * f;
        B[i * 3 + 2] += b * f;
      }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('ink', new T.Float32BufferAttribute(this.C, 3));
    g.setAttribute('kind', new T.Float32BufferAttribute(K, 4));
    g.setAttribute('lit', new T.BufferAttribute(B, 3));
    g.setIndex(this.I);
    return g;
  }
}
