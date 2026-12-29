// Solids for the magnet and its crane: hollow boxes of sheet metal with real holes, turned parts, swept parts.
// Everything lands in one mesh. Each vertex knows its color, its material, the joint it hangs on, how much of an
// edge it is and how tucked in it lies. Faces are laid out in pixels of the picture, cast onto their planes.
import * as T from 'three';
import { SHOT, ray } from './place.js';

const { cos, sin, min, max, abs, PI, hypot, floor, ceil, sqrt } = Math;
export const V = (x, y, z) => new T.Vector3(x, y, z);
const EYE = V(0, SHOT.eye, 0);
export const PLATE = 0,
  BRASS = 1,
  RED = 2,
  POLE = 3,
  BULB = 4;
export const PAINT = {
  steel: { tint: '#33405c', metal: 0.25, rough: 0.46, sort: PLATE, wear: 0.9 },
  dark: { tint: '#1f2235', metal: 0.25, rough: 0.55, sort: PLATE, wear: 0.4 },
  leg: { tint: '#8c2020', metal: 0.1, rough: 0.5, sort: PLATE },
  brass: { tint: '#bd7f1c', metal: 0.6, rough: 0.34, sort: BRASS },
  gold: { tint: '#e6a02a', metal: 0.55, rough: 0.34, sort: BRASS },
  oldBrass: { tint: '#99680f', metal: 0.45, rough: 0.42, sort: BRASS },
  rope: { tint: '#b89078', metal: 0.3, rough: 0.6, sort: BRASS },
  red: { tint: '#8e0410', metal: 0.05, rough: 0.3, sort: RED },
  pole: { tint: '#74626a', metal: 0.5, rough: 0.42, sort: POLE },
  foot: { tint: '#97601a', metal: 0.8, rough: 0.36, sort: POLE },
  core: { tint: '#0a070c', metal: 0, rough: 1, sort: 5 },
  bulb: { tint: '#ffb040', metal: 0, rough: 0.3, sort: BULB },
};
for (const p of Object.values(PAINT)) p.color = new T.Color(p.tint);

// A frame at `o` with x along `x` and z along `z` (z wins).
export function frame(o, x, z) {
  z = z.clone().normalize();
  x = x.clone().addScaledVector(z, -x.dot(z)).normalize();
  return new T.Matrix4().makeBasis(x, V().crossVectors(z, x), z).setPosition(o);
}
export const turned = (o, y, x = 0, z = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'YXZ')).setPosition(o);
const mul = (a, b) => new T.Matrix4().multiplyMatrices(a, b);
export const move = (m, x, y, z) => mul(m, new T.Matrix4().makeTranslation(x, y, z));
// Where the picture's pixel lies on the plane z = 0 of a frame, in that plane's own x and y.
export function onto(m, px, py) {
  const inv = m.clone().invert(),
    a = EYE.clone().applyMatrix4(inv),
    b = ray(px, py, 1).applyMatrix4(inv).sub(a),
    t = -a.z / b.z;
  return [a.x + b.x * t, a.y + b.y * t, t]; // t is the depth
}
export const ring = (r, n, x = 0, y = 0, from = 0) => Array.from({ length: n }, (_, i) => [x + r * cos(from + (i / n) * 2 * PI), y + r * sin(from + (i / n) * 2 * PI)]);

export class Kit {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.tint = [];
    this.kind = [];
    this.edge = [];
    this.bone = [];
    this.index = [];
    this.coarse = [];
    this.now = 0;
  }
  on(bone) {
    this.now = bone;
    return this;
  }
  put(m, x, y, z, nx, ny, nz, edge, paint) {
    const p = V(x, y, z).applyMatrix4(m),
      n = V(nx, ny, nz).transformDirection(m),
      c = paint.color;
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.tint.push(c.r, c.g, c.b);
    this.kind.push(paint.metal, paint.rough, paint.sort);
    this.edge.push(edge > 0 ? edge * (paint.wear ?? 1) : edge);
    this.bone.push(this.now);
    return this.pos.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.index.push(a, b, c, a, c, d);
  }
  // A flat face on z = 0 of `m`, seen from +z. Its rim rolls over half a bevel and meets its neighbor there.
  sheet(m, line, paint, { holes = [], deep = 0.12, bevel = 0.035, band = 0.05, n = 12 } = {}) {
    const loops = [line, ...holes.map(([x, y, r, k = n, flat = 1]) => ring(r, k, 0, 0, k < 6 ? 0 : 0.2).map((q) => [x + q[0], y + q[1] * flat]))].map((l, h) => {
        const L = l.map(([x, y]) => new T.Vector2(x, y));
        if (T.ShapeUtils.isClockWise(L) !== h > 0) L.reverse();
        const k = L.length,
          out = L.map((p, i) => {
            const q = L[(i + 1) % k],
              d = hypot(q.x - p.x, q.y - p.y) || 1;
            return [(q.y - p.y) / d, (p.x - q.x) / d];
          }),
          mid = L.map((_, i) => {
            const a = out[(i + k - 1) % k],
              b = out[i],
              w = 1 / max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
            return [(a[0] + b[0]) * w, (a[1] + b[1]) * w];
          });
        return { L, k, mid, inset: (w) => L.map((p, i) => new T.Vector2(p.x - mid[i][0] * w, p.y - mid[i][1] * w)) };
      }),
      inner = [];
    loops.forEach((l, h) => {
      const soft = h ? bevel * 0.6 : bevel, // holes have a finer rim
        r1 = l.inset(soft),
        r2 = l.inset(soft + (h ? 0.022 : band)),
        a = r1.map((p) => this.put(m, p.x, p.y, 0, 0, 0, 1, h ? 0.62 : 1, paint)),
        b = r2.map((p) => this.put(m, p.x, p.y, 0, 0, 0, 1, 0, paint));
      l.r2 = r2;
      inner.push(...b);
      const rows = [];
      if (h) {
        const wall = (z, e) => l.L.map((p, i) => this.put(m, p.x, p.y, z, l.mid[i][0], l.mid[i][1], 0, e, paint));
        rows.push(wall(-soft, 0.5), wall(-deep, -0.6));
      } else {
        const lip = l.inset(bevel * 0.3);
        rows.push(lip.map((p, i) => this.put(m, p.x, p.y, -bevel * 0.3, l.mid[i][0] * 0.7, l.mid[i][1] * 0.7, 0.75, 1, paint)));
      }
      for (let i = 0; i < l.k; i++) {
        const j = (i + 1) % l.k;
        this.quad(a[i], a[j], b[j], b[i]);
        let up = a;
        for (const r of rows) {
          this.quad(r[i], r[j], up[j], up[i]);
          up = r;
        }
      }
    });
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(loops[0].r2, loops.slice(1).map((l) => l.r2))) this.index.push(inner[i], inner[j], inner[k]);
    return this;
  }
  // A hollow slab: the outline `line` on top (z = 0 of `m`), `h` thick. `top`, `under` and `sides[i]` may hold
  // { holes, bolts, paint } in pixels: [px, py, radius in pixels, corners] and [px, py, radius in pixels, style].
  slab(m, line, h, paint, o = {}) {
    const L = line.map((p) => new T.Vector2(p[0], p[1])),
      flip = T.ShapeUtils.isClockWise(L);
    if (flip) L.reverse();
    const face = (f, poly, q = {}) => {
      if (q === null) return;
      const holes = (q.holes ?? []).map(([x, y, r, k]) => {
        if (q.own) return [x, y, r, k, q.flat];
        const [u, v, d] = onto(f, x, y);
        return [u, v, (r * d) / SHOT.f, k, q.flat];
      });
      this.sheet(f, poly, q.paint ?? paint, { ...o, holes, deep: q.deep ?? o.deep });
      for (const [x, y, r, style = 'bolt', p = PAINT.brass] of q.bolts ?? []) {
        const [u, v, d] = q.own ? [x, y, SHOT.f] : onto(f, x, y);
        this[style](move(f, u, v, 0), (r * d) / SHOT.f, p);
      }
    };
    face(m, L.map((p) => [p.x, p.y]), o.top);
    if (h > 0.35 && !o.open) this.core(m, L, h, (o.deep ?? 0.12) + 0.01);
    if (o.under !== null) face(mul(m, new T.Matrix4().makeRotationX(PI).setPosition(0, 0, -h)), L.map((p) => [p.x, -p.y]), o.under);
    L.forEach((p, i) => {
      const q = L[(i + 1) % L.length],
        d = V(q.x - p.x, q.y - p.y, 0),
        w = d.length(),
        out = V(d.y, -d.x, 0),
        f = mul(m, frame(V(p.x, p.y, 0), d, out)),
        k = flip ? (2 * L.length - 2 - i) % L.length : i;
      face(f, [[0, -h], [w, -h], [w, 0], [0, 0]], o.sides === null ? null : o.sides?.[k]);
    });
    return this;
  }
  // A black filling behind the holes, so that nobody looks right through.
  core(m, L, h, gap) {
    const mid = L.reduce((s, p) => s.add(p), new T.Vector2()).divideScalar(L.length),
      P = L.map((p) => {
        const d = p.clone().sub(mid);
        return d.setLength(max(0.05, d.length() - gap * 1.5)).add(mid);
      }),
      k = L.length,
      lay = (z, n) => P.map((p) => this.put(m, p.x, p.y, z, 0, 0, n, 0, PAINT.core)),
      a = lay(-gap, 1),
      b = lay(gap - h, -1);
    for (const [x, y, z] of T.ShapeUtils.triangulateShape(P, [])) this.index.push(a[x], a[y], a[z], b[x], b[z], b[y]);
    for (let i = 0; i < k; i++) this.quad(b[i], b[(i + 1) % k], a[(i + 1) % k], a[i]);
    return this;
  }
  // A box centered on `m`, w along x, h along y, d along z. Sides: front (+z), right, back, left; top and under.
  box(m, w, h, d, paint, o = {}) {
    const f = mul(m, new T.Matrix4().makeRotationX(-PI / 2).setPosition(0, h / 2, 0));
    this.slab(f, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], h, paint, { ...o, sides: [o.front, o.right, o.back, o.left] });
    return this;
  }
  // A bar from a to b, `wide` across, `thick` along `face`.
  bar(a, b, wide, thick, face, paint, o = {}) {
    const d = b.clone().sub(a),
      u = d.clone().normalize(),
      m = frame(a.clone().add(b).multiplyScalar(0.5), d, face.clone().addScaledVector(u, -face.dot(u)));
    return this.slab(move(m, 0, 0, thick / 2), [[-d.length() / 2, -wide / 2], [d.length() / 2, -wide / 2], [d.length() / 2, wide / 2], [-d.length() / 2, wide / 2]], thick, paint, o);
  }
  // Turned around z of `m`: [radius, z, edge].
  lathe(m, line, n, paint) {
    const rows = line.map(([r, z, e = 0], i) => {
      const p = line[max(0, i - 1)],
        q = line[min(line.length - 1, i + 1)],
        nr = -(p[1] - q[1]),
        nz = p[0] - q[0],
        l = hypot(nr, nz) || 1;
      return Array.from({ length: n }, (_, k) => {
        const a = (k / n) * 2 * PI;
        return this.put(m, cos(a) * r, sin(a) * r, z, (cos(a) * nr) / l, (sin(a) * nr) / l, nz / l, e, paint);
      });
    });
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n,
          [a, b, c, d] = [rows[i - 1][k], rows[i - 1][j], rows[i][j], rows[i][k]];
        if (line[i - 1][0] > 1e-5) this.index.push(a, b, c);
        if (line[i][0] > 1e-5) this.index.push(a, c, d);
      }
    return this;
  }
  // Sharp shoulders with a narrow bevel: corners [r, z], from the back to the front.
  wheel(m, line, n, paint, b = 0.035) {
    const out = [];
    line.forEach(([r, z], i) => {
      const p = line[i - 1],
        q = line[i + 1];
      if (!p || !q) return void out.push([r, z, 0]);
      for (const [o, first] of [[p, true], [q, false]]) {
        const l = hypot(o[0] - r, o[1] - z),
          at = (w) => [r + ((o[0] - r) / l) * w, z + ((o[1] - z) / l) * w],
          k = min(b, l * 0.3),
          two = [[...at(k * 2.2), 0], [...at(k), 0.7]];
        out.push(...(first ? two : two.reverse()));
      }
    });
    // Each corner is lit by the flats beside it, not by the average over the whole slope.
    return this.lathe(m, out, n, paint);
  }
  bolt(m, r, paint) {
    return this.lathe(m, [[r, -0.05], [r, 0.22 * r, 0.4], [0.9 * r, 0.34 * r, 1], [0.64 * r, 0.38 * r], [0.6 * r, 0.42 * r, 0], [0.58 * r, 0.72 * r, 0.6], [0.44 * r, 0.86 * r, 1], [0, 0.9 * r]], r > 0.2 ? 18 : 10, paint);
  }
  // The big brass buttons of the ramp: a collar and a thick, soft head.
  button(m, r, paint) {
    this.wheel(m, [[r, -0.1], [r, 0.42 * r], [0.7 * r, 0.42 * r]], 26, PAINT.oldBrass, 0.05);
    return this.lathe(m, [[0.8 * r, 0.3 * r], [0.82 * r, 0.8 * r, 0.3], [0.78 * r, 0.95 * r, 1], [0.66 * r, 1.03 * r, 1], [0.58 * r, 1.04 * r], [0.2 * r, 1.08 * r], [0.15 * r, 1.0 * r, -0.5], [0, 1.0 * r]], 26, paint);
  }
  bulb(m, r) {
    this.lathe(m, [[1.35 * r, -0.05], [1.35 * r, 0.3 * r, 1], [1.05 * r, 0.42 * r, 1], [1.0 * r, 0.2 * r, -0.4]], 14, PAINT.oldBrass);
    return this.lathe(m, [[r, 0.1 * r], [0.93 * r, 0.42 * r], [0.7 * r, 0.7 * r], [0.38 * r, 0.88 * r], [0, 0.94 * r]], 14, PAINT.bulb);
  }
  // A hexagonal nut or a long bush, standing along z of `m`, with a hole right through.
  nut(m, r, long, paint, hole = 0.5) {
    const h = [[0, 0, r * hole, 12]],
      q = { holes: h, own: true, deep: long / 2 };
    return this.slab(move(m, 0, 0, long / 2), ring(r, 6), long, paint, { top: q, under: q, open: true, bevel: r * 0.1, band: r * 0.03 });
  }
  // Strands laid around each other.
  rope(a, b, r, paint, turns = 3) {
    const m = frame(a, V(1, 0, 0), b.clone().sub(a)),
      long = a.distanceTo(b),
      N = ceil(turns * 9),
      K = 5;
    for (let s = 0; s < 3; s++) {
      const rows = [];
      for (let i = 0; i <= N; i++) {
        const w = (i / N) * turns * 2 * PI + (s * 2 * PI) / 3,
          row = [];
        for (let k = 0; k < K; k++) {
          const q = (k / K) * 2 * PI,
            x = cos(q),
            y = sin(q);
          row.push(this.put(m, cos(w) * r * 0.52 + x * r * 0.56, sin(w) * r * 0.52 + y * r * 0.56, (i / N) * long, x, y, 0, x * cos(w) + y * sin(w) > 0.6 ? 0.5 : -0.3, paint));
        }
        rows.push(row);
      }
      for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) this.quad(rows[i][k], rows[i][(k + 1) % K], rows[i + 1][(k + 1) % K], rows[i + 1][k]);
    }
    return this;
  }
  // A plain box only the shadow map sees.
  low(m, w, h, d) {
    const g = new T.BoxGeometry(w, h, d),
      p = g.attributes.position,
      base = this.pos.length / 3;
    for (let i = 0; i < p.count; i++) this.put(m, p.getX(i), p.getY(i), p.getZ(i), 0, 1, 0, 0, PAINT.dark);
    for (const i of g.index.array) this.coarse.push(base + i);
    g.dispose();
    return this;
  }
  // How tucked in every point lies: the parts fill a grid of small cubes, and each point looks around in it.
  tucked(cell = 0.16, reach = 1.7) {
    const { pos: P, nor: N, index: I } = this,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    P.forEach((v, i) => {
      lo[i % 3] = min(lo[i % 3], v - cell * 2);
      hi[i % 3] = max(hi[i % 3], v + cell * 2);
    });
    const s = lo.map((l, i) => ceil((hi[i] - l) / cell)),
      full = new Uint8Array(s[0] * s[1] * s[2]),
      cellAt = (x, y, z) => {
        const i = floor((x - lo[0]) / cell),
          j = floor((y - lo[1]) / cell),
          k = floor((z - lo[2]) / cell);
        return i < 0 || j < 0 || k < 0 || i >= s[0] || j >= s[1] || k >= s[2] ? -1 : i + s[0] * (j + s[1] * k);
      };
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3],
        e = [0, 1, 2].map((q) => P[b + q] - P[a + q]),
        f = [0, 1, 2].map((q) => P[c + q] - P[a + q]),
        n = ceil(max(hypot(...e), hypot(...f), hypot(e[0] - f[0], e[1] - f[1], e[2] - f[2])) / (cell * 0.8));
      for (let u = 0; u <= n; u++)
        for (let v = 0; v <= n - u; v++) {
          const q = cellAt(P[a] + (e[0] * u + f[0] * v) / n, P[a + 1] + (e[1] * u + f[1] * v) / n, P[a + 2] + (e[2] * u + f[2] * v) / n);
          if (q >= 0) full[q] = 1;
        }
    }
    const R = 20,
      dirs = Array.from({ length: R }, (_, i) => {
        const y = 1 - (2 * i + 1) / R,
          r = sqrt(1 - y * y);
        return [r * cos(i * 2.39996), y, r * sin(i * 2.39996)];
      }),
      out = new Float32Array(P.length / 3);
    for (let i = 0; i < out.length; i++) {
      const q = i * 3,
        x = P[q] + N[q] * cell * 1.8,
        y = P[q + 1] + N[q + 1] * cell * 1.8,
        z = P[q + 2] + N[q + 2] * cell * 1.8;
      let hit = 0,
        sum = 0;
      for (const d of dirs) {
        const w = d[0] * N[q] + d[1] * N[q + 1] + d[2] * N[q + 2];
        if (w < 0.12) continue;
        sum += w;
        for (let r = cell; r < reach; r += cell) {
          const c = cellAt(x + d[0] * r, y + d[1] * r, z + d[2] * r);
          if (c < 0) break;
          if (full[c]) {
            hit += w * (1 - (r / reach) ** 2);
            break;
          }
        }
      }
      out[i] = hit / sum;
    }
    return out;
  }
  geometry() {
    const g = new T.BufferGeometry(),
      n = this.pos.length / 3,
      f = (name, a, k) => g.setAttribute(name, new T.Float32BufferAttribute(a, k)),
      joint = new Uint16Array(n * 4),
      weight = new Float32Array(n * 4);
    f('position', this.pos, 3);
    f('normal', this.nor, 3);
    f('tint', this.tint, 3);
    f('kind', this.kind, 3);
    f('edge', this.edge, 1);
    f('shade', this.tucked(), 1);
    this.bone.forEach((b, i) => {
      joint[i * 4] = b;
      weight[i * 4] = 1;
    });
    g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4));
    g.setIndex(this.index.concat(this.coarse));
    g.setDrawRange(0, this.index.length);
    g.userData = { full: this.index.length, coarse: this.coarse.length };
    return g;
  }
}
export { mul, abs };
