import * as T from 'three';

const { PI, sin, cos, abs, min, max, floor, hypot } = Math;

// Four points make a bend, drawn through as many as `out` has room for.
export function bend(p, out) {
  const last = out.length / 3 - 1;
  for (let i = 0; i <= last; i++) {
    const u = i * 3 / last;
    const j = min(2, floor(u));
    const f = u - j;
    for (let k = 0; k < 3; k++) {
      const a = p[max(0, j - 1) * 3 + k];
      const b = p[j * 3 + k];
      const c = p[(j + 1) * 3 + k];
      const d = p[min(3, j + 2) * 3 + k];
      out[i * 3 + k] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
    }
  }
}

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
  tube(at, count, r0, r1, colour, sides = 6) {
    if (this.n + count * sides > this.max) return;
    const first = this.n;
    let ux = 0;
    let uy = 0;
    let uz = 0;
    for (let j = 0; j < count; j++) {
      const a = max(0, j - 1) * 3;
      const b = min(count - 1, j + 1) * 3;
      let dx = at[b] - at[a];
      let dy = at[b + 1] - at[a + 1];
      let dz = at[b + 2] - at[a + 2];
      const l = hypot(dx, dy, dz) || 1;
      dx /= l;
      dy /= l;
      dz /= l;
      // Carry one side along the pipe, so it never twists.
      if (!j) {
        ux = abs(dy) > 0.8 ? 1 : 0;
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
      for (let i = 0; i < sides; i++) {
        const t = i * 2 * PI / sides;
        const nx = ux * cos(t) + wx * sin(t);
        const ny = uy * cos(t) + wy * sin(t);
        const nz = uz * cos(t) + wz * sin(t);
        this.put(at[j * 3] + nx * r, at[j * 3 + 1] + ny * r, at[j * 3 + 2] + nz * r, nx, ny, nz, colour);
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
