// Turns many small coloured pieces into one mesh. Everything that lives in the
// valley is baked here: Hums, plants, animals and Old Oom.
import * as T from 'three';

const { PI, sin, cos, floor, round } = Math;
const v = new T.Vector3();
const c = new T.Color();
const near = (a) => round(a * 1e3);

class Bake {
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

// Baked once, for everybody who asks. It outlives every stage.
export function shelf() {
  const made = new Map();
  return (key, make) => {
    let g = made.get(key);
    if (!g) {
      g = make();
      g.userData.shared = true;
      made.set(key, g);
    }
    return g;
  };
}
