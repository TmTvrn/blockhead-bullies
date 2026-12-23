// Turns many small coloured pieces into one mesh. Everything that lives in the
// valley is baked here: Hums, plants, animals and Old Oom.
import * as T from 'three';

const { PI, sin, cos, max, floor, hypot, round } = Math;
const v = new T.Vector3();
const c = new T.Color();
const near = (a) => round(a * 1e3);

export class Bake {
  constructor() {
    this.pos = [];
    this.col = [];
    this.m = new T.Matrix4();
    this.stack = [];
  }

  at(x, y, z, o, fn) {
    if (typeof o === 'function') {
      fn = o;
      o = {};
    }
    const { rx = 0, ry = 0, rz = 0, s = 1 } = o;
    const size = Array.isArray(s) ? s : [s, s, s];
    this.stack.push(this.m.clone());
    this.m.multiply(new T.Matrix4().compose(
      new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(...size),
    ));
    fn(this);
    this.m = this.stack.pop();
    return this;
  }

  spin(n, fn, turn = 0) {
    for (let i = 0; i < n; i++) this.at(0, 0, 0, { ry: turn + i * 2 * PI / n }, (b) => fn(b, i));
    return this;
  }

  vertex(p, colour) {
    v.set(p[0], p[1], p[2]).applyMatrix4(this.m);
    this.pos.push(v.x, v.y, v.z);
    c.setHex(colour);
    this.col.push(c.r, c.g, c.b);
  }

  tri(a, b, d, colour) {
    this.vertex(a, colour);
    this.vertex(b, colour);
    this.vertex(d, colour);
    return this;
  }

  quad(a, b, d, e, colour) {
    return this.tri(a, b, d, colour).tri(a, d, e, colour);
  }

  // A turned shape. Rings are [radius, height, colour of the band that ends
  // here, wave in and out, wave up and down]. `per` slices share a colour.
  lathe(rings, n = 12, { waves = 0, per = 1, turn = 0, flat = 1 } = {}) {
    const at = (q, i) => {
      const a = turn + i * 2 * PI / n;
      const w = waves ? cos(waves * i * 2 * PI / n) : 0;
      const r = q[0] * (1 + (q[3] || 0) * w);
      return [r * sin(a), q[1] + (q[4] || 0) * w, r * cos(a) * flat];
    };
    for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) {
      const a = rings[j - 1];
      const b = rings[j];
      const colour = Array.isArray(b[2]) ? b[2][floor(i / per) % b[2].length] : b[2];
      if (a[0] === 0) this.tri(at(a, i), at(b, i + 1), at(b, i), colour);
      else if (b[0] === 0) this.tri(at(a, i), at(a, i + 1), at(b, i), colour);
      else this.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), colour);
    }
    return this;
  }

  // A pipe through points. Radius and colour may follow the way along it.
  tube(points, r, colour, { n = 6, seg = 8, caps = true } = {}) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const { normals, binormals } = curve.computeFrenetFrames(seg, false);
    const width = typeof r === 'function' ? r : () => r;
    const paint = typeof colour === 'function' ? colour : () => colour;
    let last = null;
    for (let j = 0; j <= seg; j++) {
      const o = curve.getPointAt(j / seg);
      const ring = Array.from({ length: n }, (_, i) => {
        const a = i * 2 * PI / n;
        const x = width(j / seg) * cos(a);
        const y = width(j / seg) * sin(a);
        const p = normals[j];
        const q = binormals[j];
        return [o.x + p.x * x + q.x * y, o.y + p.y * x + q.y * y, o.z + p.z * x + q.z * y];
      });
      if (last) for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        this.quad(last[i], last[k], ring[k], ring[i], paint((j - 0.5) / seg));
      }
      if (caps && (j === 0 || j === seg)) for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        if (j) this.tri(ring[i], ring[k], [o.x, o.y, o.z], paint(1));
        else this.tri(ring[k], ring[i], [o.x, o.y, o.z], paint(0));
      }
      last = ring;
    }
    return this;
  }

  ball(x, y, z, r, colour, fine = 1) {
    const s = Array.isArray(r) ? r : [r, r, r];
    const g = new T.IcosahedronGeometry(1, fine).attributes.position;
    const paint = typeof colour === 'function' ? colour : () => colour;
    for (let i = 0; i < g.count; i += 3) {
      const p = [0, 1, 2].map((k) => [x + g.getX(i + k) * s[0], y + g.getY(i + k) * s[1], z + g.getZ(i + k) * s[2]]);
      this.tri(...p, paint((p[0][1] + p[1][1] + p[2][1]) / 3));
    }
    return this;
  }

  box(x, y, z, w, h, d, colour) {
    const g = new T.BoxGeometry(w, h, d).toNonIndexed().attributes.position;
    for (let i = 0; i < g.count; i += 3) this.tri(...[0, 1, 2].map((k) => [x + g.getX(i + k), y + g.getY(i + k), z + g.getZ(i + k)]), colour);
    return this;
  }

  // A curved leaf from the origin along +z. Points are [z, y, half width, colour].
  petal(points, { thick = 0.05, rim, cup = 0, under } = {}) {
    let last = null;
    for (const [z, y, w, colour] of points) {
      const row = [[-w, y + cup * w, z], [0, y, z], [w, y + cup * w, z]];
      const low = (p) => [p[0] * 0.9, p[1] - thick, p[2]];
      if (last) {
        for (let i = 0; i < 2; i++) {
          this.quad(row[i], row[i + 1], last[i + 1], last[i], colour);
          this.quad(low(last[i]), low(last[i + 1]), low(row[i + 1]), low(row[i]), under ?? colour);
        }
        this.quad(last[0], low(last[0]), low(row[0]), row[0], rim ?? colour);
        this.quad(low(last[2]), last[2], row[2], low(row[2]), rim ?? colour);
      }
      last = row;
    }
    return this;
  }

  // Vertices that share place, paint and (unless smooth) facing become one.
  geo(smooth = false) {
    const raw = new T.BufferGeometry();
    raw.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    raw.computeVertexNormals();
    const face = raw.attributes.normal;
    const n = this.pos.length / 3;
    const place = (i) => `${near(this.pos[i * 3])},${near(this.pos[i * 3 + 1])},${near(this.pos[i * 3 + 2])}`;
    const mean = new Map();
    if (smooth) {
      const [a, b, d] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
      for (let i = 0; i < n; i += 3) {
        // Big faces count for more, so a rounded shape shades evenly.
        const [p, q, r] = [i, i + 1, i + 2].map((k) => new T.Vector3().fromArray(this.pos, k * 3));
        d.crossVectors(a.subVectors(q, p), b.subVectors(r, p));
        for (let k = i; k < i + 3; k++) {
          const key = place(k);
          if (!mean.has(key)) mean.set(key, new T.Vector3());
          mean.get(key).add(d);
        }
      }
      for (const m of mean.values()) m.normalize();
    }
    const seen = new Map();
    const out = { position: [], normal: [], color: [] };
    const index = [];
    for (let i = 0; i < n; i++) {
      const where = place(i);
      const m = mean.get(where) || v.fromBufferAttribute(face, i);
      const key = `${where}|${near(m.x)},${near(m.y)},${near(m.z)}|${near(this.col[i * 3])},${near(this.col[i * 3 + 1])},${near(this.col[i * 3 + 2])}`;
      let at = seen.get(key);
      if (at === undefined) {
        at = seen.size;
        seen.set(key, at);
        for (let k = 0; k < 3; k++) {
          out.position.push(this.pos[i * 3 + k]);
          out.color.push(this.col[i * 3 + k]);
        }
        out.normal.push(m.x, m.y, m.z);
      }
      index.push(at);
    }
    raw.dispose();
    const g = new T.BufferGeometry();
    for (const k in out) g.setAttribute(k, new T.Float32BufferAttribute(out[k], 3));
    g.setIndex(index);
    return g;
  }
}

export const bake = (fn, smooth) => {
  const b = new Bake();
  fn(b);
  return b.geo(smooth);
};

// Everything small and alive that changes shape goes into one mesh, written
// fresh each frame: any number of Hums, their cages and their hats in one draw.
export class Soup {
  constructor(verts, material) {
    const g = new T.BufferGeometry();
    this.pos = new Float32Array(verts * 3);
    this.nor = new Float32Array(verts * 3);
    this.col = new Float32Array(verts * 3);
    this.idx = new Uint16Array(verts * 6);
    this.parts = [['position', this.pos], ['normal', this.nor], ['color', this.col]].map(([k, a]) => {
      const b = new T.BufferAttribute(a, 3).setUsage(T.DynamicDrawUsage);
      g.setAttribute(k, b);
      return b;
    });
    g.setIndex(new T.BufferAttribute(this.idx, 1).setUsage(T.DynamicDrawUsage));
    this.max = verts;
    this.mesh = new T.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.begin();
  }

  begin() {
    this.n = 0;
    this.i = 0;
  }

  // A baked piece, moved by a matrix.
  add(g, m, tint = 1) {
    const { position, normal, color } = g.attributes;
    const count = position.count;
    const { pos, nor, col, idx } = this;
    if (this.n + count > this.max || this.i + g.index.count > idx.length) return;
    const e = m.elements;
    const p = position.array;
    const q = normal.array;
    const k = color.array;
    // Unit normals survive an uneven squash if they are divided by it.
    const sx = 1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] || 1);
    const sy = 1 / (e[4] * e[4] + e[5] * e[5] + e[6] * e[6] || 1);
    const sz = 1 / (e[8] * e[8] + e[9] * e[9] + e[10] * e[10] || 1);
    let o = this.n * 3;
    for (let i = 0; i < count * 3; i += 3, o += 3) {
      const x = p[i];
      const y = p[i + 1];
      const z = p[i + 2];
      pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12];
      pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const a = q[i] * sx;
      const b = q[i + 1] * sy;
      const d = q[i + 2] * sz;
      nor[o] = e[0] * a + e[4] * b + e[8] * d;
      nor[o + 1] = e[1] * a + e[5] * b + e[9] * d;
      nor[o + 2] = e[2] * a + e[6] * b + e[10] * d;
      col[o] = k[i] * tint;
      col[o + 1] = k[i + 1] * tint;
      col[o + 2] = k[i + 2] * tint;
    }
    const from = g.index.array;
    for (let i = 0; i < from.length; i++) idx[this.i++] = this.n + from[i];
    this.n += count;
  }

  // One raw corner, for shapes that are made up on the spot.
  put(x, y, z, nx, ny, nz, c3) {
    const o = this.n * 3;
    this.pos[o] = x;
    this.pos[o + 1] = y;
    this.pos[o + 2] = z;
    this.nor[o] = nx;
    this.nor[o + 1] = ny;
    this.nor[o + 2] = nz;
    this.col[o] = c3.r;
    this.col[o + 1] = c3.g;
    this.col[o + 2] = c3.b;
    return this.n++;
  }

  // A pipe through points that move. `at` holds x, y, z one after the other.
  tube(at, count, r0, r1, paint, sides = 6) {
    if (this.n + count * sides > this.max) return;
    const first = this.n;
    let ux = 0;
    let uy = 0;
    let uz = 0;
    for (let j = 0; j < count; j++) {
      const a = max(0, j - 1) * 3;
      const b = Math.min(count - 1, j + 1) * 3;
      let dx = at[b] - at[a];
      let dy = at[b + 1] - at[a + 1];
      let dz = at[b + 2] - at[a + 2];
      const l = hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      // Carry one side along the pipe, so it never twists.
      if (!j) {
        ux = Math.abs(dy) > 0.8 ? 1 : 0;
        uy = 1 - ux;
        uz = 0;
      }
      const dot = ux * dx + uy * dy + uz * dz;
      ux -= dot * dx;
      uy -= dot * dy;
      uz -= dot * dz;
      const m = hypot(ux, uy, uz) || 1;
      ux /= m;
      uy /= m;
      uz /= m;
      const wx = dy * uz - dz * uy;
      const wy = dz * ux - dx * uz;
      const wz = dx * uy - dy * ux;
      const u = j / (count - 1);
      const r = r0 + (r1 - r0) * u;
      const c3 = paint(j);
      for (let i = 0; i < sides; i++) {
        const t = i * 2 * PI / sides;
        const nx = ux * cos(t) + wx * sin(t);
        const ny = uy * cos(t) + wy * sin(t);
        const nz = uz * cos(t) + wz * sin(t);
        this.put(at[j * 3] + nx * r, at[j * 3 + 1] + ny * r, at[j * 3 + 2] + nz * r, nx, ny, nz, c3);
        if (!j) continue;
        const k = (i + 1) % sides;
        const p = first + (j - 1) * sides;
        const q = first + j * sides;
        this.face(p + i, p + k, q + k);
        this.face(p + i, q + k, q + i);
      }
    }
  }

  face(a, b, d) {
    this.idx[this.i++] = a;
    this.idx[this.i++] = b;
    this.idx[this.i++] = d;
  }

  end() {
    const g = this.mesh.geometry;
    for (const b of this.parts) {
      b.clearUpdateRanges();
      b.addUpdateRange(0, this.n * 3);
      b.needsUpdate = true;
    }
    g.index.clearUpdateRanges();
    g.index.addUpdateRange(0, this.i);
    g.index.needsUpdate = true;
    g.setDrawRange(0, this.i);
    this.mesh.visible = this.i > 0;
  }
}
