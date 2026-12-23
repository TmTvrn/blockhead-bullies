// The invaders' workshop. Everything they build is flat faces in flat colours,
// so a whole building bakes down to one triangle list and one material.
import * as T from 'three';
import { ink, primer } from '../../core/palette.js';

const { sin, cos, PI, max, min, abs, hypot, round } = Math;

export const rng = (s) => () => {
  s = (s * 16807) % 2147483647;
  return (s - 1) / 2147483646;
};
export const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const away = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const unit = (v) => {
  const l = hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const tints = new Map();
const tint = (hex) => {
  let c = tints.get(hex);
  if (!c) tints.set(hex, c = new T.Color(hex));
  return c;
};
const step = new T.Matrix4();
const spin = new T.Quaternion();
const turn = new T.Euler();
const at = new T.Vector3();
const size = new T.Vector3();

// The way from A to B, what is left and right of it and which way is up.
export function rail(A, B, up = [0, 1, 0]) {
  const l = away(A, B) || 1e-6;
  const f = [(B[0] - A[0]) / l, (B[1] - A[1]) / l, (B[2] - A[2]) / l];
  if (abs(f[0] * up[0] + f[1] * up[1] + f[2] * up[2]) > 0.98) up = abs(f[0]) > 0.9 ? [0, 0, 1] : [0, 0, -1];
  const s = unit(cross(f, up));
  const u = cross(s, f);
  return {
    l, f, s, u,
    at: (a, b, d) => [
      A[0] + f[0] * a + s[0] * b + u[0] * d,
      A[1] + f[1] * a + s[1] * b + u[1] * d,
      A[2] + f[2] * a + s[2] * b + u[2] * d,
    ],
  };
}

export class Forge {
  constructor(room = 2048) {
    this.n = 0;
    // Set while something is made that must never thin out before the lens.
    this.solid = false;
    this.whole = [];
    this.grow(room);
    this.m = new T.Matrix4();
    this.stack = [];
  }

  grow(room) {
    this.room = room;
    for (const k of ['xyz', 'nrm', 'rgb']) {
      const next = new Float32Array(room * 9);
      if (this[k]) next.set(this[k]);
      this[k] = next;
    }
  }

  push(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) {
    this.stack.push(this.m.clone());
    this.m.multiply(step.compose(at.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz, 'YXZ')), size.setScalar(s)));
    return this;
  }

  pop() {
    this.m = this.stack.pop();
    return this;
  }

  tri(col, a, b, d) {
    if (this.n === this.room) this.grow(this.room * 2);
    const { xyz, nrm, rgb } = this;
    const e = this.m.elements;
    this.whole.push(this.solid ? 1 : 0);
    const i = this.n++ * 9;
    let j = i;
    for (const q of [a, b, d]) {
      xyz[j++] = e[0] * q[0] + e[4] * q[1] + e[8] * q[2] + e[12];
      xyz[j++] = e[1] * q[0] + e[5] * q[1] + e[9] * q[2] + e[13];
      xyz[j++] = e[2] * q[0] + e[6] * q[1] + e[10] * q[2] + e[14];
    }
    const ux = xyz[i + 3] - xyz[i];
    const uy = xyz[i + 4] - xyz[i + 1];
    const uz = xyz[i + 5] - xyz[i + 2];
    const vx = xyz[i + 6] - xyz[i];
    const vy = xyz[i + 7] - xyz[i + 1];
    const vz = xyz[i + 8] - xyz[i + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const l = hypot(nx, ny, nz) || 1;
    const c = tint(col);
    for (let k = i; k < i + 9; k += 3) {
      nrm[k] = nx / l;
      nrm[k + 1] = ny / l;
      nrm[k + 2] = nz / l;
      rgb[k] = c.r;
      rgb[k + 1] = c.g;
      rgb[k + 2] = c.b;
    }
  }

  quad(col, a, b, d, e) {
    this.tri(col, a, b, d);
    this.tri(col, a, d, e);
  }

  // Eight corners: bottom ring, then top ring, counter-clockwise from above.
  hexa(col, [a, b, d, e, f, g, h, i], top = col, ends = true) {
    this.quad(top, f, g, h, i);
    this.quad(col, e, d, b, a);
    if (ends) {
      this.quad(col, a, b, g, f);
      this.quad(col, d, e, i, h);
    }
    this.quad(col, b, d, h, g);
    this.quad(col, e, a, f, i);
  }

  box(col, x, y, z, w, h, d, top = col, ry = 0) {
    const u = w / 2;
    const v = h / 2;
    const k = d / 2;
    const s = sin(ry);
    const n = cos(ry);
    const r = (a, b, e) => [x + a * n + e * s, y + b, z + e * n - a * s];
    this.hexa(col, [r(-u, -v, k), r(u, -v, k), r(u, -v, -k), r(-u, -v, -k), r(-u, v, k), r(u, v, k), r(u, v, -k), r(-u, v, -k)], top);
    return this;
  }

  beam(col, A, B, w, h = w, top = col, up, ends = true) {
    const k = rail(A, B, up);
    const u = w / 2;
    const v = h / 2;
    const { at: p, l } = k;
    // The flat ends are the quads abgf and dcih, so the long way runs b to d.
    this.quad(top, p(0, -u, v), p(0, u, v), p(l, u, v), p(l, -u, v));
    this.quad(col, p(l, -u, -v), p(l, u, -v), p(0, u, -v), p(0, -u, -v));
    this.quad(col, p(0, u, -v), p(l, u, -v), p(l, u, v), p(0, u, v));
    this.quad(col, p(l, -u, -v), p(0, -u, -v), p(0, -u, v), p(l, -u, v));
    if (!ends) return k;
    this.quad(col, p(0, -u, -v), p(0, u, -v), p(0, u, v), p(0, -u, v));
    this.quad(col, p(l, u, -v), p(l, -u, -v), p(l, -u, v), p(l, u, v));
    return k;
  }

  // The big I. Stiffeners give it rhythm.
  girder(col, A, B, h = 1, w = h * 0.62, { pace = h * 1.7, rib = ink, top = col, caps = true } = {}) {
    const { at: p, l } = rail(A, B);
    const th = h * 0.17;
    const bar = (c, a0, a1, b0, b1, d0, d1, tc) => this.hexa(c, [p(a0, b0, d0), p(a0, b1, d0), p(a1, b1, d0), p(a1, b0, d0), p(a0, b0, d1), p(a0, b1, d1), p(a1, b1, d1), p(a1, b0, d1)], tc);
    bar(col, 0, l, -w / 2, w / 2, h / 2 - th, h / 2, top);
    bar(col, 0, l, -w / 2, w / 2, -h / 2, -h / 2 + th);
    bar(rib, 0, l, -w * 0.12, w * 0.12, -h / 2 + th, h / 2 - th);
    const n = max(1, round(l / pace));
    for (let i = 0; i <= n; i++) {
      const a = min(l - 0.12 * h, max(0, (l * i) / n - 0.06 * h));
      bar(col, a, a + 0.12 * h, -w * 0.45, w * 0.45, -h / 2 + th, h / 2 - th);
    }
    if (caps) for (const a of [-0.02 * h, l - 0.2 * h]) bar(ink, a, a + 0.22 * h, -w * 0.54, w * 0.54, -h * 0.54, h * 0.54);
  }

  // Square lattice: four chords, one zigzag a side, joint plates.
  truss(col, A, B, s = 1, { bar = s * 0.13, bay = s * 1.05, joints = true, top = col, web = col, taper = 1, up } = {}) {
    const k = rail(A, B, up);
    const n = max(1, round(k.l / bay));
    const h = s / 2;
    const w = (i) => h * (1 + ((taper - 1) * i) / n);
    const q = (i, a, b) => k.at((k.l * i) / n, a * w(i), b * w(i));
    const cor = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of cor) this.beam(col, q(0, a, b), q(n, a, b), bar * 1.25, bar * 1.25, b > 0 ? top : col);
    for (let i = 0; i < n; i++) {
      for (let e = 0; e < 4; e++) {
        const [a, b] = cor[e];
        const [a2, b2] = cor[(e + 1) % 4];
        const f = (i + e) % 2;
        this.beam(web, f ? q(i, a, b) : q(i, a2, b2), f ? q(i + 1, a2, b2) : q(i + 1, a, b), bar * 0.85, bar * 0.85, web, undefined, false);
      }
    }
    if (joints) for (let i = 0; i <= n; i += joints === true ? 2 : joints) for (const [a, b] of cor) this.box(ink, ...q(i, a, b), bar * 1.9, bar * 1.9, bar * 1.9);
    return k;
  }

  // Slanted yellow and black, cut as real blocks.
  hazard(A, B, w, h, { pitch = h * 1.1, a = primer.amber, b = ink, slant = 1, up } = {}) {
    const { at: p, l } = rail(A, B, up);
    const n = max(2, round(l / pitch));
    const s = h * 0.5 * slant;
    const u = w / 2;
    const v = h / 2;
    const cl = (x) => max(0, min(l, x));
    for (let i = -1; i <= n; i++) {
      const lo0 = cl((l * i) / n - s);
      const lo1 = cl((l * (i + 1)) / n - s);
      const hi0 = cl((l * i) / n + s);
      const hi1 = cl((l * (i + 1)) / n + s);
      if (lo1 - lo0 < 0.001 && hi1 - hi0 < 0.001) continue;
      this.hexa(i & 1 ? b : a, [p(lo0, -u, -v), p(lo0, u, -v), p(lo1, u, -v), p(lo1, -u, -v), p(hi0, -u, v), p(hi0, u, v), p(hi1, u, v), p(hi1, -u, v)]);
    }
  }

  // Even their chains are square. A link is a flat frame of 24 triangles, the
  // walls inside the hole are left to the imagination.
  chain(col, A, B, s = 0.5, { colB = col, thick = 0.24 } = {}) {
    const k = rail(A, B);
    const n = max(1, round(k.l / (s * 0.74)));
    const L = (k.l / n) * 1.33;
    const W = s * 0.36;
    const th = s * thick;
    const t = th / 2;
    const o = [[-L / 2, -W], [L / 2, -W], [L / 2, W], [-L / 2, W]];
    const e = [[-L / 2 + th, -W + th], [L / 2 - th, -W + th], [L / 2 - th, W - th], [-L / 2 + th, W - th]];
    for (let i = 0; i < n; i++) {
      const m = (k.l * (i + 0.5)) / n;
      const flat = i % 2;
      const c = flat ? colB : col;
      const q = (a, b, d) => (flat ? k.at(m + a, b, d) : k.at(m + a, -d, b));
      for (let j = 0; j < 4; j++) {
        const g = (j + 1) % 4;
        this.quad(c, q(...o[g], t), q(...o[j], t), q(...e[j], t), q(...e[g], t));
        this.quad(c, q(...o[j], -t), q(...o[g], -t), q(...e[g], -t), q(...e[j], -t));
        this.quad(c, q(...o[j], t), q(...o[g], t), q(...o[g], -t), q(...o[j], -t));
      }
    }
  }

  drum(col, x, y, z, r0, r1, h, n = 8, top = col, axis = 'y', ph = 0) {
    const lo = [];
    const hi = [];
    const o = (a, r, v) => {
      const u = r * sin(a);
      const w = r * cos(a);
      return axis === 'y' ? [x + u, y + v, z + w] : axis === 'z' ? [x + u, y - w, z + v] : [x + v, y - u, z + w];
    };
    for (let i = 0; i < n; i++) {
      const a = ((i + ph) * 2 * PI) / n;
      lo.push(o(a, r0, -h / 2));
      hi.push(o(a, r1, h / 2));
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.quad(col, lo[i], lo[j], hi[j], hi[i]);
      if (i > 1) {
        this.tri(top, hi[0], hi[i - 1], hi[i]);
        this.tri(col, lo[0], lo[i], lo[i - 1]);
      }
    }
  }

  // A cut-out in x and y that looks along +z, `d` thick.
  paper(col, pts, z, d = 0) {
    const flat = pts.map((q) => new T.Vector2(...q));
    if (T.ShapeUtils.isClockWise(flat)) flat.reverse();
    for (const t of T.ShapeUtils.triangulateShape(flat, [])) this.tri(col, ...t.map((i) => [flat[i].x, flat[i].y, z + d]));
    if (d) flat.forEach((a, i) => {
      const b = flat[(i + 1) % flat.length];
      this.quad(col, [a.x, a.y, z], [b.x, b.y, z], [b.x, b.y, z + d], [a.x, a.y, z + d]);
    });
    return this;
  }

  geometry({ floors = false } = {}) {
    const g = new T.BufferGeometry();
    const cut = (k) => new T.BufferAttribute(this[k].slice(0, this.n * 9), 3);
    g.setAttribute('position', cut('xyz'));
    g.setAttribute('normal', cut('nrm'));
    g.setAttribute('color', cut('rgb'));
    if (floors) g.setAttribute('whole', new T.BufferAttribute(Uint8Array.from({ length: this.n * 3 }, (_, i) => this.whole[Math.floor(i / 3)]), 1));
    g.computeBoundingSphere();
    return g;
  }

  mesh(material, { cast = true, receive = true, floors = false } = {}) {
    const m = new T.Mesh(this.geometry({ floors }), material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}
