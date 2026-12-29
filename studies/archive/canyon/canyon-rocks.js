// Cast blocks for the canyon. Every block is a set of cutting planes, so its faces stay flat however
// odd its shape is. Edges get a narrow bevel, and a grid of distances gives soft shade where blocks touch.
import * as T from 'three';

const { abs, ceil, cos, max, min, sin, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
export const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// A block standing on y 0 around the middle: w wide, h high, d deep.
// lean: [left, right, front, back] how far the sides lean in per unit of height, cut: four corners [front left,
// front right, back right, back left] cut off, bias turns the cuts, brow: the same four sides broken at the top,
// roof: [x, z] slope of the top.
export function block({ w, h, d, lean = [0.05, 0.05, 0.05, 0.05], cut = [0, 0, 0, 0], bias = 0, brow = [0, 0, 0, 0], browRise = 1, roof = [0, 0] }) {
  const planes = [],
    add = (x, y, z, px, py, pz) => {
      const n = V(x, y, z).normalize();
      planes.push({ n, d: n.dot(V(px, py, pz)) });
    },
    a = w / 2,
    c = d / 2;
  add(0, -1, 0, 0, 0, 0);
  add(-roof[0], 1, -roof[1], 0, h, 0);
  const sides = [
    [-1, 0],
    [1, 0],
    [0, 1],
    [0, -1],
  ];
  sides.forEach(([x, z], i) => {
    add(x, lean[i], z, x * a, 0, z * c);
    if (brow[i]) {
      const top = h + (x * roof[0] * a + z * roof[1] * c) - brow[i] * browRise,
        inn = lean[i] * top;
      add(x * browRise, 1, z * browRise, x * (a - inn), top, z * (c - inn));
    }
  });
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([x, z], i) => {
    if (!cut[i]) return;
    const t = PI / 4 + bias * (i % 2 ? 1 : -1),
      nx = x * cos(t),
      nz = z * sin(t),
      l = (lean[x < 0 ? 0 : 1] + lean[z > 0 ? 2 : 3]) * 0.6;
    const p = V(x * a, 0, z * c).addScaledVector(V(nx, 0, nz), -cut[i] * 0.707);
    add(nx, l, nz, p.x, 0, p.z);
  });
  return planes;
}

// Corners and faces of what the planes leave over.
export function solid(planes) {
  const P = [],
    faces = planes.map((p) => ({ n: p.n, ids: [] })),
    m = new T.Matrix3(),
    N = planes.length;
  for (let i = 0; i < N; i++)
    for (let j = i + 1; j < N; j++)
      for (let k = j + 1; k < N; k++) {
        const A = planes[i],
          B = planes[j],
          C = planes[k];
        m.set(A.n.x, A.n.y, A.n.z, B.n.x, B.n.y, B.n.z, C.n.x, C.n.y, C.n.z);
        if (abs(m.determinant()) < 1e-4) continue;
        const p = V(A.d, B.d, C.d).applyMatrix3(m.invert());
        if (planes.some((q) => q.n.dot(p) > q.d + 1e-4)) continue;
        let id = P.findIndex((q) => q.distanceToSquared(p) < 1e-4);
        if (id < 0) id = P.push(p) - 1;
        for (const f of [i, j, k]) if (!faces[f].ids.includes(id)) faces[f].ids.push(id);
      }
  for (const f of faces) {
    if (f.ids.length < 3) continue;
    f.mid = f.ids.reduce((s, i) => s.add(P[i]), V(0, 0, 0)).divideScalar(f.ids.length);
    const u = V(0, 0, 0).subVectors(P[f.ids[0]], f.mid).normalize(),
      v = V(0, 0, 0).crossVectors(f.n, u),
      q = V(0, 0, 0),
      turn = new Map(f.ids.map((i) => [i, Math.atan2(q.subVectors(P[i], f.mid).dot(v), q.dot(u))]));
    f.ids.sort((x, y) => turn.get(x) - turn.get(y));
  }
  return { P, faces: faces.filter((f) => f.ids.length > 2) };
}

// Collects blocks into one mesh. `edge` is 1 on the bevels, `tone` is [paint, seed, light, 0] of the block.
export class Pile {
  pos = [];
  nor = [];
  edge = [];
  tone = [];
  index = [];
  bodies = []; // planes in the world, for the shade
  // skip(n, p): faces that nobody can ever see.
  add(planes, at, { tone = [0, 0, 1], bevel = 0.14, fine = true, skip, body = true } = {}) {
    const { P, faces } = solid(planes),
      turn = new T.Matrix3().getNormalMatrix(at),
      sides = new Map(),
      caps = P.map(() => []),
      put = (p, n, e) => {
        this.pos.push(p.x, p.y, p.z);
        this.nor.push(n.x, n.y, n.z);
        this.edge.push(e);
        this.tone.push(...tone);
        return this.pos.length / 3 - 1;
      },
      tri = (a, b, c) => this.index.push(a, b, c);
    for (const p of P) p.applyMatrix4(at);
    for (const f of faces) {
      f.n = f.n.clone().applyMatrix3(turn).normalize();
      f.mid.applyMatrix4(at);
    }
    if (body) {
      const box = new T.Box3().setFromPoints(P);
      this.bodies.push({ box, planes: faces.map((f) => ({ n: f.n, d: f.n.dot(f.mid) })) });
    }
    for (const f of faces) {
      if (f.n.y < -0.9 || skip?.(f.n, f.mid)) continue;
      const L = f.ids.length,
        e = f.ids.map((q, i) => V(0, 0, 0).subVectors(P[f.ids[(i + 1) % L]], P[q]).normalize()),
        inward = e.map((x) => V(0, 0, 0).crossVectors(f.n, x)),
        room = min(...f.ids.map((q, i) => inward[i].dot(V(0, 0, 0).subVectors(f.mid, P[q])))),
        b1 = min(bevel, room * 0.4),
        b2 = min(b1 + bevel, room * 0.8),
        ring = (r, k) =>
          f.ids.map((q, i) => {
            const m0 = inward[(i + L - 1) % L],
              m1 = inward[i],
              s = r / max(0.25, 1 + m0.dot(m1));
            return put(V(0, 0, 0).addVectors(m0, m1).multiplyScalar(s).add(P[q]), f.n, k);
          }),
        r1 = ring(b1, fine ? 1 : 0),
        r2 = fine ? ring(b2, 0) : r1;
      for (let i = 0; i < L; i++) {
        const j = (i + 1) % L,
          p = f.ids[i],
          q = f.ids[j],
          key = p < q ? `${p},${q}` : `${q},${p}`;
        if (fine) (tri(r1[i], r1[j], r2[j]), tri(r1[i], r2[j], r2[i]));
        if (i > 1) tri(r2[0], r2[i - 1], r2[i]);
        if (sides.has(key)) {
          const [c, o] = sides.get(key);
          tri(r1[j], r1[i], c);
          tri(r1[j], c, o);
        } else sides.set(key, [r1[j], r1[i]]);
        caps[p].push({ v: r1[i], n: f.n });
      }
    }
    for (const c of caps) {
        if (c.length < 3) continue;
        const n = c.reduce((s, x) => s.add(x.n), V(0, 0, 0)).normalize(),
          u = c[0].n.clone().addScaledVector(n, -n.dot(c[0].n)).normalize(),
          v = V(0, 0, 0).crossVectors(n, u);
        c.sort((x, y) => Math.atan2(x.n.dot(v), x.n.dot(u)) - Math.atan2(y.n.dot(v), y.n.dot(u)));
        for (let i = 2; i < c.length; i++) tri(c[0].v, c[i - 1].v, c[i].v);
      }
    return { P, faces };
  }
  geometry() {
    const g = new T.BufferGeometry(),
      set = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a, n));
    set('position', this.pos, 3);
    set('normal', this.nor, 3);
    set('edge', this.edge, 1);
    set('tone', this.tone, 3);
    g.setIndex(this.index);
    return g;
  }
}

// Distance to the nearest block, -1 to 3 units, in a grid: the shader looks a little way out from a face and
// sees how much is in the way.
export function nearness(bodies, lo, hi, cell) {
  const n = ['x', 'y', 'z'].map((k) => ceil((hi[k] - lo[k]) / cell)),
    data = new Uint8Array(n[0] * n[1] * n[2]).fill(255),
    span = V(...n).multiplyScalar(cell);
  for (const { box, planes } of bodies) {
    const r = ['x', 'y', 'z'].map((k, i) => [max(0, ((box.min[k] - 3 - lo[k]) / cell) | 0), min(n[i] - 1, ceil((box.max[k] + 3 - lo[k]) / cell))]);
    for (let k = r[2][0]; k <= r[2][1]; k++)
      for (let j = r[1][0]; j <= r[1][1]; j++)
        for (let i = r[0][0]; i <= r[0][1]; i++) {
          const x = lo.x + (i + 0.5) * cell,
            y = lo.y + (j + 0.5) * cell,
            z = lo.z + (k + 0.5) * cell;
          let s = -1;
          for (const p of planes) {
            const e = p.n.x * x + p.n.y * y + p.n.z * z - p.d;
            if (e > s) s = e;
            if (s > 3) break;
          }
          const q = i + n[0] * (j + n[1] * k),
            b = min(255, max(0, (s + 1) * 63.75));
          if (b < data[q]) data[q] = b;
        }
  }
  const t = new T.Data3DTexture(data, ...n);
  Object.assign(t, { format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, unpackAlignment: 1, needsUpdate: true });
  return { uNear: { value: t }, uNearLo: { value: lo.clone() }, uNearSpan: { value: span } };
}
